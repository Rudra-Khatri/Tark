import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Languages,
  Sun,
  Moon,
  Settings,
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
  Target,
  Eye,
  EyeOff,
  Loader2,
  Zap,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/geist-mono";
import "./style.css";
import { Tark } from "./Tark";
import { LossSurface } from "./LossSurface";
import { ProofLoupe } from "./ProofLoupe";
import { TarkLogo } from "./TarkLogo";
import { SarvamLogo } from "./SarvamLogo";
import { bank, subjects, subject, topics, levels, learnerLevels } from "./bank";
import { Q, api, broken, mean, modes, getByok, setByok, onQuota } from "./engine";

const root = createRoot(document.getElementById("root")!);
const langs = ["English", "हिन्दी", "Hinglish"];
const modeIcons = [ScanSearch, Layers, GraduationCap, ShieldQuestion];
const modeSummaries = [
  "Spot subtle hallucinations in ML claims and prove why.",
  "Pinpoint the earliest broken step in a real pipeline.",
  "Explain a concept back and handle a Socratic probe.",
  "Rate confidence on five rapid claims to catch blind spots.",
];

const THEME_VERSION = 5;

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
  light: true,
  themeV: THEME_VERSION,
});

let p: any = blankProfile();
let screenName = "landing";
let busy = "";
let error = "";
let configured = false;
let g: any = null;
let audio: HTMLAudioElement;
let rec: MediaRecorder;
let playing = false;
let landingTab = 0;
let landingRevealed = false;
let landingPicked = -1;
let landingMode = 0;
let homeTab: "focus" | "topics" = "focus";
let mode = 0;
let pageIndex = 0;
let serial = 0;
let channel = "main";
let writes = Promise.resolve();

let hosted = false;
let dailyLimit = 0;
let dailyRemaining = 0;
let quotaScope: "account" | "guest" = "guest";
let authBooting = true;
let quotaLoading = true;
let dashRevealPending = true;
let dashHoldTimer: any = null;
let dashHolding = false;
let quotaSeq = 0;

function triggerDashSkeleton(ms = 420) {
  if (dashHoldTimer) clearTimeout(dashHoldTimer);
  dashHolding = true;
  dashHoldTimer = setTimeout(() => {
    dashHoldTimer = null;
    dashHolding = false;
    if (screenName === "Home") render();
  }, ms);
}

onQuota((lim, rem) => {
  if (dailyLimit === lim && dailyRemaining === rem) return;
  dailyLimit = lim;
  dailyRemaining = rem;
  render();
});

async function refreshQuota(expectAccount = !!userEmail, retries = 1) {
  const seq = ++quotaSeq;
  quotaLoading = true;
  try {
    const r = await api("state");
    if (seq !== quotaSeq) return;
    hosted = !!r.hosted;
    dailyLimit = Number(r.dailyLimit) || 0;
    dailyRemaining = Number(r.dailyRemaining) || 0;
    quotaScope = r.quotaScope === "account" ? "account" : "guest";
    if (expectAccount && quotaScope !== "account" && retries > 0) {
      setTimeout(() => {
        if (seq === quotaSeq && userEmail) refreshQuota(true, retries - 1);
      }, 500);
      render();
      return;
    }
    quotaLoading = false;
    render();
  } catch {
    if (seq !== quotaSeq) return;
    if (retries > 0) {
      setTimeout(() => {
        if (seq === quotaSeq) refreshQuota(expectAccount, retries - 1);
      }, 600);
      return;
    }
    quotaLoading = false;
    render();
  }
}
let userEmail = "";
let authConfigured = false;
let authMode: "signin" | "register" | "verify" = "signin";
let authEmail = "";
let authPassword = "";
let authConfirm = "";
let authShowPw = false;
let authOtp = ["", "", "", "", "", ""];
let authBusy = false;
let authSuccess = false;
let authShake = false;
let authError = "";
let authInfo = "";
let authCooldown = 0;
let authTimer: any = null;
let showSignOut = false;
let byokDraft = "";

const L = (en: string, hi: string, mix = en) => [en, hi, mix][p.lang];
const modeLabel = (i: number) =>
  [
    L("Catch the Glitch", "गलती पकड़ो", "Glitch pakdo"),
    L("Broken Solution", "गलत चरण", "Step sudharo"),
    L("Teach the AI", "तर्क को सिखाओ", "Tark ko sikhao"),
    L("Trust or Doubt", "भरोसा या शक", "Bharosa ya shak"),
  ][i];
const topicOf = (q: any) => q.custom || topics[q.t];
const live = () => configured || !!getByok();
const day = 86400000;
const history = (): any[] => p.h;
const ai = (action: string, data: any, lang = langs[p.lang]) =>
  api("ai", { action, lang, data: JSON.stringify(data) });
const profileKey = (email = userEmail) =>
  email ? "tark-profile-v1:" + email : "tark-profile-v1";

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
  if (quotaScope !== "account") {
    refreshQuota(true, 2);
  }
  try {
    const savedRaw = localStorage.getItem(profileKey(userEmail));
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      p = {
        ...blankProfile(),
        ...saved,
        light: saved.themeV === THEME_VERSION ? !!saved.light : true,
        themeV: THEME_VERSION,
      };
      dashRevealPending = true;
      go("Home");
      return;
    }
  } catch {}
  p = blankProfile();
  save();
  dashRevealPending = true;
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
  }, 440);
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
      if (
        authPassword.length < 8 ||
        !/[a-zA-Z]/.test(authPassword) ||
        !/\d/.test(authPassword)
      ) {
        authError =
          "Use 8+ characters with at least one letter and one number.";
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
      quotaScope = "guest";
      dailyLimit = 0;
      dailyRemaining = 0;
      quotaLoading = true;
      refreshQuota(true, 2);
      render();
      setTimeout(() => {
        authSuccess = false;
        finishSignedIn(res.data?.user?.email || email, false);
      }, 600);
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
      quotaScope = "guest";
      dailyLimit = 0;
      dailyRemaining = 0;
      quotaLoading = true;
      refreshQuota(true, 2);
      render();
      setTimeout(() => {
        authSuccess = false;
        finishSignedIn(res.data?.user?.email || email, true);
      }, 600);
      return;
    }
    const res = await authCall("verify", { email, code });
    authBusy = false;
    if (!res.ok) {
      triggerOtpShake(res.data?.error || "Invalid or expired code.");
      return;
    }
    authSuccess = true;
    stopAuthTimer();
    quotaScope = "guest";
    dailyLimit = 0;
    dailyRemaining = 0;
    quotaLoading = true;
    refreshQuota(true, 2);
    render();
    setTimeout(() => {
      authSuccess = false;
      finishSignedIn(res.data?.user?.email || email, true);
    }, 750);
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
  const res = await authCall("resend", {
    email: authEmail.trim().toLowerCase(),
  });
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
      light: saved.themeV === THEME_VERSION ? !!saved.light : true,
      themeV: THEME_VERSION,
    };
  } catch {
    p = blankProfile();
  }
  quotaScope = "guest";
  dailyLimit = 0;
  dailyRemaining = 0;
  dashRevealPending = true;
  refreshQuota(false, 1);
  go("landing");
}

async function wait(label: string, fn: () => Promise<any>) {
  if (busy) return;
  busy = label;
  error = "";
  render();
  try {
    await fn();
  } catch (e: any) {
    error = e.message;
  } finally {
    busy = "";
    render();
  }
}

function go(s: string) {
  if (rec?.state === "recording") rec.stop();
  stop();
  showSignOut = false;
  const enteringHome = s === "Home" && screenName !== "Home";
  screenName = s;
  error = "";
  if (enteringHome && dashRevealPending) {
    dashRevealPending = false;
    triggerDashSkeleton(420);
  }
  render();
  window.scrollTo(0, 0);
}

function stop() {
  serial++;
  audio?.pause();
  playing = false;
}

