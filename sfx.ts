// Low-latency acoustic UI sound player backed by pre-rendered MP3 samples in /sfx/.
// Strictly respects user mute state and unlocks cleanly on first pointer/key gesture.

export type SfxName =
  | "tap"
  | "select"
  | "submit"
  | "hint"
  | "correct"
  | "wrong"
  | "streak"
  | "complete"
  | "listen";

const ALL_SFX: SfxName[] = [
  "tap",
  "select",
  "submit",
  "hint",
  "correct",
  "wrong",
  "streak",
  "complete",
  "listen",
];

// Gentle pentatonic pitch ratios for rising streak/combo satisfaction
const COMBO_RATES = [1.0, 1.0595, 1.1225, 1.2599, 1.3348, 1.4983];

const VOL: Record<SfxName, number> = {
  tap: 0.28,
  select: 0.34,
  submit: 0.38,
  hint: 0.40,
  correct: 0.48,
  wrong: 0.40,
  streak: 0.46,
  complete: 0.50,
  listen: 0.26,
};

let ctx: AudioContext | null = null;
const buffers = new Map<SfxName, AudioBuffer>();
const loading = new Map<SfxName, Promise<AudioBuffer | null>>();
let unlocked = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function loadOne(name: SfxName): Promise<AudioBuffer | null> {
  const cached = buffers.get(name);
  if (cached) return Promise.resolve(cached);
  const inflight = loading.get(name);
  if (inflight) return inflight;
  const p = (async () => {
    try {
      const c = getCtx();
      if (!c) return null;
      const res = await fetch(`/sfx/${name}.mp3`, { cache: "force-cache" });
      if (!res.ok) return null;
      const data = await res.arrayBuffer();
      const buf = await c.decodeAudioData(data);
      buffers.set(name, buf);
      return buf;
    } catch {
      return null;
    } finally {
      loading.delete(name);
    }
  })();
  loading.set(name, p);
  return p;
}

export function warmSfx() {
  if (unlocked) return;
  unlocked = true;
  const c = getCtx();
  if (!c) return;
  for (const name of ALL_SFX) void loadOne(name);
}

export function playSfx(
  name: SfxName,
  opts: { muted?: boolean; combo?: number; rate?: number; volume?: number } = {},
) {
  if (opts.muted) return;
  const c = getCtx();
  if (!c) return;
  const rate =
    opts.rate ??
    (name === "correct" && (opts.combo ?? 0) > 1
      ? COMBO_RATES[Math.min(COMBO_RATES.length - 1, (opts.combo ?? 1) - 1)]
      : 1.0);
  const gainValue = opts.volume ?? VOL[name];

  const trigger = (buf: AudioBuffer) => {
    try {
      if (c.state === "suspended") {
        c.resume().catch(() => {});
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const gain = c.createGain();
      gain.gain.value = gainValue;
      src.connect(gain);
      gain.connect(c.destination);
      src.start();
    } catch {}
  };

  const existing = buffers.get(name);
  if (existing) {
    trigger(existing);
    return;
  }
  void loadOne(name).then((buf) => {
    if (buf) trigger(buf);
  });
}
