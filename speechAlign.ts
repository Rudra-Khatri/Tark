// PCM energy-envelope word aligner + 60fps DOM highlighter for Tark TTS playback.
// Runs directly on decoded PCM WAV bytes so highlights match real voice syllables
// and never drift across lead silence, inter-segment pauses, or playbackRate changes.
import { toSpokenText } from "./speech";

export interface RawPcmInfo {
  bytes: Uint8Array;
  dataOffset: number;
  dataSize: number;
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  blockAlign: number;
  leadPadMs: number;
}

export interface SegTiming {
  startMs: number;
  endMs: number;
}

export interface AlignTarget {
  key: string;
  text: string;
  /** Optional prefix spoken before `text` in the same segment (e.g. "Step 1: ") */
  prefix?: string;
  cue?: boolean;
}

export interface WordSlot {
  key: string;
  idx: number;
  startMs: number;
  endMs: number;
}

export interface CueSlot {
  key: string;
  startMs: number;
  endMs: number;
}

export interface AlignmentPlan {
  words: WordSlot[];
  cues: CueSlot[];
}

function readSampleNormalized(
  view: DataView,
  pos: number,
  bits: number,
): number {
  if (bits === 16) return view.getInt16(pos, true) / 32768;
  if (bits === 8) return (view.getUint8(pos) - 128) / 128;
  if (bits === 32) return view.getInt32(pos, true) / 2147483648;
  if (bits === 24) {
    const b0 = view.getUint8(pos);
    const b1 = view.getUint8(pos + 1);
    const b2 = view.getUint8(pos + 2);
    let val = b0 | (b1 << 8) | (b2 << 16);
    if (val & 0x800000) val -= 0x1000000;
    return val / 8388608;
  }
  return 0;
}

function wordSpokenWeight(word: string, hindi: boolean): number {
  const spoken = toSpokenText(word, hindi).trim() || word;
  const alnum = spoken.replace(/[^\p{L}\p{N}]/gu, "");
  let w = Math.max(1.8, Math.pow(alnum.length || 1, 0.85) * 1.15);
  // Vowel-cluster proxy for English syllable length
  const groups = alnum.match(/[aeiouyAEIOUY\u0905-\u0914\u093E-\u094C]+/g);
  if (groups?.length) w = w * 0.55 + groups.length * 1.45;
  // Natural speaking pause weight after trailing punctuation
  if (/[.?!।]$/.test(word)) w += 2.8;
  else if (/[,;:]$/.test(word)) w += 1.6;
  else if (/[—–-]$/.test(word)) w += 1.3;
  return w;
}

function segmentRmsEnvelope(
  pcm: RawPcmInfo,
  startMs: number,
  endMs: number,
  hopMs = 10,
): { rms: Float32Array; hopMs: number; segStartMs: number; segEndMs: number } {
  const bytesPerSample = Math.max(1, pcm.bitsPerSample >> 3);
  const totalFrames = Math.floor(pcm.dataSize / pcm.blockAlign);
  const startFrame = Math.max(0, Math.floor((startMs / 1000) * pcm.sampleRate));
  const endFrame = Math.min(
    totalFrames,
    Math.ceil((endMs / 1000) * pcm.sampleRate),
  );
  const hopFrames = Math.max(1, Math.round((hopMs / 1000) * pcm.sampleRate));
  const segLen = Math.max(1, endFrame - startFrame);
  const nBins = Math.max(1, Math.ceil(segLen / hopFrames));
  const rms = new Float32Array(nBins);
  const view = new DataView(
    pcm.bytes.buffer,
    pcm.bytes.byteOffset,
    pcm.bytes.byteLength,
  );
  const stride = Math.max(1, Math.floor(hopFrames / 24)); // sample up to 24 pts per 10ms window

  for (let b = 0; b < nBins; b++) {
    const f0 = startFrame + b * hopFrames;
    const f1 = Math.min(endFrame, f0 + hopFrames);
    let sumSq = 0;
    let count = 0;
    for (let f = f0; f < f1; f += stride) {
      const bytePos = pcm.dataOffset + f * pcm.blockAlign;
      if (bytePos + bytesPerSample > pcm.bytes.byteLength) break;
      const s = readSampleNormalized(view, bytePos, pcm.bitsPerSample);
      sumSq += s * s;
      count++;
    }
    rms[b] = count ? Math.sqrt(sumSq / count) : 0;
  }

  return { rms, hopMs, segStartMs: startMs, segEndMs: endMs };
}