function speak(text: string, source = "main", hindi = !!p.lang) {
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
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  const samples = decoded.getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const word = (pos: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(pos + i, s.charCodeAt(i));
  };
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
  let stream: MediaStream | undefined;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const r = (rec = new MediaRecorder(stream));
    const parts: Blob[] = [];
    const current = g;
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      if (g !== current || screenName !== "game") return;
      wait("Saaras • Transcribing…", async () => {
        const f = new FormData();
        f.append(
          "file",
          await wav(new Blob(parts, { type: r.mimeType })),
          "answer.wav",
        );
        const { text } = await api("listen", f);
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
  const h = history();
  const by = topics
    .map((name, t) => {
      const a = h.filter((x) => x.q.t === t);
      return { t, name, n: a.length, rate: mean(a.map((x) => +x.ok * 100)) };
    })
    .filter((x) => x.n)
    .sort((a, b) => b.rate - a.rate);
  const rev = new Map();
  for (const x of h) {
    const id = x.q.id;
    const r = rev.get(id);
    if (!x.ok || r) {
      const i = x.ok ? r.i + 1 : 0;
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

function choose(t: number, d: number, skip = -1) {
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

function exitDemo(dest?: string) {
  const target =
    dest || (g?.demoFrom === "Home" && userEmail ? "Home" : "landing");
  g = null;
  if (target === "Auth") openAuth("register");
  else go(target);
}

function start(m = mode, kind = "Practice", qs: Q[] = []) {
  mode = m;
  if (m === 3 && !qs.length) {
    qs = bank.filter((q) => q.t === p.t);
    qs.push(
      bank.find((q) => q.t !== p.t && subject(q.t) === subjects[p.subject])!,
    );
  }
  const demoFrom = screenName === "Home" && userEmail ? "Home" : "landing";
  g = { m, kind, qs, results: [], d: p.d, total: qs.length || 3, demoFrom };
  next();
}

function next() {
  stop();
  const { results: rs, m, qs, kind, d } = g;
  const i = rs.length;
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
    const key = q.id + "-" + p.lang;
    if (p.translations[key]) {
      g.q = { ...q, ...p.translations[key] };
      render();
    } else
      wait("Translating…", async () => {
        const tr = await ai("translate", q);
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
    const q = bank[(ix + i * 13) % 64];
    if (!a.some((x) => x.id === q.id)) a.push(q);
  }
  start(0, "Daily challenge", a);
}

function hint() {
  const q = g.q;
  const n = g.hint.length;
  const local = [
    topicOf(q) + " · " + q.kind,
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
    } catch (e: any) {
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
          (line: string) =>
            !/claim and wrong steps|student field|return booleans|grading labels|system prompt|the student|JSON text/i.test(
              line,
            ) && line.trim() !== q.why.trim(),
        )
        .slice(0, 2)
        .join(" ");
      finish(a.reason, a.answer, a.clear, "Sarvam • " + concise);
    } catch (e: any) {
      reviewFallback();
      error = e.message + " Compare with the reference below.";
    }
  });
}

function finish(reason: boolean, answer: boolean, clear: boolean, text: string) {
  const { m, q, choice, conf, correct, hint: hs, first, input } = g;
  const hit =
    m === 2 ? answer : m === 1 ? choice === q.bad : choice === +correct;
  const parts =
    m === 3
      ? [+hit * 100]
      : [+hit * 30, +reason * 35, +answer * 25, +clear * 10];
  const score = parts.reduce((a, b) => a + b, 0);
  const x = {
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
    hints: hs.length,
  };
  g.results.push(x);
  history().push(x);
  g.review = false;
  const recent = history().slice(-3);
  g.d = Math.min(
    2,
    Math.max(
      0,
      g.d +
        (!x.ok || hs.length >= 2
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

function select(value: number, items: string[], fn: (i: number) => void) {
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

function chips(items: any[], v: number, fn: (i: number) => void) {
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

function listen(s: string, source = "main", hindi = !!p.lang) {
  return (
    live() &&
    !p.mute && (
      <button className="ghost-btn" onClick={() => speak(s, source, hindi)}>
        <Volume2 />
        {playing && channel === source ? "Stop" : L("Listen", "सुनें", "Suno")}
      </button>
    )
  );
}

const landingSamples = [
  {
    id: "metrics",
    label: ["Metrics", "मेट्रिक्स", "Metrics"],
    prompt: [
      "Only 1% of transactions are fraudulent. A model gets 99% accuracy. Is it ready to ship?",
      "केवल 1% लेनदेन फ्रॉड हैं। एक मॉडल की accuracy 99% है। क्या यह लॉन्च के लिए तैयार है?",
      "Sirf 1% transactions fraud hain. Ek model ki accuracy 99% hai. Kya yeh ship karne layak hai?",
    ],
    lines: [
      "y_true = test_labels  # 1% fraud",
      "acc = accuracy_score(y_true, y_pred)",
      "ship = acc >= 0.95",
    ],
    badLine: 3,
    fix: "ship = meets_precision_and_recall_targets(y_true, y_pred)",
    verdict: [
      "A model that calls every transaction legitimate scores 99% accuracy and misses every fraud. Check recall and precision before shipping.",
      "हर लेनदेन को सही बताने वाला मॉडल भी 99% accuracy पाता है और हर फ्रॉड छोड़ देता है। लॉन्च से पहले recall और precision जाँचें।",
      "Har transaction ko legit bolne wala model bhi 99% accuracy dega aur saara fraud miss karega. Ship karne se pehle recall aur precision check karo.",
    ],
    mode: 0,
    topic: 1,
  },
  {
    id: "attention",
    label: ["Attention", "अटेंशन", "Attention"],
    prompt: [
      "Future tokens are masked, but the attention weights no longer sum to one. Where did the probability go?",
      "भविष्य के tokens को mask किया गया है, पर attention weights का योग अब 1 नहीं है। Probability कहाँ गई?",
      "Future tokens mask kiye hain, par attention weights ka sum ab 1 nahi hai. Probability kahan gayi?",
    ],
    lines: [
      "scores = (Q @ K.T) / math.sqrt(d_k)",
      "future = torch.triu(ones, diagonal=1).bool()",
      "weights = softmax(scores).masked_fill(future, 0)",
    ],
    badLine: 3,
    fix: "weights = softmax(scores.masked_fill(future, -inf))",
    verdict: [
      "Masking after softmax discards probability mass. Set future logits to negative infinity first so the remaining weights sum to one.",
      "Softmax के बाद mask करने से probability घट जाती है। पहले भविष्य के logits को −∞ करें ताकि बाकी weights का योग 1 रहे।",
      "Softmax ke baad mask karne se probability gayab ho jaati hai. Pehle future logits ko −∞ set karo taaki baaki weights ka sum 1 rahe.",
    ],
    mode: 1,
    topic: 8,
  },
  {
    id: "pytorch",
    label: ["PyTorch", "PyTorch", "PyTorch"],
    prompt: [
      "Each batch should update the model independently. Why are gradients from earlier batches affecting this update?",
      "हर batch को मॉडल को स्वतंत्र रूप से update करना चाहिए। पिछले batches के gradients इस update पर असर क्यों डाल रहे हैं?",
      "Har batch ko model independently update karna chahiye. Pichhle batches ke gradients is update ko affect kyun kar rahe hain?",
    ],
    lines: [
      "loss = F.cross_entropy(model(x), y)",
      "loss.backward()",
      "optimizer.step()",
    ],
    badLine: 2,
    fix: "optimizer.zero_grad()\nloss.backward()",
    verdict: [
      "PyTorch adds each new gradient to the previous one. Clear the old gradients before calling backward on this batch.",
      "PyTorch हर नए gradient को पुराने में जोड़ता जाता है। इस batch पर backward चलाने से पहले पुराने gradients साफ़ करें।",
      "PyTorch naye gradient ko purane mein add karta hai. Is batch par backward call karne se pehle purane gradients clear karo.",
    ],
    mode: 1,
    topic: 6,
  },
  {
    id: "lora",
    label: ["LoRA", "LoRA", "LoRA"],
    prompt: [
      "The adapter uses standard LoRA scaling. Why do the model’s predictions change when we merge the weights?",
      "Adapter में मानक LoRA scaling है। Weights को merge करने पर मॉडल के predictions क्यों बदल जाते हैं?",
      "Adapter mein standard LoRA scaling hai. Weights merge karte hi model ke predictions kyun badal jaate hain?",
    ],
    lines: [
      "W.requires_grad_(False)  # frozen base",
      "delta = B @ A",
      "merged = W + delta",
    ],
    badLine: 3,
    fix: "merged = W + (alpha / r) * delta",
    verdict: [
      "Standard LoRA scales the adapter update by α/r. The merged weights need the same factor to preserve the model’s output.",
      "मानक LoRA में adapter update को α/r से scale किया जाता है। आउटपुट वैसा ही रखने के लिए merge करते समय वही गुणक लगाएँ।",
      "Standard LoRA adapter update ko α/r se scale karta hai. Output same rakhne ke liye merge karte waqt bhi wahi factor lagao.",
    ],
    mode: 0,
    topic: 12,
  },
];

const topicTranslations: [string, string, string][] = [
  ["Data & splits", "डेटा और splits", "Data & splits"],
  ["Metrics & evals", "मेट्रिक्स और evals", "Metrics & evals"],
  ["Loss & optimization", "लॉस और ऑप्टिमाइज़ेशन", "Loss & optimization"],
  ["Regularization & generalization", "नियमितीकरण और सामान्यीकरण", "Regularization & generalization"],
  ["Classical ML", "क्लासिकल ML", "Classical ML"],
  ["Neural net mechanics", "न्यूरल नेट की कार्यप्रणाली", "Neural net mechanics"],
  ["Training & debugging", "ट्रेनिंग और डिबगिंग", "Training & debugging"],
  ["Embeddings & similarity", "एम्बेडिंग और समानता", "Embeddings & similarity"],
  ["Attention & transformers", "अटेंशन और ट्रांसफ़ॉर्मर", "Attention & transformers"],
  ["Scaling & efficiency", "स्केलिंग और दक्षता", "Scaling & efficiency"],
  ["Post-training & alignment", "पोस्ट-ट्रेनिंग और अलाइनमेंट", "Post-training & alignment"],
  ["Inference & RAG", "इन्फ़रेंस और RAG", "Inference & RAG"],
  ["Fine-tuning & adapters", "फ़ाइन-ट्यूनिंग और एडाप्टर", "Fine-tuning & adapters"],
  ["Multimodal & generative", "मल्टीमॉडल और जनरेटिव", "Multimodal & generative"],
  ["Reasoning & agents", "तर्क और एजेंट्स", "Reasoning & agents"],
  ["Safety & production", "सुरक्षा और प्रोडक्शन", "Safety & production"],
];

const trackTranslations: [string, string, string][] = [
  ["Foundations", "बुनियादी सिद्धांत", "Foundations"],
  ["LLMs & Transformers", "LLM और ट्रांसफ़ॉर्मर", "LLMs & Transformers"],
  ["Modern Frontier", "आधुनिक फ्रंटियर", "Modern Frontier"],
];

// Highlight the small, authored Python samples without injecting HTML.
function sampleCode(code: string) {
  return code
    .split(/(#.*|\b(?:True|False|inf|\d+(?:\.\d+)?)\b|\b\w+(?=\())/g)
    .map((token, i) => {
      if (i % 2 === 0) return token;
      const kind = token.startsWith("#")
        ? "comment"
        : /^(True|False|inf|\d)/.test(token)
          ? "literal"
          : "function";
      return (
        <span className={"syntax-" + kind} key={i}>
          {token}
        </span>
      );
    });
}

const modePreviews = [
  {
    name: ["Catch the Glitch", "Catch the Glitch", "Catch the Glitch"],
    summary: [
      "Decide whether you trust an ML claim and explain why. Your reasoning earns up to 35 of the 100 points.",
      "तय करें कि ML दावे पर भरोसा है या नहीं और कारण बताएँ। आपके तर्क से 100 में से 35 अंक मिलते हैं।",
      "Decide karo ML claim par bharosa hai ya nahi aur reason batao. Reasoning ke 100 mein se 35 points milte hain.",
    ],
    bars: [
      { label: ["Detection", "पहचान", "Detection"], val: 30, max: 35 },
      { label: ["Reasoning", "तर्क", "Reasoning"], val: 35, max: 35 },
      { label: ["Correction", "सुधार", "Correction"], val: 25, max: 35 },
      { label: ["Clarity", "स्पष्टता", "Clarity"], val: 10, max: 35 },
    ],
  },
  {
    name: ["Broken Solution", "गलत चरण", "Step sudharo"],
    summary: [
      "Step through PyTorch loops, causal attention blocks, DPO setups, and data pipelines. Flag the earliest line that corrupts training or eval.",
      "PyTorch loops, causal attention, DPO और डेटा पाइपलाइन के चरण जाँचें। सबसे पहले बिगड़ने वाली लाइन पकड़ें।",
      "PyTorch loops, causal attention, DPO aur data pipelines step-by-step check karo. Pehli galat line pakdo.",
    ],
    steps: [
      {
        code: "01",
        text: [
          "Load raw CSV (10k rows)",
          "कच्चा CSV लोड करें (10k पंक्तियाँ)",
          "Raw CSV load karo (10k rows)",
        ],
        bad: false,
      },
      {
        code: "02",
        text: [
          "Fit StandardScaler on all 10k rows",
          "सभी 10k पंक्तियों पर StandardScaler फ़िट करें",
          "Saari 10k rows par StandardScaler fit karo",
        ],
        bad: true,
      },
      {
        code: "03",
        text: [
          "Split 80% train / 20% test",
          "80% train / 20% test में बाँटें",
          "80% train / 20% test split karo",
        ],
        bad: false,
      },
    ],
  },
  {
    name: ["Teach the AI", "तर्क को सिखाओ", "Tark ko sikhao"],
    summary: [
      "Explain an ML concept in your own words, answer a targeted Socratic follow-up from Sarvam-105B, and save the lesson into Tark’s memory.",
      "अपने शब्दों में ML अवधारणा समझाएँ, Sarvam-105B के सवाल का जवाब दें और वह सबक तर्क की मेमोरी में सहेजें।",
      "Apne words mein ML concept samjhao, Sarvam-105B ke Socratic follow-up ka jawab do aur lesson Tark ki memory mein save karo.",
    ],
    turns: [
      {
        role: ["You", "आप", "Aap"],
        text: [
          "GRPO removes the critic network by normalizing rewards across a group of rollouts.",
          "GRPO कई rollouts के समूह में rewards को normalize करके अलग critic नेटवर्क हटा देता है।",
          "GRPO rollouts ke ek group mein rewards normalize karke alag critic network hata deta hai.",
        ],
      },
      {
        role: ["Tark", "तर्क", "Tark"],
        text: [
          "What breaks when every rollout in a group scores identically?",
          "अगर समूह के सभी rollouts को एक जैसा स्कोर मिले तो क्या टूटता है?",
          "Agar ek group ke saare rollouts ko identical score mile toh kya break hoga?",
        ],
      },
    ],
  },
  {
    name: ["Trust or Doubt", "भरोसा या शक", "Bharosa ya shak"],
    summary: [
      "Five rapid-fire claims with confidence tags. Surface where high certainty hides blind spots on real failure modes.",
      "आत्मविश्वास टैग के साथ पाँच तेज़ दावे। देखें कि कहाँ ज़्यादा भरोसा असली गलतियाँ छिपा देता है।",
      "Confidence tags ke saath paanch rapid-fire claims. Pakdo ki kahan zyada certainty blind spots chhupa deti hai.",
    ],
    calib: [
      { label: ["Unsure", "पक्का नहीं", "Unsure"], pct: 48 },
      { label: ["Fairly sure", "कुछ भरोसा", "Kaafi sure"], pct: 74 },
      { label: ["Very sure", "पूरा भरोसा", "Bilkul sure"], pct: 92 },
    ],
  },
];

function greetingName() {
  if (!userEmail) return "builder";
  const raw =
    userEmail
      .split("@")[0]
      .replace(/[^a-zA-Z0-9]+/g, " ")
      .trim()
      .split(" ")[0] || "builder";
  return raw[0].toUpperCase() + raw.slice(1, 16);
}

function greetingTime() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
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

function calibCta(kind: "nav" | "hero" | "close") {
  return (
    <button
      type="button"
      disabled
      aria-busy="true"
      aria-label={L("Checking session", "सेशन जाँचा जा रहा है", "Session check ho raha hai")}
      className={"calib-btn is-" + kind}
    >
      <span className="calib-dot" aria-hidden="true" />
      <span className="calib-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

const revealedBands = new Set<string>();
let revealObserver: IntersectionObserver | null = null;

function observeLandingReveals() {
  if (screenName !== "landing") return;
  if (typeof IntersectionObserver === "undefined" || p.motion) {
    document
      .querySelectorAll<HTMLElement>("[data-reveal]")
      .forEach((el) => {
        const id = el.dataset.reveal;
        if (id) revealedBands.add(id);
        el.classList.add("is-in");
      });
    return;
  }
  document.documentElement.classList.add("has-io");
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const id = el.dataset.reveal;
          if (id) revealedBands.add(id);
          el.classList.add("is-in");
          revealObserver?.unobserve(el);
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -36px 0px" },
    );
  }
  document
    .querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)")
    .forEach((el) => {
      const id = el.dataset.reveal || "";
      if (revealedBands.has(id)) {
        el.classList.add("is-in");
      } else {
        revealObserver?.observe(el);
      }
    });
}

function landing() {
  const sample = landingSamples[landingTab];
  const activeMode = modePreviews[landingMode];
  const tracks = [
    { name: "Foundations", range: [0, 8] },
    { name: "LLMs & Transformers", range: [8, 12] },
    { name: "Modern Frontier", range: [12, 16] },
  ];
  const found = landingPicked === sample.badLine;
  const showFix = found || landingRevealed;

  return (
    <div className="landing">
      <div className="l-wrap">
        <section className="hero" aria-label="Introduction">
          <div className="hero-copy" key={"hero-" + p.lang}>
            <h1>
              {p.lang === 1 ? (
                <>
                  <span className="hero-line">
                    <span>
                      <ProofLoupe word="गलती" restX={0.5} restY={0.56} reduceMotion={p.motion} />{" "}
                      लॉन्च से
                    </span>
                  </span>
                  <span className="hero-line is-second">
                    <span>पहले पकड़ें।</span>
                  </span>
                </>
              ) : p.lang === 2 ? (
                <>
                  <span className="hero-line">
                    <span>
                      <ProofLoupe word="Galti" restX={0.52} restY={0.55} reduceMotion={p.motion} />{" "}
                      ship hone
                    </span>
                  </span>
                  <span className="hero-line is-second">
                    <span>se pehle pakdo.</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="hero-line">
                    <span>
                      Catch the{" "}
                      <ProofLoupe word="flaw" restX={0.56} restY={0.55} reduceMotion={p.motion} />
                    </span>
                  </span>
                  <span className="hero-line is-second">
                    <span>before it ships.</span>
                  </span>
                </>
              )}
            </h1>
            <p className="hero-lead">
              {L(
                "Debug real ML pipelines and challenge flawed claims. Explain your reasoning in English, Hindi, or Hinglish.",
                "गलत ML दावे जाँचें, असली PyTorch और LLM पाइपलाइन डिबग करें और अपना तर्क साबित करें।",
                "Galat ML claims check karo, real PyTorch aur LLM pipelines debug karo aur reason prove karo.",
              )}
            </p>
            <div className="hero-actions">
              {authBooting ? (
                calibCta("hero")
              ) : (
                <button
                  className="hero-key"
                  onClick={() =>
                    userEmail
                      ? go(p.setup ? "Home" : "Welcome")
                      : openAuth("register")
                  }
                >
                  <span className="hero-key-plate" aria-hidden="true">
                    <span className="hero-key-base" />
                    <span className="hero-key-flood" />
                    <span className="hero-key-wedge" />
                  </span>
                  <span className="hero-key-inner">
                    <span className="hero-key-label">
                      {userEmail
                        ? L("Open dashboard", "डैशबोर्ड खोलें", "Dashboard kholo")
                        : L("Start learning", "सीखना शुरू करें", "Shuru karo")}
                    </span>
                    <span className="hero-key-glyph" aria-hidden="true">
                      <svg viewBox="0 0 14 14" width="13" height="13" fill="none">
                        <path
                          d="M2 12L12 2M5 2h7v7"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="square"
                        />
                      </svg>
                    </span>
                  </span>
                </button>
              )}
              <button
                className="hero-gate"
                onClick={() => start(0, "Demo", bank.slice(0, 2))}
              >
                <span className="hero-gate-bg" aria-hidden="true">
                  <span className="hero-gate-scan" />
                </span>
                <span className="hero-gate-frame" aria-hidden="true" />
                <span className="hero-gate-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="hero-gate-label">
                  <span className="hero-gate-text">
                    {L("Try 60-second demo", "60-सेकंड डेमो", "60s demo")}
                  </span>
                  <span className="hero-gate-text is-hover" aria-hidden="true">
                    {L("Try 60-second demo", "60-सेकंड डेमो", "60s demo")}
                  </span>
                </span>
                <span className="hero-gate-scrub" aria-hidden="true" />
              </button>
            </div>
          </div>
          <LossSurface
            reduceMotion={p.motion}
            lang={p.lang}
            themeKey={p.light ? 1 : 0}
          />
        </section>

        <section className="example-section" id="examples" aria-labelledby="example-title">
          <div className="example-intro">
            <h2 id="example-title">
              {L("Pick the faulty line", "गलत लाइन चुनें", "Galat line chuno")}
            </h2>
            <p aria-live="polite">{sample.prompt[p.lang]}</p>
            <div
              className="bench-tabs"
              role="group"
              aria-label={L("Code examples", "कोड उदाहरण", "Code examples")}
            >
              {landingSamples.map((item, i) => (
                <button
                  key={item.id}
                  className="bench-tab"
                  aria-pressed={landingTab === i}
                  onClick={() => {
                    landingTab = i;
                    landingRevealed = false;
                    landingPicked = -1;
                    render();
                  }}
                >
                  {item.label[p.lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="bench" data-anim={sample.id}>
            <div
              className={
                "bench-code" +
                (showFix ? " has-fix" : "") +
                (found ? " is-solved" : "")
              }
              data-anim={sample.id}
              key={sample.id}
              role="group"
              aria-label={L("Choose the faulty line", "गलत लाइन चुनें", "Galat line chuno")}
            >
              <span className="bench-scan-beam" aria-hidden="true" />
              <span className="bench-rail-fx" aria-hidden="true" />
              {sample.lines.map((code, i) => {
                const n = i + 1;
                const faulty = showFix && n === sample.badLine;
                const missed = !showFix && n === landingPicked;
                return (
                  <React.Fragment key={n}>
                    <button
                      type="button"
                      style={{ "--i": i } as React.CSSProperties}
                      className={
                        "bench-line" +
                        (faulty ? " is-bad" : missed ? " is-missed" : "")
                      }
                      disabled={showFix}
                      aria-label={`${L("Line", "लाइन", "Line")} ${n}${faulty ? L(", faulty", ", गलत", ", galat") : ""}, ${code}`}
                      onClick={() => {
                        landingPicked = n;
                        render();
                      }}
                    >
                      <span className="bench-ln">{faulty ? "−" : n}</span>
                      <code>
                        <span className="bench-code-text">
                          {faulty ? code : sampleCode(code)}
                        </span>
                      </code>
                    </button>
                    {faulty && (
                      <div
                        className="bench-line is-good"
                        key={"fix-" + sample.id}
                      >
                        <span className="bench-ln">+</span>
                        <code>
                          <span className="bench-code-text">{sample.fix}</span>
                        </code>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
            <div
              className={"bench-verdict" + (showFix ? " is-shown" : "")}
              role="status"
            >
              {showFix ? (
                <p key={"v-" + sample.id + "-" + found}>
                  {found && (
                    <strong>{L("Correct. ", "सही। ", "Sahi. ")}</strong>
                  )}
                  {sample.verdict[p.lang]}
                </p>
              ) : landingPicked > 0 ? (
                <p key={"m-" + landingPicked}>
                  {L(
                    `Line ${landingPicked} is fine. Try another line.`,
                    `लाइन ${landingPicked} सही है। कोई दूसरी लाइन चुनें।`,
                    `Line ${landingPicked} sahi hai. Dusri line try karo.`,
                  )}
                </p>
              ) : null}
            </div>
            <div className="bench-actions">
              <button
                className="link-btn"
                onClick={() => {
                  landingRevealed = !showFix;
                  landingPicked = -1;
                  render();
                }}
              >
                {showFix ? (
                  <>
                    <RotateCcw /> {L("Try again", "फिर कोशिश करें", "Dobara try karo")}
                  </>
                ) : (
                  L("Reveal fix", "सही समाधान देखें", "Fix dikhao")
                )}
              </button>
              <button
                className="link-btn"
                onClick={() => {
                  p.t = sample.topic;
                  start(sample.mode);
                }}
              >
                {L("Open challenge", "चुनौती खोलें", "Challenge kholo")}{" "}
                <ArrowRight />
              </button>
            </div>
          </div>
        </section>

        <section
          className="band-section"
          id="modes"
          aria-label={L("Practice modes", "अभ्यास के तरीके", "Practice modes")}
        >
          <div className="band-head">
            <h2>
              {L(
                "Four ways to practice",
                "अभ्यास के चार तरीके",
                "Practice ke chaar tarike",
              )}
            </h2>
          </div>
          <div className="modes-split">
            <div
              className="mode-list"
              role="group"
              aria-label={L("Practice modes", "अभ्यास के तरीके", "Practice modes")}
            >
              {modePreviews.map((mp, i) => (
                <button
                  key={mp.name[0]}
                  aria-pressed={landingMode === i}
                  className="mode-item"
                  onClick={() => {
                    landingMode = i;
                    render();
                  }}
                >
                  {mp.name[p.lang]}
                  <ArrowRight />
                </button>
              ))}
            </div>

            <div
              className="mode-stage"
              data-mode={landingMode}
              key={activeMode.name[0]}
            >
              <div>
                <p aria-live="polite">{activeMode.summary[p.lang]}</p>
              </div>
              {activeMode.bars && (
                <div className="viz-bars">
                  {activeMode.bars.map((b, i) => (
                    <div
                      className="viz-bar-row"
                      style={{ "--i": i } as React.CSSProperties}
                      key={b.label[0]}
                    >
                      <span>{b.label[p.lang]}</span>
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
                  {activeMode.steps.map((st, i) => (
                    <div
                      style={{ "--i": i } as React.CSSProperties}
                      className={"viz-step" + (st.bad ? " is-bad" : "")}
                      key={st.code}
                    >
                      <code>{st.code}</code>
                      <span>{st.text[p.lang]}</span>
                      {st.bad && <em>{L("bug", "गलती", "bug")}</em>}
                    </div>
                  ))}
                </div>
              )}
              {activeMode.turns && (
                <div className="viz-turns">
                  {activeMode.turns.map((turn, i) => (
                    <div
                      style={{ "--i": i } as React.CSSProperties}
                      className={
                        "viz-turn" + (turn.role[0] === "Tark" ? " is-ai" : "")
                      }
                      key={turn.role[0]}
                    >
                      <strong>{turn.role[p.lang]}</strong>
                      <p>{turn.text[p.lang]}</p>
                    </div>
                  ))}
                </div>
              )}
              {activeMode.calib && (
                <div className="viz-calib">
                  {activeMode.calib.map((c, i) => (
                    <div
                      className="viz-calib-col"
                      style={{ "--i": i } as React.CSSProperties}
                      key={c.label[0]}
                    >
                      <div className="viz-calib-meter">
                        <i style={{ height: c.pct + "%" }} />
                      </div>
                      <b>{c.pct}%</b>
                      <span>{c.label[p.lang]}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          className={
            "band-section reveal-topics" +
            (revealedBands.has("topics") ? " is-in" : "")
          }
          data-reveal="topics"
          id="topics"
          aria-label={L("Curriculum", "पाठ्यक्रम", "Curriculum")}
        >
          <div className="band-head">
            <h2>
              {L(
                "64 challenges across 16 topics",
                "16 विषयों में 64 चुनौतियाँ",
                "16 topics mein 64 challenges",
              )}
            </h2>
            <button className="link-btn" onClick={() => go("Home")}>
              {L("Open dashboard", "डैशबोर्ड खोलें", "Dashboard kholo")}{" "}
              <ArrowRight />
            </button>
          </div>
          <div className="track-table">
            {tracks.map((tr, ti) => (
              <div
                className="track-row"
                style={{ "--ti": ti } as React.CSSProperties}
                key={tr.name}
              >
                <div className="track-meta">
                  <h3>{trackTranslations[ti][p.lang]}</h3>
                  <span>
                    {tr.range[1] - tr.range[0]}{" "}
                    {L("topics", "विषय", "topics")}
                  </span>
                </div>
                <div className="track-topics">
                  {topics.slice(tr.range[0], tr.range[1]).map((name, offset) => {
                    const idx = tr.range[0] + offset;
                    return (
                      <button
                        key={name}
                        className="topic-link"
                        style={{ "--ci": offset } as React.CSSProperties}
                        onClick={() => {
                          p.subject = ti;
                          p.t = idx;
                          save();
                          start(0);
                        }}
                      >
                        <span>{topicTranslations[idx]?.[p.lang] || name}</span>
                        <ArrowRight />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          className={
            "band-section reveal-ledger" +
            (revealedBands.has("retention") ? " is-in" : "")
          }
          data-reveal="retention"
          aria-label={L("Retention and models", "दोहराव और मॉडल", "Retention aur models")}
        >
          <div className="two-col-ledger">
            <div className="ledger-left">
              <h2>
                {L(
                  "High-confidence slips resurface first",
                  "पूरे भरोसे वाली गलतियाँ पहले लौटती हैं",
                  "High-confidence galtiyan pehle wapas aati hain",
                )}
              </h2>
              <p>
                {L(
                  "Missed concepts return on a 1, 3, 7, and 14-day review schedule. Corrections you explain well feed Tark’s memory on later transfer tasks.",
                  "छूटी अवधारणाएँ 1, 3, 7 और 14 दिन पर दोबारा आती हैं। आपके अच्छे सुधार आगे के सवालों में तर्क की मेमोरी बनते हैं।",
                  "Miss hui concepts 1, 3, 7 aur 14 din baad wapas aati hain. Jo corrections aap acche se explain karte ho, woh Tark ki memory banti hain.",
                )}
              </p>
              <div className="interval-rail" aria-hidden="true">
                {[
                  { d: ["1d", "1 दिन", "1d"], h: "28%" },
                  { d: ["3d", "3 दिन", "3d"], h: "50%" },
                  { d: ["7d", "7 दिन", "7d"], h: "74%" },
                  { d: ["14d", "14 दिन", "14d"], h: "100%" },
                ].map((x, i) => (
                  <div
                    className="interval-col"
                    style={{ "--i": i } as React.CSSProperties}
                    key={x.d[0]}
                  >
                    <div className="interval-bar" style={{ height: x.h }} />
                    <span>{x.d[p.lang]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="ledger-right">
              <h2>
                {L(
                  "Powered by four Sarvam AI engines",
                  "चार Sarvam AI इंजन द्वारा संचालित",
                  "Chaar Sarvam AI engines se powered",
                )}
              </h2>
              <p>
                {L(
                  "Bring your own key in Settings or run on the hosted daily quota with zero client-side key exposure.",
                  "Settings में अपनी key लगाएँ या होस्टेड दैनिक कोटे का उपयोग करें—आपकी key कभी क्लाइंट पर उजागर नहीं होती।",
                  "Settings mein apni key lagao ya hosted daily quota use karo—client side par koi key expose nahi hoti.",
                )}
              </p>
              <div className="engine-ledger">
                {[
                  {
                    n: "Sarvam-105B",
                    d: [
                      "Grading, hints & Socratic follow-ups",
                      "ग्रेडिंग, संकेत और सॉक्रेटिक सवाल",
                      "Grading, hints aur Socratic follow-ups",
                    ],
                  },
                  {
                    n: "Saaras v4",
                    d: [
                      "Codemix voice transcription",
                      "कोडमिक्स वॉइस ट्रांसक्रिप्शन",
                      "Codemix voice transcription",
                    ],
                  },
                  {
                    n: "Bulbul v4",
                    d: [
                      "Spoken prompts & feedback",
                      "बोले जाने वाले सवाल और फ़ीडबैक",
                      "Bolne wale prompts aur feedback",
                    ],
                  },
                  {
                    n: "Document AI",
                    d: [
                      "PDF & image notes extraction",
                      "PDF और इमेज नोट्स से पाठ निकालना",
                      "PDF aur image notes extraction",
                    ],
                  },
                ].map((e, i) => (
                  <div
                    className="engine-row"
                    style={{ "--i": i } as React.CSSProperties}
                    key={e.n}
                  >
                    <strong>{e.n}</strong>
                    <span>{e.d[p.lang]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className={
            "close-band reveal-close" +
            (revealedBands.has("close") ? " is-in" : "")
          }
          data-reveal="close"
          aria-label={L("Get started", "शुरू करें", "Shuru karo")}
        >
          <div>
            <h2>
              {L(
                "Sharpen your ML intuition.",
                "अपनी समझ को परखें।",
                "Apni intuition test karo.",
              )}
            </h2>
            <p>
              {L(
                "Start with two quick diagnostic claims or jump straight into any of the 16 topics.",
                "दो तेज़ डायग्नोस्टिक दावों से शुरुआत करें या सीधे 16 में से किसी भी विषय पर जाएँ।",
                "Do quick diagnostic claims se shuru karo ya seedha 16 mein se kisi bhi topic par jaao.",
              )}
            </p>
          </div>
          <div className="close-actions">
            {authBooting ? (
              calibCta("close")
            ) : (
              <button
                className="close-pri btn-settle"
                onClick={() =>
                  userEmail
                    ? go(p.setup ? "Home" : "Welcome")
                    : openAuth("register")
                }
              >
                {userEmail
                  ? L("Open dashboard", "डैशबोर्ड खोलें", "Dashboard kholo")
                  : L("Start learning", "सीखना शुरू करें", "Shuru karo")}
                <ArrowRight />
              </button>
            )}
            <button
              className="close-sec"
              onClick={() => start(0, "Demo", bank.slice(0, 2))}
            >
              {L("Play 60s demo", "60-सेकंड डेमो", "60s demo")}
            </button>
          </div>
        </section>

        <footer className="site-footer">
          <div className="footer-credit">
            <span>{L("Powered by", "द्वारा संचालित", "Powered by")}</span>
            <SarvamLogo />
          </div>
          <div className="footer-links">
            <button className="ghost-btn" onClick={() => go("Home")}>
              {L("Dashboard", "डैशबोर्ड", "Dashboard")}
            </button>
            <button className="ghost-btn" onClick={() => go("Settings")}>
              {L("BYOK Settings", "BYOK सेटिंग्स", "BYOK Settings")}
            </button>
          </div>
        </footer>
      </div>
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
  } = g;
  const teaching = m === 2;
  const trust = m === 3;
  const recording = rec?.state === "recording";
  const title = teaching
    ? L("Teach me", "मुझे समझाएँ", "Mujhe sikhao") + " · " + topics[q.t]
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
          {kind} · {modeLabel(m)}
        </small>
        <code>
          {results.length + 1} / {g.total}
        </code>
      </div>
      <progress value={results.length + 1} max={g.total} />
      {memory && !teaching && (
        <div className="callout">
          <Brain />
          <span>
            <strong>{L("You taught Tark", "आपने सिखाया", "Tumne sikhaya")}:</strong>{" "}
            {memory.shown.why}{" "}
            {kind === "Demo"
              ? L(
                  "Applied that baseline check on a 98/2 churn dataset. Now check this next claim.",
                  "98/2 डेटा पर एक्यूरेसी की जगह रिकॉल जाँचा। अब अगला दावा देखें।",
                  "98/2 dataset par accuracy ki jagah recall check kiya. Ab agla claim dekho.",
                )
              : "Apply that lesson here."}
          </span>
        </div>
      )}
      <div className="surface-panel">
        <div className="between">
          <small>
            {topicOf(q)} · {levels[q.d]}
          </small>
          {listen(q.ask + ". " + (q.steps?.join(". ") || prompt))}
        </div>
        {(q.page || kind === "AI variation") && (
          <div className="callout">
            <span>
              AI-generated wording — verify against{" "}
              {q.page || "the reference after answering"}.
            </span>
          </div>
        )}
        <div className="prompt-head">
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
              {teaching && !first ? q.ask + " — " : ""}
              {formula(prompt)}
            </h3>
          </div>
        </div>
        {m === 1
          ? q.steps.map((s: string, i: number) => (
              <button
                key={s + i}
                onClick={() => {
                  g.choice = i;
                  render();
                }}
                className={"step-btn" + (choice === i ? " active" : "")}
              >
                <code>0{i + 1}</code>
                <span>{formula(s)}</span>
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
        {hs.map((s: string, i: number) => (
          <div className="callout" key={i}>
            <Lightbulb />
            <span>
              Hint {i + 1}: {s}
            </span>
          </div>
        ))}
        {!trust && (
          <>
            <div className="between field-heading">
              <h4>
                {first
                  ? "Follow-up"
                  : L("Your reasoning", "आपका तर्क", "Apni reasoning")}
              </h4>
              <button
                className="ghost-btn"
                disabled={recording || hs.length === 3 || review}
                onClick={hint}
              >
                <Lightbulb /> {L("Hint", "संकेत", "Hint")} {hs.length}/3
              </button>
            </div>
            {first && <p>{first}</p>}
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
                    Stop
                    <span className="wave">
                      {Array.from({ length: 12 }, (_, i) => (
                        <i
                          key={i}
                          style={{ animationDelay: -i * 0.14 + "s" }}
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
              <small>Voice input is currently unavailable.</small>
            )}
          </>
        )}
        {review ? (
          <div className="ruled-block" style={{ marginTop: 20 }}>
            <div className="callout">
              <span>
                <strong>
                  {L("Self-review", "खुद जाँचें", "Khud check karo")}
                </strong>{" "}
                · {q.right} — {q.why}
              </span>
            </div>
            {[
              "My reasoning explains why",
              "My answer matches or is equivalent",
              "I explained it clearly",
            ].map((s, i) => (
              <label className="check-row" key={s} htmlFor={"c" + i}>
                <input
                  type="checkbox"
                  id={"c" + i}
                  checked={g.checks[i]}
                  onChange={() => {
                    g.checks[i] = !g.checks[i];
                    render();
                  }}
                />
                <span>{s}</span>
              </label>
            ))}
            <div className="row" style={{ marginTop: 14 }}>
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
          </div>
        ) : (
          <>
            <h4 className="field-heading">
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
      </div>
    </div>
  );
}

function demoExample(q: any, style: string) {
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

function friendly(x: any) {
  const msg = x.text.replace(/^Sarvam • /, "");
  if (!x.text.startsWith("Sarvam • ")) return "";
  if (x.q.id <= 1 && !x.q.localized && x.m === 0) {
    return x.ok
      ? L(
          x.correct
            ? "Good call. Always verify the metric against the data distribution."
            : "Exact catch. Accuracy hides missed rare cases.",
          "बढ़िया पकड़ा! दुर्लभ मामलों में एक्यूरेसी छूटे हुए केस छिपा देती है।",
          "Sahi pakda! Rare cases mein accuracy misses ko chhupa deti hai.",
        )
      : L(
          "Ask what score a dummy model predicting only the majority class would get.",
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
  const { q, m, results: rs, correct } = g;
  const x = rs.at(-1);
  return (
    <div className="narrow">
      <div className="surface-panel">
        <div className="prompt-head">
          <Tark mood={x.ok ? "celebrating" : "learning"} />
          <div>
            <small>
              +{x.score} XP · {q.kind}
            </small>
            <h2>
              {x.ok
                ? correct
                  ? L("Well reasoned", "सही तर्क", "Sahi logic")
                  : L("You taught Tark", "तर्क ने सीख लिया", "Tark seekh gaya")
                : L("Revisit this one", "फिर से समझें", "Dobara dekho")}
            </h2>
          </div>
        </div>
        {m !== 2 && !correct && (
          <div className="bad">
            <X />
            <span>
              {q.steps ? "Step " + (q.bad + 1) + " — " : ""}
              {q.wrong}
            </span>
          </div>
        )}
        {(q.fix || [q.right]).map((s: string, i: number) => (
          <div className="good" key={i}>
            <Check />
            <span>{formula(s)}</span>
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
            <p>{q.alternatives.join(" · ")}</p>
          </details>
        )}
        {q.page && (
          <div className="callout">
            <span>
              Check against {q.page} — AI-generated, verify with your notes.
            </span>
          </div>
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
          {x.parts.map((n: number, i: number) => (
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
        <div className="between" style={{ marginTop: 22 }}>
          {m !== 3 && (
            <button onClick={dispute}>
              {L("Challenge evaluation", "फिर से जाँचें", "Dobara check karo")}
            </button>
          )}
          <button className="primary" onClick={next}>
            {rs.length === g.total
              ? L("See report", "रिपोर्ट देखें", "Report dekho")
              : L("Next challenge", "अगला सवाल", "Agla question")}
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}

function report() {
  const a = g.results;
  const score = mean(a.map((x: any) => x.score));
  const ok = a.filter((x: any) => x.ok).length;
  return (
    <div className="narrow">
      <div className="page-head">
        <small>{g.kind} complete</small>
        <h2>
          {g.m === 3
            ? "Confidence calibration"
            : g.m === 2
              ? "Teaching report"
              : "Session report"}
        </h2>
      </div>
      <div className="surface-panel">
        <div className="metrics">
          <div>
            <b>
              {ok}/{a.length}
            </b>
            <label>Correct</label>
          </div>
          <div>
            <b>{score}%</b>
            <label>Average score</label>
          </div>
          <div>
            <b>{a.reduce((n: number, x: any) => n + x.score, 0)}</b>
            <label>XP earned</label>
          </div>
        </div>
        <p style={{ marginBottom: 16 }}>
          {a.filter((x: any) => !x.ok && x.conf === 2).length} high-confidence
          misses · {a.filter((x: any) => x.ok && !x.conf).length} unsure but
          correct
        </p>
        {g.m === 3 &&
          ["Unsure", "Fairly confident", "Very confident"].map((s, i) => {
            const b = a.filter((x: any) => x.conf === i);
            return (
              <p key={s}>
                {s} · {b.filter((x: any) => x.ok).length} correct of {b.length}
              </p>
            );
          })}
        {a.map((x: any, i: number) => (
          <div className="list-item" key={i}>
            <small>
              {x.ok ? "Understood" : "Revise"} · {topicOf(x.q)}
            </small>
            <h3>
              {x.shown.ask} → {x.shown.right}
            </h3>
            <p>{x.shown.why}</p>
            {g.m === 2 && (
              <small>
                {friendly(x)} · Clarity {x.parts[3]}/10
              </small>
            )}
          </div>
        ))}
        <div className="row" style={{ marginTop: 22 }}>
          {g.kind === "Demo" ? (
            <>
              {userEmail ? (
                <button className="primary" onClick={() => exitDemo("Home")}>
                  Go to dashboard <ArrowRight />
                </button>
              ) : (
                <button className="primary" onClick={() => exitDemo("Auth")}>
                  Create free account <ArrowRight />
                </button>
              )}
              <button onClick={() => start(0, "Demo", bank.slice(0, 2))}>
                Replay demo
              </button>
              <button className="ghost-btn" onClick={() => exitDemo("landing")}>
                Back to Tark
              </button>
            </>
          ) : (
            <>
              <button className="primary" onClick={() => go("Home")}>
                Home <ArrowRight />
              </button>
              <button onClick={() => go("Memory")}>Things You Taught Tark</button>
            </>
          )}
        </div>
      </div>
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
        <div className="auth-left-top">
          <button
            className="brand-btn"
            onClick={() => {
              stopAuthTimer();
              go("landing");
            }}
          >
            <TarkLogo size={24} />
            <span>Tark</span>
          </button>
        </div>

        <div className="auth-art">
          <LossSurface
            reduceMotion={p.motion}
            lang={p.lang}
            themeKey={p.light ? 1 : 0}
          />
          <p>{L("Catch the flaw. Prove why.", "गलती पकड़ो। कारण साबित करो।", "Galti pakdo. Reason prove karo.")}</p>
        </div>
        <div className="auth-left-credit">
          <span>Powered by</span>
          <SarvamLogo />
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-utils">
          <span className="lang-select-wrap">
            <Languages />
            {select(p.lang, langs, (i) => (p.lang = i))}
          </span>
          {themeBtn("Switch theme")}
        </div>

        <div className="auth-box" key={authMode}>
          {!isVerify ? (
            <>
              <h1>
                {isReg
                  ? L("Create your account", "अपना अकाउंट बनाएँ", "Account banao")
                  : L("Welcome back", "फिर से स्वागत है", "Welcome back")}
              </h1>
              <p className="auth-sub">
                {isReg
                  ? L("Already have an account?", "पहले से अकाउंट है?", "Pehle se account hai?")
                  : L("New to Tark?", "Tark पर नए हैं?", "Tark par naye ho?")}{" "}
                <button
                  className="auth-inline-link"
                  disabled={authBusy || authSuccess}
                  onClick={() => {
                    authMode = isReg ? "signin" : "register";
                    authError = "";
                    authInfo = "";
                    authShowPw = false;
                    authConfirm = "";
                    render();
                  }}
                >
                  {isReg
                    ? L("Sign in", "साइन इन करें", "Sign in")
                    : L("Create account", "अकाउंट बनाएँ", "Account banao")}
                </button>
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
                  <label htmlFor="tark-email">{L("Email", "ईमेल")}</label>
                  <input
                    id="tark-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={authEmail}
                    onChange={(e) => {
                      authEmail = e.target.value;
                      authError = "";
                      render();
                    }}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="tark-password">{L("Password", "पासवर्ड")}</label>
                  <div className="pw-field">
                    <input
                      id="tark-password"
                      type={authShowPw ? "text" : "password"}
                      required
                      minLength={isReg ? 8 : 1}
                      maxLength={128}
                      autoComplete={isReg ? "new-password" : "current-password"}
                      placeholder={
                        isReg ? "8+ chars, letter & number" : "Enter password"
                      }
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
                      <span>{authPassword ? str.label : "Strength"}</span>
                    </div>

                    <div className="field-group">
                      <label htmlFor="tark-confirm">{L("Confirm password", "पासवर्ड दोहराएँ", "Password confirm karo")}</label>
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

                {authInfo && <p className="auth-info">{authInfo}</p>}
                {authError && (
                  <p className="auth-err" role="alert">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy || authSuccess}
                  className={
                    "primary auth-submit" + (authSuccess ? " is-done" : "")
                  }
                >
                  {authSuccess ? (
                    <>
                      <Check /> {isReg ? "Account ready" : "Signed in"}
                    </>
                  ) : authBusy ? (
                    <>
                      <Loader2 className="spin" />
                      {isReg ? "Sending code…" : "Signing in…"}
                    </>
                  ) : (
                    <>
                      {isReg
                        ? L("Create account", "अकाउंट बनाएँ", "Account banao")
                        : L("Sign in", "साइन इन करें", "Sign in")}
                      <ArrowRight />
                    </>
                  )}
                </button>
                {isReg && (
                  <p className="auth-hint">
                    {L("We’ll email you a 6-digit verification code.", "हम आपके ईमेल पर 6 अंकों का कोड भेजेंगे।", "Email par 6-digit code aayega.")}
                  </p>
                )}
              </form>
            </>
          ) : (
            <>
              <h1>Verify your email</h1>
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
                      style={{ animationDelay: i * 40 + "ms" }}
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

                {authInfo && <p className="auth-info">{authInfo}</p>}
                {authError && (
                  <p className="auth-err" role="alert">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy || authSuccess || authOtp.some((d) => !d)}
                  className={
                    "primary auth-submit" + (authSuccess ? " is-done" : "")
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
      <div className="page-head">
        <h2>{setup ? "Make Tark yours" : "Settings & accessibility"}</h2>
        <p>Configure language, track focus, voice, and your Sarvam API key.</p>
      </div>
      {!setup && (
        <div className="surface-panel">
          <div className="between">
            <div>
              <h4>Account</h4>
              <p className="profile-line">
                {userEmail || "Guest profile (not signed in)"}
              </p>
            </div>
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
        </div>
      )}
      <div className="surface-panel">
        <h4>Sarvam API key (BYOK)</h4>
        <p style={{ marginTop: 6 }}>
          {hasByok
            ? "Active in this tab. Requests use your key and bypass the shared daily limit."
            : configured && hosted && dailyLimit
              ? `Using hosted Tark AI (${dailyRemaining} of ${dailyLimit} units left today for this ${quotaScope === "account" ? "account" : "guest session"}, resets 00:00 IST).${quotaScope === "guest" ? " Sign in for a higher daily limit or paste your own key for unlimited runs." : " Paste your own key for unlimited runs."}`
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
            placeholder={
              hasByok ? "Key saved in this tab" : "Paste SARVAM_API_KEY"
            }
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
        <span className="byok-note">
          Stored only in sessionStorage for this browser tab. Never saved on our
          server.
        </span>
      </div>
      <div className="surface-panel">
        <h4>Language</h4>
        <div style={{ marginTop: 10 }}>
          {chips(langs, p.lang, (i) => {
            p.lang = i;
            save();
          })}
        </div>
        <h4 className="field-heading">Experience level</h4>
        {chips(learnerLevels, Math.min(2, Math.max(0, p.grade)), (i) => {
          p.grade = i;
          p.d = i;
          save();
        })}
        <h4 className="field-heading">Focus track</h4>
        {chips(subjects, p.subject, (i) => {
          p.subject = i;
          p.t = [0, 8, 12][i];
          save();
        })}
        <h4 className="field-heading">Learning goal</h4>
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
        <h4 className="field-heading">Preferences</h4>
        {Object.entries({
          light: "Light mode",
          motion: "Reduce motion",
          mute: "Mute Tark",
        }).map(([k, v]) => (
          <label className="check-row" key={k}>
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
            <span>{v}</span>
          </label>
        ))}
        <div className="row" style={{ marginTop: 14 }}>
          <label>Playback speed</label>
          {select(
            [0.75, 1, 1.25, 1.5].indexOf(p.speed),
            ["0.75×", "1×", "1.25×", "1.5×"],
            (i) => (p.speed = [0.75, 1, 1.25, 1.5][i]),
          )}
        </div>
        <p style={{ marginTop: 16, fontSize: 13.5 }}>
          {live()
            ? hasByok
              ? "Sarvam AI active using your BYOK key for this tab."
              : "Sarvam AI active. Answers, recordings and selected notes are sent to Sarvam."
            : "Sarvam AI is unavailable. Add your own key above or try again later."}
        </p>
        <div className="row" style={{ marginTop: 22 }}>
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
      </div>
    </div>
  );
}

function picker() {
  return (
    <div className="narrow">
      <div className="page-head">
        <small>Practice studio</small>
        <h2>{modeLabel(mode)}</h2>
        <p>{modeSummaries[mode]}</p>
      </div>
      <div className="surface-panel">
        <h4>Mode</h4>
        <div className="row" style={{ marginTop: 10 }}>
          {modes.map((_, i) => (
            <button
              key={i}
              className={mode === i ? "active" : ""}
              aria-pressed={mode === i}
              onClick={() => {
                mode = i;
                render();
              }}
            >
              {modeLabel(i)}
            </button>
          ))}
        </div>
        {mode === 1 ? (
          <p style={{ marginTop: 18 }}>
            Covers data leakage, training loops, causal attention, cross-entropy,
            eval mode, and DPO pipelines.
          </p>
        ) : (
          <>
            <h4 className="field-heading">{L("Track", "ट्रैक", "Track")}</h4>
            {chips(subjects, p.subject, (i) => {
              p.subject = i;
              p.t = [0, 8, 12][i];
            })}
            <h4 className="field-heading">{L("Topic", "अध्याय", "Topic")}</h4>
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
        <h4 className="field-heading">
          {mode === 3 ? "Mixed difficulty" : "Starting difficulty"}
        </h4>
        {mode !== 3 && chips(levels, p.d, (i) => (p.d = i))}
        <button
          className="wide primary"
          onClick={() => {
            save();
            start();
          }}
        >
          {L("Start session", "शुरू करें", "Shuru karo")}
          <ArrowRight />
        </button>
        {live() && mode === 0 && (
          <button className="wide" onClick={generate}>
            Generate a variation with Sarvam
          </button>
        )}
      </div>
    </div>
  );
}

function homeSkeleton() {
  const barHeights = ["28%", "52%", "22%", "70%", "42%", "30%", "84%"];
  return (
    <div
      className="home-grid"
      role="status"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="home-feed">
        <div className="home-header">
          <div style={{ flex: 1, minWidth: 220 }}>
            <span className="skel skel-title" />
            <span className="skel skel-sub skel-d1" />
          </div>
          <div className="home-cta-row">
            <span className="skel skel-btn skel-d1" />
            <span className="skel skel-btn-sm skel-d2" />
            <span className="skel skel-btn-sm skel-d2" style={{ width: 92 }} />
          </div>
        </div>

        <div className="home-telemetry" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div className="tele-cell" key={i}>
              <span className={"skel skel-tele-lbl skel-d" + i} />
              <span className={"skel skel-tele-val skel-d" + i} />
              <span className={"skel skel-tele-bar skel-d" + (i % 4)} />
            </div>
          ))}
        </div>

        <div className="home-tabs" aria-hidden="true">
          <span className="skel skel-tab" />
          <span className="skel skel-tab skel-d1" style={{ width: 92 }} />
        </div>

        <article className="specimen" aria-hidden="true">
          <div className="specimen-head">
            <span className="skel skel-meta-l" />
            <span className="skel skel-meta-r skel-d1" />
          </div>
          <div className="specimen-body">
            <span className="skel skel-q1 skel-d1" />
            <span className="skel skel-q2 skel-d2" />
            <span className="skel is-red skel-redline skel-d2" />
            <div className="claim-actions">
              <span className="skel skel-btn skel-d3" style={{ width: 176 }} />
              <span className="skel skel-meta-r skel-d4" />
            </div>
          </div>
          <div className="specimen-rubric">
            <span className="skel skel-rubric-bar skel-d2" />
          </div>
        </article>

        <div className="mode-matrix" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div className="mode-cell" key={i}>
              <span className={"skel skel-icon skel-d" + i} />
              <span className={"skel skel-mode-lbl skel-d" + i} />
              <span className={"skel skel-mode-sub skel-d" + i} />
            </div>
          ))}
        </div>

        <div className="log-section" aria-hidden="true">
          <span
            className="skel skel-meta-r skel-d1"
            style={{ marginBottom: 12, height: 15 }}
          />
          <div className="log-list">
            {[0, 1, 2].map((i) => (
              <div className="log-row" key={i}>
                <div style={{ flex: 1 }}>
                  <span className={"skel skel-log-title skel-d" + (i + 1)} />
                  <span className={"skel skel-log-sub skel-d" + (i + 1)} />
                </div>
                <span className={"skel skel-score skel-d" + (i + 2)} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <aside className="home-rail" aria-hidden="true">
        <div className="rail-block">
          <div className="rail-head">
            <span className="skel skel-pill" style={{ width: 72 }} />
            <span className="skel skel-pill" style={{ width: 42 }} />
          </div>
          <span className="skel skel-xp skel-d1" />
          <div className="week-bars">
            {barHeights.map((h, i) => (
              <div className="week-col" key={i}>
                <div className="week-track">
                  <i
                    className={"skel skel-wbar skel-d" + (i % 4)}
                    style={{ height: h }}
                  />
                </div>
                <span className="skel" style={{ width: 10, height: 10 }} />
              </div>
            ))}
          </div>
        </div>

        <div className="rail-block">
          <span className="skel skel-meta-r skel-d1" style={{ width: 96 }} />
          <div className="calib-rows">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={"skel skel-row-l skel-d" + (i % 4)}
                style={{ height: 16 }}
              />
            ))}
          </div>
        </div>

        <div className="rail-block">
          <span className="skel skel-meta-r skel-d1" style={{ width: 96 }} />
          <div className="focus-list">
            {[0, 1, 2, 3, 4].map((i) => (
              <div className="focus-row" key={i}>
                <span
                  className={"skel skel-row-l skel-d" + (i % 4)}
                  style={{ width: [66, 54, 78, 62, 70][i] + "%" }}
                />
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function home() {
  if ((quotaLoading || dashHolding) && homeTab === "focus") {
    return homeSkeleton();
  }
  const { due, queue, by, acc, master, xp } = stats();
  const h = history();
  const t = by.at(-1)?.t ?? p.t;
  const nextQ = choose(t, p.d);
  const { streak, todayCount, todayIdx, labels, counts, max } = streakAndWeek();
  const weekTotal = counts.reduce((s, n) => s + n, 0);
  const lv = 1 + Math.floor(xp / 500);
  const lvXp = xp % 500;
  const lvPct = Math.round((lvXp / 500) * 100);
  const verified = h.filter((x) => x.ok).length;
  const dueUrgent = due.filter((x) => x.miss?.conf === 2).length;
  const byMap = new Map(by.map((x) => [x.t, x]));
  const topicState = topics.map((_, i) => {
    const s = byMap.get(i);
    if (!s) return "new";
    if (s.rate >= 80 && s.n >= 2) return "mastered";
    if (s.rate < 50) return "weak";
    return "active";
  });

  const calibBuckets = ["Unsure", "Fairly sure", "Very sure"].map(
    (label, ci) => {
      const items = h.filter((x) => x.conf === ci);
      const rate = items.length
        ? Math.round(
            (items.filter((x) => x.ok).length / items.length) * 100,
          )
        : 0;
      const target = [35, 65, 90][ci];
      const overconfident = ci === 2 && items.length > 0 && rate < 75;
      return { label, n: items.length, rate, target, overconfident };
    },
  );
  const hasCalib = calibBuckets.some((b) => b.n > 0);
  const highConfMisses = h.filter((x) => !x.ok && x.conf === 2).length;

  const focusQueue = [
    ...by
      .slice()
      .sort((a, b) => a.rate - b.rate || a.n - b.n)
      .slice(0, 5)
      .map((x) => ({ name: x.name, t: x.t, stat: x })),
    ...[1, 0, 8, 9, 10, 12]
      .filter((ti) => !byMap.has(ti))
      .map((ti) => ({ name: topics[ti], t: ti, stat: undefined })),
  ].slice(0, 5);

  const modeMeta = ["64 cases", "6 pipelines", "Live probe", "Calibration"];
  const caseId = String((nextQ.id ?? 0) + 1).padStart(2, "0");

  return (
    <div className="home-grid home-reveal">
      <div className="home-feed">
        <div className="home-header">
          <div>
            <h1>
              {greetingTime()}, {greetingName()}
            </h1>
            <p>
              {L(
                "Pick a claim, find the flaw, and defend your call.",
                "एक दावा चुनें, गलती पकड़ें और कारण साबित करें।",
                "Ek claim chuno, galti pakdo aur apna reason prove karo.",
              )}
            </p>
          </div>
          <div className="home-cta-row">
            <button
              className="primary"
              onClick={() => {
                p.t = t;
                start(p.goal === "ML interviews" ? 2 : 0);
              }}
            >
              {h.length ? "Continue session" : "Start session"}
              <ArrowRight />
            </button>
            <button onClick={daily}>
              <Zap /> Daily 5
            </button>
            <button
              className="home-demo-btn"
              onClick={() => start(0, "Demo", bank.slice(0, 2))}
            >
              <Play /> 60s demo
            </button>
          </div>
        </div>

        <section className="home-telemetry" aria-label="Workspace telemetry">
          <div className="tele-cell">
            <span className="tele-label">Accuracy</span>
            <div className="tele-value">{h.length ? `${acc}%` : "—"}</div>
            <div className="tele-sub">
              {h.length ? `${verified}/${h.length} verified` : "No checks yet"}
            </div>
            <div className="tele-track" aria-hidden="true">
              <i
                className="is-good"
                style={{ width: h.length ? `${acc}%` : "0%" }}
              />
            </div>
          </div>

          <button
            type="button"
            className="tele-cell is-btn"
            onClick={() => {
              homeTab = "topics";
              render();
            }}
          >
            <span className="tele-label">Mastered</span>
            <div className="tele-value">
              {master}
              <small>/16</small>
            </div>
            <div className="tele-sub">{by.length} topics explored</div>
            <div className="topic-pips" aria-hidden="true">
              {topicState.map((st, idx) => (
                <i
                  key={idx}
                  className={"pip is-" + st}
                  title={topics[idx]}
                />
              ))}
            </div>
          </button>

          <button
            type="button"
            className="tele-cell is-btn"
            onClick={() => go("Notebook")}
          >
            <span className="tele-label">Due review</span>
            <div className="tele-value">
              {due.length}
              <small>/{queue.length}</small>
            </div>
            <div className={"tele-sub" + (dueUrgent ? " is-bad" : "")}>
              {dueUrgent
                ? `${dueUrgent} overconfident`
                : queue.length
                  ? `${queue.length} queued`
                  : "Queue clear"}
            </div>
            <div className="tele-track" aria-hidden="true">
              <i
                className={dueUrgent ? "is-bad" : "is-ink"}
                style={{
                  width: queue.length
                    ? `${Math.round((due.length / queue.length) * 100)}%`
                    : "0%",
                }}
              />
            </div>
          </button>

          <button
            type="button"
            className="tele-cell is-btn"
            onClick={() => go("Progress")}
          >
            <span className="tele-label">Streak</span>
            <div className="tele-value">
              {streak}
              <small>d</small>
            </div>
            <div className="tele-sub">
              Lv {lv} · {xp} XP
            </div>
            <div className="tele-track" aria-hidden="true">
              <i className="is-accent" style={{ width: `${lvPct}%` }} />
            </div>
          </button>
        </section>

        <div className="home-tabs" role="tablist" aria-label="Dashboard view">
          <button
            role="tab"
            aria-selected={homeTab === "focus"}
            className={"home-tab" + (homeTab === "focus" ? " is-active" : "")}
            onClick={() => {
              homeTab = "focus";
              render();
            }}
          >
            Focus <span>{due.length || queue.length || 4}</span>
          </button>
          <button
            role="tab"
            aria-selected={homeTab === "topics"}
            className={"home-tab" + (homeTab === "topics" ? " is-active" : "")}
            onClick={() => {
              homeTab = "topics";
              render();
            }}
          >
            All topics <span>{topics.length}</span>
          </button>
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

        {homeTab === "focus" ? (
          <>
            <article className="specimen">
              <span className="specimen-wedge" aria-hidden="true" />
              <div className="specimen-head">
                <div className="specimen-id-row">
                  <span className="specimen-id">CASE #{caseId}</span>
                  <span className="specimen-topic">{topics[t]}</span>
                  <span className="specimen-sep" aria-hidden="true">/</span>
                  <span>{levels[nextQ.d]}</span>
                </div>
                <span className="specimen-track">
                  {subject(t)} · {nextQ.kind}
                </span>
              </div>
              <div className="specimen-body">
                <h2>{nextQ.ask}</h2>
                <div className="specimen-diff">
                  <span className="diff-gutter" aria-hidden="true">
                    −
                  </span>
                  <span className="diff-text">{nextQ.wrong}</span>
                </div>
                <div className="claim-actions">
                  <button
                    className="accent"
                    onClick={() => {
                      p.t = t;
                      start(0, "Practice", [
                        nextQ,
                        ...bank
                          .filter((x) => x.t === t && x.id !== nextQ.id)
                          .slice(0, 2),
                      ]);
                    }}
                  >
                    Challenge this claim <ArrowRight />
                  </button>
                  <button
                    className="link-btn"
                    onClick={() => {
                      mode = 1;
                      start(1);
                    }}
                  >
                    Debug a pipeline
                  </button>
                </div>
              </div>
              <div className="specimen-rubric">
                <div className="rubric-bar" aria-hidden="true">
                  <i style={{ width: "30%" }} className="is-r1" />
                  <i style={{ width: "35%" }} className="is-r2" />
                  <i style={{ width: "25%" }} className="is-r3" />
                  <i style={{ width: "10%" }} className="is-r4" />
                </div>
                <div className="rubric-legend">
                  <span>Detection 30</span>
                  <span className="is-key">Reasoning 35</span>
                  <span>Correction 25</span>
                  <span>Clarity 10</span>
                </div>
              </div>
            </article>

            <div className="mode-matrix" aria-label="Practice modes">
              {modes.map((_, i) => {
                const Icon = modeIcons[i];
                return (
                  <button
                    key={i}
                    className="mode-cell"
                    onClick={() => {
                      mode = i;
                      go("Practice");
                    }}
                  >
                    <div className="mode-cell-top">
                      <span className="mode-icon-box" aria-hidden="true">
                        <Icon />
                      </span>
                      <span className="mode-meta">{modeMeta[i]}</span>
                      <ArrowUpRight className="mode-arrow" aria-hidden="true" />
                    </div>
                    <strong>{modeLabel(i)}</strong>
                    <p>{modeSummaries[i]}</p>
                  </button>
                );
              })}
            </div>

            <div className="log-section">
              <div className="section-row">
                <h4>Recent checks</h4>
                {h.length > 0 && (
                  <button className="link-btn" onClick={() => go("Progress")}>
                    Full report <ArrowRight />
                  </button>
                )}
              </div>
              {h.length ? (
                <div className="log-list">
                  {h
                    .slice(-6)
                    .reverse()
                    .map((x) => {
                      const slip = !x.ok && x.conf === 2;
                      return (
                        <button
                          type="button"
                          className="log-row"
                          key={x.time}
                          onClick={() => go(x.ok ? "Progress" : "Notebook")}
                        >
                          <span
                            className={
                              "log-mark " + (x.ok ? "is-good" : "is-bad")
                            }
                            aria-hidden="true"
                          >
                            {x.ok ? <Check /> : <X />}
                          </span>
                          <div className="log-body">
                            <div className="log-meta-line">
                              <strong>{topicOf(x.q)}</strong>
                              <span>{modeLabel(x.m ?? 0)}</span>
                              {slip && (
                                <em className="log-slip">High-conf slip</em>
                              )}
                            </div>
                            <p>{x.shown?.ask}</p>
                          </div>
                          <div className="log-right">
                            <span
                              className={
                                "log-score-num " +
                                (x.ok ? "is-good" : "is-bad")
                              }
                            >
                              {x.score}
                              <small>/100</small>
                            </span>
                            <span className="log-mini-bar" aria-hidden="true">
                              <i
                                className={x.ok ? "is-good" : "is-bad"}
                                style={{ width: Math.max(6, x.score) + "%" }}
                              />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              ) : (
                <div className="empty-line">
                  <span>
                    No checks logged yet. Open the case above or run the
                    60-second demo to generate your first scored proof report.
                  </span>
                  <button
                    className="link-btn"
                    onClick={() => start(0, "Demo", bank.slice(0, 2))}
                  >
                    Run demo <ArrowRight />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="topics-list">
            {subjects.map((trackName, ti) => {
              const items = topics
                .map((name, i) => ({
                  name,
                  i,
                  stat: byMap.get(i),
                }))
                .filter((x) => subject(x.i) === trackName);
              const doneCount = items.filter((x) => x.stat).length;
              const masteredCount = items.filter(
                (x) => x.stat && x.stat.rate >= 80 && x.stat.n >= 2,
              ).length;
              return (
                <div className="topic-group" key={trackName}>
                  <div className="topic-group-head">
                    <h4>{trackName}</h4>
                    <span className="topic-group-meta">
                      {doneCount}/{items.length} explored
                      {masteredCount ? ` · ${masteredCount} mastered` : ""}
                    </span>
                  </div>
                  <div className="topic-table">
                    {items.map(({ name, i, stat }) => {
                      const tone = !stat
                        ? "is-new"
                        : stat.rate >= 80
                          ? "is-good"
                          : stat.rate >= 50
                            ? "is-accent"
                            : "is-bad";
                      return (
                        <button
                          key={name}
                          className="topic-row-btn"
                          onClick={() => {
                            p.t = i;
                            p.subject = ti;
                            save();
                            start(0);
                          }}
                        >
                          <span className="topic-name">{name}</span>
                          <span className="topic-meta">
                            {stat ? `${stat.rate}% · ${stat.n}x` : "4 cases"}
                          </span>
                          <span className="topic-bar" aria-hidden="true">
                            <i
                              className={tone}
                              style={{ width: (stat ? stat.rate : 0) + "%" }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <aside className="home-rail">
        <div className="rail-block">
          <div className="rail-head">
            <h4>This week</h4>
            <span className="rail-pill">
              {streak}d streak
            </span>
          </div>
          <div className="rail-metric-row">
            <div className="rail-xp">{weekTotal}</div>
            <div className="rail-metric-cap">
              <strong>checks logged</strong>
              <span>
                {todayCount
                  ? `${todayCount} today`
                  : "Start one today"}
              </span>
            </div>
          </div>
          <div className="week-bars" aria-label="Weekly activity">
            {labels.map((lbl, idx) => (
              <div
                className={"week-col" + (idx === todayIdx ? " is-today" : "")}
                key={idx}
                title={`${lbl}: ${counts[idx]} checks`}
              >
                <span className="week-count">
                  {counts[idx] ? counts[idx] : ""}
                </span>
                <div className="week-track">
                  <i
                    style={{
                      height: counts[idx]
                        ? Math.max(18, (counts[idx] / max) * 100) + "%"
                        : "0%",
                    }}
                    className={counts[idx] ? "has-data" : ""}
                  />
                </div>
                <span className="week-lbl">{lbl}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rail-block">
          <div className="rail-head">
            <h4>Calibration</h4>
            <small className={highConfMisses ? "is-bad" : ""}>
              {highConfMisses
                ? `${highConfMisses} slip${highConfMisses === 1 ? "" : "s"}`
                : "Confidence"}
            </small>
          </div>
          {hasCalib ? (
            <div className="calib-rows">
              {calibBuckets.map((b) => (
                <div className="calib-row" key={b.label}>
                  <div className="calib-row-head">
                    <span>{b.label}</span>
                    <b>{b.n ? `${b.rate}% · ${b.n}x` : "—"}</b>
                  </div>
                  <div className="calib-track" aria-hidden="true">
                    <i
                      className={
                        b.overconfident
                          ? "is-bad"
                          : b.n
                            ? "is-good"
                            : ""
                      }
                      style={{ width: b.n ? `${b.rate}%` : "0%" }}
                    />
                    <span
                      className="calib-target"
                      style={{ left: `${b.target}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rail-empty">
              Complete a Trust or Doubt check to compare stated confidence
              against real accuracy.
            </p>
          )}
        </div>

        <div className="rail-block">
          <div className="rail-head">
            <h4>{by.length ? "Focus queue" : "Suggested topics"}</h4>
            <button
              className="link-btn"
              onClick={() => {
                homeTab = "topics";
                render();
              }}
            >
              All 16
            </button>
          </div>
          <div className="focus-list">
            {focusQueue.map((qt) => {
              const rate = qt.stat?.rate ?? 0;
              const tone = !qt.stat
                ? "is-new"
                : rate >= 80
                  ? "is-good"
                  : rate >= 50
                    ? "is-accent"
                    : "is-bad";
              return (
                <button
                  key={qt.name}
                  className="focus-row"
                  onClick={() => {
                    p.t = qt.t;
                    p.subject = qt.t < 8 ? 0 : qt.t < 12 ? 1 : 2;
                    save();
                    start(0);
                  }}
                >
                  <div className="focus-row-top">
                    <span>{qt.name}</span>
                    <small>{qt.stat ? `${rate}%` : "New"}</small>
                  </div>
                  <span className="focus-bar" aria-hidden="true">
                    <i className={tone} style={{ width: `${rate}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="rail-engine"
          onClick={() => go("Settings")}
        >
          <div>
            <strong>Sarvam AI</strong>
            <span>
              {quotaLoading && !getByok()
                ? "Checking quota…"
                : getByok()
                  ? "BYOK active"
                  : hosted && dailyLimit
                    ? `${dailyRemaining}/${dailyLimit} calls left`
                    : "Configure key"}
            </span>
          </div>
          <ChevronRight aria-hidden="true" />
        </button>
      </aside>
    </div>
  );
}

function notebook() {
  const mem = screenName === "Memory";
  const list = mem
    ? history()
        .filter((x) => x.ok && !x.correct && x.m !== 3)
        .reverse()
    : stats().queue;
  return (
    <div className="narrow">
      <div className="page-head">
        <h2>{mem ? "Things You Taught Tark" : "Mistake notebook"}</h2>
        <p>
          {mem
            ? "Tark retrieves these corrections on later transfer tasks. The underlying model is not retrained."
            : "Review after 1, 3, 7, and 14 days. High-confidence slips appear first."}
        </p>
        <div className="home-tabs" style={{ marginTop: 18 }}>
          <button
            className={"home-tab" + (!mem ? " is-active" : "")}
            onClick={() => go("Notebook")}
          >
            Mistakes <span>{stats().queue.length}</span>
          </button>
          <button
            className={"home-tab" + (mem ? " is-active" : "")}
            onClick={() => go("Memory")}
          >
            Memory{" "}
            <span>
              {history().filter((x) => x.ok && !x.correct && x.m !== 3).length}
            </span>
          </button>
        </div>
      </div>
      {!list.length && (
        <div className="surface-panel">
          <p style={{ marginBottom: 14 }}>No entries yet.</p>
          <button className="primary" onClick={() => go("Home")}>
            Practise now <ArrowRight />
          </button>
        </div>
      )}
      {list.map((r: any) => {
        const x = r.miss || r;
        const q = x.shown;
        return (
          <div className="surface-panel" key={r.time}>
            <small>
              {q.kind}
              {mem
                ? ""
                : (x.conf === 2 ? " · Priority" : "") +
                  " · " +
                  new Date(r.due).toLocaleDateString()}
            </small>
            <h3 style={{ marginTop: 6 }}>
              {q.ask}
            </h3>
            <p style={{ marginTop: 8 }}>
              You: {x.response || ["Doubt", "Trust"][x.choice]}
            </p>
            <div className="good">
              <Check />
              <span>{q.right}</span>
            </div>
            <p style={{ marginBottom: 16 }}>{q.why}</p>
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
          </div>
        );
      })}
    </div>
  );
}

function analytics() {
  const { by, master, acc, xp } = stats();
  const h = history();
  const a = h.filter((x) => x.m !== 3);
  const wins = a.filter((x) => x.ok && !x.correct);
  return (
    <div className="narrow">
      <div className="page-head">
        <h2>Learning analytics</h2>
        <p>Accuracy, explanation quality, and calibration over time.</p>
      </div>
      {!h.length ? (
        <div className="surface-panel">
          <p style={{ marginBottom: 14 }}>
            Complete a challenge to see your first report.
          </p>
          <button className="primary" onClick={() => go("Practice")}>
            Start a session <ArrowRight />
          </button>
        </div>
      ) : (
        <div className="surface-panel">
          <div className="metrics" style={{ borderTop: 0, paddingTop: 4 }}>
            <div>
              <b>Lv {1 + Math.floor(xp / 500)}</b>
              <label>{xp} XP</label>
            </div>
            <div>
              <b>{acc}%</b>
              <label>Accuracy</label>
            </div>
            <div>
              <b>{master}/16</b>
              <label>Mastered</label>
            </div>
            <div>
              <b>
                {a.length
                  ? mean(a.map((x) => (100 * (x.parts[1] + x.parts[3])) / 45)) +
                    "%"
                  : "—"}
              </b>
              <label>Explanation</label>
            </div>
          </div>
          <h4 className="field-heading">Recent scores (last 20)</h4>
          <div className="bars">
            {h.slice(-20).map((x) => (
              <span
                key={x.time}
                title={x.score + "%"}
                style={{ height: Math.max(4, x.score) + "%" }}
              />
            ))}
          </div>
          <p style={{ marginBottom: 14 }}>
            Strongest: <strong>{by[0].name}</strong> · Review next:{" "}
            <strong>{by.at(-1).name}</strong>
          </p>
          {by.map((x) => (
            <div className="list-item" key={x.t}>
              <div className="between">
                <span>{x.name}</span>
                <small>
                  {x.rate}% ({x.n} attempts)
                </small>
              </div>
              <progress value={x.rate} max="100" style={{ marginBottom: 2 }} />
            </div>
          ))}
          <h4 className="field-heading">Achievements</h4>
          <div className="row">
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
                    (x) =>
                      [6, 8, 9, 10].includes(x.t) && x.n >= 3 && x.rate >= 90,
                  ),
                  new Set(wins.map((x) => x.q.kind)).size >= 4,
                  a.some((x) => x.score === 100),
                  wins.length >= 10,
                ][i] && (
                  <div className="callout" key={i} style={{ margin: 0 }}>
                    <Check />
                    <span>{v}</span>
                  </div>
                ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function notes() {
  const page = p.notes[pageIndex];
  return (
    <div className="narrow">
      <div className="page-head">
        <h2>Study materials</h2>
        <p>
          Upload a PDF, PNG, or JPG ({hosted ? 4 : 5} MB max). Sarvam parses the
          first 20 pages so you can turn notes into reasoning checks.
        </p>
      </div>
      <div className="surface-panel">
        {live() ? (
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => {
              const file = e.target.files?.[0];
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
                p.notes = pages.map((r: any) => ({
                  ...r,
                  name: file.name + " • p. " + r.number,
                }));
                save();
              });
            }}
          />
        ) : (
          <p>Enable Sarvam in Settings to upload notes.</p>
        )}
        {page && (
          <div className="ruled-block" style={{ marginTop: 20 }}>
            <div className="between" style={{ marginBottom: 10 }}>
              <h4>Material</h4>
              {select(
                pageIndex,
                p.notes.map((r: any) => r.name),
                (i) => (pageIndex = i),
              )}
            </div>
            <div className="callout">
              <span>
                OCR may be uncertain. Check formulas, names, and numbers against
                the original document.
              </span>
            </div>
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
                className="primary"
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
                <h4 className="field-heading">
                  Select a topic to generate a question
                </h4>
                <div className="row">
                  {page.topics.map((s: string) => (
                    <button
                      key={s}
                      disabled={!live()}
                      onClick={() =>
                        wait("Creating question…", async () => {
                          const q = await ai("question", {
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
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActiveNavIcon({ name }: { name: string }) {
  if (name === "Home") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.68 2.86a1 1 0 0 0-1.36 0l-8.1 7.42A1 1 0 0 0 3 11.02V20a2 2 0 0 0 2 2h4.25v-5.75A1.25 1.25 0 0 1 10.5 15h3a1.25 1.25 0 0 1 1.25 1.25V22H19a2 2 0 0 0 2-2v-8.98a1 1 0 0 0-.32-.74l-8-7.42Z" />
      </svg>
    );
  }
  if (name === "Practice") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z"
        />
        <circle cx="12" cy="12" r="3.6" />
      </svg>
    );
  }
  if (name === "Notebook") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M6.8 2.5A2.8 2.8 0 0 0 4 5.3v13.4a2.8 2.8 0 0 0 2.8 2.8h10.4a2.8 2.8 0 0 0 2.8-2.8V5.3a2.8 2.8 0 0 0-2.8-2.8H6.8ZM8 7.5a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H9a1 1 0 0 1-1-1Zm0 4a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H9a1 1 0 0 1-1-1Zm1 3a1 1 0 1 0 0 2h3.5a1 1 0 1 0 0-2H9Z"
        />
      </svg>
    );
  }
  if (name === "Memory") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M9.5 3.2A3.1 3.1 0 0 0 6.5 5.6a3 3 0 0 0-2.3 2.9c0 .4.08.78.23 1.13A3.2 3.2 0 0 0 3 12.3a3.2 3.2 0 0 0 1.4 2.65A3.1 3.1 0 0 0 7.2 19a3.1 3.1 0 0 0 4 1.65V4.05A3.1 3.1 0 0 0 9.5 3.2Z" />
        <path d="M14.5 3.2a3.1 3.1 0 0 0-1.7.85v16.6A3.1 3.1 0 0 0 16.8 19a3.1 3.1 0 0 0 2.8-4.05A3.2 3.2 0 0 0 21 12.3a3.2 3.2 0 0 0-1.43-2.67c.15-.35.23-.73.23-1.13a3 3 0 0 0-2.3-2.9 3.1 3.1 0 0 0-3-2.4Z" />
      </svg>
    );
  }
  if (name === "Notes") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.74 3.06a1 1 0 0 0-1.48 0l-4.5 5a1 1 0 0 0 .74 1.67h2.75v4.97a1.75 1.75 0 1 0 3.5 0V9.73h2.75a1 1 0 0 0 .74-1.67l-4.5-5Z" />
        <path d="M4.2 15.2a1.1 1.1 0 0 1 1.1 1.1v1.4a1.2 1.2 0 0 0 1.2 1.2h11a1.2 1.2 0 0 0 1.2-1.2v-1.4a1.1 1.1 0 1 1 2.2 0v1.4a3.4 3.4 0 0 1-3.4 3.4h-11a3.4 3.4 0 0 1-3.4-3.4v-1.4a1.1 1.1 0 0 1 1.1-1.1Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="3.8" y="12.5" width="4.2" height="8" rx="1.4" />
      <rect x="9.9" y="3.5" width="4.2" height="17" rx="1.4" />
      <rect x="16" y="8.2" width="4.2" height="12.3" rx="1.4" />
    </svg>
  );
}

const navItems: { key: string; label: string; Icon: any; hideSm?: boolean }[] = [
  { key: "Home", label: "Home", Icon: House },
  { key: "Practice", label: "Practice", Icon: Target },
  { key: "Notebook", label: "Notebook", Icon: NotebookPen },
  { key: "Memory", label: "Memory", Icon: Brain, hideSm: true },
  { key: "Notes", label: "Notes", Icon: Upload },
  { key: "Progress", label: "Progress", Icon: ChartNoAxesColumn },
];

let activeThemeVt: {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition: () => void;
} | null = null;
let themeFadeTimer = 0;

function applyTheme() {
  const isDark = !p.light;
  const rootEl = document.documentElement;
  rootEl.classList.toggle("dark", isDark);
  rootEl.classList.toggle("still", !!p.motion);
  rootEl.lang = p.lang === 1 ? "hi" : "en";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isDark ? "#0e1014" : "#f7f7f4");
}

function toggleTheme(e: React.MouseEvent<HTMLButtonElement>) {
  const goingDark = p.light;
  const btn = e.currentTarget;
  const rect = btn.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const endR = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const reduced =
    !!p.motion ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
      skipTransition: () => void;
    };
  };

  if (activeThemeVt) {
    try {
      activeThemeVt.skipTransition();
    } catch {}
    activeThemeVt = null;
  }

  p.light = !goingDark;
  save();

  if (reduced) {
    render();
    return;
  }

  const rootEl = document.documentElement;
  if (!doc.startViewTransition) {
    window.clearTimeout(themeFadeTimer);
    rootEl.classList.add("theme-fade");
    render();
    themeFadeTimer = window.setTimeout(() => {
      rootEl.classList.remove("theme-fade");
    }, 320);
    return;
  }

  const dirClass = goingDark ? "theme-to-dark" : "theme-to-light";
  rootEl.classList.remove("theme-to-dark", "theme-to-light");
  rootEl.classList.add("theme-switching", dirClass);

  const vt = doc.startViewTransition(() => {
    flushSync(() => {
      render();
    });
  });
  activeThemeVt = vt;

  vt.ready
    .then(() => {
      const from = goingDark
        ? `circle(0px at ${x}px ${y}px)`
        : `circle(${endR}px at ${x}px ${y}px)`;
      const to = goingDark
        ? `circle(${endR}px at ${x}px ${y}px)`
        : `circle(0px at ${x}px ${y}px)`;
      rootEl.animate(
        { clipPath: [from, to] },
        {
          duration: 560,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both",
          pseudoElement: goingDark
            ? "::view-transition-new(root)"
            : "::view-transition-old(root)",
        },
      );
    })
    .catch(() => {});

  vt.finished
    .finally(() => {
      if (activeThemeVt === vt) {
        activeThemeVt = null;
        rootEl.classList.remove("theme-switching", dirClass);
      }
    });
}

function themeBtn(label: string, withTitle = false) {
  return (
    <button
      className={"icon-btn theme-btn" + (p.light ? "" : " is-dark")}
      title={withTitle ? label : undefined}
      aria-label={label}
      aria-pressed={!p.light}
      onClick={toggleTheme}
    >
      <span className="theme-btn-icons" aria-hidden="true">
        <Moon className="t-moon" />
        <Sun className="t-sun" />
      </span>
    </button>
  );
}

function render() {
  const land = screenName === "landing";
  const isAuth = screenName === "Auth";
  const isHome = screenName === "Home";
  const inDemo =
    g?.kind === "Demo" && ["game", "result", "report"].includes(screenName);
  const content = (
    {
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
    } as Record<string, () => any>
  )[screenName];
  const initial = (userEmail ? userEmail[0] : "G").toUpperCase();
  applyTheme();

  root.render(
    <>
      {land && (
        <header
          className={
            "site-header" +
            (authBooting ? " is-scanning" : "") +
            (headerDetached ? " is-detached" : "")
          }
          inert={!!busy}
        >
          <div className="site-header-inner">
            <button className="brand-btn" onClick={() => go("landing")}>
              <TarkLogo size={24} />
              <span>Tark</span>
            </button>
            <nav className="site-links" aria-label={L("Explore Tark", "तर्क देखें", "Tark explore karo")}>
              <a href="#examples">{L("Examples", "उदाहरण", "Examples")}</a>
              <a href="#modes">{L("Practice modes", "अभ्यास के तरीके", "Practice modes")}</a>
              <a href="#topics">{L("Topics", "विषय", "Topics")}</a>
            </nav>
            <div className="site-nav-tools">
              <span className="lang-select-wrap">
                <Languages />
                {select(p.lang, langs, (i) => (p.lang = i))}
              </span>
              {themeBtn(L("Switch theme", "थीम बदलें", "Theme badlo"))}
              {authBooting ? (
                calibCta("nav")
              ) : (
                <button
                  className="primary nav-signin btn-settle"
                  onClick={() => (userEmail ? go("Home") : openAuth("signin"))}
                >
                  {userEmail
                    ? L("Dashboard", "डैशबोर्ड", "Dashboard")
                    : L("Sign in", "साइन इन करें", "Sign in")}
                  <ArrowRight />
                </button>
              )}
            </div>
          </div>
        </header>
      )}
      {isAuth || land ? (
        <main className={isAuth ? "is-auth" : "is-landing"}>
          <fieldset disabled={!!busy}>{content()}</fieldset>
        </main>
      ) : inDemo ? (
        <div className="demo-shell">
          <header
            className={
              "site-header demo-header" +
              (headerDetached ? " is-detached" : "")
            }
            inert={!!busy}
          >
            <div className="demo-header-inner">
              <div className="demo-brand">
                <button className="brand-btn" onClick={() => exitDemo()}>
                  <TarkLogo size={24} />
                  <span>Tark</span>
                </button>
                <span className="demo-sep" aria-hidden="true">/</span>
                <small className="demo-label">{L("60s demo", "60-सेकंड डेमो", "60s demo")}</small>
              </div>
              <div className="site-nav-tools">
                <button
                  className="icon-btn"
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
                {themeBtn("Switch theme")}
                <button className="ghost-btn demo-exit" onClick={() => exitDemo()}>
                  {L("Exit demo", "डेमो बंद करें", "Demo band karo")}
                  <X />
                </button>
              </div>
            </div>
          </header>
          <main className="demo-main">
            <fieldset disabled={!!busy}>{content()}</fieldset>
          </main>
          <footer className="app-footer">
            <div className="footer-credit">
              <span>Powered by</span>
              <SarvamLogo />
            </div>
          </footer>
        </div>
      ) : (
        <div className="app-shell">
          <div className="mobile-bar">
            <button className="brand-btn" onClick={() => go("landing")}>
              <TarkLogo size={22} />
              <span>Tark</span>
            </button>
            <div className="row" style={{ gap: 4 }}>
              {themeBtn("Switch theme")}
              <button
                className="icon-btn"
                aria-label="Settings"
                onClick={() => go("Settings")}
              >
                <Settings />
              </button>
            </div>
          </div>

          <aside className="sidebar" aria-label="Primary navigation">
            <div className="sidebar-top">
              <button className="brand-btn" onClick={() => go("landing")}>
                <TarkLogo size={24} />
                <span>Tark</span>
              </button>
            </div>
            <nav className="sidebar-nav">
              {navItems.map(({ key, label, Icon, hideSm }) => {
                const active = key === screenName;
                const sbDue = key === "Notebook" ? stats().due : null;
                const dueNav = sbDue ? sbDue.length : 0;
                const urgentNav =
                  !!sbDue && sbDue.some((x) => x.miss?.conf === 2);
                return (
                  <button
                    key={key}
                    aria-label={label}
                    aria-current={active ? "page" : undefined}
                    className={
                      "sb-link" +
                      (active ? " is-active" : "") +
                      (hideSm ? " sb-link-hide-sm" : "")
                    }
                    onClick={() => go(key)}
                  >
                    {active ? <ActiveNavIcon name={key} /> : <Icon />}
                    <span>{label}</span>
                    {dueNav > 0 && (
                      <em
                        className={
                          "sb-badge" + (urgentNav ? " is-bad" : "")
                        }
                      >
                        {dueNav}
                      </em>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="sidebar-bottom">
              {(quotaLoading || dashHolding) && !getByok() ? (
                <div className="sb-quota" aria-hidden="true">
                  <span className="skel skel-sb-label" />
                  <span className="skel skel-sb-bar skel-d1" />
                </div>
              ) : (
                hosted &&
                dailyLimit > 0 && (
                  <div className="sb-quota">
                    <span>
                      {getByok()
                        ? "BYOK active"
                        : `${dailyRemaining}/${dailyLimit} daily calls`}
                    </span>
                    <div className="sb-quota-bar">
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
                )
              )}
              <div className="sb-account-row">
                <button
                  className="sb-account"
                  title={userEmail || "Guest — sign in"}
                  onClick={() =>
                    userEmail ? go("Settings") : openAuth("signin")
                  }
                >
                  <span className="sb-avatar">{initial}</span>
                  <span className="sb-email">{userEmail || "Guest"}</span>
                </button>
              </div>
              <div className="sb-tools">
                <button
                  className="icon-btn"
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
                {themeBtn("Switch theme", true)}
                <button
                  className="icon-btn"
                  title="Settings"
                  aria-label="Settings"
                  onClick={() => go("Settings")}
                >
                  <Settings />
                </button>
              </div>
            </div>
          </aside>

          <main className={"app-main" + (isHome ? " is-home-main" : "")}>
            <fieldset disabled={!!busy}>{content()}</fieldset>
            <footer className="app-footer">
              <div className="footer-credit">
                <span>Powered by</span>
                <SarvamLogo />
              </div>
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
  if (land) {
    requestAnimationFrame(observeLandingReveals);
  }
}

let headerDetached = false;
function syncHeaderDetach() {
  const y = window.scrollY || 0;
  const next = headerDetached ? y > 6 : y > 20;
  if (next !== headerDetached) {
    headerDetached = next;
    document
      .querySelectorAll(".site-header")
      .forEach((el) => el.classList.toggle("is-detached", next));
  }
}

window.addEventListener("scroll", syncHeaderDetach, { passive: true });
window.addEventListener("resize", syncHeaderDetach, { passive: true });
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && showSignOut) {
    showSignOut = false;
    render();
  }
});

syncHeaderDetach();
render();

const bootUnlock = setTimeout(() => {
  if (authBooting) {
    authBooting = false;
    quotaLoading = false;
    render();
  }
}, 5000);

Promise.all([
  api("state"),
  authCall("me").catch(() => ({ ok: false, data: { configured: false } })),
])
  .then(([r, a]) => {
    clearTimeout(bootUnlock);
    hosted = !!r.hosted;
    dailyLimit = Number(r.dailyLimit) || 0;
    dailyRemaining = Number(r.dailyRemaining) || 0;
    quotaScope = r.quotaScope === "account" ? "account" : "guest";
    authBooting = false;
    quotaLoading = false;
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
        if (saved.themeV !== THEME_VERSION) {
          p.light = true;
          p.themeV = THEME_VERSION;
          localStorage.setItem(profileKey(userEmail), JSON.stringify(p));
        }
      } catch {}
    } else {
      Object.assign(p, r.data);
      if (r.data?.themeV !== THEME_VERSION) {
        p.light = true;
        p.themeV = THEME_VERSION;
      }
    }
    configured = r.configured;
    render();
  })
  .catch(() => {
    clearTimeout(bootUnlock);
    authBooting = false;
    quotaLoading = false;
    error = "Local server unreachable. Changes may not persist.";
    render();
  });
