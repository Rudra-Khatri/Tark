import React from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Play,
  Languages,
  Sun,
  Moon,
  Settings,
  BookOpen,
  Brain,
  ScanSearch,
  ChartNoAxesColumn,
  NotebookPen,
  Upload,
  Mic,
  Square,
  Volume2,
  VolumeX,
  Lightbulb,
  Check,
  X,
  GraduationCap,
  Layers,
  ShieldQuestion,
  House,
  ChevronRight,
  RotateCcw,
  AudioLines,
  Zap,
  Clock,
  Target,
  Menu,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/jetbrains-mono/500.css";
import "./style.css";
import { Guru } from "./Guru";
import { bank, subjects, subject, topics, levels } from "./bank";
import { Q, api, broken, roots, mean, modes } from "./engine";

const root = createRoot(document.getElementById("root")!),
  langs = ["English", "हिन्दी", "Hinglish"],
  icons = [ScanSearch, Layers, GraduationCap, ShieldQuestion],
  descs = [
    "Find the flaw in Guru’s claim.",
    "Repair the first wrong step.",
    "Explain a concept to Guru.",
    "Calibrate five judgements.",
  ];
let p: any = {
    lang: 0,
    h: [],
    notes: [],
    translations: {},
    subject: 0,
    t: 0,
    d: 0,
    grade: 10,
    goal: "Concept mastery",
    speed: 1,
  },
  screenName = "landing",
  busy = "",
  error = "",
  configured = false,
  menu = false,
  g: any = null,
  audio: HTMLAudioElement,
  rec: MediaRecorder,
  playing = false,
  pending = "",
  example = "",
  mode = 0,
  pageIndex = 0,
  serial = 0;
const modeLabel = (i) =>
  [
    L("Catch the Glitch", "गलती पकड़ो", "Glitch pakdo"),
    L("Broken Solution", "गलत चरण", "Step sudharo"),
    L("Teach the AI", "गुरु को सिखाओ", "Guru ko sikhao"),
    L("Trust or Doubt", "भरोसा या शक", "Bharosa ya shak"),
  ][i];
const topicOf = (q) => q.custom || topics[q.t];
const L = (en: string, hi: string, mix = en) => [en, hi, mix][p.lang],
  live = () => configured && !p.off,
  day = 86400000,
  history = (): any[] => p.h;
const ai = (action, data, lang = langs[p.lang]) =>
  api("ai", { action, lang, data: JSON.stringify(data) });
let writes = Promise.resolve();
let hosted = false,
  locked = false;