export function buildAlignmentPlan(
  pcm: RawPcmInfo | null,
  timings: SegTiming[] | undefined,
  targets: AlignTarget[],
  hindi: boolean,
): AlignmentPlan {
  const words: WordSlot[] = [];
  const cues: CueSlot[] = [];
  if (!targets.length || !pcm || !timings?.length) return { words, cues };

  const count = Math.min(timings.length, targets.length);
  for (let s = 0; s < count; s++) {
    const t = timings[s];
    const target = targets[s];
    const rawDur = t.endMs - t.startMs;
    if (rawDur <= 10) continue;

    const env = segmentRmsEnvelope(pcm, t.startMs, t.endMs, 10);
    let peak = 0;
    for (let i = 0; i < env.rms.length; i++) if (env.rms[i] > peak) peak = env.rms[i];
    const thresh = Math.max(0.006, peak * 0.055);

    // Trim TTS internal leading / trailing silence inside this segment
    let firstBin = 0;
    while (firstBin < env.rms.length - 1 && env.rms[firstBin] < thresh) firstBin++;
    let lastBin = env.rms.length - 1;
    while (lastBin > firstBin && env.rms[lastBin] < thresh) lastBin--;

    const activeStartMs = pcm.leadPadMs + t.startMs + firstBin * env.hopMs;
    const activeEndMs = Math.min(
      pcm.leadPadMs + t.endMs,
      pcm.leadPadMs + t.startMs + (lastBin + 1) * env.hopMs,
    );

    if (target.cue) {
      cues.push({
        key: target.key,
        startMs: Math.max(0, activeStartMs - 40),
        endMs: activeEndMs + 160,
      });
      continue;
    }

    const displayWords = target.text.trim().split(/\s+/).filter(Boolean);
    if (!displayWords.length) continue;

    const prefixWords = target.prefix
      ? target.prefix.trim().split(/\s+/).filter(Boolean)
      : [];
    const prefixWeight = prefixWords.reduce(
      (acc, w) => acc + wordSpokenWeight(w, hindi),
      0,
    );
    const wordWeights = displayWords.map((w) => wordSpokenWeight(w, hindi));
    const totalWeight = prefixWeight + wordWeights.reduce((a, b) => a + b, 0);
    if (totalWeight <= 0) continue;

    // Build cumulative active-speech-energy CDF across [firstBin .. lastBin]
    const activeLen = lastBin - firstBin + 1;
    const cdf = new Float32Array(activeLen + 1);
    for (let i = 0; i < activeLen; i++) {
      const r = env.rms[firstBin + i];
      const energy = r >= thresh ? Math.pow(r, 0.52) : 0.035;
      cdf[i + 1] = cdf[i] + energy;
    }
    const cdfMax = cdf[activeLen] || 1;

    const timeAtFraction = (frac: number): number => {
      const clamped = Math.max(0, Math.min(1, frac));
      const targetE = clamped * cdfMax;
      // Binary search CDF for smooth monotonic timestamp
      let lo = 0;
      let hi = activeLen;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < targetE) lo = mid + 1;
        else hi = mid;
      }
      const prevIdx = Math.max(0, lo - 1);
      const e0 = cdf[prevIdx];
      const e1 = cdf[lo];
      const alpha = e1 > e0 ? (targetE - e0) / (e1 - e0) : 0;
      const binPos = firstBin + prevIdx + alpha;
      return Math.min(
        activeEndMs,
        Math.max(activeStartMs, pcm.leadPadMs + t.startMs + binPos * env.hopMs),
      );
    };

    let cum = prefixWeight;
    for (let i = 0; i < displayWords.length; i++) {
      const wStart = timeAtFraction(cum / totalWeight);
      cum += wordWeights[i];
      const wEnd = timeAtFraction(cum / totalWeight);
      words.push({
        key: target.key,
        idx: i,
        startMs: wStart,
        endMs: Math.max(wStart + 45, wEnd),
      });
    }
  }
  return { words, cues };
}

let rafId = 0;
let activeScope = "";

export function stopHighlightLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  activeScope = "";
  if (typeof document === "undefined") return;
  document.documentElement.removeAttribute("data-sw-reading");
  document
    .querySelectorAll(".sw-word.is-active, .sw-word.is-spoken, .sw-cue-active")
    .forEach((el) => {
      el.classList.remove("is-active", "is-spoken", "sw-cue-active");
    });
}

export function startHighlightLoop(
  audioEl: HTMLAudioElement,
  plan: AlignmentPlan,
  scope: string,
  onDone?: () => boolean,
) {
  stopHighlightLoop();
  if (!plan.words.length && !plan.cues.length) return;
  activeScope = scope;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-sw-reading", scope);
  }

  let lastActiveWord = "";
  const wordState = new Map<string, number>(); // 0 pending, 1 active, 2 spoken

  const tick = () => {
    if (activeScope !== scope || (onDone && onDone())) {
      stopHighlightLoop();
      return;
    }
    const ms = (audioEl.currentTime || 0) * 1000;

    // Slight look-ahead (+28ms) feels perceptually dead-on with speaker onset
    const t = ms + 28;

    for (let i = 0; i < plan.cues.length; i++) {
      const cue = plan.cues[i];
      const on = t >= cue.startMs && t <= cue.endMs;
      const nodes = document.querySelectorAll(
        `[data-sw-cue="${scope}:${cue.key}"]`,
      );
      nodes.forEach((el) => el.classList.toggle("sw-cue-active", on));
    }

    let nextActive = "";
    for (let i = 0; i < plan.words.length; i++) {
      const w = plan.words[i];
      const id = `${scope}:${w.key}:${w.idx}`;
      const st = t < w.startMs ? 0 : t <= w.endMs ? 1 : 2;
      if (st === 1) nextActive = id;
      if (wordState.get(id) !== st) {
        wordState.set(id, st);
        const el = document.querySelector(`[data-sw="${id}"]`);
        if (el) {
          el.classList.toggle("is-active", st === 1);
          el.classList.toggle("is-spoken", st === 2);
        }
      }
    }
    // Keep last active word cleanly cleared on inter-segment pauses
    if (nextActive !== lastActiveWord) lastActiveWord = nextActive;

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
}
