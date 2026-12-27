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
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/jetbrains-mono/500.css";
import "./style.css";
import { Tark } from "./Tark";
import { TarkLogo } from "./TarkLogo";
import { SarvamLogo } from "./SarvamLogo";
import { bank, subjects, subject, topics, levels, learnerLevels } from "./bank";
import { Q, api, broken, mean, modes, getByok, setByok } from "./engine";

const root = createRoot(document.getElementById("root")!),
  langs = ["English", "हिन्दी", "Hinglish"],
  icons = [ScanSearch, Layers, GraduationCap, ShieldQuestion],
  descs = [
    "Find the flaw in Tark’s ML claim.",
    "Debug the first broken pipeline step.",
    "Explain an ML concept to Tark.",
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
    grade: 0,
    goal: "Core intuition",
    speed: 1,
    light: false,
    themeV: 4,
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
  landingTab = 0,
  landingMode = 0,
  homeTab: "focus" | "topics" = "focus",
  mode = 0,
  pageIndex = 0,
  serial = 0;
const modeLabel = (i) =>
  [
    L("Catch the Glitch", "गलती पकड़ो", "Glitch pakdo"),
    L("Broken Solution", "गलत चरण", "Step sudharo"),
    L("Teach the AI", "तर्क को सिखाओ", "Tark ko sikhao"),
    L("Trust or Doubt", "भरोसा या शक", "Bharosa ya shak"),
  ][i];
const topicOf = (q) => q.custom || topics[q.t];
const L = (en: string, hi: string, mix = en) => [en, hi, mix][p.lang],
  live = () => configured || !!getByok(),
  day = 86400000,
  history = (): any[] => p.h;
const ai = (action, data, lang = langs[p.lang]) =>
  api("ai", { action, lang, data: JSON.stringify(data) });
let writes = Promise.resolve();
let hosted = false,
  dailyLimit = 0,
  dailyRemaining = 0,
  userEmail = "",
  authConfigured = false,
  authMode: "signin" | "register" | "verify" = "signin",
  authEmail = "",
  authPassword = "",
  authConfirm = "",
  authShowPw = false,
  authOtp = ["", "", "", "", "", ""],
  authBusy = false,
  authSuccess = false,
  authShake = false,
  authError = "",
  authInfo = "",
  authCooldown = 0,
  authTimer: any = null,
  showSignOut = false,
  byokDraft = "";
const profileKey = (email = userEmail) =>
  email ? "tark-profile-v1:" + email : "tark-profile-v1";
const blankProfile = () => ({
  lang: 0,
  h: [],
  notes: [],
  translations: {},
  subject: 0,
  t: 0,
  d: 0,
  grade: 0,
  goal: "Core intuition",
  speed: 1,
  light: false,
  themeV: 4,
});
function stopAuthTimer() {
  if (authTimer) {
    clearInterval(authTimer);
    authTimer = null;
  }
}
function startResendCooldown(sec = 60) {
  stopAuthTimer();
  authCooldown = sec;
  authTimer = setInterval(() => {
    authCooldown = Math.max(0, authCooldown - 1);
    if (!authCooldown) stopAuthTimer();
    if (screenName === "Auth" && authMode === "verify") render();
  }, 1000);
}
function pwStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw) || pw.length >= 12) score++;
  return {
    score,
    label: ["Too weak", "Weak", "Fair", "Good", "Strong"][score],
  };
}
async function authCall(action: string, payload?: any) {
  const r = await fetch(
    "/api/auth/" + action,
    payload !== undefined
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Tark": "1" },
          body: JSON.stringify(payload),
        }
      : { method: "GET" },
  );
  let data: any = {};
  try {
    data = await r.json();
  } catch {}
  return { ok: r.ok, status: r.status, data };
}
function finishSignedIn(email: string, isNew = false) {
  userEmail = email.toLowerCase();
  stopAuthTimer();
  authPassword = "";
  authConfirm = "";
  authOtp = ["", "", "", "", "", ""];
  authError = "";
  authInfo = "";
  try {
    const savedRaw = localStorage.getItem(profileKey(userEmail));
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      p = {
        ...blankProfile(),
        ...saved,
        light: saved.themeV === 4 ? !!saved.light : false,
        themeV: 4,
      };
      go("Home");
      return;
    }
  } catch {}
  p = blankProfile();
  save();
  go(isNew ? "Welcome" : "Home");
}
function triggerOtpShake(msg: string) {
  authError = msg;
  authShake = true;
  render();
  setTimeout(() => {
    authShake = false;
    authOtp = ["", "", "", "", "", ""];
    render();
    (document.getElementById("otp-0") as HTMLInputElement | null)?.focus();
  }, 460);
}
async function handleAuthSubmit() {
  if (authBusy || authSuccess) return;
  authError = "";
  authInfo = "";
  const email = authEmail.trim().toLowerCase();
  if (authMode !== "verify") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      authError = "Enter a valid email address.";
      render();
      return;
    }
    if (authMode === "register") {
      if (authPassword.length < 8 || !/[a-zA-Z]/.test(authPassword) || !/\d/.test(authPassword)) {
        authError = "Use 8+ characters with at least one letter and one number.";
        render();
        return;
      }
      if (authPassword !== authConfirm) {
        authError = "Passwords do not match.";
        render();
        return;
      }
    } else if (!authPassword) {
      authError = "Enter your password.";
      render();
      return;
    }
  }
  const code = authOtp.join("");
  if (authMode === "verify" && !/^\d{6}$/.test(code)) {
    triggerOtpShake("Enter all 6 digits.");
    return;
  }
  authBusy = true;
  render();
  try {
    if (authMode === "signin") {
      const res = await authCall("login", { email, password: authPassword });
      authBusy = false;
      if (!res.ok) {
        if (res.data?.code === "unverified") {
          authMode = "verify";
          authOtp = ["", "", "", "", "", ""];
          authInfo = "Enter the 6-digit verification code sent to your email.";
          startResendCooldown(30);
          render();
          setTimeout(() => document.getElementById("otp-0")?.focus(), 80);
          return;
        }
        authError = res.data?.error || "Could not sign in.";
        render();
        return;
      }
      authSuccess = true;
      render();
      setTimeout(() => {
        authSuccess = false;
        finishSignedIn(res.data?.user?.email || email, false);
      }, 650);
      return;
    }
    if (authMode === "register") {
      const res = await authCall("signup", { email, password: authPassword });
      authBusy = false;
      if (!res.ok) {
        authError = res.data?.error || "Could not create account.";
        render();
        return;
      }
      if (res.data?.needsVerification) {
        authMode = "verify";
        authOtp = ["", "", "", "", "", ""];
        authInfo = `Sent a 6-digit code to ${email}.`;
        startResendCooldown(60);
        render();
        setTimeout(() => document.getElementById("otp-0")?.focus(), 80);
        return;
      }
      authSuccess = true;
      render();
      setTimeout(() => {
        authSuccess = false;
        finishSignedIn(res.data?.user?.email || email, true);
      }, 650);
      return;
    }
    // verify 6-digit OTP
    const res = await authCall("verify", { email, code });
    authBusy = false;
    if (!res.ok) {
      triggerOtpShake(res.data?.error || "Invalid or expired code.");
      return;
    }
    authSuccess = true;
    stopAuthTimer();
    render();
    setTimeout(() => {
      authSuccess = false;
      finishSignedIn(res.data?.user?.email || email, true);
    }, 850);
  } catch {
    authBusy = false;
    authError = "Network error. Please try again.";
    render();
  }
}
async function handleResendCode() {
  if (authCooldown > 0 || authBusy) return;
  authError = "";
  authBusy = true;
  render();
  const res = await authCall("resend", { email: authEmail.trim().toLowerCase() });
  authBusy = false;
  if (!res.ok) {
    authError = res.data?.error || "Could not resend code.";
    render();
    return;
  }
  authInfo = "A new 6-digit code has been sent.";
  startResendCooldown(60);
  render();
}
function save() {
  if (hosted) {
    try {
      localStorage.setItem(profileKey(), JSON.stringify(p));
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
function resetAuthState(nextMode: "signin" | "register" = "signin") {
  stopAuthTimer();
  authMode = nextMode;
  authEmail = "";
  authPassword = "";
  authConfirm = "";
  authShowPw = false;
  authOtp = ["", "", "", "", "", ""];
  authBusy = false;
  authSuccess = false;
  authShake = false;
  authError = "";
  authInfo = "";
  authCooldown = 0;
}
function openAuth(nextMode: "signin" | "register" = "signin") {
  resetAuthState(nextMode);
  go("Auth");
}
async function signOut() {
  showSignOut = false;
  resetAuthState("signin");
  await authCall("logout", {}).catch(() => {});
  userEmail = "";
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey("")) || "{}");
    p = {
      ...blankProfile(),
      ...saved,
      light: saved.themeV === 2 ? !!saved.light : false,
      themeV: 2,
    };
  } catch {
    p = blankProfile();
  }
  go("landing");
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
  showSignOut = false;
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
        "Hi, I am Tark. My fraud detector gets ninety nine percent accuracy when only one percent of transactions are fraud. Seems ready to ship. What do you think?",
        "नमस्ते, मैं तर्क हूँ। मेरे फ्रॉड मॉडल की एक्यूरेसी निन्यानवे प्रतिशत है जब सिर्फ एक प्रतिशत लेनदेन फ्रॉड हैं। क्या इसे लॉन्च कर दें?",
        "Hi, main Tark hoon. Mera fraud model 99% accuracy de raha hai jab sirf 1% transactions fraud hain. Launch kar dein?",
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
        "Tark is thinking…",
        async () => (g.follow = (await ai("follow", { q, input })).text),
      );
    else render();
    return;
  }
  if (m === 3) {
    finish(false, false, false, "Confidence check");
    return;
  }
  const reviewFallback = () => {
    g.review = true;
    g.checks = [false, false, false];
    render();
  };
  if (!live()) {
    error = "Sarvam AI is unavailable right now. Please try again later.";
    render();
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
        reviewFallback();
        error = "Tark is unsure. Compare with the reference.";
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
      reviewFallback();
      error = e.message + " Compare with the reference below.";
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
const landingSamples = [
  {
    label: "Eval Trap",
    file: "metrics.py",
    badLine: 3,
    goodLine: 4,
    lines: [
      { n: 1, t: "code", c: "y_true = test_labels  # 1% fraud" },
      { n: 2, t: "code", c: "acc = accuracy_score(y_true, y_pred)  # 0.99" },
      { n: 3, t: "bad", c: 'return "ship"  # 0.99 >= 0.95' },
      { n: 4, t: "good", c: "return check_recall_and_pr_auc(y_true, y_prob)" },
    ],
    verdict: "Baseline always predicting legit scores 99% accuracy and 0% recall.",
    score: [30, 35, 25, 10],
    mode: 0,
    topic: 1,
  },
  {
    label: "Causal Mask",
    file: "attention.py",
    badLine: 3,
    goodLine: 4,
    lines: [
      { n: 1, t: "code", c: "scores = (Q @ K.T) / math.sqrt(d_k)" },
      { n: 2, t: "code", c: "future = torch.triu(ones, diagonal=1).bool()" },
      { n: 3, t: "bad", c: "weights = softmax(scores).masked_fill(future, 0)" },
      { n: 4, t: "good", c: "weights = softmax(scores.masked_fill(future, -inf))" },
    ],
    verdict: "Masking after softmax leaves rows summing below 1. Mask logits to −∞ first.",
    score: [30, 35, 25, 10],
    mode: 1,
    topic: 8,
  },
  {
    label: "PyTorch Loop",
    file: "train.py",
    badLine: 2,
    goodLine: 1,
    lines: [
      { n: 1, t: "good", c: "optimizer.zero_grad(set_to_none=True)" },
      { n: 2, t: "bad", c: "# missing zero_grad — .grad keeps accumulating" },
      { n: 3, t: "code", c: "loss = F.cross_entropy(model(x), y)" },
      { n: 4, t: "code", c: "loss.backward(); optimizer.step()" },
    ],
    verdict: "PyTorch sums gradients into .grad by default. Clear before each step.",
    score: [30, 35, 25, 10],
    mode: 1,
    topic: 6,
  },
  {
    label: "LoRA Delta",
    file: "adapter.py",
    badLine: 3,
    goodLine: 4,
    lines: [
      { n: 1, t: "code", c: "W.requires_grad_(False)  # frozen base" },
      { n: 2, t: "code", c: "delta = B @ A  # low-rank r" },
      { n: 3, t: "bad", c: "merged = W + delta  # dropped alpha/r scale" },
      { n: 4, t: "good", c: "merged = W + (alpha / r) * delta" },
    ],
    verdict: "Changing rank r without α/r rescaling shifts update magnitude unpredictably.",
    score: [30, 35, 25, 10],
    mode: 0,
    topic: 12,
  },
];

const modePreviews = [
  {
    name: "Catch the Glitch",
    summary: "Tark mixes sharp facts with subtle hallucinations. Call trust or doubt, then prove your reasoning in English, Hindi, or Hinglish.",
    bars: [
      { label: "Detection", val: 30, max: 30 },
      { label: "Reasoning", val: 35, max: 35 },
      { label: "Answer", val: 25, max: 25 },
      { label: "Clarity", val: 10, max: 10 },
    ],
  },
  {
    name: "Broken Solution",
    summary: "Step through real PyTorch loops, causal attention blocks, DPO setups, and data pipelines. Pinpoint the earliest line that breaks.",
    steps: [
      { code: "01", text: "Load raw CSV (10k rows)", bad: false },
      { code: "02", text: "Fit StandardScaler on all 10k rows", bad: true },
      { code: "03", text: "Split 80% train / 20% test", bad: false },
    ],
  },
  {
    name: "Teach the AI",
    summary: "Explain an ML concept in your own words, answer a targeted Socratic follow-up from Sarvam-105B, and save the lesson to Tark’s memory.",
    turns: [
      { role: "You", text: "GRPO drops the critic network by normalizing rewards inside a group of rollouts." },
      { role: "Tark", text: "What breaks if every rollout in a group scores identically?" },
    ],
  },
  {
    name: "Trust or Doubt",
    summary: "Five rapid-fire claims with confidence tagging. Surface where you are overconfident on subtle failure modes.",
    calib: [
      { label: "Unsure", pct: 48 },
      { label: "Fairly sure", pct: 74 },
      { label: "Very sure", pct: 92 },
    ],
  },
];

function greetingName() {
  if (!userEmail) return "builder";
  const raw = userEmail.split("@")[0].replace(/[^a-zA-Z0-9]+/g, " ").trim().split(" ")[0] || "builder";
  return raw[0].toUpperCase() + raw.slice(1, 16);
}
function greetingTime() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning," : h < 17 ? "Good afternoon," : "Good evening,";
}
function clockSnapshot() {
  const d = new Date();
  const h24 = d.getHours();
  const h12 = h24 % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  const dateStr = d
    .toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    .toUpperCase()
    .replace(",", " ·");
  return { time: `${h12}:${m}`, ampm: h24 < 12 ? "AM" : "PM", dateStr };
}
function streakAndWeek() {
  const h = history();
  const daysSet = new Set(h.map((x) => new Date(x.time).toDateString()));
  let streak = 0;
  const cur = new Date();
  for (let i = 0; i < 365; i++) {
    if (daysSet.has(cur.toDateString())) {
      streak++;
      cur.setDate(cur.getDate() - 1);
    } else if (i === 0) {
      cur.setDate(cur.getDate() - 1);
    } else break;
  }
  const labels = ["M", "T", "W", "T", "F", "S", "S"];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const now = new Date();
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  for (const x of h) {
    const t = new Date(x.time);
    const diff = Math.floor((t.getTime() - monday.getTime()) / day);
    if (diff >= 0 && diff < 7) counts[diff]++;
  }
  const todayIdx = (now.getDay() + 6) % 7;
  const max = Math.max(1, ...counts);
  return { streak, todayCount: counts[todayIdx], todayIdx, labels, counts, max };
}
setInterval(() => {
  if (screenName === "Home" && !busy) {
    const clk = document.querySelector(".focus-clock-num");
    if (clk) {
      const snap = clockSnapshot();
      clk.textContent = snap.time;
      const ap = document.querySelector(".focus-clock-ampm");
      if (ap) ap.textContent = snap.ampm;
    }
  }
}, 20000);