function save() {
  if (hosted) {
    try {
      localStorage.setItem("guru-profile-v1", JSON.stringify(p));
    } catch {
      error = "Browser storage full. Progress could not be saved.";
    }
    return;
  }
  const data = structuredClone(p);
  writes = writes
    .then(() => api("state", data))
    .catch(() => {
      error = "Progress could not sync. Keep this tab open and retry.";
      render();
    });
}
async function wait(label, fn) {
  if (busy) return;
  busy = label;
  error = "";
  render();
  try {
    await fn();
  } catch (e) {
    error = e.message;
  } finally {
    busy = "";
    render();
  }
}
function go(s) {
  if (rec?.state === "recording") rec.stop();
  stop();
  menu = false;
  screenName = s;
  error = "";
  render();
  window.scrollTo(0, 0);
}
function stop() {
  serial++;
  audio?.pause();
  playing = false;
}
let channel = "main";
function speak(text, source = "main", hindi = !!p.lang) {
  if (playing && source === channel) {
    stop();
    render();
    return;
  }
  if (!live() || p.mute) {
    error = "Voice needs Sarvam enabled and sound on. Text is available.";
    render();
    return;
  }
  stop();
  channel = source;
  const token = ++serial;
  playing = true;
  render();
  const cleaned = text
    .replaceAll("²", " squared ")
    .replaceAll("→", " gives ")
    .replaceAll("±", " plus or minus ")
    .replaceAll("−", " minus ")
    .replaceAll("×", " times ")
    .replaceAll("=", " equals ")
    .replaceAll("Ω", " ohms ")
    .replaceAll("√", " square root of ");
  api("speak", {
    text: cleaned.slice(0, 1190),
    lang: hindi ? "hi-IN" : "en-IN",
  })
    .then(async (r) => {
      if (token !== serial) return;
      audio = new Audio("data:audio/wav;base64," + r.audio);
      audio.playbackRate = p.speed;
      audio.onended = () => {
        playing = false;
        render();
      };
      await audio.play();
    })
    .catch(() => {
      if (token === serial) {
        playing = false;
        error = "Audio unavailable. Read the text or press Listen to retry.";
        render();
      }
    });
}
async function wav(blob: Blob) {
  const ctx = new OfflineAudioContext(1, 1, 16000);
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer()),
    samples = decoded.getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2),
    v = new DataView(buffer);
  function word(pos, s) {
    for (let i = 0; i < s.length; i++) v.setUint8(pos + i, s.charCodeAt(i));
  }
  word(0, "RIFF");
  v.setUint32(4, buffer.byteLength - 8, true);
  word(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true);
  v.setUint32(28, 32000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  word(36, "data");
  v.setUint32(40, buffer.byteLength - 44, true);
  samples.forEach((x, i) =>
    v.setInt16(44 + i * 2, Math.min(1, Math.max(-1, x)) * 32767, true),
  );
  return new Blob([buffer], { type: "audio/wav" });
}
async function record() {
  if (rec?.state === "recording") {
    rec.stop();
    return;
  }
  stop();
  error = "";
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const r = (rec = new MediaRecorder(stream)),
      parts: Blob[] = [],
      current = g;
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (g !== current || screenName !== "game") return;
      wait("Saaras • Transcribing…", async () => {
        const f = new FormData();
        f.append(
          "file",
          await wav(new Blob(parts, { type: r.mimeType })),
          "answer.wav",
        );
        let { text } = await api("listen", f);
        if (!text) throw Error("No speech detected. Try again.");
        g.input = text;
        g.recorded = true;
      });
    };
    r.start();
    setTimeout(() => {
      if (r.state === "recording") r.stop();
    }, 28000);
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    error =
      "Microphone unavailable. Allow access in browser settings or type below.";
  }
  render();
}
function stats() {
  const h = history(),
    by = topics
      .map((name, t) => {
        let a = h.filter((x) => x.q.t === t);
        return { t, name, n: a.length, rate: mean(a.map((x) => +x.ok * 100)) };
      })
      .filter((x) => x.n)
      .sort((a, b) => b.rate - a.rate);
  const rev = new Map();
  for (let x of h) {
    let id = x.q.id,
      r = rev.get(id);
    if (!x.ok || r) {
      let i = x.ok ? r.i + 1 : 0;
      rev.set(id, {
        ...x,
        miss: x.ok ? r.miss : x,
        i,
        due: x.time + day * [1, 3, 7, 14][i],
      });
    }
  }
  const queue = [...rev.values()]
    .filter((x) => x.i < 4)
    .sort(
      (a, b) => +(b.miss.conf === 2) - +(a.miss.conf === 2) || a.due - b.due,
    );
  return {
    queue,
    due: queue.filter((x) => x.due <= Date.now()),
    by,
    xp: h.reduce((s, x) => s + x.score, 0),
    acc: mean(h.map((x) => 100 * +x.ok)),
    master: by.filter((x) => x.rate >= 80 && x.n >= 2).length,
  };
}
function choose(t, d, skip = -1) {
  const seen = history().map((x) => x.q.id);
  return bank
    .filter((x) => x.t === t && x.id !== skip)
    .sort(
      (a, b) =>
        (+seen.includes(a.id) - +seen.includes(b.id)) * 4 +
        Math.abs(a.d - d) -
        Math.abs(b.d - d),
    )[0];
}
function start(m = mode, kind = "Practice", qs: Q[] = []) {
  mode = m;
  if (m === 3 && !qs.length) {
    qs = bank.filter((q) => q.t === p.t);
    qs.push(
      bank.find((q) => q.t !== p.t && subject(q.t) === subjects[p.subject])!,
    );
  }
  g = { m, kind, qs, results: [], d: p.d, total: qs.length || 3 };
  next();
}
function next() {
  stop();
  const { results: rs, m, qs, kind, d } = g,
    i = rs.length;
  if (m === 3 && !i) {
    g.truth = [true, true, false, false, false];
    for (let j = 4; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [g.truth[j], g.truth[k]] = [g.truth[k], g.truth[j]];
    }
  }
  if (i >= g.total) {
    go("report");
    return;
  }
  const q =
    qs[i] ||
    (m === 1
      ? broken(history().length % 40, d)
      : choose(p.t, d, rs.at(-1)?.q.id));
  const memory = history().findLast(
    (x) =>
      x.ok &&
      x.q.t === q.t &&
      x.q.id !== q.id &&
      x.m !== 3 &&
      !x.correct &&
      !q.page &&
      !x.q.page &&
      (kind !== "Demo" || (i === 1 && x.q.id === 0)),
  );
  Object.assign(g, {
    q,
    base: q,
    correct:
      m === 3
        ? g.truth[i]
        : m === 0 &&
          kind !== "Demo" &&
          kind !== "Revision" &&
          !q.page &&
          Math.random() < 0.25,
    choice: -1,
    conf: -1,
    input: "",
    first: "",
    hint: [],
    recorded: false,
    extra: "",
    extraStyle: "",
    versions: {},
    follow: "",
    memory,
    review: false,
  });

  go("game");
  if (kind === "Demo" && !i && !p.mute && live())
    speak(
      L(
        "Hi, I am Guru. I think x squared equals twenty five has only one solution, five. Can you check my work?",
        "नमस्ते, मैं गुरु हूँ। एक्स का वर्ग पच्चीस है। मुझे लगता है कि सिर्फ पाँच इसका हल है। क्या यह सही है?",
      ),
    );
  if (p.lang && live() && !q.steps && !q.page && !q.localized) {
    let key = q.id + "-" + p.lang;
    if (p.translations[key]) {
      g.q = { ...q, ...p.translations[key] };
      render();
    } else
      wait("Translating…", async () => {
        let tr = await ai("translate", q);
        p.translations[key] = tr;
        g.q = { ...q, ...tr };
        save();
      });
  }
}
function daily() {
  const a = stats()
    .queue.filter((x) => !x.q.steps && !x.q.page)
    .slice(0, 2)
    .map((x) => x.q);
  const ix = Math.floor(Date.now() / day);
  for (let i = 0; a.length < 5; i++) {
    let q = bank[(ix + i * 13) % 64];
    if (!a.some((x) => x.id === q.id)) a.push(q);
  }
  start(0, "Daily challenge", a);
}
function hint() {
  let q = g.q,
    n = g.hint.length,
    local = [
      topicOf(q) + " • " + q.kind,
      q.hint,
      q.why
        .split(" ")
        .slice(0, Math.ceil(q.why.split(" ").length * 0.55))
        .join(" ") + " …",
    ][n];
  if (!live()) {
    g.hint.push(local);
    render();
    return;
  }
  wait("Thinking…", async () => {
    try {
      g.hint.push(
        (await ai("hint", { q, level: n + 1, attempt: g.input })).text,
      );
    } catch (e) {
      g.hint.push(local);
      error = e.message;
    }
  });
}
const claim = () => (g.correct ? g.q.right : g.q.wrong);
function submit() {
  const { q, m, input, first } = g;
  stop();
  if (m === 2 && !first) {
    g.first = input;
    g.input = "";
    g.follow = L(
      "How would you check that reasoning in another example?",
      "दूसरे उदाहरण में इसे कैसे जाँचेंगे?",
      "Ek aur example mein kaise check karoge?",
    );
    if (live())
      wait(
        "Guru is thinking…",
        async () => (g.follow = (await ai("follow", { q, input })).text),
      );
    else render();
    return;
  }
  if (m === 3) {
    finish(false, false, false, "Confidence check");
    return;
  }
  const local = () => {
    if (roots(q, input) && !g.correct)
      finish(true, true, true, "Local pattern match • " + q.why);
    else {
      g.review = true;
      g.checks = [false, false, false];
      render();
    }
  };
  if (!live()) {
    local();
    return;
  }
  wait("Sarvam • Checking your reasoning…", async () => {
    try {
      const a = await ai("grade", {
        reference: q,
        claim: m === 2 ? "Teach the concept" : q.steps || claim(),
        student: [first, input],
        follow: g.follow,
        task: modes[m],
        selected: g.choice,
      });
      if (!a.certain) {
        g.review = true;
        g.checks = [false, false, false];
        error = "Guru is unsure. Compare with the reference.";
        return;
      }
      const concise = a.text
        .split(/(?<=[.!?।])\s+/)
        .filter(
          (line) =>
            !/claim and wrong steps|student field|return booleans|grading labels|system prompt|the student|JSON text/i.test(
              line,
            ) && line.trim() !== q.why.trim(),
        )
        .slice(0, 2)
        .join(" ");
      finish(a.reason, a.answer, a.clear, "Sarvam • " + concise);
    } catch (e) {
      local();
      error = e.message + " Using local review.";
    }
  });
}
function finish(reason, answer, clear, text) {
  const { m, q, choice, conf, correct, hint, first, input } = g;
  const hit =
    m === 2 ? answer : m === 1 ? choice === q.bad : choice === +correct;
  let parts =
      m === 3
        ? [+hit * 100]
        : [+hit * 30, +reason * 35, +answer * 25, +clear * 10],
    score = parts.reduce((a, b) => a + b, 0);
  let x = {
    q: g.base,
    shown: q,
    parts,
    m,
    choice,
    score,
    conf,
    text,
    correct,
    ok: hit && (m === 3 || (reason && answer)),
    response: [first, input].filter(Boolean).join(" • "),
    time: Date.now(),
    hints: hint.length,
  };
  g.results.push(x);
  history().push(x);
  g.review = false;
  let recent = history().slice(-3);
  g.d = Math.min(
    2,
    Math.max(
      0,
      g.d +
        (!x.ok || hint.length >= 2
          ? -1
          : recent.every((r) => r.ok && !r.hints)
            ? 1
            : 0),
    ),
  );
  if (g.kind === "Practice") p.d = g.d;
  save();
  go("result");
}
function dispute() {
  const x = g.results.pop();
  p.h = history().filter((r) => r.time !== x.time);
  save();
  g.review = true;
  g.checks = [false, false, false];
  go("game");
}
function formula(s: string) {
  if (!s || !/^[-+÷×−±0-9xya= .²/()]+$/.test(s)) return s;
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(
          s.replaceAll("²", "^2").replaceAll("±", "\\pm ").replaceAll("−", "-"),
          { throwOnError: false },
        ),
      }}
    />
  );
}
function select(value, items, fn) {
  return (
    <select
      aria-label={String(items[value])}
      value={value}
      onChange={(e) => {
        fn(+e.target.value);
        save();
        render();
      }}
    >
      {items.map((v, i) => (
        <option key={i} value={i}>
          {v}
        </option>
      ))}
    </select>
  );
}
function chips(items, v, fn) {
  return (
    <div className="row">
      {items.map((s, i) => (
        <button
          key={i}
          className={v === i ? "active" : ""}
          aria-pressed={i === v}
          onClick={() => {
            fn(i);
            render();
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
function listen(s, source = "main", hindi = !!p.lang) {
  return (
    live() &&
    !p.mute && (
      <button onClick={() => speak(s, source, hindi)}>
        <Volume2 />
        {playing && channel === source ? "Stop" : L("Listen", "सुनें", "Suno")}
      </button>
    )
  );
}
function accessPanel() {
  if (!locked) return null;
  return (
    <details className="unlock">
      <summary>Unlock AI & voice</summary>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem(
            "code",
          ) as HTMLInputElement;
          const code = input.value.trim();
          input.value = "";
          wait("Checking access…", async () => {
            try {
              await api("access", { code });
              configured = true;
              locked = false;
              p.off = false;
              save();
            } catch {
              error =
                "Could not unlock AI. Check your code or try again later.";
            }
          });
        }}
      >
        <input
          name="code"
          type="password"
          aria-label="AI access code"
          autoComplete="off"
          placeholder="AI access code"
          required
          maxLength={128}
        />
        <button type="submit" className="primary">
          Unlock
        </button>
      </form>
      <label>Practice is open to everyone. AI access lasts 12 hours.</label>
    </details>
  );
}
function landing() {
  return (
    <>
      <div className="hero">
        <div>
          <small>
            <span className="dot" /> CBSE • CLASS 10
          </small>
          <h1>
            {L("Think smarter", "सोचो और भी", "Socho aur bhi")}
            <br />
            {L("than ", "", "")}
            <em>{L("AI.", "तेज़।", "smart.")}</em>
          </h1>
          <p>
            {L(
              "Meet Guru, an AI tutor who makes mistakes on purpose. Spot the glitch, explain your thinking and teach Guru what’s right.",
              "गुरु जानबूझकर गलतियाँ करता है। गलती पहचानें, कारण समझाएँ और गुरु को सही जवाब सिखाएँ।",
              "Guru kabhi jaanboojh kar galti karta hai. Glitch pakdo, apni reasoning batao aur Guru ko sikhao.",
            )}
          </p>
          <div className="row">
            <button
              className="primary"
              onClick={() => go(p.setup ? "Home" : "Welcome")}
            >
              {L("Start learning", "सीखना शुरू करें", "Shuru karo")} <ArrowRight />
            </button>
            <button onClick={() => start(0, "Demo", bank.slice(0, 2))}>
              <Play />
              Try 60-Second Demo
            </button>
          </div>
          {accessPanel()}
        </div>
        <div className="art">
          <span className="scribble">√25</span>
          <span className="scribble">x²</span>
          <span className="scribble">±</span>
          <b>✦</b>
          <b>✧</b>
          <Guru mood={example ? "surprised" : "confident"} />
        </div>
      </div>
      <section className="sample">
        <div className="between">
          <small>
            <ScanSearch /> QUICK CHECK
          </small>
          <label>Mathematics · Quadratics</label>
        </div>
        <div className="between">
          <h3>
            {L("Guru says", "गुरु कहता है", "Guru kehta hai")} “
            {formula("x² = 25")}{" "}
            {L(
              "has only one solution",
              "का सिर्फ एक हल है",
              "ka sirf ek solution hai",
            )}
            , {formula("x = 5")}.”
          </h3>
          {!example ? (
            chips(
              [
                <>
                  <Check />
                  Trust
                </>,
                <>
                  <X />
                  Doubt
                </>,
              ],
              -1,
              (i) => (example = i ? "Good catch!" : "Look again."),
            )
          ) : (
            <button
              onClick={() => {
                example = "";
                render();
              }}
            >
              <RotateCcw />
              Reset
            </button>
          )}
        </div>
        {example && (
          <p className="green">
            {example} (−5)² = 25 too. Both +5 and −5 work.
          </p>
        )}
      </section>
      <footer>
        Powered by Sarvam AI <span>•</span>{" "}
        {live() ? "Voice & AI enabled" : "Offline practice"}
      </footer>
    </>
  );
}

function game() {
  const {
      q,
      m,
      kind,
      results,
      choice,
      conf,
      first,
      hint: hs,
      memory,
      review,
    } = g,
    teaching = m === 2,
    trust = m === 3,
    recording = rec?.state === "recording";
  const title = teaching
    ? L("Teach me", "मुझे समझाएँ", "Mujhe sikhao") + " • " + topics[q.t]
    : q.ask;
  const prompt = first
    ? g.follow
    : teaching
      ? L(
          "Explain how to solve this and why.",
          "हल और कारण समझाएँ।",
          "Iska solution aur reason samjhao.",
        )
      : m === 1
        ? L(
            "Select the first incorrect step.",
            "पहला गलत चरण चुनें।",
            "Pehla galat step chuno.",
          )
        : claim();
  return (
    <div className="narrow">
      <div className="between">
        <small>
          {kind} / {modeLabel(m)}
        </small>
        <code>
          {results.length + 1} / {g.total}
        </code>
      </div>
      <progress value={results.length + 1} max={g.total} />
      {memory && !teaching && (
        <aside>
          <Brain /> {L("You taught me", "आपने मुझे सिखाया", "Tumne sikhaya")} •{" "}
          {memory.shown.why}{" "}
          {kind === "Demo"
            ? L(
                "I used that on x² = 36 and found ±6. Now check my next attempt.",
                "इसलिए 36 के लिए मैंने ±6 लिया। अब अगला सवाल जाँचें।",
                "Isliye 36 ke liye ±6 liya. Ab agla check karo.",
              )
            : "Try applying that idea here."}
        </aside>
      )}
      <section>
        <div className="between">
          <label>
            {topicOf(q)} · {levels[q.d]}
          </label>
          {listen(q.ask + ". " + (q.steps?.join(". ") || prompt))}
        </div>
        {(q.page || kind === "AI variation") && (
          <aside>
            AI-generated • Verify the wording against{" "}
            {q.page || "the reference after answering"}.
          </aside>
        )}
        <div className="teacher">
          <Guru
            mood={
              recording
                ? "listening"
                : playing
                  ? "speaking"
                  : busy
                    ? "thinking"
                    : "confused"
            }
          />
          <div>
            <h2>{formula(title)}</h2>
            <h3>
              {teaching && !first ? q.ask + " • " : ""}
              {formula(prompt)}
            </h3>
          </div>
        </div>
        {m === 1
          ? q.steps.map((s, i) => (
              <button
                key={s + i}
                onClick={() => {
                  g.choice = i;
                  render();
                }}
                className={"step " + (choice === i ? "active" : "")}
              >
                <code>0{i + 1}</code>
                {formula(s)}
              </button>
            ))
          : !teaching &&
            chips(
              [
                <>
                  <X />
                  {L("Doubt", "गलत", "Galat")}
                </>,
                <>
                  <Check />
                  {L("Trust", "सही", "Sahi")}
                </>,
              ],
              choice,
              (i) => (g.choice = i),
            )}
        {hs.map((s, i) => (
          <aside key={i}>
            {i + 1} · {s}
          </aside>
        ))}
        {!trust && (
          <>
            <div className="between">
              <h4>
                {first
                  ? "Follow-up"
                  : L("Your reasoning", "आपका तर्क", "Apni reasoning")}
              </h4>
              <button
                disabled={recording || hs.length === 3 || review}
                onClick={hint}
              >
                <Lightbulb /> {L("Hint", "संकेत", "Hint")} {hs.length}/3
              </button>
            </div>
            {first && <label>{first}</label>}
            <textarea
              aria-label="Your reasoning"
              maxLength={1400}
              value={g.input}
              readOnly={review}
              onChange={(e) => {
                g.input = e.target.value;
                render();
              }}
              placeholder={L(
                "Explain in English, Hindi or Hinglish…",
                "अपना जवाब समझाएँ…",
                "Apna answer samjhao…",
              )}
            />
            {live() ? (
              <button disabled={review} onClick={record}>
                {recording ? (
                  <>
                    <Square />
                    Stop{" "}
                    <span className="wave">
                      {Array.from({ length: 16 }, (_, i) => (
                        <i
                          key={i}
                          style={{ animationDelay: -i * 0.143 + "s" }}
                        />
                      ))}
                    </span>
                  </>
                ) : (
                  <>
                    <Mic />
                    {g.recorded
                      ? "Record again"
                      : L("Speak answer", "बोलें", "Bol kar batao")}
                  </>
                )}
              </button>
            ) : (
              <label>Offline • text only</label>
            )}
          </>
        )}
        {review ? (
          <>
            <aside>
              <strong>{L("Self-review", "खुद जाँचें", "Khud check karo")}</strong> ·{" "}
              {q.right} — {q.why}
            </aside>
            {[
              "My reasoning explains why",
              "My answer matches or is equivalent",
              "I explained it clearly",
            ].map((s, i) => (
              <p key={s}>
                <input
                  type="checkbox"
                  id={"c" + i}
                  checked={g.checks[i]}
                  onChange={() => {
                    g.checks[i] = !g.checks[i];
                    render();
                  }}
                />
                <label htmlFor={"c" + i}>{s}</label>
              </p>
            ))}
            <div className="row">
              <button
                onClick={() => {
                  g.review = false;
                  render();
                }}
              >
                Retry
              </button>
              <button
                className="primary"
                onClick={() =>
                  finish(
                    g.checks[0],
                    g.checks[1],
                    g.checks[2],
                    "Self-reviewed • " + q.why,
                  )
                }
              >
                {L("Save review", "सहेजें", "Save karo")}
              </button>
            </div>
          </>
        ) : (
          <>
            <h4>
              {L(
                "How confident are you?",
                "कितना भरोसा है?",
                "Kitna confidence hai?",
              )}
            </h4>
            {chips(
              [
                L("Unsure", "पक्का नहीं", "Pata nahi"),
                L("Fairly confident", "कुछ भरोसा", "Kaafi sure"),
                L("Very confident", "पूरा भरोसा", "Bilkul sure"),
              ],
              conf,
              (i) => (g.conf = i),
            )}
            <button
              className="primary wide"
              disabled={
                recording ||
                conf < 0 ||
                (!teaching && choice < 0) ||
                (!trust && !g.input.trim())
              }
              onClick={submit}
            >
              {teaching && !first
                ? "Ask Guru"
                : L("Submit answer", "जवाब भेजें", "Submit karo")}
              <ArrowRight />
            </button>
          </>
        )}
      </section>
    </div>
  );
}
function rootExample(q, style) {
  if (![0, 1].includes(q.id) || q.localized) return "";
  const n = q.id === 0 ? 5 : 7,
    a = n * n;
  const hi =
    "वर्ग करने पर चिन्ह का फर्क मिट जाता है।\n" +
    n +
    " और −" +
    n +
    " दोनों का वर्ग " +
    a +
    " है।\n√" +
    a +
    " = " +
    n +
    ", लेकिन x² = " +
    a +
    " के दो हल हैं।";
  if (style === "Hindi") return hi;
  if (p.lang === 1 && style === "Memory trick") return hi;
  if (p.lang === 2 && style === "Memory trick")
    return (
      "Sign alag, square same!\n√" +
      a +
      " = " +
      n +
      ", par x² = " +
      a +
      " mein " +
      n +
      " aur −" +
      n +
      " dono kaam karte hain."
    );
  if (p.lang) return "";
  return (
    {
      "Memory trick":
        "Two signs, one square.\n√" +
        a +
        " means " +
        n +
        ". But x² = " +
        a +
        " asks which numbers work. Both " +
        n +
        " and −" +
        n +
        " do.",
      Simpler:
        "Multiply " +
        n +
        " by itself. You get " +
        a +
        ". Do the same with −" +
        n +
        " and you still get " +
        a +
        ". Both fit!",
      "Real-life example":
        "Imagine a number line painted on the floor. Walk " +
        n +
        " steps left or right from zero. You land at −" +
        n +
        " or " +
        n +
        ". Both are the same distance from zero, and both square to " +
        a +
        ".",
      "Visual diagram":
        n +
        " × " +
        n +
        " → " +
        a +
        "\n(−" +
        n +
        ") × (−" +
        n +
        ") → " +
        a +
        "\nDifferent signs, same result.",
      "Step by step":
        "1. Find the positive root. √" +
        a +
        " = " +
        n +
        ".\n2. Try the opposite sign. (−" +
        n +
        ")² = " +
        a +
        ".\n3. Keep both solutions. x = ±" +
        n +
        ".",
    }[style] || ""
  );
}
function friendly(x) {
  const msg = x.text.replace(/^Sarvam • /, "");
  if (!x.text.startsWith("Sarvam • ")) return "";
  if (x.q.id <= 1 && !x.q.localized && x.m === 0) {
    return x.ok
      ? L(
          x.correct
            ? "Good call! You checked both signs."
            : "You spotted the missing minus sign!",
          "आपने दोनों चिन्हों का ध्यान रखा!",
          "Dono signs check kiye. Sahi pakda!",
        )
      : L(
          "Try the same number with a minus sign. What happens when you square it?",
          "अब इसी संख्या को ऋण चिन्ह के साथ रखकर उसका वर्ग निकालें।",
          "Ab minus sign laga ke square karke dekho.",
        );
  }
  if (
    !/\b(strengths?|misconceptions?|clarity|revision|feedback)\s*:/i.test(msg)
  )
    return msg;
  if (x.q.id <= 1)
    return L(
      "Two signs, one square. Check both signs before you finish.",
      "दो निशान, एक ही वर्ग। दोनों हल जाँचें।",
      "Sign alag, square same. Dono signs check karo.",
    );
  return msg
    .split(/(?:Misconception|Clarity|Revision)\s*:/i)[0]
    .replace(/^Strengths?\s*:/i, "")
    .trim();
}
function result() {
  const { q, m, results: rs, correct } = g,
    x = rs.at(-1);
  return (
    <div className="narrow">
      <section>
        <div className="teacher">
          <Guru mood={x.ok ? "celebrating" : "learning"} />
          <div>
            <small>
              +{x.score} XP · {q.kind}
            </small>
            <h2>
              {x.ok
                ? correct
                  ? L("Well reasoned!", "सही तर्क!", "Sahi logic!")
                  : L("You taught Guru!", "गुरु ने सीख लिया!", "Guru seekh gaya!")
                : L("Let’s revisit this", "फिर से समझें", "Dobara dekho")}
            </h2>
          </div>
        </div>
        {m !== 2 && !correct && (
          <div className="bad">
            <X /> {q.steps ? "Step " + (q.bad + 1) + " • " : ""}
            {q.wrong}
          </div>
        )}
        {(q.fix || [q.right]).map((s, i) => (
          <div
            className="good"
            style={{ animationDelay: i * 0.23 + "s" }}
            key={i}
          >
            <Check /> {formula(s)}
          </div>
        ))}
        <div className="takeaway">
          <small>
            {x.text.startsWith("Sarvam • ")
              ? "Guru · Sarvam AI"
              : x.text.split(" • ")[0]}
          </small>
          {friendly(x) && <h3>{friendly(x)}</h3>}
          <p>{q.why}</p>
          {listen([q.right, q.why, friendly(x)].filter(Boolean).join(". "))}
        </div>
        {q.alternatives?.length > 1 && !q.page && (
          <details>
            <summary>Equivalent answers</summary>
            {q.alternatives.join(" • ")}
          </details>
        )}
        {q.page && (
          <aside>
            Check against {q.page} • AI-generated, verify with your notes.
          </aside>
        )}

        {x.response && (
          <details>
            <summary>
              {L("Your explanation", "आपका जवाब", "Tumhara answer")}
            </summary>
            <p>{x.response}</p>
          </details>
        )}
        <div className="metrics">
          {x.parts.map((n, i) => (
            <div key={i}>
              <b>
                {n}/{m === 3 ? 100 : [30, 35, 25, 10][i]}
              </b>
              <label>
                {
                  [
                    m === 2 ? "Concept" : m === 3 ? "Verdict" : "Detection",
                    "Reasoning",
                    "Answer",
                    "Clarity",
                  ][i]
                }
              </label>
            </div>
          ))}
        </div>
        <p>
          {m === 3
            ? x.parts[0]
              ? "Correct verdict."
              : "The verdict did not match the reference."
            : [
                x.parts[0]
                  ? ""
                  : m === 1
                    ? "Find the earliest error, even if a later step is also wrong."
                    : m === 2
                      ? "State the main concept."
                      : "Check the verdict.",
                x.parts[1] ? "" : "Show why the rule applies.",
                x.parts[2] ? "" : "Give the corrected answer with any units.",
                x.parts[3] ? "" : "Make the link between steps clear.",
              ]
                .filter(Boolean)
                .join(" ")}
        </p>
        {live() && (
          <details>
            <summary>
              {L(
                "Explain differently",
                "दूसरे तरीके से समझाएँ",
                "Alag tarah se samjhao",
              )}
            </summary>
            <div className="row">
              {[
                "Simpler",
                "Memory trick",
                "Real-life example",
                "Hindi",
                "Visual diagram",
                "Step by step",
              ].map((style) => (
                <button
                  key={style}
                  aria-pressed={style === g.extraStyle}
                  className={style === g.extraStyle ? "active" : ""}
                  onClick={() => {
                    stop();
                    wait("Explaining…", async () => {
                      const lang = style === "Hindi" ? "हिन्दी" : langs[p.lang];
                      const key = style + lang;
                      g.versions[key] ??=
                        rootExample(q, style) ||
                        (
                          await ai(
                            "explain",
                            {
                              style,
                              q,
                              task: "Give ONLY the selected style. Use a maximum of three short lines. Skip every other style.",
                            },
                            lang,
                          )
                        ).text;
                      g.extraStyle = style;
                      g.extra = g.versions[key];
                    });
                  }}
                >
                  {style}
                </button>
              ))}
            </div>
            {g.extra && (
              <div className="takeaway" aria-live="polite">
                <small>{g.extraStyle}</small>
                <p
                  className={g.extraStyle === "Visual diagram" ? "diagram" : ""}
                >
                  {g.extra}
                </p>
                {listen(
                  g.extra,
                  "alternative",
                  g.extraStyle === "Hindi" || !!p.lang,
                )}
              </div>
            )}
          </details>
        )}
        <div className="between">
          {m !== 3 && (
            <button onClick={dispute}>
              {L("Challenge this evaluation", "फिर से जाँचें", "Dobara check karo")}
            </button>
          )}
          <button className="primary" onClick={next}>
            {rs.length === g.total
              ? L("See report", "रिपोर्ट देखें", "Report dekho")
              : L("Next challenge", "अगला सवाल", "Agla question")}{" "}
            <ArrowRight />
          </button>
        </div>
      </section>
    </div>
  );
}
function report() {
  const a = g.results,
    score = mean(a.map((x) => x.score)),
    ok = a.filter((x) => x.ok).length;
  return (
    <div className="narrow">
      <small>{g.kind} complete</small>
      <h2>
        {g.m === 3
          ? "Confidence calibration"
          : g.m === 2
            ? "Teaching report"
            : "Session report"}
      </h2>
      <section>
        <div className="metrics">
          <div>
            <b>
              {ok}/{a.length}
            </b>
            Correct
          </div>
          <div>
            <b>{score}%</b>Average score
          </div>
          <div>
            <b>{a.reduce((n, x) => n + x.score, 0)}</b> XP earned
          </div>
        </div>
        <p>
          {a.filter((x) => !x.ok && x.conf === 2).length} high-confidence misses
          · {a.filter((x) => x.ok && !x.conf).length} unsure but correct
        </p>
        {g.m === 3 &&
          ["Unsure", "Fairly confident", "Very confident"].map((s, i) => {
            let b = a.filter((x) => x.conf === i);
            return (
              <p key={s}>
                {s} · {b.filter((x) => x.ok).length} correct of {b.length}
              </p>
            );
          })}
        {a.map((x, i) => (
          <article key={i}>
            <small>
              {x.ok ? "Understood" : "Revise"} • {topicOf(x.q)}
            </small>
            <h3>
              {x.shown.ask} → {x.shown.right}
            </h3>
            <p>{x.shown.why}</p>
            {g.m === 2 && (
              <p>
                {friendly(x)} • Clarity {x.parts[3]}/10
              </p>
            )}
          </article>
        ))}
        <div className="row">
          <button className="primary" onClick={() => go("Home")}>
            Home <ArrowRight />
          </button>
          <button onClick={() => go("Memory")}>Things You Taught Guru</button>
        </div>
      </section>
    </div>
  );
}
function generate() {
  const reference = choose(p.t, p.d);
  wait("Sarvam • Preparing a challenge…", async () => {
    const source = {
      reference,
      goal: p.goal,
      grade: p.grade,
      previous: history()
        .filter((x) => x.q.t === p.t)
        .slice(-3)
        .map((x) => ({ question: x.q.ask, correct: x.ok, hints: x.hints })),
    };
    const draft = await ai("question", {
      source,
      task: "Rephrase this exact task in a new context. Preserve the exact right and wrong strings, all numbers, conditions and units.",
    });
    if (draft.right !== reference.right || draft.wrong !== reference.wrong)
      throw Error(
        "Generated answers differed from the reference. Start a verified session instead.",
      );
    start(0, "AI variation", [
      {
        ...reference,
        ask: draft.ask,
        localized: true,
        why: reference.why,
      } as Q,
    ]);
  });
}
function profile() {
  const setup = screenName === "Welcome";
  return (
    <div className="narrow">
      <h2>{setup ? "Make Guru yours" : "Settings & accessibility"}</h2>
      {accessPanel()}
      <section>
        <h4>Language</h4>
        {chips(langs, p.lang, (i) => {
          p.lang = i;
          save();
        })}
        <h4>Class</h4>
        {chips([8, 9, 10, 11, 12], p.grade - 8, (i) => {
          p.grade = i + 8;
          save();
        })}
        <h4>Favourite subject</h4>
        {chips(subjects, p.subject, (i) => {
          p.subject = i;
          p.t = [0, 8, 12][i];
          save();
        })}
        <h4>Learning goal</h4>
        {chips(
          ["Concept mastery", "Exam prep", "Communication"],
          ["Concept mastery", "Exam prep", "Communication"].indexOf(p.goal),
          (i) => {
            p.goal = ["Concept mastery", "Exam prep", "Communication"][i];
            save();
          },
        )}
        <h4>Practice preferences</h4>
        {Object.entries({
          light: "Light theme",
          motion: "Reduce motion",
          mute: "Mute Guru",
          off: "Offline practice",
        }).map(([k, v]) => (
          <p key={k}>
            <label>
              <input
                type="checkbox"
                checked={!!p[k]}
                onChange={() => {
                  stop();
                  p[k] = !p[k];
                  save();
                  render();
                }}
              />
              {v}
            </label>
          </p>
        ))}
        <label>Playback speed </label>
        {select(
          [0.75, 1, 1.25, 1.5].indexOf(p.speed),
          ["0.75×", "1×", "1.25×", "1.5×"],
          (i) => (p.speed = [0.75, 1, 1.25, 1.5][i]),
        )}
        <p>
          {configured
            ? "Sarvam configured. Live mode sends your answers, recordings and selected notes to Sarvam."
            : locked
              ? "Enter your access code to enable Sarvam."
              : "Sarvam is not configured. Practice offline."}{" "}
          Class 10 starter material is available to all classes.
        </p>
        <div className="row">
          <button
            className="primary"
            onClick={() => {
              p.setup = true;
              save();
              go("Home");
            }}
          >
            Save & continue
          </button>
          {setup && (
            <button
              onClick={() => {
                p.setup = true;
                save();
                start(0, "Diagnostic", [choose(p.t, 0)]);
              }}
            >
              Try diagnostic
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
function picker() {
  return (
    <div className="narrow">
      <small>Practice studio</small>
      <h2>{modeLabel(mode)}</h2>
      <section>
        {mode === 1 ? (
          <p>Mathematics • Linear equations</p>
        ) : (
          <>
            <h4>{L("Subject", "विषय", "Subject")}</h4>
            {chips(subjects, p.subject, (i) => {
              p.subject = i;
              p.t = [0, 8, 12][i];
            })}
            <h4>{L("Topic", "अध्याय", "Topic")}</h4>
            <div className="row">
              {topics.map(
                (t, i) =>
                  subject(i) === subjects[p.subject] && (
                    <button
                      className={p.t === i ? "active" : ""}
                      key={t}
                      onClick={() => {
                        p.t = i;
                        render();
                      }}
                    >
                      {t}
                    </button>
                  ),
              )}
            </div>
          </>
        )}
        <h4>{mode === 3 ? "Mixed difficulty" : "Starting difficulty"}</h4>
        {mode !== 3 && chips(levels, p.d, (i) => (p.d = i))}
        <button
          className="wide primary"
          onClick={() => {
            save();
            start();
          }}
        >
          {L("Start session", "शुरू करें", "Shuru karo")} <ArrowRight />
        </button>
        {live() && mode === 0 && (
          <button className="wide" onClick={generate}>
            Generate a variation with Sarvam
          </button>
        )}
      </section>
    </div>
  );
}
function home() {
  let { due, by, acc, master, xp } = stats(),
    t = by.at(-1)?.t ?? p.t;
  return (
    <>
      <small>
        Class {p.grade} / {p.goal}
      </small>
      <h2>{L("Ready to teach Guru?", "गुरु को सिखाएँ?", "Guru ko sikhaoge?")}</h2>
      <div className="grid">
        <section>
          <small>
            <Target /> {history().length ? "Recommended next" : "Start here"}
          </small>
          <h3>{topics[t]}</h3>
          <p>
            {levels[p.d]} ·{" "}
            {subjects[p.subject] === subject(t) ? p.goal : subject(t)}
          </p>
          <button
            className="primary"
            onClick={() => {
              p.t = t;
              start(p.goal === "Communication" ? 2 : 0);
            }}
          >
            Continue learning <ArrowRight />
          </button>
        </section>
        <section>
          <small>
            <Zap /> Daily challenge
          </small>
          <h3>{L("Five quick calls", "पाँच सवाल", "Paanch sawaal")}</h3>
          <p>Mix new concepts with recent misses.</p>
          <button onClick={daily}>
            Play today’s five <Play />
          </button>
        </section>
      </div>
      <div className="metrics">
        <div>
          <b>{xp}</b>XP
        </div>
        <div>
          <b>{history().length ? acc + "%" : "—"}</b>Accuracy
        </div>
        <div>
          <b>{master}</b>Mastered
        </div>
        <button onClick={() => go("Notebook")}>
          {due.length} due <ChevronRight />
        </button>
      </div>
      {g && g.results.length < g.total && (
        <button
          onClick={() =>
            go(
              g.results.length && g.results.at(-1).q === g.base
                ? "result"
                : "game",
            )
          }
        >
          Resume {g.kind}
        </button>
      )}
      <h3>{L("Game modes", "खेल चुनें", "Game chuno")}</h3>
      <div className="grid">
        {modes.map((s, i) => {
          let Icon = icons[i];
          return (
            <button
              className="tile"
              key={i}
              onClick={() => {
                mode = i;
                go("Practice");
              }}
            >
              <Icon />
              <div>
                <h3>{modeLabel(i)}</h3>
                <label>{descs[i]}</label>
              </div>
              <ChevronRight />
            </button>
          );
        })}
      </div>
      {history()
        .slice(-3)
        .reverse()
        .map((x) => (
          <article key={x.time}>
            {topicOf(x.q)} • {x.score}/100 ·{" "}
            {new Date(x.time).toLocaleDateString()}
          </article>
        ))}
    </>
  );
}
function notebook() {
  let mem = screenName === "Memory",
    list = mem
      ? history()
          .filter((x) => x.ok && !x.correct && x.m !== 3)
          .reverse()
      : stats().queue;
  return (
    <>
      <h2>{mem ? "Things You Taught Guru" : "Mistake notebook"}</h2>
      <p>
        {mem
          ? "Guru remembers corrections in your guest profile. The model is not retrained."
          : "Review after 1, 3, 7 and 14 days. High-confidence slips appear first."}
      </p>
      {!list.length && (
        <section>
          No entries yet.{" "}
          <button onClick={() => go("Home")}>Practise now</button>
        </section>
      )}
      {list.map((r) => {
        let x = r.miss || r,
          q = x.shown;
        return (
          <section key={r.time}>
            <small>
              {q.kind}{" "}
              {mem
                ? ""
                : (x.conf === 2 ? "• Priority " : "") +
                  " • " +
                  new Date(r.due).toLocaleDateString()}
            </small>
            <h3>
              {q.ask} · {x.correct ? q.right : q.wrong}
            </h3>
            <p>You · {x.response || ["Doubt", "Trust"][x.choice]}</p>
            <div className="good">{q.right}</div>
            <p>{q.why}</p>
            <button
              onClick={() =>
                start(
                  mem ? 0 : x.m === 3 ? 0 : x.m,
                  mem ? "Transfer" : "Revision",
                  [mem && !q.page ? choose(q.t, q.d, q.id) : x.q],
                )
              }
            >
              {mem && !q.page ? "Apply this lesson" : "Retry"}
            </button>
          </section>
        );
      })}
    </>
  );
}
function analytics() {
  let { by, master, acc, xp } = stats(),
    h = history(),
    a = h.filter((x) => x.m !== 3),
    wins = a.filter((x) => x.ok && !x.correct);
  return (
    <>
      <h2>Learning analytics</h2>
      {!h.length ? (
        <p>Complete a challenge to see your first report.</p>
      ) : (
        <section>
          <h3>
            Level {1 + Math.floor(xp / 500)} · {xp} XP · {acc}% accuracy
          </h3>
          <p>
            {master} mastered (80% over at least two attempts) · {wins.length}{" "}
            corrections ·{" "}
            {a.length
              ? mean(a.map((x) => (100 * (x.parts[1] + x.parts[3])) / 45)) + "%"
              : "—"}{" "}
            explanation quality
          </p>
          <h4>Recent scores • last 20</h4>
          <div className="bars">
            {h.slice(-20).map((x) => (
              <span
                key={x.time}
                title={x.score + "%"}
                style={{ height: 2 + x.score + "%" }}
              />
            ))}
          </div>
          <p>
            Strongest · {by[0].name} / Review · {by.at(-1).name}
          </p>
          {by.map((x) => (
            <article key={x.t}>
              {x.name} · {x.rate}% ({x.n} attempts)
              <progress value={x.rate} max="100" />
            </article>
          ))}
          <h4>Achievements</h4>
          {[
            "First Correction",
            "Critical Thinker",
            "Algebra Expert",
            "Misconception Hunter",
            "Perfect Explanation",
            "Guru’s Teacher",
          ].map(
            (v, i) =>
              [
                wins.length >= 1,
                h.filter((x) => x.ok && x.correct).length >= 3,
                by.some(
                  (x) => [0, 2, 3].includes(x.t) && x.n >= 3 && x.rate >= 90,
                ),
                new Set(wins.map((x) => x.q.kind)).size >= 4,
                a.some((x) => x.score === 100),
                wins.length >= 10,
              ][i] && <aside key={i}>{v}</aside>,
          )}
        </section>
      )}
    </>
  );
}

function notes() {
  const page = p.notes[pageIndex];
  return (
    <div className="narrow">
      <h2>Study materials</h2>
      <section>
        <p>
          Upload a short PDF, PNG or JPG • {hosted ? 4 : 5} MB maximum. Sarvam
          reads the file. Review extracted text before generating a challenge.
          Only the first 20 pages are shown.
        </p>
        {live() ? (
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => {
              let file = e.target.files[0];
              if (!file) return;
              wait("Document AI • Reading pages…", async () => {
                if (file.size > (hosted ? 4194304 : 5242880))
                  throw Error(
                    hosted
                      ? "Choose a file under 4 MB."
                      : "Choose a file under 5 MB.",
                  );
                const f = new FormData();
                f.append("file", file);
                const pages = await api("pages", f);
                if (!pages.length) throw Error("No readable pages.");
                pageIndex = 0;
                p.notes = pages.map((r) => ({
                  ...r,
                  name: file.name + " • p. " + r.number,
                }));
                save();
              });
            }}
          />
        ) : (
          <p>Enable Sarvam in settings to upload.</p>
        )}
        {page && (
          <>
            <h4>Material</h4>
            {select(
              pageIndex,
              p.notes.map((r) => r.name),
              (i) => (pageIndex = i),
            )}
            <aside>
              OCR may be uncertain. Check formulas, names and numbers against
              the original.
            </aside>
            <textarea
              aria-label="Extracted text"
              value={page.text}
              onChange={(e) => {
                page.text = e.target.value;
                page.topics = [];
                render();
              }}
              onBlur={save}
            />
            <div className="row">
              <button
                disabled={!live() || !page.text.trim()}
                onClick={() =>
                  wait("Finding topics…", async () => {
                    page.topics = (await ai("topics", page.text)).text.split(
                      "|",
                    );
                    save();
                  })
                }
              >
                Extract topics
              </button>
              <button
                onClick={() => {
                  p.notes = [];
                  pageIndex = 0;
                  save();
                  render();
                }}
              >
                Delete material
              </button>
            </div>
            {page.topics?.length > 0 && (
              <>
                <h4>Select a topic to generate a question</h4>
                {page.topics.map((s) => (
                  <button
                    key={s}
                    disabled={!live()}
                    onClick={() =>
                      wait("Creating question…", async () => {
                        let q = await ai("question", {
                          topic: s,
                          source: page.text,
                          level: levels[p.d],
                          grade: p.grade,
                          goal: p.goal,
                        });
                        start(0, "My notes", [
                          {
                            ...q,
                            custom: s,
                            t: -1,
                            d: p.d,
                            id: Date.now(),
                            page: page.name,
                          },
                        ]);
                      })
                    }
                  >
                    {s}
                  </button>
                ))}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
const nav: any = {
  Home: House,
  Notebook: NotebookPen,
  Memory: Brain,
  Notes: Upload,
  Progress: ChartNoAxesColumn,
};
function render() {
  const land = screenName === "landing",
    content = {
      landing,
      Home: home,
      Welcome: profile,
      Settings: profile,
      Practice: picker,
      game,
      result,
      report,
      Notebook: notebook,
      Memory: notebook,
      Progress: analytics,
      Notes: notes,
    }[screenName];
  document.documentElement.className =
    (p.light ? "light " : "") + (p.motion ? "still" : "");
  document.documentElement.lang = p.lang === 1 ? "hi" : "en";
  root.render(
    <>
      <header inert={!!busy}>
        <nav>
          <button className="logo" onClick={() => go("landing")}>
            <span>
              <i />
              <i />
            </span>
            Glitch Guru
          </button>
          {!land && (
            <div className={"navlinks " + (menu ? "open" : "")}>
              {Object.entries(nav).map(([s, I]: any) => (
                <button
                  className={s === screenName ? "selected" : ""}
                  key={s}
                  onClick={() => go(s)}
                >
                  <I />
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="row tools">
            {land ? (
              <>
                <Languages />
                {select(p.lang, langs, (i) => (p.lang = i))}
              </>
            ) : (
              <>
                <button
                  aria-label="Mute"
                  onClick={() => {
                    stop();
                    p.mute = !p.mute;
                    save();
                    render();
                  }}
                >
                  {p.mute ? <VolumeX /> : <Volume2 />}
                </button>
                <button aria-label="Settings" onClick={() => go("Settings")}>
                  <Settings />
                </button>
                <button
                  className="mobile"
                  aria-label="Menu"
                  onClick={() => {
                    menu = !menu;
                    render();
                  }}
                >
                  <Menu />
                </button>
              </>
            )}
            {land && (
              <>
                <button
                  aria-label="Switch theme"
                  onClick={() => {
                    p.light = !p.light;
                    save();
                    render();
                  }}
                >
                  {p.light ? <Moon /> : <Sun />}
                </button>
                <button className="guest" onClick={() => go("Home")}>
                  Dashboard <ArrowRight />
                </button>
              </>
            )}
          </div>
        </nav>
      </header>
      <main>
        <fieldset disabled={!!busy}>{content()}</fieldset>
        {!land && (
          <footer>
            {live() ? "Sarvam AI enabled" : "Offline practice"} • Guest
          </footer>
        )}
      </main>
      {busy && (
        <div className="toast" role="status">
          {busy}
        </div>
      )}
      {error && !busy && (
        <button
          className="toast warning"
          role="alert"
          onClick={() => {
            error = "";
            save();
            render();
          }}
        >
          {error} <X />
        </button>
      )}
    </>,
  );
}
api("state")
  .then((r) => {
    hosted = !!r.hosted;
    locked = !!r.locked;
    if (hosted) {
      try {
        Object.assign(
          p,
          JSON.parse(localStorage.getItem("guru-profile-v1") || "{}"),
        );
      } catch {}
    } else Object.assign(p, r.data);
    configured = r.configured;
    render();
  })
  .catch(() => {
    error = "Local server unreachable. Changes may not persist.";
    render();
  });