function landing() {
  const sample = landingSamples[landingTab];
  const activeMode = modePreviews[landingMode];
  const tracks = [
    { name: "Foundations", range: [0, 8] },
    { name: "LLMs & Transformers", range: [8, 12] },
    { name: "Modern Frontier", range: [12, 16] },
  ];
  return (
    <div className="landing">
      <section className="hero-stage" aria-label="Introduction">
        <div className="hero-copy">
          <div className="hero-buddy-wrap">
            <img
              src="/tark-buddy.png"
              className="buddy-hero"
              alt="Tark ML lab buddy"
            />
          </div>
          <h1>
            {L("Think smarter", "AI से बेहतर", "AI se smarter")}
            <br />
            <span className="hero-accent">
              {L("than AI.", "सोचो।", "socho.")}
            </span>
          </h1>
          <p className="hero-lead">
            {L(
              "Catch flawed ML claims, debug real PyTorch & LLM pipelines, and prove why.",
              "गलत ML दावे पकड़ें, असली पाइपलाइन डिबग करें और कारण साबित करें।",
              "Galat ML claims pakdo, real pipelines debug karo aur reason prove karo.",
            )}
          </p>
          <div className="landing-actions">
            <button
              className="cta-pill"
              onClick={() =>
                userEmail ? go(p.setup ? "Home" : "Welcome") : openAuth("signin")
              }
            >
              <span className="cta-disc">
                <ArrowRight />
              </span>
              {L("Start learning", "सीखना शुरू करें", "Shuru karo")}
            </button>
            <button
              className="cta-ghost"
              onClick={() => start(0, "Demo", bank.slice(0, 2))}
            >
              <Play />
              {L("60s demo", "60s डेमो", "60s demo")}
            </button>
          </div>
        </div>

        <div className="workbench" aria-label="Interactive ML bug preview">
          <div className="wb-bar">
            <div className="wb-tabs" role="tablist" aria-label="Code examples">
              {landingSamples.map((s, i) => (
                <button
                  key={s.label}
                  role="tab"
                  aria-selected={landingTab === i}
                  className={"wb-tab " + (landingTab === i ? "is-active" : "")}
                  onClick={() => {
                    landingTab = i;
                    render();
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span className="wb-file">{sample.file}</span>
          </div>

          <div className="wb-code" key={sample.file}>
            {sample.lines.map((line) => (
              <div className={"wb-line is-" + line.t} key={line.n}>
                <span className="wb-ln">{line.n}</span>
                <span className="wb-sig">
                  {line.t === "bad" ? "−" : line.t === "good" ? "+" : " "}
                </span>
                <code>{line.c}</code>
              </div>
            ))}
          </div>

          <div className="wb-verdict">
            <p>{sample.verdict}</p>
            <div className="wb-foot">
              <div className="wb-score">
                <span>Detection {sample.score[0]}</span>
                <span>Reasoning {sample.score[1]}</span>
                <span>Answer {sample.score[2]}</span>
                <span>Clarity {sample.score[3]}</span>
              </div>
              <button
                className="ghost-link"
                onClick={() => {
                  p.t = sample.topic;
                  start(sample.mode);
                }}
              >
                Open <ArrowRight />
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="proof-strip" aria-label="Platform overview">
        <div>
          <b>64</b>
          <span>Authored ML challenges</span>
        </div>
        <div>
          <b>16</b>
          <span>Core to frontier topics</span>
        </div>
        <div>
          <b>4</b>
          <span>Sarvam AI engines</span>
        </div>
        <div>
          <b>3</b>
          <span>EN · हिन्दी · Hinglish</span>
        </div>
      </div>

      <section className="bento" aria-label="How Tark works">
        <div className="bento-main">
          <div className="bento-head">
            <h3>Four ways to sharpen judgement</h3>
            <div className="bento-tabs" role="tablist" aria-label="Game modes">
              {modePreviews.map((mp, i) => (
                <button
                  key={mp.name}
                  role="tab"
                  aria-selected={landingMode === i}
                  className={
                    "bento-tab " + (landingMode === i ? "is-active" : "")
                  }
                  onClick={() => {
                    landingMode = i;
                    render();
                  }}
                >
                  {mp.name}
                </button>
              ))}
            </div>
          </div>

          <p className="bento-desc">{activeMode.summary}</p>

          <div className="bento-viz" key={activeMode.name}>
            {activeMode.bars && (
              <div className="viz-bars">
                {activeMode.bars.map((b) => (
                  <div className="viz-bar-row" key={b.label}>
                    <span>{b.label}</span>
                    <div className="viz-track">
                      <i style={{ width: (b.val / b.max) * 100 + "%" }} />
                    </div>
                    <b>{b.val}</b>
                  </div>
                ))}
              </div>
            )}
            {activeMode.steps && (
              <div className="viz-steps">
                {activeMode.steps.map((st) => (
                  <div
                    className={"viz-step " + (st.bad ? "is-bad" : "")}
                    key={st.code}
                  >
                    <code>{st.code}</code>
                    <span>{st.text}</span>
                    {st.bad && <em>bug</em>}
                  </div>
                ))}
              </div>
            )}
            {activeMode.turns && (
              <div className="viz-turns">
                {activeMode.turns.map((turn) => (
                  <div
                    className={
                      "viz-turn " + (turn.role === "Tark" ? "is-ai" : "")
                    }
                    key={turn.role}
                  >
                    <strong>{turn.role}</strong>
                    <p>{turn.text}</p>
                  </div>
                ))}
              </div>
            )}
            {activeMode.calib && (
              <div className="viz-calib">
                {activeMode.calib.map((c) => (
                  <div className="viz-calib-col" key={c.label}>
                    <div className="viz-calib-meter">
                      <i style={{ height: c.pct + "%" }} />
                    </div>
                    <b>{c.pct}%</b>
                    <span>{c.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bento-stack">
          <div className="bento-card is-teal">
            <h3>Spaced review built in</h3>
            <p>
              High-confidence slips resurface first on a 1, 3, 7, and 14-day
              schedule. Past corrections become Tark’s memory on transfer tasks.
            </p>
            <div className="retention-bars" aria-hidden="true">
              <div style={{ height: "34%" }}>
                <span>1d</span>
              </div>
              <div style={{ height: "54%" }}>
                <span>3d</span>
              </div>
              <div style={{ height: "76%" }}>
                <span>7d</span>
              </div>
              <div style={{ height: "100%" }}>
                <span>14d</span>
              </div>
            </div>
          </div>

          <div className="bento-card">
            <h3>Four Sarvam AI models</h3>
            <div className="engine-grid">
              <div>
                <strong>Sarvam-105B</strong>
                <span>Grading, hints & Socratic probes</span>
              </div>
              <div>
                <strong>Saaras v4</strong>
                <span>Codemix voice transcription</span>
              </div>
              <div>
                <strong>Bulbul v4</strong>
                <span>Spoken feedback & prompts</span>
              </div>
              <div>
                <strong>Document AI</strong>
                <span>PDF & notes to challenges</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="curriculum-band" aria-label="Curriculum">
        <div className="curriculum-band-head">
          <h3>From leakage to frontier LLMs</h3>
          <button className="ghost-link" onClick={() => go("Home")}>
            Open dashboard <ArrowRight />
          </button>
        </div>
        <div className="track-rows">
          {tracks.map((tr, ti) => (
            <div className="track-row" key={tr.name}>
              <div className="track-row-title">
                <strong>{tr.name}</strong>
                <span>{tr.range[1] - tr.range[0]} topics</span>
              </div>
              <div className="track-row-chips">
                {topics.slice(tr.range[0], tr.range[1]).map((name, offset) => {
                  const idx = tr.range[0] + offset;
                  return (
                    <button
                      key={name}
                      className="topic-chip"
                      onClick={() => {
                        p.subject = ti;
                        p.t = idx;
                        save();
                        start(0);
                      }}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="final-cta" aria-label="Get started">
        <h2>
          {L(
            "Challenge your intuition.",
            "अपनी समझ को परखें।",
            "Apni intuition test karo.",
          )}
        </h2>
        <div className="landing-actions">
          <button
            className="primary"
            onClick={() =>
              userEmail ? go(p.setup ? "Home" : "Welcome") : openAuth("signin")
            }
          >
            {L("Start learning", "सीखना शुरू करें", "Shuru karo")} <ArrowRight />
          </button>
          <button onClick={() => start(0, "Demo", bank.slice(0, 2))}>
            {L("Try 60-second demo", "60-सेकंड डेमो", "60-sec demo")}
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <span>Powered by</span>
        <SarvamLogo />
      </footer>
    </div>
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
                "I used that baseline check on a 98/2 churn dataset and checked recall instead of accuracy. Now check my next claim.",
                "मैंने 98/2 डेटा पर एक्यूरेसी की जगह रिकॉल जाँचा। अब अगला दावा देखें।",
                "Maine 98/2 dataset par accuracy ki jagah recall check kiya. Ab agla claim dekho.",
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
          <Tark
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
              <label>Voice input is currently unavailable.</label>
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
                ? "Ask Tark"
                : L("Submit answer", "जवाब भेजें", "Submit karo")}
              <ArrowRight />
            </button>
          </>
        )}
      </section>
    </div>
  );
}
function demoExample(q, style) {
  if (![0, 1].includes(q.id) || q.localized) return "";
  const hi =
    "जब असली केस कम हों, तो एक्यूरेसी धोखा देती है।\n" +
    "हर बार 'सुरक्षित' कहने पर भी स्कोर 96–99% आ सकता है।\n" +
    "इसलिए हमेशा रिकॉल और छूटे हुए केस पहले जाँचें।";
  if (style === "Hindi") return hi;
  if (p.lang === 1 && style === "Memory trick") return hi;
  if (p.lang === 2 && style === "Memory trick")
    return "Rare events mein accuracy jhooth bolti hai.\nPehle recall aur false negatives check karo, phir headline score.";
  if (p.lang) return "";
  return (
    {
      "Memory trick":
        "High accuracy hides rare failures.\nAlways ask: what score would a dumb constant guesser get?",
      Simpler:
        "If only 1 in 100 emails is spam, a filter that never flags spam is still 99% accurate — and completely useless.",
      "Real-life example":
        "A smoke alarm that is permanently unplugged is right 99.9% of days because there is rarely a fire — yet fails the one day it matters.",
      "Visual diagram":
        "99 legit + 1 fraud\nPredict 'legit' for all → 99% acc\nFraud caught → 0/1 (0% recall)",
      "Step by step":
        "1. Check the class split.\n2. Compute the dumb always-majority baseline.\n3. Read recall and PR-AUC before trusting accuracy.",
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
            ? "Good call! Always verify the metric against the data distribution."
            : "Nice catch! Accuracy hides missed rare cases.",
          "बढ़िया पकड़ा! दुर्लभ मामलों में एक्यूरेसी छूटे हुए केस छिपा देती है।",
          "Sahi pakda! Rare cases mein accuracy misses ko chhupa deti hai.",
        )
      : L(
          "Ask what score a dummy model that always predicts the majority class would get.",
          "सोचें कि हमेशा बड़ा वर्ग चुनने वाला साधारण मॉडल कितना स्कोर पाता।",
          "Socho ki always-majority dumb model ka accuracy kitna hota.",
        );
  }
  if (
    !/\b(strengths?|misconceptions?|clarity|revision|feedback)\s*:/i.test(msg)
  )
    return msg;
  if (x.q.id <= 1)
    return L(
      "High accuracy hides rare failures. Check recall and PR-AUC first.",
      "ज्यादा एक्यूरेसी कम केस वाली गलतियाँ छिपाती है। पहले रिकॉल देखें।",
      "High accuracy rare failures chhupati hai. Pehle recall dekho.",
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
          <Tark mood={x.ok ? "celebrating" : "learning"} />
          <div>
            <small>
              +{x.score} XP · {q.kind}
            </small>
            <h2>
              {x.ok
                ? correct
                  ? L("Well reasoned!", "सही तर्क!", "Sahi logic!")
                  : L("You taught Tark!", "तर्क ने सीख लिया!", "Tark seekh gaya!")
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
              ? "Tark · Sarvam AI"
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
                        demoExample(q, style) ||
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
          <button onClick={() => go("Memory")}>Things You Taught Tark</button>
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
function auth() {
  const isReg = authMode === "register";
  const isVerify = authMode === "verify";
  const str = pwStrength(authPassword);
  return (
    <div className="auth-shell">
      <div className="auth-left">
        <button
          className="logo auth-logo"
          onClick={() => {
            stopAuthTimer();
            go("landing");
          }}
        >
          <TarkLogo size={32} />
          <span>Tark</span>
        </button>

        <div className="auth-desk-wrap">
          <img
            src="/tark-desk.jpg"
            className="auth-desk-art"
            alt="Late-night machine learning lab desk"
          />
          <div className="auth-desk-copy">
            <h1>
              {L(
                "Catch the flaw. Prove why.",
                "गलती पकड़ो। कारण साबित करो।",
                "Galti pakdo. Reason prove karo.",
              )}
            </h1>
            <div className="auth-stamps">
              <span className="stamp is-mint">64 ML CHECKS</span>
              <span className="stamp is-aqua">4 SARVAM MODELS</span>
              <span className="stamp is-vanilla">BYOK READY</span>
            </div>
          </div>
        </div>

        <div className="auth-left-foot">
          <span>Powered by</span>
          <SarvamLogo />
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-utils">
          <Languages />
          {select(p.lang, langs, (i) => (p.lang = i))}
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
        </div>

        <div className="auth-box" key={authMode}>
          {!isVerify ? (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Auth mode">
                <button
                  role="tab"
                  aria-selected={!isReg}
                  className={"auth-tab " + (!isReg ? "is-active" : "")}
                  onClick={() => {
                    authMode = "signin";
                    authError = "";
                    authInfo = "";
                    render();
                  }}
                >
                  Sign in
                </button>
                <button
                  role="tab"
                  aria-selected={isReg}
                  className={"auth-tab " + (isReg ? "is-active" : "")}
                  onClick={() => {
                    authMode = "register";
                    authError = "";
                    authInfo = "";
                    render();
                  }}
                >
                  Create account
                </button>
              </div>

              <h2>{isReg ? "Create your account" : "Welcome back"}</h2>
              <p className="auth-sub">
                {isReg
                  ? "We’ll send a 6-digit code to verify your email."
                  : "Sign in with your verified email and password."}
              </p>

              {!authConfigured && (
                <div className="auth-banner">
                  Accounts are finishing setup on the server. Continue as guest
                  to use Tark right now.
                </div>
              )}

              <form
                className="auth-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAuthSubmit();
                }}
              >
                <div className="field-group">
                  <label htmlFor="tark-email">Email</label>
                  <input
                    id="tark-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@domain.com"
                    value={authEmail}
                    onChange={(e) => {
                      authEmail = e.target.value;
                      authError = "";
                      render();
                    }}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="tark-password">Password</label>
                  <div className="pw-field">
                    <input
                      id="tark-password"
                      type={authShowPw ? "text" : "password"}
                      required
                      minLength={isReg ? 8 : 1}
                      maxLength={128}
                      autoComplete={
                        isReg ? "new-password" : "current-password"
                      }
                      placeholder={isReg ? "8+ chars, letter & number" : "Enter password"}
                      value={authPassword}
                      onChange={(e) => {
                        authPassword = e.target.value;
                        authError = "";
                        render();
                      }}
                    />
                    <button
                      type="button"
                      className="pw-toggle"
                      aria-label={authShowPw ? "Hide password" : "Show password"}
                      onClick={() => {
                        authShowPw = !authShowPw;
                        render();
                      }}
                    >
                      {authShowPw ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>

                {isReg && (
                  <>
                    <div className="pw-meter" aria-live="polite">
                      <div className="pw-bars">
                        {[1, 2, 3, 4].map((lvl) => (
                          <i
                            key={lvl}
                            className={
                              str.score >= lvl ? "on s" + str.score : ""
                            }
                          />
                        ))}
                      </div>
                      <span className={"s" + str.score}>
                        {authPassword ? str.label : "Strength"}
                      </span>
                    </div>

                    <div className="field-group">
                      <label htmlFor="tark-confirm">Confirm password</label>
                      <input
                        id="tark-confirm"
                        type={authShowPw ? "text" : "password"}
                        required
                        maxLength={128}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        value={authConfirm}
                        onChange={(e) => {
                          authConfirm = e.target.value;
                          authError = "";
                          render();
                        }}
                      />
                    </div>
                  </>
                )}

                {authError && (
                  <p className="auth-err" role="alert">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy || authSuccess}
                  className={
                    "primary wide auth-submit" +
                    (authSuccess ? " is-done" : "") +
                    (authBusy ? " is-loading" : "")
                  }
                >
                  {authSuccess ? (
                    <>
                      <Check /> {isReg ? "Account ready" : "Signed in"}
                    </>
                  ) : authBusy ? (
                    <>
                      <Loader2 className="spin" />{" "}
                      {isReg ? "Sending code…" : "Signing in…"}
                    </>
                  ) : (
                    <>
                      {isReg ? "Create account" : "Continue"} <ArrowRight />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <h2>Verify your email</h2>
              <p className="auth-sub">
                Enter the 6-digit code sent to{" "}
                <strong className="otp-email">{authEmail}</strong>
              </p>

              <form
                className="auth-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAuthSubmit();
                }}
              >
                <div
                  className={
                    "otp-row" +
                    (authShake ? " is-shake" : "") +
                    (authSuccess ? " is-verified" : "")
                  }
                  role="group"
                  aria-label="6-digit verification code"
                  onPaste={(e) => {
                    const text = e.clipboardData
                      .getData("text")
                      .replace(/\D/g, "")
                      .slice(0, 6);
                    if (!text) return;
                    e.preventDefault();
                    authOtp = Array.from({ length: 6 }, (_, i) => text[i] || "");
                    authError = "";
                    render();
                    const nextIdx = Math.min(5, text.length - 1);
                    document.getElementById("otp-" + nextIdx)?.focus();
                    if (text.length === 6) {
                      setTimeout(() => handleAuthSubmit(), 120);
                    }
                  }}
                >
                  {authOtp.map((digit, i) => (
                    <input
                      key={i}
                      id={"otp-" + i}
                      type="text"
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      aria-label={`Digit ${i + 1}`}
                      className={
                        "otp-box" +
                        (digit ? " is-filled" : "") +
                        (i === 3 ? " has-gap" : "")
                      }
                      style={{ animationDelay: i * 45 + "ms" }}
                      value={digit}
                      disabled={authBusy || authSuccess}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(-1);
                        authOtp[i] = val;
                        authError = "";
                        render();
                        if (val && i < 5) {
                          document.getElementById("otp-" + (i + 1))?.focus();
                        }
                        if (authOtp.every((d) => d.length === 1)) {
                          setTimeout(() => handleAuthSubmit(), 100);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !authOtp[i] && i > 0) {
                          e.preventDefault();
                          authOtp[i - 1] = "";
                          render();
                          document.getElementById("otp-" + (i - 1))?.focus();
                        } else if (e.key === "ArrowLeft" && i > 0) {
                          document.getElementById("otp-" + (i - 1))?.focus();
                        } else if (e.key === "ArrowRight" && i < 5) {
                          document.getElementById("otp-" + (i + 1))?.focus();
                        }
                      }}
                    />
                  ))}
                </div>

                {authError && (
                  <p className="auth-err" role="alert">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy || authSuccess || authOtp.some((d) => !d)}
                  className={
                    "primary wide auth-submit" +
                    (authSuccess ? " is-done" : "") +
                    (authBusy ? " is-loading" : "")
                  }
                >
                  {authSuccess ? (
                    <>
                      <Check /> Verified
                    </>
                  ) : authBusy ? (
                    <>
                      <Loader2 className="spin" /> Verifying…
                    </>
                  ) : (
                    <>
                      Verify & continue <ArrowRight />
                    </>
                  )}
                </button>
              </form>

              <div className="otp-actions">
                <button
                  className="otp-text-btn"
                  disabled={authCooldown > 0 || authBusy}
                  onClick={handleResendCode}
                >
                  {authCooldown > 0
                    ? `Resend in ${authCooldown}s`
                    : "Resend code"}
                </button>
                <button
                  className="otp-text-btn is-accent"
                  onClick={() => {
                    stopAuthTimer();
                    authMode = "register";
                    authOtp = ["", "", "", "", "", ""];
                    authError = "";
                    authInfo = "";
                    render();
                  }}
                >
                  Change email
                </button>
              </div>
            </>
          )}

          <div className="auth-divider">
            <span>or</span>
          </div>

          <button
            className="auth-guest"
            onClick={() => {
              resetAuthState("signin");
              go("Home");
            }}
          >
            {L(
              "Continue as guest",
              "गेस्ट के रूप में आगे बढ़ें",
              "Guest ban kar chalo",
            )}
          </button>

          <p className="auth-legal">
            <button
              className="auth-inline-link"
              onClick={() => {
                resetAuthState("signin");
                go("Settings");
              }}
            >
              Use your own Sarvam API key
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function profile() {
  const setup = screenName === "Welcome";
  const hasByok = !!getByok();
  return (
    <div className="narrow">
      <h2>{setup ? "Make Tark yours" : "Settings & accessibility"}</h2>
      {!setup && (
        <section>
          <h4>Profile</h4>
          <div className="between">
            <p className="profile-line">
              {userEmail ? userEmail : "Guest profile (not signed in)"}
            </p>
            {userEmail ? (
              <button
                onClick={() => {
                  showSignOut = true;
                  render();
                }}
              >
                Sign out
              </button>
            ) : (
              <button onClick={() => openAuth("signin")}>
                Sign in with email <ArrowRight />
              </button>
            )}
          </div>
        </section>
      )}
      <section>
        <h4>Sarvam API key (BYOK)</h4>
        <p>
          {hasByok
            ? "Active in this tab. Requests use your key and bypass the shared daily limit."
            : configured && hosted && dailyLimit
              ? `Using hosted Tark AI (${dailyRemaining} of ${dailyLimit} calls left today, resets 00:00 IST). Paste your own key for unlimited runs.`
              : configured
                ? "Using server SARVAM_API_KEY. Paste a key here to override for this tab."
                : "No server key configured. Paste your own Sarvam API key to enable live AI."}
        </p>
        <form
          className="byok-row"
          onSubmit={(e) => {
            e.preventDefault();
            const val = byokDraft.trim();
            if (val.length < 16 || !/^[\x21-\x7e]+$/.test(val)) {
              error = "Enter a valid Sarvam API key.";
              render();
              return;
            }
            setByok(val);
            byokDraft = "";
            error = "";
            render();
          }}
        >
          <input
            type="password"
            aria-label="Sarvam API key"
            autoComplete="off"
            placeholder={hasByok ? "Key saved in this tab" : "Paste SARVAM_API_KEY"}
            value={byokDraft}
            onChange={(e) => {
              byokDraft = e.target.value;
              render();
            }}
          />
          <button type="submit" className="primary">
            Save key
          </button>
          {hasByok && (
            <button
              type="button"
              onClick={() => {
                setByok("");
                byokDraft = "";
                render();
              }}
            >
              Clear
            </button>
          )}
        </form>
        <label className="byok-note">
          Stored only in sessionStorage for this browser tab. Never saved on our
          server.
        </label>
      </section>
      <section>
        <h4>Language</h4>
        {chips(langs, p.lang, (i) => {
          p.lang = i;
          save();
        })}
        <h4>Experience level</h4>
        {chips(learnerLevels, Math.min(2, Math.max(0, p.grade)), (i) => {
          p.grade = i;
          p.d = i;
          save();
        })}
        <h4>Focus track</h4>
        {chips(subjects, p.subject, (i) => {
          p.subject = i;
          p.t = [0, 8, 12][i];
          save();
        })}
        <h4>Learning goal</h4>
        {chips(
          ["Core intuition", "ML interviews", "Shipping systems"],
          Math.max(
            0,
            ["Core intuition", "ML interviews", "Shipping systems"].indexOf(
              p.goal,
            ),
          ),
          (i) => {
            p.goal = ["Core intuition", "ML interviews", "Shipping systems"][i];
            save();
          },
        )}
        <h4>Practice preferences</h4>
        {Object.entries({
          light: "Light mode",
          motion: "Reduce motion",
          mute: "Mute Tark",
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
          {live()
            ? hasByok
              ? "Sarvam AI active using your BYOK key for this tab."
              : "Sarvam AI active. Answers, recordings and selected notes are sent to Sarvam."
            : "Sarvam AI is unavailable. Add your own key above or try again later."}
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
          <p>Training, eval & LLM pipelines</p>
        ) : (
          <>
            <h4>{L("Track", "ट्रैक", "Track")}</h4>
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
  const { due, by, acc, master, xp } = stats(),
    h = history(),
    t = by.at(-1)?.t ?? p.t,
    nextQ = choose(t, p.d),
    { streak, todayCount, todayIdx, labels, counts, max } = streakAndWeek(),
    clk = clockSnapshot(),
    trending = [
      { label: "EVALS", t: 1, tone: "is-mint" },
      { label: "LEAKAGE", t: 0, tone: "is-coral" },
      { label: "ATTENTION", t: 8, tone: "is-aqua" },
      { label: "FLASHATTN", t: 9, tone: "is-vanilla" },
      { label: "GRPO / DPO", t: 10, tone: "is-mint" },
      { label: "RAG", t: 11, tone: "is-aqua" },
      { label: "LORA", t: 12, tone: "is-vanilla" },
      { label: "AGENTS", t: 14, tone: "is-coral" },
    ];
  const sarvamStack = [
    { name: "Sarvam-105B", role: "Grading & probes" },
    { name: "Saaras v4", role: "Codemix voice" },
    { name: "Bulbul v4", role: "Spoken feedback" },
    { name: "Document AI", role: "Notes OCR" },
  ];
  return (
    <div className="lab-home">
      <div className="lab-feed">
        <div className="lab-tabs" role="tablist" aria-label="Dashboard view">
          <button
            role="tab"
            aria-selected={homeTab === "focus"}
            className={"lab-tab " + (homeTab === "focus" ? "is-active" : "")}
            onClick={() => {
              homeTab = "focus";
              render();
            }}
          >
            Focus <span>{due.length || 4}</span>
          </button>
          <button
            role="tab"
            aria-selected={homeTab === "topics"}
            className={"lab-tab " + (homeTab === "topics" ? "is-active" : "")}
            onClick={() => {
              homeTab = "topics";
              render();
            }}
          >
            All topics <span>{topics.length}</span>
          </button>
        </div>

        <div className="greet-row">
          <div className="greet-copy">
            <h1>
              {greetingTime()}
              <br />
              <span className="greet-name">{greetingName()}.</span>
            </h1>
            <p>
              {L(
                "Challenge Tark on a modern ML claim today.",
                "आज तर्क को किसी आधुनिक ML दावे पर परखें।",
                "Aaj Tark ko ek modern ML claim par test karo.",
              )}
            </p>
            <div className="greet-actions">
              <button
                className="cta-pill"
                onClick={() => {
                  p.t = t;
                  start(p.goal === "ML interviews" ? 2 : 0);
                }}
              >
                <span className="cta-disc">
                  <ArrowRight />
                </span>
                {h.length ? "Continue session" : "Start a session"}
              </button>
              <button
                className="cta-ghost"
                onClick={() => start(0, "Demo", bank.slice(0, 2))}
              >
                <Play /> 60s demo
              </button>
            </div>
          </div>
          <div className="greet-art-wrap" aria-hidden="true">
            <img src="/tark-buddy.png" className="buddy-greet" alt="" />
          </div>
        </div>

        {g && g.results.length < g.total && (
          <div className="resume-bar">
            <div>
              <strong>{g.kind}</strong>
              <span className="resume-meta">
                {g.results.length} / {g.total} done
              </span>
            </div>
            <button
              onClick={() =>
                go(
                  g.results.length && g.results.at(-1).q === g.base
                    ? "result"
                    : "game",
                )
              }
            >
              Resume <ArrowRight />
            </button>
          </div>
        )}

        <div className="mode-pill-strip" aria-label="Quick modes">
          {modes.map((_, i) => {
            const Icon = icons[i];
            return (
              <button
                key={i}
                className="mode-pill"
                onClick={() => {
                  mode = i;
                  go("Practice");
                }}
              >
                <Icon />
                <span>{modeLabel(i)}</span>
              </button>
            );
          })}
        </div>

        {homeTab === "focus" ? (
          <div className="stream-list">
            <article className="featured-entry">
              <div className="entry-head">
                <span className="stamp is-mint">
                  {topics[t].toUpperCase()} / {levels[nextQ.d].toUpperCase()}
                </span>
                <span className="entry-meta">
                  {subject(t)} · Up next
                </span>
              </div>
              <h3>{nextQ.ask}</h3>
              <p className="entry-claim">
                Tark claims: <code>“{nextQ.wrong}”</code>
              </p>
              <div className="entry-foot">
                <button
                  className="entry-btn"
                  onClick={() => {
                    p.t = t;
                    start(0, "Practice", [nextQ, ...bank.filter((x) => x.t === t && x.id !== nextQ.id).slice(0, 2)]);
                  }}
                >
                  Challenge this claim <ArrowRight />
                </button>
                <button
                  className="ghost-link"
                  onClick={() => {
                    mode = 1;
                    start(1);
                  }}
                >
                  Debug a pipeline
                </button>
              </div>
            </article>

            {h.length ? (
              h
                .slice(-5)
                .reverse()
                .map((x) => (
                  <article className="log-entry" key={x.time}>
                    <div className="entry-head">
                      <span
                        className={
                          "stamp " + (x.ok ? "is-aqua" : "is-coral")
                        }
                      >
                        {(x.shown?.kind || "ML").toUpperCase()}
                      </span>
                      <span className="entry-meta">
                        {new Date(x.time).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="log-body">
                      <div>
                        <strong>{topicOf(x.q)}</strong>
                        <p>{x.shown?.ask}</p>
                      </div>
                      <button
                        className={
                          "log-score " + (x.ok ? "is-good" : "is-bad")
                        }
                        onClick={() => go(x.ok ? "Progress" : "Notebook")}
                      >
                        {x.score}/100
                      </button>
                    </div>
                  </article>
                ))
            ) : (
              <article className="log-entry is-empty">
                <div className="entry-head">
                  <span className="stamp is-vanilla">FIELD LOG</span>
                </div>
                <p>
                  No reviews logged yet. Catch your first flaw above or run the
                  60-second demo to watch Tark learn from your correction.
                </p>
              </article>
            )}
          </div>
        ) : (
          <div className="all-topics-panel">
            {subjects.map((trackName, ti) => (
              <div className="all-track-group" key={trackName}>
                <h4 className="section-label">{trackName}</h4>
                <div className="topic-grid-2">
                  {topics
                    .map((name, i) => ({
                      name,
                      i,
                      stat: by.find((x) => x.t === i),
                    }))
                    .filter((x) => subject(x.i) === trackName)
                    .map(({ name, i, stat }) => (
                      <button
                        key={name}
                        className="topic-cell"
                        onClick={() => {
                          p.t = i;
                          p.subject = ti;
                          save();
                          start(0);
                        }}
                      >
                        <span className="topic-name">{name}</span>
                        <span className="topic-meta">
                          {stat ? `${stat.rate}% · ${stat.n}` : "4 checks"}
                        </span>
                        <span className="topic-bar" aria-hidden="true">
                          <i style={{ width: (stat ? stat.rate : 0) + "%" }} />
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <aside className="lab-right">
        <div className="today-card">
          <div className="today-head">
            <span className="today-kicker">TODAY</span>
            <button
              className="icon-tiny"
              aria-label="Open analytics"
              onClick={() => go("Progress")}
            >
              <ChartNoAxesColumn />
            </button>
          </div>
          <div className="today-stat-row">
            <div>
              <b className="today-num">{xp}</b>
              <span className="today-sub">
                {todayCount
                  ? `${todayCount} check${todayCount === 1 ? "" : "s"} logged today`
                  : `${due.length} due · ${acc ? acc + "% acc" : "fresh lab"}`}
              </span>
            </div>
            <span className="stamp is-vanilla">
              {streak} {streak === 1 ? "DAY" : "DAYS"}
            </span>
          </div>
          <div className="week-bars" aria-label="Weekly activity">
            {labels.map((lbl, idx) => (
              <div
                className={"week-col " + (idx === todayIdx ? "is-today" : "")}
                key={idx}
              >
                <div className="week-track">
                  <i
                    style={{
                      height: counts[idx]
                        ? Math.max(22, (counts[idx] / max) * 100) + "%"
                        : "10%",
                    }}
                    className={counts[idx] ? "has-data" : ""}
                  />
                </div>
                <span>{lbl}</span>
              </div>
            ))}
          </div>
          <div className="today-actions">
            <button className="today-sec" onClick={() => go("Progress")}>
              Stats <ArrowRight />
            </button>
            <button className="today-pri" onClick={daily}>
              <Zap /> Daily 5
            </button>
          </div>
        </div>

        <div className="rail-card">
          <div className="rail-card-head">
            <h4>Sarvam AI stack</h4>
            <button className="rail-link" onClick={() => go("Settings")}>
              {getByok() ? "BYOK" : `${dailyRemaining || 0} left`}
            </button>
          </div>
          <div className="stack-list">
            {sarvamStack.map((s) => (
              <div className="stack-row" key={s.name}>
                <span className="stack-dot" aria-hidden="true" />
                <div>
                  <strong>{s.name}</strong>
                  <span>{s.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rail-card">
          <h4 className="rail-title">Trending topics</h4>
          <div className="stamp-cloud">
            {trending.map((tr) => (
              <button
                key={tr.label}
                className={"stamp is-btn " + tr.tone}
                onClick={() => {
                  p.t = tr.t;
                  p.subject = tr.t < 8 ? 0 : tr.t < 12 ? 1 : 2;
                  save();
                  start(0);
                }}
              >
                {tr.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rail-meta">
          <span>
            {clk.dateStr} · {master}/16 mastered
          </span>
        </div>
      </aside>
    </div>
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
      <h2>{mem ? "Things You Taught Tark" : "Mistake notebook"}</h2>
      <p>
        {mem
          ? "Tark remembers corrections in your guest profile. The model is not retrained."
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
            "First Catch",
            "Calibrated Mind",
            "Systems Debugger",
            "Failure Hunter",
            "Sharp Explainer",
            "Tark’s Mentor",
          ].map(
            (v, i) =>
              [
                wins.length >= 1,
                h.filter((x) => x.ok && x.correct).length >= 3,
                by.some(
                  (x) => [6, 8, 9, 10].includes(x.t) && x.n >= 3 && x.rate >= 90,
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
    isAuth = screenName === "Auth",
    isHome = screenName === "Home",
    content = {
      landing,
      Auth: auth,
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
  const clk = clockSnapshot();
  const initial = (userEmail ? userEmail[0] : "G").toUpperCase();
  document.documentElement.className =
    (p.light ? "light " : "") + (p.motion ? "still" : "");
  document.documentElement.lang = p.lang === 1 ? "hi" : "en";
  root.render(
    <>
      {land && (
        <header inert={!!busy}>
          <nav>
            <button className="logo" onClick={() => go("landing")}>
              <TarkLogo size={32} />
              <span>Tark</span>
            </button>
            <div className="row tools">
              <Languages />
              {select(p.lang, langs, (i) => (p.lang = i))}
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
              <button
                className="guest"
                onClick={() => (userEmail ? go("Home") : openAuth("signin"))}
              >
                {userEmail ? "Dashboard" : "Sign in"} <ArrowRight />
              </button>
            </div>
          </nav>
        </header>
      )}
      {isAuth || land ? (
        <main className={isAuth ? "is-auth" : "is-landing"}>
          <fieldset disabled={!!busy}>{content()}</fieldset>
        </main>
      ) : (
        <div className={"app-shell" + (isHome ? " is-home" : "")}>
          <aside className="lab-rail" aria-label="Primary navigation">
            <button
              className="rail-logo"
              title="Tark landing"
              aria-label="Tark landing"
              onClick={() => go("landing")}
            >
              <TarkLogo size={28} />
            </button>
            <div className="rail-nav">
              {Object.entries(nav).map(([s, I]: any) => (
                <button
                  key={s}
                  title={s}
                  aria-label={s}
                  className={
                    "rail-btn " + (s === screenName ? "is-active" : "")
                  }
                  onClick={() => go(s)}
                >
                  <I />
                </button>
              ))}
              <button
                title="Practice"
                aria-label="Practice"
                className={
                  "rail-btn " + (screenName === "Practice" ? "is-active" : "")
                }
                onClick={() => go("Practice")}
              >
                <Target />
              </button>
            </div>
            <div className="rail-bottom">
              <button
                className="rail-play"
                title="Quick 60s demo"
                aria-label="Quick 60s demo"
                onClick={() => start(0, "Demo", bank.slice(0, 2))}
              >
                <Play />
              </button>
              <button
                className="rail-btn"
                title={p.mute ? "Unmute" : "Mute"}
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
              <button
                className="rail-btn"
                title="Settings"
                aria-label="Settings"
                onClick={() => go("Settings")}
              >
                <Settings />
              </button>
              <button
                className="rail-avatar"
                title={userEmail || "Guest — sign in"}
                aria-label="Account"
                onClick={() => (userEmail ? go("Settings") : openAuth("signin"))}
              >
                {initial}
              </button>
              <button
                className="rail-btn"
                title="Switch theme"
                aria-label="Switch theme"
                onClick={() => {
                  p.light = !p.light;
                  save();
                  render();
                }}
              >
                {p.light ? <Moon /> : <Sun />}
              </button>
            </div>
          </aside>

          {isHome && (
            <div className="focus-strip" aria-hidden="true">
              <span className="focus-date">{clk.dateStr}</span>
              <div className="focus-clock">
                <strong className="focus-clock-num">{clk.time}</strong>
                <span className="focus-clock-ampm">{clk.ampm}</span>
              </div>
              <span className="focus-mode-lbl">TARK LAB</span>
              {hosted && dailyLimit > 0 && (
                <div className="focus-quota">
                  <span>
                    {getByok()
                      ? "BYOK"
                      : `${dailyRemaining}/${dailyLimit} calls`}
                  </span>
                  <div className="focus-quota-bar">
                    <i
                      style={{
                        width: getByok()
                          ? "100%"
                          : Math.round((dailyRemaining / dailyLimit) * 100) +
                            "%",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <main className={"app-main" + (isHome ? " is-home-main" : "")}>
            <fieldset disabled={!!busy}>{content()}</fieldset>
            <footer className="app-footer">
              <span>Powered by</span>
              <SarvamLogo />
              <span className="sep">·</span>
              <span>{userEmail || "Guest"}</span>
            </footer>
          </main>
        </div>
      )}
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
      {showSignOut && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              showSignOut = false;
              render();
            }
          }}
        >
          <div className="modal-card">
            <h3 id="signout-title">Sign out of Tark?</h3>
            <p>
              You’re signed in as <strong>{userEmail}</strong>. Your progress
              stays safely linked to this account.
            </p>
            <div className="modal-actions">
              <button
                onClick={() => {
                  showSignOut = false;
                  render();
                }}
              >
                Cancel
              </button>
              <button className="btn-danger" onClick={signOut}>
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
  );
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && showSignOut) {
    showSignOut = false;
    render();
  }
});
Promise.all([
  api("state"),
  authCall("me").catch(() => ({ ok: false, data: { configured: false } })),
])
  .then(([r, a]) => {
    hosted = !!r.hosted;
    dailyLimit = Number(r.dailyLimit) || 0;
    dailyRemaining = Number(r.dailyRemaining) || 0;
    authConfigured = !!a?.data?.configured;
    if (a?.data?.authenticated && a?.data?.user?.email) {
      userEmail = String(a.data.user.email).toLowerCase();
    } else {
      userEmail = "";
    }
    if (hosted) {
      try {
        const saved = JSON.parse(
          localStorage.getItem(profileKey(userEmail)) || "{}",
        );
        Object.assign(p, saved);
        if (saved.themeV !== 4) {
          p.light = false;
          p.themeV = 4;
          localStorage.setItem(profileKey(userEmail), JSON.stringify(p));
        }
      } catch {}
    } else {
      Object.assign(p, r.data);
      if (r.data?.themeV !== 4) {
        p.light = false;
        p.themeV = 4;
      }
    }
    configured = r.configured;
    render();
  })
  .catch(() => {
    error = "Local server unreachable. Changes may not persist.";
    render();
  });
