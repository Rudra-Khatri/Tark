import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import {
  ArrowRight,
  Play,
  Languages,
  Sun,
  Moon,
  Settings,
  Brain,
  ScanSearch,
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
  RotateCcw,
  Eye,
  EyeOff,
  Loader2,
  Zap,
  Flame,
  Lock,
  Compass,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ArrowLeft,
  Trophy,
  KeyRound,
  Target,
  Cpu,
  FileText,
  Sparkles,
  Trash2,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/geist-mono";
import "./style.css";
import { Tark } from "./Tark";
import { HalftoneWave } from "./HalftoneWave";
import { Tutorial } from "./Tutorial";
import { TarkLogo } from "./TarkLogo";
import {
  IconHome,
  IconPractice,
  IconNotebook,
  IconMemory,
  IconNotes,
  IconProgress,
  IconPanel,
  IconGuide,
  TopicGlyph,
  ModeEmblem,
  TrackEmblem,
  AchievementSeal,
  RankMark,
  StudioPosterArt,
  TopicDeckBadge,
} from "./TarkIcons";

function BrandArt({
  name,
  className = "",
  alt = "",
}: {
  name: "notebook-empty" | "progress-empty" | "notes-upload";
  className?: string;
  alt?: string;
}) {
  return (
    <span className={"brand-art-wrap " + className} aria-hidden={!alt}>
      <img
        className="brand-art brand-art-light"
        src={`/brand/${name}-light.webp`}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
      <img
        className="brand-art brand-art-dark"
        src={`/brand/${name}-dark.webp`}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
import { SarvamLogo } from "./SarvamLogo";
import { bank, practicePool, trustRound, verdicts, subjects, subject, topics, levels, learnerLevels } from "./bank";
import { Q, api, broken, mean, modes, pipelineCount, getByok, setByok, onQuota, getLastPagesTotal } from "./engine";
import { ErrorBoundary } from "./ErrorBoundary";
import { LeaderboardView, type LocalArenaStats } from "./Leaderboard";
import { toSpokenText, truncateForSpeech } from "./speech";
import {
  curriculum,
  lessonQuestions,
  pathState,
  DAILY_XP_GOAL,
  Lesson,
} from "./curriculum";
import { ChapterPosterArt, AtlasElevationMap } from "./PathChapterArt";
import { playSfx, warmSfx } from "./sfx";
import {
  buildAlignmentPlan,
  startHighlightLoop,
  stopHighlightLoop,
  RawPcmInfo,
  AlignTarget,
} from "./speechAlign";

const root = createRoot(document.getElementById("root")!);
const langs = ["English", "हिन्दी", "Hinglish"];
const modeIcons = [ScanSearch, Layers, GraduationCap, ShieldQuestion];
const modeSummaries = [
  "Spot flaw, explain why.",
  "Flag first broken step.",
  "Explain, answer follow-up.",
  "Five claims, rated.",
];

const THEME_VERSION = 5;

const blankProfile = () => ({
  lang: 0,
  h: [],
  notes: [],
  notesTotalPages: 0,
  arenaHandle: "",
  noteTopics: [],
  noteQs: [],
  translations: {},
  subject: 0,
  t: 0,
  d: 0,
  grade: 0,
  goal: "Core intuition",
  speed: 1,
  light: true,
  dashboardLayout: "classic",
  tourDone: false,
  themeV: THEME_VERSION,
});

const SESSION_HINT_KEY = "tark-signed-in";
const THEME_KEY = "tark-theme";
function setSessionHint(on: boolean) {
  try {
    if (on) localStorage.setItem(SESSION_HINT_KEY, "1");
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {}
}
function readThemePref(): boolean | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "dark") return false;
    if (v === "light") return true;
  } catch {}
  return null;
}
function writeThemePref(light: boolean) {
  try {
    localStorage.setItem(THEME_KEY, light ? "light" : "dark");
  } catch {}
}
const hasSessionHint = (() => {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
})();
const initialLight = readThemePref();
let bootUserNavigated = false;

let p: any = {
  ...blankProfile(),
  ...(initialLight !== null ? { light: initialLight } : {}),
};
let screenName = hasSessionHint ? "Home" : "landing";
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
let homeTab: "topics" | "recent" = "topics";
let mode = 0;
let pageIndex = 0;
let notesDragOver = false;
let notesSideTab: "topics" | "saved" = "topics";
let notesScope: "all" | "page" = "all";
let notesEditing = false;
let nbShowNotes = false;
let statsTopicTab: "attempted" | "all" | "due" = "attempted";
let statsBarIdx = -1;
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

onQuota((lim, rem, scope) => {
  if (userEmail && scope === "guest") return;
  if (scope === "account" || scope === "guest") quotaScope = scope;
  if (dailyLimit === lim && dailyRemaining === rem) return;
  dailyLimit = lim;
  dailyRemaining = rem;
  render();
});

async function refreshQuota(expectAccount = !!userEmail, retries = 3) {
  const seq = ++quotaSeq;
  quotaLoading = true;
  try {
    const r = await api("state");
    if (seq !== quotaSeq) return;
    hosted = !!r.hosted;
    configured = r.configured;
    const nextScope = r.quotaScope === "account" ? "account" : "guest";
    if (expectAccount && nextScope !== "account") {
      if (retries > 0) {
        const delay = 400 * (4 - Math.min(3, retries));
        setTimeout(() => {
          if (seq === quotaSeq) refreshQuota(true, retries - 1);
        }, delay);
        return;
      }
      // Never show misleading guest 15/15 quota to a signed-in user.
      dailyLimit = 0;
      dailyRemaining = 0;
      quotaScope = "guest";
      quotaLoading = false;
      render();
      return;
    }
    dailyLimit = Number(r.dailyLimit) || 0;
    dailyRemaining = Number(r.dailyRemaining) || 0;
    quotaScope = nextScope;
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
let tourMode: "invite" | "active" | null = null;
let sbCollapsed = (() => {
  try {
    return localStorage.getItem("tark-sb-collapsed") === "1";
  } catch {
    return false;
  }
})();
const toggleSidebar = () => {
  sbCollapsed = !sbCollapsed;
  try {
    localStorage.setItem("tark-sb-collapsed", sbCollapsed ? "1" : "0");
  } catch {}
  render();
};
let homeMode = 0;
let homeOffset = 0;
let nbSelected = 0;
let byokDraft = "";
let showByokDrawer = false;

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
const activeSessionKey = (email = userEmail) =>
  email ? "tark-session-v1:" + email : "tark-session-v1";
let sessionSaveTimer = 0;

function saveSession(immediate = false) {
  const write = () => {
    try {
      if (
        !g ||
        g.kind === "Demo" ||
        !g.q ||
        !Array.isArray(g.results) ||
        g.results.length >= g.total
      ) {
        localStorage.removeItem(activeSessionKey());
        return;
      }
      const { hintBusy: _hb, ...safeG } = g;
      localStorage.setItem(activeSessionKey(), JSON.stringify(safeG));
    } catch {}
  };
  if (immediate) {
    clearTimeout(sessionSaveTimer);
    write();
    return;
  }
  clearTimeout(sessionSaveTimer);
  sessionSaveTimer = window.setTimeout(write, 220);
}

function clearSession() {
  clearTimeout(sessionSaveTimer);
  try {
    localStorage.removeItem(activeSessionKey());
  } catch {}
}

function loadSession(email = userEmail) {
  try {
    const raw = localStorage.getItem(activeSessionKey(email));
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (
      !saved ||
      typeof saved !== "object" ||
      saved.kind === "Demo" ||
      !saved.q ||
      !Array.isArray(saved.results) ||
      !Number.isFinite(Number(saved.total)) ||
      saved.total <= 0 ||
      saved.results.length >= saved.total
    ) {
      localStorage.removeItem(activeSessionKey(email));
      return null;
    }
    return {
      ...saved,
      base: saved.base || saved.q,
      hint: Array.isArray(saved.hint) ? saved.hint : [],
      hintBusy: false,
      hintFreshIdx: -1,
      versions: saved.versions && typeof saved.versions === "object" ? saved.versions : {},
      checks: Array.isArray(saved.checks) ? saved.checks : [false, false, false],
    };
  } catch {
    return null;
  }
}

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
  setSessionHint(true);
  stopAuthTimer();
  resetUiViewState();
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
      g = loadSession(userEmail);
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
  try {
    const res = await authCall("resend", {
      email: authEmail.trim().toLowerCase(),
    });
    if (!res.ok) {
      authError = res.data?.error || "Could not resend code.";
      return;
    }
    authInfo = "A new 6-digit code has been sent.";
    startResendCooldown(60);
  } catch {
    authError = "Network error. Please check your connection and try again.";
  } finally {
    authBusy = false;
    render();
  }
}

function save() {
  writeThemePref(!!p.light);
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

function resetUiViewState() {
  nbShowNotes = false;
  nbSelected = 0;
  homeMode = 0;
  homeOffset = 0;
  homeTab = "topics";
  mode = 0;
  pageIndex = 0;
  notesSideTab = "topics";
  notesScope = "all";
  notesEditing = false;
  statsTopicTab = "attempted";
  statsBarIdx = -1;
  tourMode = null;
  showByokDrawer = false;
  byokDraft = "";
  error = "";
}

async function signOut() {
  showSignOut = false;
  resetAuthState("signin");
  await authCall("logout", {}).catch(() => {});
  setByok("");
  resetUiViewState();
  userEmail = "";
  setSessionHint(false);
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
  g = null;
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
  bootUserNavigated = true;
  if (rec?.state === "recording") rec.stop();
  stop();
  showSignOut = false;
  const enteringHome = s === "Home" && screenName !== "Home";
  screenName = s;
  error = "";
  if (enteringHome && dashRevealPending) {
    dashRevealPending = false;
    triggerDashSkeleton(420);
    if (!p.tourDone && !history().length) {
      tourMode = "invite";
    }
  }
  render();
  window.scrollTo(0, 0);
}

let audioUrl = "";

function revokeAudioUrl() {
  if (audioUrl) {
    try {
      URL.revokeObjectURL(audioUrl);
    } catch {}
    audioUrl = "";
  }
}

function padWavSilence(
  base64: string,
  leadMs = 500,
  tailMs = 160,
): { url: string; pcm: RawPcmInfo | null } {
  try {
    const clean = base64.replace(/\s+/g, "");
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (bytes.length < 44) return { url: "data:audio/wav;base64," + clean, pcm: null };
    const view = new DataView(bytes.buffer);
    const tag = (o: number) =>
      String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
    if (tag(0) !== "RIFF" || tag(8) !== "WAVE") {
      // Detect MP3 fallback just in case upstream changes codec
      const isMp3 =
        (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
        (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
      return {
        url: `data:${isMp3 ? "audio/mpeg" : "audio/wav"};base64,` + clean,
        pcm: null,
      };
    }
    let audioFormat = 0;
    let numChannels = 0;
    let sampleRate = 0;
    let bitsPerSample = 0;
    let blockAlign = 0;
    let dataOffset = -1;
    let dataSize = 0;
    let off = 12;
    while (off + 8 <= bytes.length) {
      const id = tag(off);
      const size = view.getUint32(off + 4, true);
      if (id === "fmt " && size >= 16 && off + 8 + size <= bytes.length) {
        audioFormat = view.getUint16(off + 8, true);
        numChannels = view.getUint16(off + 10, true);
        sampleRate = view.getUint32(off + 12, true);
        blockAlign = view.getUint16(off + 20, true);
        bitsPerSample = view.getUint16(off + 22, true);
      } else if (id === "data") {
        dataOffset = off + 8;
        dataSize = Math.min(size, bytes.length - dataOffset);
        break;
      }
      off += 8 + size + (size & 1);
    }
    if (
      audioFormat !== 1 ||
      !numChannels ||
      !sampleRate ||
      !blockAlign ||
      dataOffset < 0 ||
      dataSize <= 0
    ) {
      return { url: "data:audio/wav;base64," + clean, pcm: null };
    }
    const leadFrames = Math.round((sampleRate * leadMs) / 1000);
    const tailFrames = Math.round((sampleRate * tailMs) / 1000);
    const leadBytes = leadFrames * blockAlign;
    const tailBytes = tailFrames * blockAlign;
    const totalData = leadBytes + dataSize + tailBytes;
    const out = new Uint8Array(44 + totalData);
    const ov = new DataView(out.buffer);
    const put = (pos: number, s: string) => {
      for (let i = 0; i < s.length; i++) out[pos + i] = s.charCodeAt(i);
    };
    put(0, "RIFF");
    ov.setUint32(4, 36 + totalData, true);
    put(8, "WAVEfmt ");
    ov.setUint32(16, 16, true);
    ov.setUint16(20, 1, true);
    ov.setUint16(22, numChannels, true);
    ov.setUint32(24, sampleRate, true);
    ov.setUint32(28, sampleRate * blockAlign, true);
    ov.setUint16(32, blockAlign, true);
    ov.setUint16(34, bitsPerSample, true);
    put(36, "data");
    ov.setUint32(40, totalData, true);
    if (bitsPerSample === 8) {
      out.fill(0x80, 44, 44 + leadBytes);
      out.fill(0x80, 44 + leadBytes + dataSize);
    }
    out.set(bytes.subarray(dataOffset, dataOffset + dataSize), 44 + leadBytes);
    audioUrl = URL.createObjectURL(new Blob([out], { type: "audio/wav" }));
    return {
      url: audioUrl,
      pcm: {
        bytes,
        dataOffset,
        dataSize,
        sampleRate,
        numChannels,
        bitsPerSample,
        blockAlign,
        leadPadMs: leadMs,
      },
    };
  } catch {
    return { url: "data:audio/wav;base64," + base64, pcm: null };
  }
}

function stop() {
  serial++;
  stopHighlightLoop();
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
  }
  revokeAudioUrl();
  playing = false;
}

type SpeechInput = string | { text: string; pauseMs?: number }[];

function speak(
  text: SpeechInput,
  source = "main",
  hindi = !!p.lang,
  alignTargets?: AlignTarget[],
) {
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
  playSfx("listen", { muted: p.mute });
  error = "";
  channel = source;
  const token = ++serial;
  playing = true;
  render();

  let payload: Record<string, any>;
  if (Array.isArray(text)) {
    const segs: { text: string; pauseMs: number }[] = [];
    let budget = 1180;
    for (const seg of text) {
      if (budget <= 0) break;
      const cleaned = truncateForSpeech(toSpokenText(seg.text, hindi), budget);
      if (!cleaned) continue;
      budget -= cleaned.length;
      segs.push({ text: cleaned, pauseMs: seg.pauseMs ?? 0 });
    }
    if (!segs.length) {
      playing = false;
      render();
      return;
    }
    payload = { segments: segs, lang: hindi ? "hi-IN" : "en-IN" };
  } else {
    const cleaned = truncateForSpeech(toSpokenText(text, hindi), 1180);
    if (!cleaned) {
      playing = false;
      render();
      return;
    }
    payload = { text: cleaned, lang: hindi ? "hi-IN" : "en-IN" };
  }

  api("speak", payload)
    .then(async (r) => {
      if (token !== serial) return;
      if (!r?.audio) throw Error("Empty audio");
      const { url: src, pcm } = padWavSilence(r.audio, 500, 160);
      const next = new Audio();
      next.preload = "auto";
      next.src = src;
      next.defaultPlaybackRate = p.speed;
      next.playbackRate = p.speed;
      audio = next;
      next.onended = () => {
        if (token !== serial) return;
        stopHighlightLoop();
        revokeAudioUrl();
        playing = false;
        render();
      };
      next.onerror = () => {
        if (token !== serial) return;
        stopHighlightLoop();
        revokeAudioUrl();
        playing = false;
        error = "Audio playback failed. Read the text or press Listen to retry.";
        render();
      };
      // Wait briefly until decoder buffers the padded clip before starting playback
      if (next.readyState < 3) {
        await new Promise<void>((resolve) => {
          const done = () => {
            next.removeEventListener("canplaythrough", done);
            next.removeEventListener("canplay", done);
            next.removeEventListener("error", done);
            clearTimeout(t);
            resolve();
          };
          const t = setTimeout(done, 450);
          next.addEventListener("canplaythrough", done, { once: true });
          next.addEventListener("canplay", done, { once: true });
          next.addEventListener("error", done, { once: true });
          next.load();
        });
      }
      if (token !== serial) {
        revokeAudioUrl();
        return;
      }
      next.playbackRate = p.speed;
      await next.play();
      if (alignTargets?.length && token === serial && pcm) {
        const plan = buildAlignmentPlan(pcm, r.timings, alignTargets, hindi);
        startHighlightLoop(next, plan, source, () => token !== serial || !playing);
      }
    })
    .catch(() => {
      if (token === serial) {
        stopHighlightLoop();
        revokeAudioUrl();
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
    const base = g?.base;
    const turn = g?.first;
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      if (g !== current || g?.base !== base || g?.first !== turn || screenName !== "game") return;
      wait("Saaras • Transcribing…", async () => {
        const f = new FormData();
        f.append(
          "file",
          await wav(new Blob(parts, { type: r.mimeType })),
          "answer.wav",
        );
        const { text } = await api("listen", f);
        if (!text) throw Error("No speech detected. Try again.");
        if (g !== current || g?.base !== base || g?.first !== turn || screenName !== "game") return;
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
    xp: h.reduce((s, x) => s + (Number(x.score) || 0) + (Number(x.bonusXp) || 0), 0),
    acc: mean(h.map((x) => 100 * +x.ok)),
    master: by.filter((x) => x.rate >= 80 && x.n >= 2).length,
  };
}

function practiceQuestions(t: number, d: number) {
  return practicePool(t, d, history().map((x) => x.q.id));
}

function choose(t: number, d: number, skip = -1) {
  return practiceQuestions(t, d).find((q) => q.id !== skip) ?? bank.find(q => q.t === t) ?? bank[0];
}

function exitDemo(dest?: string) {
  const target =
    dest || (g?.demoFrom === "Home" && userEmail ? "Home" : "landing");
  g = null;
  if (target === "Auth") openAuth("register");
  else go(target);
}

function startLesson(lesson: Lesson) {
  const qs = lessonQuestions(lesson);
  if (!qs.length) return;
  p.t = qs[0].t;
  p.subject = lesson.chapterIdx < 3 ? 0 : lesson.chapterIdx < 5 ? 1 : 2;
  start(lesson.mode, `Lesson ${lesson.code}`, qs, {
    lessonId: lesson.id,
    lessonTitle: L(lesson.title[0], lesson.title[1], lesson.title[2]),
  });
}

function start(
  m = mode,
  kind = "Practice",
  qs: Q[] = [],
  meta: { lessonId?: string; lessonTitle?: string } = {},
) {
  mode = m;
  if (m === 3 && !qs.length) {
    qs = trustRound(p.t, history().map((x) => x.q.id));
  }
  const demoFrom = screenName === "Home" && userEmail ? "Home" : "landing";
  g = {
    m,
    kind,
    qs,
    results: [],
    d: p.d,
    total: qs.length || 3,
    demoFrom,
    combo: 0,
    lessonId: meta.lessonId || "",
    lessonTitle: meta.lessonTitle || "",
  };
  next();
}

function next() {
  stop();
  const { results: rs, m, qs, kind, d } = g;
  const i = rs.length;
  if (m === 3 && !i) g.truth = verdicts(g.total);
  if (m === 3 && i < g.total && typeof g.truth?.[i] !== "boolean") {
    // Sessions saved before the five-claim limit could outlast their flags.
    g.truth = [...(g.truth ?? []).slice(0, i), ...verdicts(g.total - i)];
  }
  if (i >= g.total) {
    clearSession();
    playSfx("complete", { muted: p.mute });
    go("report");
    return;
  }
  const q =
    qs[i] ||
    (m === 1
      ? broken(history().filter((x) => x.q.steps).length % pipelineCount, d)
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
    hintBusy: false,
    hintFreshIdx: -1,
    recorded: false,
    extra: "",
    extraStyle: "",
    extraFor: -1,
    viewIdx: -1,
    versions: {},
    follow: "",
    memory,
    review: false,
  });

  saveSession(true);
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
    const key = "review2-" + q.id + "-" + p.lang;
    const reqSession = g;
    const reqBase = q;
    const reqLang = p.lang;
    if (p.translations[key]) {
      g.q = { ...q, ...p.translations[key] };
      g.qLang = reqLang;
      render();
    } else
      wait("Translating…", async () => {
        const tr = await ai("translate", q);
        p.translations[key] = tr;
        save();
        if (g === reqSession && g?.base === reqBase && p.lang === reqLang) {
          g.q = { ...q, ...tr };
          g.qLang = reqLang;
        }
      });
  } else {
    g.qLang = p.lang;
  }
}

function daily() {
  const a = stats()
    .queue.filter((x) => !x.q.steps && !x.q.page)
    .slice(0, 2)
    .map((x) => x.q);
  const ix = Math.floor(Date.now() / day);
  for (let i = 0; a.length < 5; i++) {
    const q = bank[(ix + i * 13) % bank.length];
    if (!a.some((x) => x.id === q.id)) a.push(q);
  }
  start(0, "Daily challenge", a);
}

function hint() {
  if (!g || g.hintBusy || g.hint.length >= 3 || g.review) return;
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
  playSfx("hint", { muted: p.mute });
  if (!live()) {
    g.hint.push(local);
    g.hintFreshIdx = g.hint.length - 1;
    render();
    return;
  }
  g.hintBusy = true;
  render();
  const payload: Record<string, any> = {
    ask: q.ask,
    topic: topicOf(q),
    kind: q.kind,
    level: n + 1,
    attempt: g.input,
    ...(q.steps && { steps: q.steps }),
    ...(n >= 1 && g.hint.length > 0 && { previousHints: g.hint }),
    // Only share the author's subtle clue on level 3; never pass q.right/q.why/claim().
    ...(n >= 2 && q.hint && { clue: q.hint }),
  };
  ai("hint", payload)
    .then((r) => {
      if (!g || g.q !== q) return;
      const raw = String(r?.text || "")
        .replace(/^(?:the core concept is(?:\s+that)?|hint\s*\d*\s*:)\s*/i, "")
        .trim();
      const sents = raw.split(/(?<=[.!?।])\s+/).filter(Boolean);
      const crisp =
        n === 0 && sents[0] && sents[0].split(/\s+/).length >= 4
          ? sents[0]
          : sents.slice(0, 2).join(" ");
      g.hint.push(crisp || local);
      g.hintFreshIdx = g.hint.length - 1;
    })
    .catch((e: any) => {
      if (!g || g.q !== q) return;
      g.hint.push(local);
      g.hintFreshIdx = g.hint.length - 1;
      error = e.message;
    })
    .finally(() => {
      if (!g || g.q !== q) return;
      g.hintBusy = false;
      saveSession(true);
      render();
    });
}

const NON_ANSWER_RE =
  /^(idk|i\s*don'?t\s*know|dunno|no\s*idea|not\s*sure|guess(?:ing)?|random|nothing|none|n\/?a|skip|pass|idk\s*bro|hmm+|ok(?:ay)?|yes|no|true|false|nah|nope|pata\s*nahi|\?+|[-.\s]+)$/i;

function isNonAnswerText(s: string) {
  const t = s.trim();
  return !t || NON_ANSWER_RE.test(t);
}

const claim = () => (g.correct ? g.q.right : g.q.wrong);

function submit() {
  if (!g || busy || rec?.state === "recording") return;
  const reqSession = g;
  const reqBase = g.base;
  const { q, m, input, first } = g;
  stop();
  if (m === 2 && !first) {
    if (isNonAnswerText(input)) {
      finish(
        false,
        false,
        false,
        "No reasoning provided • Review the reference below.",
        false,
      );
      return;
    }
    g.first = input;
    g.input = "";
    g.follow = L(
      "How would you check that reasoning in another example?",
      "दूसरे उदाहरण में इसे कैसे जाँचेंगे?",
      "Ek aur example mein kaise check karoge?",
    );
    saveSession(true);
    if (live())
      wait(
        "Tark is thinking…",
        async () => {
          const text = (await ai("follow", { q, input })).text;
          if (g === reqSession && g?.base === reqBase) {
            g.follow = text;
            saveSession(true);
          }
        },
      );
    else render();
    return;
  }
  if (m === 3) {
    finish(false, false, false, "Confidence check");
    return;
  }
  const combinedText = [first, input].filter(Boolean).join(" ").trim();
  if (m === 0 && !input.trim()) {
    finish(
      false,
      false,
      false,
      "Verdict check • Explain next time for up to 100 XP.",
      true,
    );
    return;
  }
  if (isNonAnswerText(combinedText)) {
    finish(
      false,
      false,
      false,
      "No reasoning provided • Review the reference below.",
      false,
    );
    return;
  }
  const reqChoice = g.choice;
  const reqFirst = g.first;
  const reviewFallback = () => {
    if (g !== reqSession || g?.base !== reqBase) return;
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
        selected: reqChoice,
      });
      if (g !== reqSession || g?.base !== reqBase || g?.first !== reqFirst) return;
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
      g.choice = reqChoice;
      const rLevel =
        typeof a.reason_score === "number" ? a.reason_score : a.reason ? 2 : 0;
      const aLevel =
        typeof a.answer_score === "number" ? a.answer_score : a.answer ? 2 : 0;
      finish(
        rLevel === 2,
        aLevel === 2,
        a.clear,
        "Sarvam • " + concise,
        false,
        rLevel,
        aLevel,
      );
    } catch (e: any) {
      reviewFallback();
      error = e.message + " Compare with the reference below.";
    }
  });
}

function finish(
  reason: boolean,
  answer: boolean,
  clear: boolean,
  text: string,
  verdictOnly = false,
  reasonLevel = reason ? 2 : 0,
  answerLevel = answer ? 2 : 0,
) {
  const { m, q, choice, conf, correct, hint: hs, first, input } = g;
  const hit =
    m === 2 ? answerLevel === 2 : m === 1 ? choice === q.bad : choice === +correct;
  const rPts = reasonLevel === 2 ? 35 : reasonLevel === 1 ? 18 : 0;
  const aPts = answerLevel === 2 ? 25 : answerLevel === 1 ? 12 : 0;
  const parts =
    m === 3
      ? [+hit * 100]
      : verdictOnly
        ? [+hit * 30, 0, 0, 0]
        : [+hit * 30, rPts, aPts, +clear * 10];
  const score = parts.reduce((a, b) => a + b, 0);
  const prevCombo = Number(g.combo) || 0;
  const prevGD = g.d;
  const prevPD = p.d;
  const ok = hit && (m === 3 || verdictOnly || (reasonLevel === 2 && answerLevel === 2));
  const nextCombo = verdictOnly ? prevCombo : ok ? prevCombo + 1 : 0;
  const bonusXp =
    !verdictOnly && ok && nextCombo >= 2
      ? Math.min(40, (nextCombo - 1) * 10)
      : 0;
  g.combo = nextCombo;
  playSfx(ok ? (nextCombo >= 3 ? "streak" : "correct") : "wrong", {
    muted: p.mute,
    combo: nextCombo,
  });
  const x = {
    q: g.base,
    shown: q,
    parts,
    m,
    choice,
    score,
    bonusXp,
    combo: nextCombo,
    prevCombo,
    prevGD,
    prevPD,
    conf,
    text,
    correct,
    ok,
    verdictOnly,
    response: [first, input].filter(Boolean).join(" • "),
    time: Date.now(),
    hints: hs.length,
  };
  g.results.push(x);
  history().push(x);
  g.review = false;
  if (!verdictOnly) {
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
  }
  g.viewIdx = -1;
  g.extraFor = -1;
  g.extra = "";
  g.extraStyle = "";
  save();
  saveSession(true);
  if (userEmail) syncLeaderboardQuiet();
  go("result");
}

function openPastResult(idx: number) {
  if (!g || idx < 0 || idx >= g.results.length) return;
  stop();
  g.viewIdx = idx;
  if (g.extraFor !== idx) {
    g.extra = "";
    g.extraStyle = "";
  }
  go("result");
}

function returnToActiveQuestion() {
  if (!g) return;
  stop();
  g.viewIdx = -1;
  g.extraFor = -1;
  g.extra = "";
  g.extraStyle = "";
  go(g.results.length < g.total ? "game" : "report");
}

function dispute() {
  const x = g.results.pop();
  p.h = history().filter((r) => r.time !== x.time);
  if (typeof x?.prevCombo === "number") g.combo = x.prevCombo;
  if (typeof x?.prevGD === "number") g.d = x.prevGD;
  if (typeof x?.prevPD === "number" && g.kind === "Practice") p.d = x.prevPD;
  save();
  if (userEmail) syncLeaderboardQuiet();
  g.review = true;
  g.viewIdx = -1;
  g.extraFor = -1;
  g.extra = "";
  g.extraStyle = "";
  g.checks = [false, false, false];
  saveSession(true);
  go("game");
}

function toLatex(raw: string) {
  let out = raw
    .replaceAll("²", "^2")
    .replaceAll("³", "^3")
    .replaceAll("−", "-")
    .replaceAll("×", "\\times ")
    .replaceAll("÷", "\\div ")
    .replaceAll("±", "\\pm ")
    .replaceAll("≤", "\\le ")
    .replaceAll("≥", "\\ge ")
    .replaceAll("≠", "\\ne ")
    .replaceAll("∞", "\\infty ")
    .replaceAll("→", "\\to ")
    .replaceAll("λ", "\\lambda ")
    .replaceAll("η", "\\eta ")
    .replaceAll("α", "\\alpha ")
    .replaceAll("β", "\\beta ")
    .replaceAll("γ", "\\gamma ")
    .replaceAll("σ", "\\sigma ")
    .replaceAll("θ", "\\theta ")
    .replaceAll("μ", "\\mu ")
    .replaceAll("ε", "\\varepsilon ")
    .replaceAll("Δ", "\\Delta ");
  // Convert compact parenthesized denominators like xy/(x^2+\lambda) into \frac{xy}{x^2+\lambda}
  out = out.replace(
    /([A-Za-z0-9\\]+)\/\(([^()]+)\)/g,
    "\\frac{$1}{$2}",
  );
  // Convert simple numeric fractions like 12/6 into \frac{12}{6} when inside math equations
  if (out.includes("=")) {
    out = out.replace(/\b(\d+)\/(\d+)\b/g, "\\frac{$1}{$2}");
  }
  return out;
}

const PURE_MATH_RE =
  /^[-+÷×−±≤≥≠∞→0-9A-Za-zλαβγσθεμΔη= .²³/^()]+$/;
const INLINE_MATH_RE =
  /([−-]?\d*[A-Za-zλαβγσθεμΔη0-9²³()]+(?:[=+\-−*/÷×^≤≥≠<>][A-Za-zλαβγσθεμΔη0-9²³().,/]+)+)/g;

function formula(s: string) {
  if (!s) return s;
  const trimmed = s.trim();
  const hasMathOp = /[=+\-−*/÷×²³^≤≥≠<>λαβγσθεμΔη]/.test(trimmed);
  if (hasMathOp && PURE_MATH_RE.test(trimmed) && !/[a-zA-Z]{4,}/.test(trimmed)) {
    return (
      <span
        className="tark-math"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(toLatex(trimmed), { throwOnError: false }),
        }}
      />
    );
  }
  return s;
}

function richMath(s: string) {
  if (!s) return s;
  const parts = s.split(INLINE_MATH_RE);
  if (parts.length === 1) return formula(s);
  return parts.map((seg, i) => {
    if (i % 2 === 0 || !seg) return seg;
    // Strip trailing sentence punctuation cleanly so KaTeX stays crisp.
    const m = seg.match(/^(.*?)([.,;:?!]+)?$/);
    const core = m?.[1] || seg;
    const trail = m?.[2] || "";
    const looksMath =
      core.length >= 3 &&
      (/[=²³λαβγσθεμΔη≤≥≠−±*/]/.test(core) ||
        /\d+[A-Za-z]|[A-Za-z]\(/.test(core)) &&
      !/[A-Za-z]{5,}/.test(core) &&
      !/[A-Za-z]{2,}\/[A-Za-z]/.test(core) &&
      !core.includes("http");
    if (!looksMath) return seg;
    return (
      <React.Fragment key={i}>
        <span
          className="tark-math"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(toLatex(core), { throwOnError: false }),
          }}
        />
        {trail}
      </React.Fragment>
    );
  });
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

function spoken(s: string, scope: string, key: string) {
  if (!s) return s;
  const trimmed = s.trim();
  if (
    /[=+\-−*/÷×²³^≤≥≠<>λαβγσθεμΔη]/.test(trimmed) &&
    PURE_MATH_RE.test(trimmed) &&
    !/[a-zA-Z]{4,}/.test(trimmed)
  ) {
    return formula(s);
  }
  const words = s.split(/(\s+)/);
  let wIdx = 0;
  return words.map((part, i) => {
    if (/^\s+$/.test(part)) return part;
    const idx = wIdx++;
    return (
      <span className="sw-word" data-sw={`${scope}:${key}:${idx}`} key={i}>
        {richMath(part)}
      </span>
    );
  });
}

function listen(
  s: SpeechInput,
  source = "main",
  hindi = !!p.lang,
  alignTargets?: AlignTarget[],
) {
  return (
    live() &&
    !p.mute && (
      <button
        type="button"
        className={"ghost-btn" + (playing && channel === source ? " is-speaking" : "")}
        onClick={() => speak(s, source, hindi, alignTargets)}
      >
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
      "1% fraud, 99% accuracy. Ship?",
      "1% फ्रॉड, 99% accuracy। लॉन्च?",
      "1% fraud, 99% accuracy. Ship?",
    ],
    lines: [
      "y_true = test_labels  # 1% fraud",
      "acc = accuracy_score(y_true, y_pred)",
      "ship = acc >= 0.95",
    ],
    badLine: 3,
    fix: "ship = meets_precision_and_recall_targets(y_true, y_pred)",
    verdict: [
      "Predicting legit always scores 99%. Check recall.",
      "हमेशा सही कहने पर 99%। Recall देखें।",
      "Hamesha legit par 99%. Recall dekho.",
    ],
    mode: 0,
    topic: 1,
  },
  {
    id: "attention",
    label: ["Attention", "अटेंशन", "Attention"],
    prompt: [
      "Weights don't sum to 1. Why?",
      "Weights का योग 1 नहीं। क्यों?",
      "Weights sum 1 nahi. Kyun?",
    ],
    lines: [
      "scores = (Q @ K.T) / math.sqrt(d_k)",
      "future = torch.triu(ones, diagonal=1).bool()",
      "weights = softmax(scores).masked_fill(future, 0)",
    ],
    badLine: 3,
    fix: "weights = softmax(scores.masked_fill(future, -inf))",
    verdict: [
      "Mask with −∞ before softmax.",
      "Softmax से पहले −∞ mask करें।",
      "Softmax se pehle −∞ mask karo.",
    ],
    mode: 1,
    topic: 8,
  },
  {
    id: "pytorch",
    label: ["PyTorch", "PyTorch", "PyTorch"],
    prompt: [
      "Prior gradients leak in. Why?",
      "पुराने gradients क्यों जुड़ रहे हैं?",
      "Purane gradients kyun jud rahe?",
    ],
    lines: [
      "loss = F.cross_entropy(model(x), y)",
      "loss.backward()",
      "optimizer.step()",
    ],
    badLine: 2,
    fix: "optimizer.zero_grad()\nloss.backward()",
    verdict: [
      "PyTorch accumulates grads. Zero first.",
      "Gradients जुड़ते हैं। पहले zero करें।",
      "Grads add hote hain. Zero karo.",
    ],
    mode: 1,
    topic: 6,
  },
  {
    id: "lora",
    label: ["LoRA", "LoRA", "LoRA"],
    prompt: [
      "Merged output shifted. Why?",
      "Merge पर output बदला। क्यों?",
      "Merge par output badla. Kyun?",
    ],
    lines: [
      "W.requires_grad_(False)  # frozen base",
      "delta = B @ A",
      "merged = W + delta",
    ],
    badLine: 3,
    fix: "merged = W + (alpha / r) * delta",
    verdict: [
      "Missing α/r scale on merge.",
      "Merge में α/r छूटा।",
      "Merge mein α/r chhoota.",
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
      "Spot flaw, explain why.",
      "गलती पकड़ें, कारण बताएँ।",
      "Flaw pakdo, reason batao.",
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
      "Flag first broken step.",
      "पहली गलत लाइन।",
      "Pehli galat line.",
    ],
    steps: [
      {
        code: "01",
        text: [
          "Load CSV",
          "CSV लोड करें",
          "CSV load",
        ],
        bad: false,
      },
      {
        code: "02",
        text: [
          "Fit scaler on all rows",
          "सभी rows पर scaler",
          "All rows par scaler",
        ],
        bad: true,
      },
      {
        code: "03",
        text: [
          "Split 80/20",
          "80/20 बाँटें",
          "80/20 split",
        ],
        bad: false,
      },
    ],
  },
  {
    name: ["Teach the AI", "तर्क को सिखाओ", "Tark ko sikhao"],
    summary: [
      "Explain, then follow up.",
      "समझाएँ, फॉलो-अप दें।",
      "Samjhao, follow-up do.",
    ],
    turns: [
      {
        role: ["You", "आप", "Aap"],
        text: [
          "GRPO normalizes per group.",
          "GRPO समूह में normalize करता है।",
          "GRPO group mein normalize karta.",
        ],
      },
      {
        role: ["Tark", "तर्क", "Tark"],
        text: [
          "If all rewards tie?",
          "सब स्कोर समान हों तो?",
          "Sab rewards same hon?",
        ],
      },
    ],
  },
  {
    name: ["Trust or Doubt", "भरोसा या शक", "Bharosa ya shak"],
    summary: [
      "5 claims, rated.",
      "5 दावे, भरोसा।",
      "5 claims, rated.",
    ],
    calib: [
      { label: ["Unsure", "पक्का नहीं", "Unsure"], pct: 48 },
      { label: ["Fair", "कुछ भरोसा", "Fair"], pct: 74 },
      { label: ["Sure", "पूरा भरोसा", "Sure"], pct: 92 },
    ],
  },
];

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

function ctaPlaceholder(kind: "nav" | "hero" | "close") {
  const cfg = {
    nav: { angle: 0.72, phase: 3.4, pitch: 2.9, speed: 0.92 },
    hero: { angle: -0.34, phase: 1.5, pitch: 3.1, speed: 0.76 },
    close: { angle: 0.44, phase: 0.4, pitch: 3.1, speed: 0.82 },
  }[kind];
  return (
    <span
      role="status"
      aria-busy="true"
      aria-label={L("Checking session", "सेशन जाँचा जा रहा है", "Session check ho raha hai")}
      className={"cta-skel is-" + kind}
    >
      <HalftoneWave
        forceDark={kind === "close"}
        angle={cfg.angle}
        phase={cfg.phase}
        pitch={cfg.pitch}
        speed={cfg.speed}
        reduceMotion={p.motion}
      />
    </span>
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
        <section className="hero-poster" aria-label="Introduction">
          <div className="hero-poster-head" key={"hero-" + p.lang}>
            <div className="hero-brand-pill">
              <span>{L("Powered by", "संचालित", "Powered by")}</span>
              <SarvamLogo />
              <span className="hero-pill-sep" aria-hidden="true" />
              <span>EN · हिं · Hinglish</span>
            </div>

            <h1>
              {p.lang === 1 ? (
                <>
                  <span className="hero-line">
                    <span>गलती पकड़कर</span>
                  </span>
                  <span className="hero-line is-second">
                    <span>
                      <em>ML सीखें।</em>
                    </span>
                  </span>
                </>
              ) : p.lang === 2 ? (
                <>
                  <span className="hero-line">
                    <span>Galti pakad kar</span>
                  </span>
                  <span className="hero-line is-second">
                    <span>
                      <em>ML seekho.</em>
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <span className="hero-line">
                    <span>Learn ML by finding</span>
                  </span>
                  <span className="hero-line is-second">
                    <span>
                      <em>real errors.</em>
                    </span>
                  </span>
                </>
              )}
            </h1>

            <div className="hero-poster-actions">
              {authBooting ? (
                ctaPlaceholder("hero")
              ) : (
                <button
                  className="pill-pri hero-cta-pri"
                  onClick={() =>
                    userEmail
                      ? go(p.setup ? "Home" : "Welcome")
                      : openAuth("register")
                  }
                >
                  {userEmail
                    ? L("Dashboard", "डैशबोर्ड", "Dashboard")
                    : L("Start", "शुरू करें", "Start")}
                  <ArrowRight />
                </button>
              )}
              <button
                className="pill-sec hero-cta-sec"
                onClick={() => start(0, "Demo", bank.slice(0, 2))}
              >
                <Play />
                {L("Demo", "डेमो", "Demo")}
              </button>
            </div>
          </div>

          <div className="hero-sculpture-wrap">
            <div className="hero-sculpture-glow" aria-hidden="true" />
            <img
              src="/brand/hero-stack-light.webp"
              alt={L("Tark sculpture", "तर्क मूर्ति", "Tark sculpture")}
              className={"hero-sculpture hero-sculpture-light" + (p.motion ? " is-still" : "")}
              width={714}
              height={736}
              decoding="async"
              fetchPriority="high"
            />
            <img
              src="/brand/hero-stack-dark.webp"
              alt={L("Tark sculpture", "तर्क मूर्ति", "Tark sculpture")}
              className={"hero-sculpture hero-sculpture-dark" + (p.motion ? " is-still" : "")}
              width={714}
              height={736}
              decoding="async"
              fetchPriority="high"
            />
          </div>
        </section>

        <section className="example-section" id="examples" aria-labelledby="example-title">
          <div className="example-intro">
            <h2 id="example-title">
              {L("Faulty line", "गलत लाइन", "Galat line")}
            </h2>
            <p aria-live="polite">{sample.prompt[p.lang]}</p>
            <div
              className="bench-tabs"
              role="group"
              aria-label={L("Examples", "उदाहरण", "Examples")}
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
              aria-label={L("Faulty line", "गलत लाइन", "Galat line")}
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
                    `Line ${landingPicked} looks fine.`,
                    `लाइन ${landingPicked} सही है।`,
                    `Line ${landingPicked} sahi hai.`,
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
                    <RotateCcw /> {L("Retry", "फिर कोशिश", "Retry")}
                  </>
                ) : (
                  L("Fix", "समाधान", "Fix")
                )}
              </button>
              <button
                className="link-btn"
                onClick={() => {
                  p.t = sample.topic;
                  p.subject = sample.topic < 8 ? 0 : sample.topic < 12 ? 1 : 2;
                  save();
                  start(sample.mode);
                }}
              >
                {L("Open", "खोलें", "Open")}{" "}
                <ArrowRight />
              </button>
            </div>
          </div>
        </section>

        <section
          className="band-section"
          id="modes"
          aria-label={L("Modes", "मोड", "Modes")}
        >
          <div className="band-head">
            <h2>
              {L("Modes", "मोड", "Modes")}
            </h2>
          </div>
          <div className="modes-split">
            <div
              className="mode-list"
              role="group"
              aria-label={L("Modes", "मोड", "Modes")}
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
                  <span className="mode-item-label">
                    <ModeEmblem mode={i} size={24} className="mode-item-emblem" />
                    <span>{mp.name[p.lang]}</span>
                  </span>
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
                `${bank.length} challenges across ${topics.length} topics`,
                `${topics.length} विषयों में ${bank.length} चुनौतियाँ`,
                `${topics.length} topics mein ${bank.length} challenges`,
              )}
            </h2>
            <button className="link-btn" onClick={() => go("Home")}>
              {L("Dashboard", "डैशबोर्ड", "Dashboard")}{" "}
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
                  <div className="track-meta-head">
                    <TrackEmblem track={ti} size={22} className="track-emblem" />
                    <h3>{trackTranslations[ti][p.lang]}</h3>
                  </div>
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
          aria-label={L("Engine", "इंजन", "Engine")}
        >
          <div className="two-col-ledger">
            <div className="ledger-left">
              <h2>
                {L("Spaced review", "दोहराव", "Spaced review")}
              </h2>
              <p>
                {L(
                  "Misses return on days 1, 3, 7, and 14.",
                  "गलतियाँ 1, 3, 7 और 14 दिन बाद लौटती हैं।",
                  "Galtiyan 1, 3, 7 aur 14 din baad wapas aati hain.",
                )}
              </p>
              <figure className="retention-figure" aria-hidden="true">
                <svg className="retention-svg" viewBox="0 0 380 128" fill="none">
                  <line x1="20" y1="98" x2="364" y2="98" className="ret-axis" />
                  <line x1="20" y1="54" x2="364" y2="54" className="ret-threshold" />
                  <path
                    className="ret-decay"
                    d="M20 22 Q70 76 180 91 T364 95"
                  />
                  <path
                    className="ret-curve"
                    d="M20 22 Q44 50 76 54 L76 22 Q112 46 154 54 L154 22 Q204 42 254 54 L254 22 Q310 38 364 46"
                  />
                  <circle cx="76" cy="22" r="4" className="ret-node" />
                  <circle cx="154" cy="22" r="4" className="ret-node" />
                  <circle cx="254" cy="22" r="4" className="ret-node" />
                  <circle cx="364" cy="46" r="4" className="ret-node is-end" />
                </svg>
                <div className="retention-labels">
                  <span>Day 1</span>
                  <span>Day 3</span>
                  <span>Day 7</span>
                  <span>Day 14</span>
                </div>
              </figure>
            </div>

            <div className="ledger-right">
              <h2>
                {L("Sarvam AI", "Sarvam AI", "Sarvam AI")}
              </h2>
              <p>
                {L(
                  "Hosted quota or own key",
                  "होस्टेड कोटा या अपनी की",
                  "Hosted quota ya apni key",
                )}
              </p>
              <div className="engine-ledger">
                {[
                  {
                    n: "Sarvam-105B",
                    d: ["Grading & hints", "ग्रेडिंग और संकेत", "Grading & hints"],
                  },
                  {
                    n: "Saaras v4",
                    d: ["Speech-to-text", "स्पीच-टू-टेक्स्ट", "Speech-to-text"],
                  },
                  {
                    n: "Bulbul v4",
                    d: ["Voice playback", "वॉइस प्लेबैक", "Voice playback"],
                  },
                  {
                    n: "Document AI",
                    d: ["PDF & image OCR", "PDF और इमेज OCR", "PDF & image OCR"],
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
          aria-label={L("Start", "शुरू", "Start")}
        >
          <div className="close-copy">
            <h2>
              {L("Start.", "शुरू करें।", "Start.")}
            </h2>
            <div className="close-actions">
              {authBooting ? (
                ctaPlaceholder("close")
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
                    ? L("Dashboard", "डैशबोर्ड", "Dashboard")
                    : L("Start", "शुरू करें", "Start")}
                  <ArrowRight />
                </button>
              )}
              <button
                className="close-sec"
                onClick={() => start(0, "Demo", bank.slice(0, 2))}
              >
                {L("Demo", "डेमो", "Demo")}
              </button>
            </div>
          </div>
          <img
            className="close-art"
            src="/brand/band-sculpture-dark.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
          />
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
    hintBusy,
    hintFreshIdx,
    memory,
    review,
  } = g;
  const teaching = m === 2;
  const trust = m === 3;
  const recording = rec?.state === "recording";
  const title = q.ask;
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
  const ti = q.t >= 0 ? (q.t < 8 ? 0 : q.t < 12 ? 1 : 2) : p.subject;
  const segCount = Math.max(1, g.total);
  const segDone = results.length;
  const step1Done = teaching || choice >= 0;
  const step2Done = trust || m === 0 || !!g.input.trim();
  const step3Done = conf >= 0;
  const submitDisabled =
    recording || !step3Done || !step1Done || !step2Done;
  const combo = Number(g.combo) || 0;

  // Build aligned TTS segments + DOM highlight targets
  const speechSegments: { text: string; pauseMs?: number }[] = q.steps
    ? [
        { text: q.ask, pauseMs: 650 },
        ...q.steps.map((s: string, i: number) => ({
          text: `${L("Step", "चरण", "Step")} ${i + 1}: ${s}`,
          pauseMs: i < q.steps.length - 1 ? 520 : 0,
        })),
      ]
    : teaching
      ? first
        ? [
            { text: L("Follow up", "फॉलो अप", "Follow up"), pauseMs: 400 },
            { text: prompt },
          ]
        : [
            { text: q.ask, pauseMs: 650 },
            { text: prompt },
          ]
      : [
          { text: q.ask, pauseMs: 750 },
          {
            text: L("Claim under review", "जाँचने वाला दावा", "Claim check karo"),
            pauseMs: 450,
          },
          { text: prompt },
        ];

  const alignTargets: AlignTarget[] = q.steps
    ? [
        { key: "ask", text: q.ask },
        ...q.steps.map((s: string, i: number) => ({
          key: `step-${i}`,
          prefix: `${L("Step", "चरण", "Step")} ${i + 1}: `,
          text: s,
        })),
      ]
    : teaching
      ? first
        ? [
            { key: "cue", text: L("Follow up", "फॉलो अप", "Follow up"), cue: true },
            { key: "claim", text: prompt },
          ]
        : [
            { key: "ask", text: q.ask },
            { key: "claim", text: prompt },
          ]
      : [
          { key: "ask", text: q.ask },
          {
            key: "cue",
            text: L("Claim under review", "जाँचने वाला दावा", "Claim check karo"),
            cue: true,
          },
          { key: "claim", text: prompt },
        ];

  return (
    <div
      className={"studio-wrap studio-reveal is-mode-" + m}
      key={"game-" + results.length + "-" + q.id}
    >
      <div className="learn-topbar">
        <div className="learn-topbar-left">
          <button
            type="button"
            className="learn-back-btn"
            aria-label={L("Exit session", "बाहर जाएँ", "Exit session")}
            onClick={() => go(g.lessonId ? "Path" : "Home")}
          >
            <ArrowLeft />
          </button>
          <ModeEmblem mode={m} size={20} />
          <span className="learn-kind">{kind}</span>
          <span className="desk-fig-rule" aria-hidden="true" />
          <span className="learn-mode-name">
            {g.lessonTitle || modeLabel(m)}
          </span>
        </div>
        <div
          className="learn-segments"
          role="navigation"
          aria-label={L("Session questions", "सत्र के सवाल", "Session questions")}
        >
          {Array.from({ length: segCount }, (_, i) => {
            const done = i < segDone;
            const now = i === segDone;
            return (
              <button
                key={i}
                type="button"
                className={
                  "learn-seg-btn" +
                  (done ? " is-done" : now ? " is-now is-viewing" : "")
                }
                disabled={!done}
                aria-label={`${L("Question", "सवाल", "Question")} ${i + 1}${now ? " (current)" : ""}`}
                title={done ? L(`Review #${i + 1}`, `#${i + 1} देखें`, `Review #${i + 1}`) : undefined}
                onClick={() => openPastResult(i)}
              >
                <i />
              </button>
            );
          })}
        </div>
        {segDone > 0 && (
          <button
            type="button"
            className="learn-prev-link"
            onClick={() => openPastResult(segDone - 1)}
          >
            <ArrowLeft aria-hidden="true" />
            <span>{L("Prev", "पिछला", "Prev")}</span>
          </button>
        )}
        {combo >= 2 && (
          <span className="learn-combo-pill" key={"combo-" + combo}>
            <Flame />
            <span>{combo}×</span>
          </span>
        )}
        <code className="learn-counter">
          {segDone + 1} / {segCount}
        </code>
      </div>

      {memory && !teaching && (
        <div className="learn-memory-banner">
          <Brain />
          <span>
            <strong>{L("Saved lesson", "आपका पाठ", "Saved lesson")}:</strong>{" "}
            {memory.shown.why}
          </span>
        </div>
      )}

      <div className={"learn-grid" + (trust ? " is-trust" : "")}>
        <section className="learn-plate learn-plate-branded">
          <div className="learn-plate-band">
            <div className="desk-fig-left">
              <TrackEmblem track={ti} size={15} />
              <span className="desk-fig-topic">{topicOf(q)}</span>
              <span className="desk-fig-rule" aria-hidden="true" />
              <span className={"desk-fig-rank is-lv" + q.d}>
                <RankMark level={q.d} />
                <span>{levels[q.d]}</span>
              </span>
            </div>
            <div className="learn-plate-tools">
              {(recording || playing || busy) && (
                <Tark
                  mood={
                    recording
                      ? "listening"
                      : playing
                        ? "speaking"
                        : "thinking"
                  }
                />
              )}
              {listen(speechSegments, "main", !!p.lang, alignTargets)}
            </div>
          </div>

          <div className="learn-plate-body">
            {(q.page || kind === "AI variation") && (
              <div className="learn-notice">
                Verify with {q.page || "reference"}.
              </div>
            )}

            <h2 className="learn-ask">{spoken(title, "main", "ask")}</h2>

            {teaching && !first ? (
              <p className="learn-subprompt">{spoken(prompt, "main", "claim")}</p>
            ) : m === 1 ? (
              <>
                <p className="learn-subprompt">{formula(prompt)}</p>
                <div className="learn-step-label">
                  <span className={"learn-step-num" + (step1Done ? " is-done" : " is-active")}>
                    {step1Done ? "✓" : "1"}
                  </span>
                  <span className="studio-kicker">
                    {L("Faulty step", "गलत चरण", "Galat step")}
                  </span>
                </div>
                <div className="learn-steps" role="group" aria-label="Pipeline steps">
                  {q.steps.map((s: string, i: number) => (
                    <button
                      key={s + i}
                      type="button"
                      aria-pressed={choice === i}
                      onClick={() => {
                        g.choice = i;
                        saveSession(true);
                        playSfx("select", { muted: p.mute });
                        render();
                      }}
                      className={"learn-step-btn" + (choice === i ? " is-active" : "")}
                    >
                      <code>{String(i + 1).padStart(2, "0")}</code>
                      <span>{spoken(s, "main", `step-${i}`)}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : first ? (
              <div className="learn-claim-box learn-claim-spotlight is-followup">
                <small data-sw-cue="main:cue">{L("Follow-up", "फॉलो-अप", "Follow-up")}</small>
                <p>{spoken(prompt, "main", "claim")}</p>
              </div>
            ) : (
              <div className="learn-claim-box learn-claim-spotlight">
                <small data-sw-cue="main:cue">
                  {L("Claim under review", "जाँचने वाला दावा", "Claim check karo")}
                </small>
                <p>{spoken(prompt, "main", "claim")}</p>
              </div>
            )}

            {m !== 1 && !teaching && (
              <>
                <div className="learn-step-label">
                  <span className={"learn-step-num" + (step1Done ? " is-done" : " is-active")}>
                    {step1Done ? "✓" : "1"}
                  </span>
                  <span className="studio-kicker">
                    {L("Your call", "आपका फैसला", "Tumhara call")}
                  </span>
                </div>
                <div className="learn-verdict-row" role="group" aria-label="Your verdict">
                  <button
                    type="button"
                    aria-pressed={choice === 0}
                    className={"learn-verdict-card is-doubt" + (choice === 0 ? " is-active" : "")}
                    onClick={() => {
                      g.choice = 0;
                      saveSession(true);
                      playSfx("select", { muted: p.mute });
                      render();
                    }}
                  >
                    <span className="learn-verdict-icon" aria-hidden="true">
                      <X />
                    </span>
                    <strong>{L("Doubt", "गलत", "Galat")}</strong>
                    <kbd className="learn-kbd">1</kbd>
                  </button>
                  <button
                    type="button"
                    aria-pressed={choice === 1}
                    className={"learn-verdict-card is-trust" + (choice === 1 ? " is-active" : "")}
                    onClick={() => {
                      g.choice = 1;
                      saveSession(true);
                      playSfx("select", { muted: p.mute });
                      render();
                    }}
                  >
                    <span className="learn-verdict-icon" aria-hidden="true">
                      <Check />
                    </span>
                    <strong>{L("Trust", "सही", "Sahi")}</strong>
                    <kbd className="learn-kbd">2</kbd>
                  </button>
                </div>
              </>
            )}

            {(hs.length > 0 || hintBusy) && (
              <div className="learn-hints" aria-live="polite">
                {hs.map((s: string, i: number) => (
                  <div
                    className={
                      "learn-hint-item" + (i === hintFreshIdx ? " is-fresh" : "")
                    }
                    key={i + "-" + s.slice(0, 12)}
                  >
                    <div className="learn-hint-head">
                      <span className="learn-hint-badge">
                        <Lightbulb />
                        {["Concept", "Focus", "Nudge"][i] || `Clue ${i + 1}`}
                      </span>
                      <span className="learn-hint-num">0{i + 1}</span>
                    </div>
                    <p>{s}</p>
                  </div>
                ))}
                {hintBusy && (
                  <div className="learn-hint-skel" aria-label="Loading hint">
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="learn-work">
          {!trust && (
            <div
              className={
                "learn-card" +
                (!step1Done
                  ? " is-step-muted"
                  : !step2Done
                    ? " is-step-active"
                    : " is-step-done")
              }
            >
              <div className="learn-card-head">
                <span className="learn-card-head-left">
                  <span
                    className={
                      "learn-step-num" +
                      (step2Done ? " is-done" : step1Done ? " is-active" : "")
                    }
                  >
                    {step2Done ? "✓" : teaching ? "1" : "2"}
                  </span>
                  <span className="studio-kicker">
                    {first
                      ? L("Follow-up reply", "फॉलो-अप जवाब", "Follow-up reply")
                      : m === 0
                        ? L("Your reasoning (optional)", "आपका तर्क (वैकल्पिक)", "Reasoning (optional)")
                        : L("Your reasoning", "आपका तर्क", "Apni reasoning")}
                  </span>
                </span>
                <button
                  type="button"
                  className={"desk-ghost-btn learn-hint-btn" + (hintBusy ? " is-loading" : "")}
                  disabled={recording || hintBusy || hs.length === 3 || review}
                  onClick={hint}
                >
                  {hintBusy ? <Loader2 className="spin" /> : <Lightbulb />}
                  <span>
                    {hintBusy
                      ? L("Thinking…", "सोच रहे हैं…", "Soch raha…")
                      : `${L("Hint", "संकेत", "Hint")} ${hs.length}/3`}
                  </span>
                </button>
              </div>
              {first && <p className="learn-prev-reply">{first}</p>}
              <div className="learn-composer">
                <textarea
                  aria-label="Your reasoning"
                  maxLength={1400}
                  value={g.input}
                  readOnly={review}
                  onChange={(e) => {
                    g.input = e.target.value;
                    saveSession(false);
                    render();
                  }}
                  placeholder={
                    m === 0
                      ? L("Optional: explain why…", "वैकल्पिक: कारण लिखें…", "Optional: reason likho…")
                      : L("Explain why…", "कारण लिखें…", "Reason likho…")
                  }
                />
                <div className="learn-composer-bar">
                  {live() ? (
                    <button
                      type="button"
                      className={"learn-mic-btn" + (recording ? " is-rec" : "")}
                      disabled={review}
                      onClick={record}
                    >
                      {recording ? (
                        <>
                          <Square />
                          <span>Stop</span>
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
                          <span>
                            {g.recorded
                              ? L("Re-record", "फिर बोलें", "Phir bolo")
                              : L("Speak", "बोलें", "Bolo")}
                          </span>
                        </>
                      )}
                    </button>
                  ) : (
                    <small className="learn-mic-off">Voice unavailable</small>
                  )}
                  <span className="learn-char-count">{g.input.length}/1400</span>
                </div>
              </div>
            </div>
          )}

          {review ? (
            <div className="learn-card is-step-active">
              <div className="learn-ref-note">
                <strong>{L("Self-review", "खुद जाँचें", "Khud check karo")}</strong>
                <p>
                  {q.right}: {q.why}
                </p>
              </div>
              <div className="learn-check-list">
                {[
                  "My reasoning explains why",
                  "My answer matches or is equivalent",
                  "I explained it clearly",
                ].map((s, i) => (
                  <label className="learn-check-item" key={s} htmlFor={"c" + i}>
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
              </div>
              <div className="learn-review-actions">
                <button
                  type="button"
                  className="pill-sec"
                  onClick={() => {
                    g.review = false;
                    render();
                  }}
                >
                  Retry
                </button>
                <button
                  type="button"
                  className="pill-pri"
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
            <div
              className={
                "learn-card" +
                (!step1Done || !step2Done
                  ? " is-step-muted"
                  : !step3Done
                    ? " is-step-active"
                    : " is-step-done")
              }
            >
              <span className="learn-card-head-left">
                <span
                  className={
                    "learn-step-num" +
                    (step3Done
                      ? " is-done"
                      : step1Done && step2Done
                        ? " is-active"
                        : "")
                  }
                >
                  {step3Done ? "✓" : trust ? "2" : teaching ? "2" : "3"}
                </span>
                <span className="studio-kicker">
                  {L("Confidence", "भरोसा", "Confidence")}
                </span>
              </span>
              <div className="learn-conf-row" role="group" aria-label="Confidence">
                {[
                  L("Unsure", "पक्का नहीं", "Unsure"),
                  L("Fairly sure", "कुछ भरोसा", "Fairly sure"),
                  L("Very sure", "पूरा भरोसा", "Very sure"),
                ].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={conf === i}
                    className={"learn-conf-btn" + (conf === i ? " is-active" : "")}
                    onClick={() => {
                      g.conf = i;
                      saveSession(true);
                      playSfx("select", { muted: p.mute });
                      render();
                    }}
                  >
                    <span className={"conf-bars lv-" + i} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={"learn-submit" + (!submitDisabled ? " is-ready" : "")}
                disabled={submitDisabled}
                onClick={() => {
                  playSfx("submit", { muted: p.mute });
                  submit();
                }}
              >
                <span>
                  {teaching && !first
                    ? "Ask Tark"
                    : L("Submit", "जवाब भेजें", "Submit")}
                </span>
                <ArrowRight />
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function demoExample(q: any, style: string) {
  if (q.id !== 0 || q.localized) return "";
  const hi =
    "जब असली केस कम हों, तो एक्यूरेसी धोखा देती है।\n" +
    "हर बार 'सुरक्षित' कहने पर भी स्कोर 96–99% आ सकता है।\n" +
    "इसलिए हमेशा रिकॉल और छूटे हुए केस पहले जाँचें।";
  if (style === "Hindi") return hi;
  if (p.lang === 1 && style === "Mnemonic") return hi;
  if (p.lang === 2 && style === "Mnemonic")
    return "Rare events mein accuracy jhooth bolti hai.\nPehle recall aur false negatives check karo, phir headline score.";
  if (p.lang) return "";
  return (
    {
      Mnemonic:
        "High accuracy hides rare failures.\nAlways ask: what score would a constant majority baseline get?",
      Simpler:
        "If only 1 in 100 emails is spam, a filter that never flags spam is still 99% accurate, and completely useless.",
      Example:
        "A smoke alarm that is permanently unplugged is right 99.9% of days because there is rarely a fire, yet fails the one day it matters.",
      Diagram:
        "99 legit + 1 fraud\nPredict 'legit' for all → 99% acc\nFraud caught → 0/1 (0% recall)",
      Steps:
        "1. Check the class split.\n2. Compute the majority-class baseline.\n3. Read recall and PR-AUC before trusting accuracy.",
    }[style] || ""
  );
}

function friendly(x: any) {
  const msg = x.text.replace(/^Sarvam • /, "");
  if (!x.text.startsWith("Sarvam • ")) return "";
  if (x.q.id === 0 && !x.q.localized && x.m === 0) {
    return x.ok
      ? L(
          x.correct
            ? "Good call. Always verify the metric against the data distribution."
            : "Exact catch. Accuracy hides missed rare cases.",
          x.correct
            ? "सही फ़ैसला! हमेशा डेटा वितरण के साथ मेट्रिक जाँचें।"
            : "बढ़िया पकड़ा! दुर्लभ मामलों में एक्यूरेसी छूटे हुए केस छिपा देती है।",
          x.correct
            ? "Sahi call! Hamesha data split ke saath metric check karo."
            : "Sahi pakda! Rare cases mein accuracy misses ko chhupa deti hai.",
        )
      : L(
          "Ask what score a dummy model predicting only the majority class would get.",
          "सोचें कि हमेशा बड़ा वर्ग चुनने वाला साधारण मॉडल कितना स्कोर पाता।",
          "Socho ki majority-class baseline ki accuracy kitni hoti.",
        );
  }
  if (
    !/\b(strengths?|misconceptions?|clarity|revision|feedback)\s*:/i.test(msg)
  )
    return msg;
  if (x.q.id === 0)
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
  const { results: rs } = g;
  const segCount = Math.max(1, g.total);
  const rawViewIdx = typeof g.viewIdx === "number" ? g.viewIdx : -1;
  const isFromGame = rawViewIdx >= 0 && rawViewIdx < rs.length;
  const activeIdx = isFromGame ? rawViewIdx : rs.length - 1;
  const x = rs[activeIdx] || rs.at(-1);
  const q = x.shown || g.q;
  const m = x.m ?? g.m;
  const correct = x.correct ?? g.correct;
  const isLatestFresh = !isFromGame && activeIdx === rs.length - 1;
  const hasMoreAhead = activeIdx < rs.length - 1;
  const canReturnToLive = isFromGame && activeIdx === rs.length - 1 && rs.length < g.total;
  const scoreMax = (i: number) => (m === 3 ? 100 : [30, 35, 25, 10][i]);
  const scoreLabel = (i: number) =>
    [
      m === 2 ? "Concept" : m === 3 ? "Verdict" : "Detection",
      "Reasoning",
      "Answer",
      "Clarity",
    ][i];

  return (
    <div className={"studio-wrap studio-reveal is-mode-" + m} key={"res-" + activeIdx + "-" + rs.length}>
      <div className="learn-topbar">
        <div className="learn-topbar-left">
          <button
            type="button"
            className="learn-back-btn"
            aria-label={
              activeIdx > 0
                ? L("Previous question", "पिछला सवाल", "Pichhla sawal")
                : L("Exit session", "बाहर जाएँ", "Exit session")
            }
            onClick={() =>
              activeIdx > 0
                ? openPastResult(activeIdx - 1)
                : go(g.lessonId ? "Path" : "Home")
            }
          >
            <ArrowLeft />
          </button>
          <ModeEmblem mode={m} size={22} />
          <span className="learn-kind">{g.kind}</span>
          <span className="desk-fig-rule" aria-hidden="true" />
          <span className="learn-mode-name">{modeLabel(m)}</span>
        </div>
        <div
          className="learn-segments"
          role="navigation"
          aria-label={L("Session questions", "सत्र के सवाल", "Session questions")}
        >
          {Array.from({ length: segCount }, (_, i) => {
            const done = i < rs.length;
            const isViewing = i === activeIdx;
            const isLiveSlot = i === rs.length && rs.length < g.total;
            return (
              <button
                key={i}
                type="button"
                className={
                  "learn-seg-btn" +
                  (done ? " is-done" : isLiveSlot ? " is-now" : "") +
                  (isViewing ? " is-viewing" : "")
                }
                disabled={!done && !isLiveSlot}
                aria-current={isViewing ? "step" : undefined}
                aria-label={`${L("Question", "सवाल", "Question")} ${i + 1}`}
                title={
                  isLiveSlot
                    ? L("Back to current question", "चालू सवाल पर लौटें", "Current question par jao")
                    : done
                      ? L(`Review #${i + 1}`, `#${i + 1} देखें`, `Review #${i + 1}`)
                      : undefined
                }
                onClick={() =>
                  isLiveSlot ? returnToActiveQuestion() : openPastResult(i)
                }
              >
                <i />
              </button>
            );
          })}
        </div>
        <code className="learn-counter">
          {activeIdx + 1} / {segCount}
        </code>
      </div>

      <div className="learn-grid">
        <section className="res-verdict-card">
          <div className={"res-hero-band" + (x.ok ? " is-good" : " is-bad")}>
            <div className="res-hero-left">
              <img
                src={
                  x.ok
                    ? "/brand/badges/badge-sovereign.webp"
                    : "/brand/badges/badge-glitch-hunter.webp"
                }
                alt=""
                aria-hidden="true"
                className="res-verdict-crest"
              />
              <div>
                <span className="res-xp-line">
                  +{x.score} XP · {q.kind}
                  {x.bonusXp > 0 && (
                    <span className="res-bonus-chip">
                      <Flame />+{x.bonusXp} {x.combo}×
                    </span>
                  )}
                </span>
                <h2>
                  {x.ok
                    ? x.verdictOnly
                      ? L("Right call", "सही फैसला", "Sahi call")
                      : correct
                        ? L("Well reasoned", "सही तर्क", "Sahi logic")
                        : L("Strong", "मज़बूत", "Strong")
                    : L("Revisit", "दोहराएँ", "Revisit")}
                </h2>
              </div>
            </div>
            {x.ok && (
              <div className="res-burst" aria-hidden="true">
                {Array.from({ length: 8 }, (_, i) => (
                  <i key={i} style={{ ["--ang" as any]: i * 45 + "deg" }} />
                ))}
              </div>
            )}
          </div>

          <div className="res-verdict-body">
            <div className="nb-compare">
              {m !== 2 && !correct && (
                <div className="nb-comp-row is-bad">
                  <small>
                    <X /> {q.steps ? "Faulty step " + (q.bad + 1) : L("Flawed claim", "गलत दावा", "Galat claim")}
                  </small>
                  <p className="res-claim-muted">{formula(q.wrong)}</p>
                </div>
              )}
              {Array.isArray(q.fix) && q.fix.length > 1 ? (
                <div className="nb-comp-row is-ref">
                  <small data-sw-cue="result:ref">
                    <Check /> {L("Reference pipeline", "सही पाइपलाइन", "Reference pipeline")}
                  </small>
                  <ol className="res-fix-list">
                    {q.fix.map((s: string, i: number) => (
                      <li key={i}>
                        <span className="res-fix-num">{String(i + 1).padStart(2, "0")}</span>
                        <span>{formula(s)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                (q.fix || [q.right]).map((s: string, i: number) => (
                  <div className="nb-comp-row is-ref" key={i}>
                    <small data-sw-cue={i === 0 ? "result:ref" : undefined}>
                      <Check /> {L("Reference", "सही संदर्भ", "Reference")}
                    </small>
                    <p>{formula(s)}</p>
                  </div>
                ))
              )}
            </div>

            <div className="res-takeaway">
              <div className="res-takeaway-head">
                <span className="studio-kicker">
                  {x.text.startsWith("Sarvam • ")
                    ? L("Sarvam’s explanation", "Sarvam की व्याख्या", "Sarvam ki explanation")
                    : x.text.split(" • ")[0]}
                </span>
                {listen(
                  [
                    { text: q.right, pauseMs: friendly(x) ? 380 : 380 },
                    ...(friendly(x) ? [{ text: friendly(x), pauseMs: 320 }] : []),
                    { text: q.why },
                  ],
                  "result",
                  !!p.lang,
                  [
                    { key: "ref", text: q.right, cue: true },
                    ...(friendly(x) ? [{ key: "friendly", text: friendly(x) }] : []),
                    { key: "why", text: q.why },
                  ],
                )}
              </div>
              {friendly(x) && <h3>{spoken(friendly(x), "result", "friendly")}</h3>}
              <p>{spoken(q.why, "result", "why")}</p>
            </div>

            {q.alternatives?.length > 1 && !q.page && (
              <details className="res-details">
                <summary>
                  <span>Equivalent answers</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </summary>
                <p>{q.alternatives.join(" · ")}</p>
              </details>
            )}
            {q.page && (
              <div className="learn-notice" style={{ marginTop: 14 }}>
                Verify with {q.page}.
              </div>
            )}
            {x.response && (
              <details className="res-details">
                <summary>
                  <span>{L("Your explanation", "आपका जवाब", "Tumhara answer")}</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </summary>
                <p>{x.response}</p>
              </details>
            )}
          </div>
        </section>

        <aside className="learn-work">
          <div className="learn-card">
            <div className="res-score-head">
              <span className="studio-kicker">
                {L("Score", "स्कोर", "Score")}
              </span>
              <b className="res-score-total">{x.score}/100</b>
            </div>
            <div className="res-bars">
              {x.parts.map((n: number, i: number) => {
                const max = scoreMax(i);
                const pct = Math.max(0, Math.min(100, Math.round((n / max) * 100)));
                return (
                  <div className="res-bar-item" key={i}>
                    <div className="res-bar-top">
                      <span>{scoreLabel(i)}</span>
                      <b>
                        {n}/{max}
                      </b>
                    </div>
                    <div className="res-bar-track">
                      <i
                        className={pct >= 75 ? "is-good" : pct >= 40 ? "is-mid" : "is-bad"}
                        style={{ width: pct + "%" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {live() && (
            <div className="learn-card">
              <span className="studio-kicker">
                {L("Other view", "अन्य रूप", "Other view")}
              </span>
              <div className="res-style-grid">
                {[
                  "Simpler",
                  "Mnemonic",
                  "Example",
                  "Hindi",
                  "Diagram",
                  "Steps",
                ].map((style) => (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={style === g.extraStyle}
                    className={"res-style-btn" + (style === g.extraStyle ? " is-active" : "")}
                    onClick={() => {
                      stop();
                      wait("Explaining…", async () => {
                        const lang = style === "Hindi" ? "हिन्दी" : langs[p.lang];
                        const styleTasks: Record<string, string> = {
                          Simpler: "Give ONLY one plain-language analogy in 2 short sentences. No other styles.",
                          Mnemonic: "Give ONLY one crisp memory hook in 1-2 short lines. No steps, no diagram, no Hindi.",
                          Example: "Give ONLY one concrete real-world example in 2 short sentences. No other styles.",
                          Hindi: "Write ONLY in Hindi (Devanagari, keeping standard ML terms readable) in 2 short sentences.",
                          Diagram: "Give ONLY a 3-line text diagram using Unicode arrows (→). No prose paragraph, no other styles.",
                          Steps: "Give ONLY 3 short numbered steps (1. 2. 3.), one line each. No other styles.",
                        };
                        const key = `${activeIdx}:${style}:${lang}`;
                        g.versions[key] ??=
                          demoExample(q, style) ||
                          (
                            await ai(
                              "explain",
                              {
                                style,
                                q: { ask: q.ask, right: q.right, why: q.why },
                                task: styleTasks[style] || `Give ONLY the ${style} style.`,
                              },
                              lang,
                            )
                          ).text;
                        g.extraFor = activeIdx;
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
                <div className="res-extra-box" aria-live="polite">
                  <div className="res-takeaway-head">
                    <span className="studio-kicker">{g.extraStyle}</span>
                    {listen(
                      g.extra,
                      "alternative",
                      g.extraStyle === "Hindi" || !!p.lang,
                    )}
                  </div>
                  <p className={g.extraStyle === "Diagram" ? "diagram" : ""}>
                    {g.extra}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="res-actions">
            <button
              type="button"
              className="pill-pri res-next-btn"
              onClick={() => {
                if (hasMoreAhead) openPastResult(activeIdx + 1);
                else if (canReturnToLive) returnToActiveQuestion();
                else next();
              }}
            >
              <span>
                {hasMoreAhead
                  ? L("Next", "अगला", "Next")
                  : canReturnToLive
                    ? L(`Back to #${rs.length + 1}`, `#${rs.length + 1} पर लौटें`, `Back to #${rs.length + 1}`)
                    : rs.length === g.total
                      ? L("Report", "रिपोर्ट", "Report")
                      : L("Next", "अगला", "Next")}
              </span>
              <ArrowRight />
            </button>
            {isLatestFresh && m !== 3 && !x.verdictOnly && (
              <button
                type="button"
                className="desk-ghost-btn res-dispute-btn"
                onClick={dispute}
              >
                {L("Dispute", "चुनौती दें", "Dispute")}
              </button>
            )}
            {!isLatestFresh && activeIdx > 0 && (
              <button
                type="button"
                className="desk-ghost-btn res-dispute-btn"
                onClick={() => openPastResult(activeIdx - 1)}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{L("Prev", "पिछला", "Prev")}</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function report() {
  const a = g.results;
  const score = mean(a.map((x: any) => x.score));
  const ok = a.filter((x: any) => x.ok).length;
  const xpSum = a.reduce(
    (n: number, x: any) => n + (Number(x.score) || 0) + (Number(x.bonusXp) || 0),
    0,
  );
  const ps = g.lessonId ? pathState(history()) : null;
  const nextLessonStatus = ps?.current || null;
  const ringPct = a.length ? Math.round((ok / a.length) * 100) : 0;
  const ringR = 37;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - (a.length ? ok / a.length : 0));
  return (
    <div className="studio-wrap studio-reveal" key="session-report">
      <header className="studio-head">
        <div>
          <h1 className="desk-title">
            {g.m === 3
              ? "Confidence report"
              : g.m === 2
                ? "Teaching report"
                : "Report"}
          </h1>
        </div>
      </header>

      <div className="stats-layout">
        <section className="stats-hero-card">
          <svg className="stats-hero-arcs" viewBox="0 0 260 220" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
            <circle cx="240" cy="18" r="78" />
            <circle cx="240" cy="18" r="124" />
            <circle cx="240" cy="18" r="172" />
            <circle cx="240" cy="18" r="222" />
          </svg>
          <div className="stats-hero-top">
            <div className="stats-ring-shell" aria-hidden="true">
              <svg className="stats-ring-svg" viewBox="0 0 88 88" width="84" height="84">
                <circle cx="44" cy="44" r={ringR} className="stats-ring-track" />
                <circle
                  cx="44"
                  cy="44"
                  r={ringR}
                  className="stats-ring-fill"
                  strokeDasharray={ringC.toFixed(2)}
                  strokeDashoffset={ringOffset.toFixed(2)}
                />
              </svg>
              <span className="stats-ring-pct">{ringPct}%</span>
            </div>
            <div className="stats-hero-meta">
              <span className="stats-hero-label">{L("Correct", "सही", "Correct")}</span>
              <strong>
                {ok}
                <small>/ {a.length}</small>
              </strong>
              <p className="stats-hero-sub">
                {g.m === 3
                  ? L("Verdict matched reference", "फ़ैसला सही रहा", "Verdict reference se match hua")
                  : L("Passed verdict and reasoning", "सही फ़ैसला और तर्क", "Verdict aur logic dono sahi")}
              </p>
            </div>
          </div>
          <div className="stats-hero-tiles">
            <div>
              <span className="stats-kpi-label">{L("Avg score", "औसत स्कोर", "Avg score")}</span>
              <b>{score}%</b>
            </div>
            <div>
              <span className="stats-kpi-label">{L("XP earned", "अर्जित XP", "XP mila")}</span>
              <b>+{xpSum}</b>
            </div>
            <div>
              <span className="stats-kpi-label">{L("Overconfident", "ज़्यादा भरोसा", "Overconfident")}</span>
              <b>{a.filter((x: any) => !x.ok && x.conf === 2).length}</b>
            </div>
          </div>
        </section>

        {g.m === 3 && (
          <section className="stats-topics-card">
            <span className="studio-kicker">Calibration</span>
            <div className="rep-calib-grid">
              {["Unsure", "Fairly confident", "Very confident"].map((s, i) => {
                const b = a.filter((x: any) => x.conf === i);
                return (
                  <div className="rep-calib-tile" key={s}>
                    <strong>
                      {b.filter((x: any) => x.ok).length}/{b.length}
                    </strong>
                    <span>{s}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="stats-topics-card">
          <div className="stats-card-head">
            <div>
              <h3>{L("Breakdown", "सारांश", "Breakdown")}</h3>
            </div>
          </div>
          <div className="rep-list">
            {a.map((x: any, i: number) => {
              const ti = x.q.t >= 0 ? (x.q.t < 8 ? 0 : x.q.t < 12 ? 1 : 2) : 0;
              return (
                <div className="rep-row" key={i}>
                  <TopicDeckBadge topic={Math.max(0, x.q.t)} track={ti} />
                  <div className="rep-row-body">
                    <div className="rep-row-top">
                      <strong>{topicOf(x.q)}</strong>
                      <span className={"rep-status" + (x.ok ? " is-good" : " is-bad")}>
                        {x.ok ? "Understood" : "Revise"}
                      </span>
                    </div>
                    <p className="rep-row-ask">
                      {x.shown.ask} → <span>{x.shown.right}</span>
                    </p>
                    <p className="rep-row-why">{x.shown.why}</p>
                    {g.m === 2 && (
                      <small>
                        {friendly(x)} · Clarity {x.parts[3]}/10
                      </small>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="row" style={{ marginTop: 22 }}>
            {g.kind === "Demo" ? (
              <>
                {userEmail ? (
                  <button className="pill-pri" onClick={() => exitDemo("Home")}>
                    Go to dashboard <ArrowRight />
                  </button>
                ) : (
                  <button className="pill-pri" onClick={() => exitDemo("Auth")}>
                    Create free account <ArrowRight />
                  </button>
                )}
                <button className="pill-sec" onClick={() => start(0, "Demo", bank.slice(0, 2))}>
                  Replay demo
                </button>
                <button className="desk-ghost-btn" onClick={() => exitDemo("landing")}>
                  Back to Tark
                </button>
              </>
            ) : (
              <>
                {nextLessonStatus && !nextLessonStatus.done && (
                  <button
                    className="pill-pri path-cta-btn"
                    onClick={() => startLesson(nextLessonStatus.lesson)}
                  >
                    {L(
                      `Next: Lesson ${nextLessonStatus.lesson.code}`,
                      `अगला: पाठ ${nextLessonStatus.lesson.code}`,
                      `Next: Lesson ${nextLessonStatus.lesson.code}`,
                    )}{" "}
                    <ArrowRight />
                  </button>
                )}
                <button
                  className={nextLessonStatus ? "pill-sec" : "pill-pri"}
                  onClick={() => go(g.lessonId ? "Path" : "Home")}
                >
                  {g.lessonId ? L("Back to path", "पाठ सूची", "Path dekho") : "Home"}
                  {!nextLessonStatus && <ArrowRight />}
                </button>
                <button className="pill-sec" onClick={() => go("Memory")}>
                  Saved corrections
                </button>
              </>
            )}
          </div>
        </section>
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
          <img
            src="/brand/hero-stack-light.webp"
            alt=""
            aria-hidden="true"
            className="auth-sculpture hero-sculpture-light"
            width={714}
            height={736}
            decoding="async"
          />
          <img
            src="/brand/hero-stack-dark.webp"
            alt=""
            aria-hidden="true"
            className="auth-sculpture hero-sculpture-dark"
            width={714}
            height={736}
            decoding="async"
          />
          <p>{L("ML reasoning.", "ML तर्क।", "ML reasoning.")}</p>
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
                  ? L("Sign up", "साइन अप", "Sign up")
                  : L("Sign in", "साइन इन", "Sign in")}
              </h1>
              <p className="auth-sub">
                {isReg
                  ? L("Have an account?", "अकाउंट है?", "Account hai?")
                  : L("New?", "नए हैं?", "Naye ho?")}{" "}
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
                    ? L("Sign in", "साइन इन", "Sign in")
                    : L("Sign up", "साइन अप", "Sign up")}
                </button>
              </p>

              {!authConfigured && (
                <div className="auth-banner">
                  Continue as guest for now.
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
                  <label htmlFor="tark-email">{L("Email", "ईमेल", "Email")}</label>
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
                  <label htmlFor="tark-password">{L("Password", "पासवर्ड", "Password")}</label>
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
                      <label htmlFor="tark-confirm">{L("Confirm", "दोहराएँ", "Confirm")}</label>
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
                        ? L("Sign up", "साइन अप", "Sign up")
                        : L("Sign in", "साइन इन", "Sign in")}
                      <ArrowRight />
                    </>
                  )}
                </button>
                {isReg && (
                  <p className="auth-hint">
                    {L("Email code.", "ईमेल कोड।", "Email code.")}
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

function finishTour(returnHome = false) {
  tourMode = null;
  p.tourDone = true;
  save();
  if (returnHome) {
    go("Home");
  } else {
    render();
  }
}

function profile() {
  const setup = screenName === "Welcome";
  const hasByok = !!getByok();
  const byokOpen = showByokDrawer || hasByok || !live();
  const activeTrack = Math.min(2, Math.max(0, p.subject));
  const activeLevel = Math.min(2, Math.max(0, p.grade));
  const goals = [
    { id: "Core intuition", label: L("Core intuition", "मूल समझ", "Core intuition"), icon: Compass },
    { id: "ML interviews", label: L("ML interviews", "ML इंटरव्यू", "ML interviews"), icon: Target },
    { id: "Shipping systems", label: L("Shipping systems", "सिस्टम बिल्डिंग", "Shipping systems"), icon: Cpu },
  ];
  const activeGoalIdx = Math.max(
    0,
    goals.findIndex((x) => x.id === p.goal),
  );
  const langMeta = [
    { glyph: "Aa" },
    { glyph: "अ" },
    { glyph: "Hi" },
  ];
  const trackMeta = [
    {
      kind: "foundations" as const,
      topics: topics.filter((_, i) => subject(i) === subjects[0]).length,
    },
    {
      kind: "llms" as const,
      topics: topics.filter((_, i) => subject(i) === subjects[1]).length,
    },
    {
      kind: "frontier" as const,
      topics: topics.filter((_, i) => subject(i) === subjects[2]).length,
    },
  ];
  const chosenTrack = trackMeta[activeTrack];
  const quotaStatusShort = hasByok
    ? L("Own key active", "आपकी की सक्रिय", "Own key active")
    : configured && hosted && dailyLimit && (!userEmail || quotaScope === "account")
      ? `${dailyRemaining}/${dailyLimit} left`
      : configured && hosted && userEmail && quotaScope !== "account"
        ? L("Syncing", "सिंक", "Syncing")
        : configured
          ? L("Hosted AI", "होस्टेड AI", "Hosted AI")
          : L("Key needed", "की आवश्यक", "Key zaroori");
  const prefItems: {
    key: "light" | "motion" | "mute";
    label: string;
    on: boolean;
  }[] = [
    { key: "light", label: L("Light", "लाइट", "Light"), on: !!p.light },
    { key: "motion", label: L("Less motion", "कम गति", "Less motion"), on: !!p.motion },
    { key: "mute", label: L("Mute", "म्यूट", "Mute"), on: !!p.mute },
  ];
  const speeds = [0.75, 1, 1.25, 1.5];

  return (
    <div className="studio-wrap studio-reveal onboard-wrap" key={setup ? "onboard" : "settings"}>
      <header className="studio-head onboard-head">
        <div>
          <h1 className="desk-title">
            {setup
              ? L("Setup", "सेटअप", "Setup")
              : L("Settings", "सेटिंग्स", "Settings")}
          </h1>
        </div>
      </header>

      <div className="onboard-grid">
        <div className="onboard-tray">
          <section className="onboard-card" aria-label={L("Basics", "बुनियादी", "Basics")}>
            <div className="onboard-section">
              <div className="onboard-sec-head">
                <span className="studio-kicker">{L("Language", "भाषा", "Language")}</span>
              </div>
              <div className="onboard-lang-grid" role="group" aria-label={L("Language", "भाषा", "Language")}>
                {langs.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={p.lang === i}
                    className={"onboard-opt onboard-lang-card" + (p.lang === i ? " is-active" : "")}
                    onClick={() => {
                      p.lang = i;
                      save();
                      render();
                    }}
                  >
                    <span className="onboard-lang-glyph" aria-hidden="true">
                      {langMeta[i].glyph}
                    </span>
                    <span className="onboard-opt-copy">
                      <strong>{name}</strong>
                    </span>
                    {p.lang === i && <Check className="onboard-opt-check" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="onboard-divider" aria-hidden="true" />

            <div className="onboard-section">
              <div className="onboard-sec-head">
                <span className="studio-kicker">{L("Experience", "अनुभव", "Level")}</span>
              </div>
              <div className="onboard-opt-grid" role="group" aria-label={L("Level", "स्तर", "Level")}>
                {learnerLevels.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={activeLevel === i}
                    className={"onboard-opt onboard-level-card is-lv" + i + (activeLevel === i ? " is-active" : "")}
                    onClick={() => {
                      p.grade = i;
                      p.d = i;
                      save();
                      render();
                    }}
                  >
                    <span className="onboard-opt-top">
                      <RankMark level={i} />
                      {activeLevel === i && <Check className="onboard-opt-check" aria-hidden="true" />}
                    </span>
                    <span className="onboard-opt-copy">
                      <strong>{name}</strong>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="onboard-card" aria-label={L("Track", "ट्रैक", "Track")}>
            <div className="onboard-section">
              <div className="onboard-sec-head">
                <span className="studio-kicker">{L("Track", "ट्रैक", "Track")}</span>
              </div>
              <div className="onboard-opt-grid" role="group" aria-label={L("Track", "ट्रैक", "Track")}>
                {subjects.map((sub, i) => (
                  <button
                    key={sub}
                    type="button"
                    aria-pressed={activeTrack === i}
                    className={"onboard-opt onboard-track-card is-t" + i + (activeTrack === i ? " is-active" : "")}
                    onClick={() => {
                      p.subject = i;
                      p.t = [0, 8, 12][i];
                      save();
                      render();
                    }}
                  >
                    <span className="onboard-opt-top">
                      <span className="onboard-emblem-wrap" aria-hidden="true">
                        <TrackEmblem track={i} size={17} />
                      </span>
                      <span className="onboard-topic-count">{trackMeta[i].topics}</span>
                    </span>
                    <span className="onboard-opt-copy">
                      <strong>{sub}</strong>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="onboard-divider" aria-hidden="true" />

            <div className="onboard-section">
              <div className="onboard-sec-head">
                <span className="studio-kicker">{L("Goal", "लक्ष्य", "Goal")}</span>
              </div>
              <div className="onboard-opt-grid" role="group" aria-label={L("Goal", "लक्ष्य", "Goal")}>
                {goals.map((goal, i) => {
                  const Icon = goal.icon;
                  const on = activeGoalIdx === i;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      aria-pressed={on}
                      className={"onboard-opt onboard-goal-card" + (on ? " is-active" : "")}
                      onClick={() => {
                        p.goal = goal.id;
                        save();
                        render();
                      }}
                    >
                      <span className="onboard-opt-top">
                        <Icon className="onboard-goal-icon" aria-hidden="true" />
                        {on && <Check className="onboard-opt-check" aria-hidden="true" />}
                      </span>
                      <span className="onboard-opt-copy">
                        <strong>{goal.label}</strong>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="onboard-card onboard-prefs-card" aria-label={L("Preferences", "प्राथमिकताएँ", "Preferences")}>
            {!setup && <DashboardPicker />}
            <div className="onboard-prefs-list">
              {prefItems.map((item) => (
                <div className="onboard-pref-row" key={item.key}>
                  <div className="onboard-pref-copy">
                    <strong>{item.label}</strong>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.on}
                    aria-label={item.label}
                    className={"onboard-switch" + (item.on ? " is-on" : "")}
                    onClick={() => {
                      stop();
                      p[item.key] = !p[item.key];
                      save();
                      render();
                    }}
                  >
                    <span className="onboard-switch-thumb" aria-hidden="true" />
                  </button>
                </div>
              ))}

              <div className="onboard-pref-row onboard-speed-row">
                <div className="onboard-pref-copy">
                  <strong>{L("Speed", "गति", "Speed")}</strong>
                </div>
                <div className="onboard-seg" role="group" aria-label={L("Speed", "गति", "Speed")}>
                  {speeds.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      aria-pressed={p.speed === sp}
                      className={"onboard-seg-btn" + (p.speed === sp ? " is-active" : "")}
                      onClick={() => {
                        p.speed = sp;
                        save();
                        render();
                      }}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {!setup && (
            <section className="onboard-card onboard-utility-card">
              <div className="onboard-util-row">
                <div className="onboard-pref-copy">
                  <strong>{L("Account", "अकाउंट", "Account")}</strong>
                  <span>{userEmail || L("Guest", "गेस्ट", "Guest")}</span>
                </div>
                {userEmail ? (
                  <button
                    type="button"
                    onClick={() => {
                      showSignOut = true;
                      render();
                    }}
                  >
                    {L("Sign out", "साइन आउट", "Sign out")}
                  </button>
                ) : (
                  <button type="button" onClick={() => openAuth("signin")}>
                    {L("Sign in", "साइन इन", "Sign in")} <ArrowRight />
                  </button>
                )}
              </div>
              <div className="onboard-util-row">
                <div className="onboard-pref-copy">
                  <strong>{L("Tour", "टूर", "Tour")}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    tourMode = "active";
                    render();
                  }}
                >
                  <Play /> {L("Replay", "दोहराएँ", "Replay")}
                </button>
              </div>
            </section>
          )}

          <section className={"onboard-card onboard-byok-card" + (byokOpen ? " is-open" : "")}>
            <button
              type="button"
              className="onboard-byok-toggle"
              aria-expanded={byokOpen}
              onClick={() => {
                if (hasByok || !live()) return;
                showByokDrawer = !showByokDrawer;
                render();
              }}
            >
              <span className="onboard-byok-icon" aria-hidden="true">
                <KeyRound />
              </span>
              <span className="onboard-pref-copy">
                <strong>{L("API key", "API की", "API key")}</strong>
                <span>{quotaStatusShort}</span>
              </span>
              {!(hasByok || !live()) && (
                <span className="onboard-byok-action">
                  <span>{byokOpen ? L("Hide", "छुपाएँ", "Hide") : L("Own key", "अपनी की", "Own key")}</span>
                  <ChevronDown aria-hidden="true" />
                </span>
              )}
            </button>

            {byokOpen && (
              <div className="onboard-byok-body">
                <p className="onboard-byok-desc">
                  {hasByok
                    ? "Active in this tab."
                    : configured && hosted && dailyLimit && (!userEmail || quotaScope === "account")
                      ? `${dailyRemaining}/${dailyLimit} left today (00:00 IST reset).`
                      : configured && hosted && userEmail && quotaScope !== "account"
                        ? "Syncing account quota."
                        : configured
                          ? "Override server key for this tab."
                          : "Add a Sarvam key to enable AI."}
                </p>
                <form
                  className="byok-row onboard-byok-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const val = byokDraft.trim();
                    if (val.length < 16 || val.length > 256 || !/^[\x21-\x7e]+$/.test(val)) {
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
                    {L("Save", "सेव", "Save")}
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
                      {L("Remove key", "की हटाएँ", "Key hatao")}
                    </button>
                  )}
                </form>
                <span className="byok-note">
                  Tab-only (sessionStorage). Never saved on our server.
                </span>
              </div>
            )}
          </section>
        </div>

        <aside
          className={"onboard-poster is-track-" + activeTrack}
          aria-label={L("Summary", "सारांश", "Summary")}
        >
          <div className="onboard-poster-stage" aria-hidden="true">
            <StudioPosterArt key={chosenTrack.kind} kind={chosenTrack.kind} />
          </div>

          <div className="onboard-poster-body">
            <div className="desk-plate-meta">
              <div className="desk-fig-left">
                <TrackEmblem track={activeTrack} size={14} />
                <span className="desk-fig-code">{chosenTrack.topics} TOPICS</span>
              </div>
              <div className={"desk-fig-rank is-lv" + activeLevel}>
                <RankMark level={activeLevel} />
              </div>
            </div>

            <h2 className="onboard-poster-title">{subjects[activeTrack]}</h2>

            <dl className="onboard-ledger">
              <div>
                <dt>{L("Language", "भाषा", "Language")}</dt>
                <dd>{langs[p.lang]}</dd>
              </div>
              <div>
                <dt>{L("Level", "स्तर", "Level")}</dt>
                <dd>{learnerLevels[activeLevel]}</dd>
              </div>
              <div>
                <dt>{L("Goal", "लक्ष्य", "Goal")}</dt>
                <dd>{goals[activeGoalIdx].label}</dd>
              </div>
              <div>
                <dt>{L("First topic", "पहला अध्याय", "First topic")}</dt>
                <dd>{topics[p.t]}</dd>
              </div>
            </dl>

            <div className="onboard-poster-actions">
              <button
                type="button"
                className="pill-pri studio-start-btn"
                onClick={() => {
                  p.setup = true;
                  save();
                  go("Home");
                }}
              >
                <span>
                  {setup
                    ? L("Start", "शुरू करें", "Start")
                    : L("Save", "सेव करें", "Save")}
                </span>
                <ArrowRight />
              </button>
              {setup && (
                <button
                  type="button"
                  className="desk-ghost-btn studio-var-btn"
                  onClick={() => {
                    p.setup = true;
                    save();
                    start(0, "Diagnostic", [choose(p.t, 0)]);
                  }}
                >
                  {L("Diagnostic", "डायग्नोस्टिक", "Diagnostic")}
                </button>
              )}
            </div>

            <p className="onboard-ai-note">
              {live() ? "Sarvam AI" : L("Add key", "की जोड़ें", "Key add karo")}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function picker() {
  const pipeTags = [
    "Data leakage",
    "Broadcasting",
    "Softmax overflow",
    "Grad accumulation",
    "Causal shift",
    "Attention mask",
    "Eval mode",
    "DPO",
    "LoRA freezing",
  ];
  const selectedTrack = mode === 1 ? 2 : p.subject;
  const posterKind: "foundations" | "llms" | "frontier" | "pipeline" =
    mode === 1
      ? "pipeline"
      : p.subject === 1
        ? "llms"
        : p.subject === 2
          ? "frontier"
          : "foundations";
  const posterTone =
    mode === 1
      ? "is-mode-1"
      : p.subject === 1
        ? "is-mode-2"
        : p.subject === 2
          ? "is-mode-1"
          : "is-mode-0";
  return (
    <div className="studio-wrap studio-reveal" key="practice-studio">
      <header className="studio-head">
        <div>
          <h1 className="desk-title">
            {L("Practice", "अभ्यास", "Practice")}
          </h1>
        </div>
      </header>

      <div className="studio-grid">
        <div className="studio-main-tray" data-tour="practice-panel">
          <div className="studio-mode-grid" role="tablist" aria-label="Practice mode">
            {modes.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={mode === i}
                className={
                  "studio-mode-card is-mode-" + i + (mode === i ? " is-active" : "")
                }
                onClick={() => {
                  mode = i;
                  render();
                }}
              >
                <span className="studio-mode-emblem" aria-hidden="true">
                  <ModeEmblem mode={i} size={24} />
                </span>
                <span className="studio-mode-copy">
                  <strong>{modeLabel(i)}</strong>
                  <span>{["Claims", "Pipelines", "Dialogue", "Calibration"][i]}</span>
                </span>
                {mode === i && <Check className="studio-mode-check" aria-hidden="true" />}
              </button>
            ))}
          </div>

          <div className="studio-panel">
            <div className="studio-config-zone">
              {mode === 1 ? (
                <div className="studio-pipe-panel">
                  <div className="studio-section-head">
                    <span className="studio-kicker">
                      {L("Scenarios", "परिदृश्य", "Scenarios")}
                    </span>
                    <span className="studio-count-chip">{pipelineCount}</span>
                  </div>
                  <p className="studio-pipe-desc">
                    {L("First broken step.", "पहला गलत चरण।", "Pehla galat step.")}
                  </p>
                  <div className="studio-tag-cloud">
                    {pipeTags.map((tag) => (
                      <span className="studio-tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="studio-section">
                    <span className="studio-kicker">{L("Track", "ट्रैक", "Track")}</span>
                    <div className="studio-track-row">
                      {subjects.map((sub, i) => (
                        <button
                          key={sub}
                          type="button"
                          aria-pressed={p.subject === i}
                          className={
                            "studio-track-btn is-t" +
                            i +
                            (p.subject === i ? " is-active" : "")
                          }
                          onClick={() => {
                            p.subject = i;
                            p.t = [0, 8, 12][i];
                            render();
                          }}
                        >
                          <TrackEmblem track={i} size={16} />
                          <span>{sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="studio-section">
                    <span className="studio-kicker">{L("Topic", "अध्याय", "Topic")}</span>
                    <div className="studio-topic-grid">
                      {topics
                        .map((name, idx) => ({ name, idx }))
                        .filter((x) => subject(x.idx) === subjects[p.subject])
                        .map(({ name, idx }) => (
                          <button
                            key={name}
                            type="button"
                            aria-pressed={p.t === idx}
                            className={
                              "studio-topic-btn is-t" +
                              p.subject +
                              (p.t === idx ? " is-active" : "")
                            }
                            onClick={() => {
                              p.t = idx;
                              render();
                            }}
                          >
                            <TopicDeckBadge topic={idx} track={p.subject} />
                            <span>{name}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="studio-diff-bar">
              <span className="studio-kicker">
                {L("Level", "स्तर", "Level")}
              </span>
              {mode === 3 ? (
                <span className="studio-mixed-note">
                  {L("Mixed", "मिश्रित", "Mixed")}
                </span>
              ) : (
                <div className="studio-diff-seg">
                  {levels.map((lv, i) => (
                    <button
                      key={lv}
                      type="button"
                      aria-pressed={p.d === i}
                      className={
                        "studio-diff-btn is-lv" + i + (p.d === i ? " is-active" : "")
                      }
                      onClick={() => {
                        p.d = i;
                        render();
                      }}
                    >
                      <RankMark level={i} />
                      <span>{lv}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <aside
          className={"studio-poster " + posterTone}
          aria-label={L("Preview", "पूर्वावलोकन", "Preview")}
        >
          <div className={"studio-poster-stage is-kind-" + posterKind} aria-hidden="true">
            <StudioPosterArt key={posterKind} kind={posterKind} />
          </div>

          <div className="studio-poster-body">
            <div className="desk-plate-meta">
              <div className="desk-fig-left">
                <TrackEmblem track={selectedTrack} size={14} />
                <span className="desk-fig-code">
                  {mode === 1 ? "PIPE" : "SET"}
                </span>
                <span className="desk-fig-rule" aria-hidden="true" />
                <span className="desk-fig-topic">
                  {mode === 1 ? `${pipelineCount} scenarios` : topics[p.t]}
                </span>
              </div>
              <div className={"desk-fig-rank is-lv" + p.d}>
                <RankMark level={p.d} />
              </div>
            </div>

            <h2 className="studio-poster-title">{modeLabel(mode)}</h2>
            <p className="studio-poster-desc">{modeSummaries[mode]}</p>

            <div className="studio-poster-actions">
              <button
                type="button"
                className="pill-pri studio-start-btn"
                onClick={() => {
                  save();
                  start();
                }}
              >
                <span>{L("Start", "शुरू", "Start")}</span>
                <ArrowRight />
              </button>
              <button
                type="button"
                className={
                  "desk-ghost-btn studio-var-btn" +
                  (live() && mode === 0 ? "" : " is-hidden")
                }
                disabled={!(live() && mode === 0)}
                tabIndex={live() && mode === 0 ? 0 : -1}
                onClick={generate}
              >
                <Zap />
                <span>{L("AI variation", "AI सवाल", "AI variation")}</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

const dashboardLayout = () =>
  p.dashboardLayout === "compact" || p.dashboardLayout === "focus"
    ? p.dashboardLayout
    : "classic";

function DashboardPicker() {
  const options = [
    ["compact", L("Compact", "संक्षिप्त", "Compact"),
      L("Tighter spacing.", "कम स्पेस।", "Kam space.")],
    ["classic", L("Classic", "क्लासिक", "Classic"),
      L("Side-by-side summary.", "संतुलित लेआउट।", "Side-by-side summary.")],
    ["focus", L("Focus", "फ़ोकस", "Focus"),
      L("Wider challenge view.", "बड़ा सवाल क्षेत्र।", "Bada challenge view.")],
  ];
  const current = dashboardLayout();
  return (
    <fieldset className="layout-picker">
      <legend>{L("Layout", "लेआउट", "Layout")}</legend>
      <div className="layout-choices">
        {options.map(([id, name]) => (
          <label key={id}>
            <input type="radio" name="dashboard-layout" value={id}
              checked={current === id}
              onChange={() => {
                p.dashboardLayout = id;
                playSfx("select", { muted: p.mute });
                save();
                render();
              }}
            />
            <span className="layout-option">
              <span aria-hidden="true" className={"layout-preview is-" + id}>
                <i /><i /><i /><i />
              </span>
              {name}
            </span>
          </label>
        ))}
      </div>
      <p aria-live="polite">{options.find(([id]) => id === current)?.[2]}</p>
    </fieldset>
  );
}

function DashboardProgress({ children }: React.PropsWithChildren) {
  if (dashboardLayout() !== "focus") return <>{children}</>;
  return (
    <details className="focus-progress">
      <summary>
        {L("Progress", "प्रगति", "Progress")}
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}

function homeSkeleton() {
  const layout = dashboardLayout();
  const skelH = layout === "compact" ? 206 : layout === "focus" ? 268 : 308;
  return (
    <div
      key="home-skel"
      data-layout={layout}
      className="desk-wrap"
      role="status"
      aria-busy="true"
      aria-label="Loading review desk"
    >
      <div className="desk-head">
        <div>
          <span className="skel" style={{ width: 120, height: 13, marginBottom: 10 }} />
          <span className="skel" style={{ width: 220, height: 38, borderRadius: 8 }} />
        </div>
        <span className="cta-skel is-hero" aria-hidden="true" style={{ width: 138, height: 42 }}>
          <HalftoneWave angle={-0.38} phase={2.1} pitch={3.0} speed={0.8} reduceMotion={p.motion} />
        </span>
      </div>
      <div className="desk-grid" aria-hidden="true">
        <div className="desk-specimen">
          <div className="desk-plate desk-plate-skel" style={{ minHeight: skelH }}>
            <HalftoneWave
              angle={0.52}
              phase={0.2}
              pitch={3.5}
              speed={0.78}
              reduceMotion={p.motion}
            />
          </div>
        </div>
        <div className="desk-snapshot desk-snap-skel" style={{ minHeight: skelH }}>
          <HalftoneWave
            angle={-0.46}
            phase={2.8}
            pitch={3.5}
            speed={0.7}
            reduceMotion={p.motion}
          />
        </div>
      </div>

      <section className="home-index desk-index" aria-hidden="true">
        <div className="home-tabs">
          <span className="skel skel-tab" />
          <span className="skel skel-tab skel-d1" style={{ width: 64 }} />
        </div>
        <div className="track-index">
          <div className="track-index-band">
            <div className="track-index-aside">
              <div className="track-index-head">
                <span className="skel" style={{ width: 20, height: 20, borderRadius: 5 }} />
                <span className="skel skel-d1" style={{ width: 118, height: 20, borderRadius: 6 }} />
              </div>
              <span className="skel skel-d2" style={{ width: 108, height: 12, marginLeft: 29 }} />
            </div>
            <div className="track-index-grid">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div className="topic-tile-skel" key={idx}>
                  <div className="topic-tile-copy" style={{ gap: 6, flex: 1 }}>
                    <span
                      className={"skel skel-d" + ((idx % 4) + 1)}
                      style={{ width: idx % 2 === 0 ? "52%" : "60%", height: 14 }}
                    />
                    <span
                      className={"skel skel-d" + (((idx + 1) % 4) + 1)}
                      style={{ width: "36%", height: 11 }}
                    />
                  </div>
                  <span
                    className={"skel skel-d" + ((idx % 3) + 1)}
                    style={{ width: 32, height: 20, borderRadius: 9999 }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function pathView() {
  const ps = pathState(history());
  const byId = new Map(ps.statuses.map((s) => [s.lesson.id, s]));
  const activeChapter = ps.current
    ? curriculum[ps.current.lesson.chapterIdx]
    : curriculum[0];

  const elevNodes = curriculum.map((ch) => ({
    id: ch.id,
    num: Number(ch.code),
    label: L(...ch.title),
    done: ch.lessons.filter((l) => byId.get(l.id)?.done).length,
    total: ch.lessons.length,
    isCurrent: activeChapter.id === ch.id,
    track: ch.track,
  }));

  const jumpToChapter = (id: string) => {
    const el = document.getElementById("atlas-" + id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const dialR = 26;
  const dialC = 2 * Math.PI * dialR;
  const dialOffset = dialC * (1 - ps.overallPct);

  return (
    <div className="studio-wrap studio-reveal atlas-wrap" key="path-view">
      <header className="studio-head atlas-head">
        <div>
          <h1 className="desk-title">
            {L("Path", "क्रम", "Path")}
          </h1>
        </div>
        <div className="atlas-dial-pill" aria-label={`${ps.completedCount} of ${ps.totalLessons} lessons done`}>
          <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
            <circle cx="32" cy="32" r={dialR} className="atlas-dial-track" />
            <circle
              cx="32"
              cy="32"
              r={dialR}
              className="atlas-dial-fill"
              strokeDasharray={dialC.toFixed(2)}
              strokeDashoffset={dialOffset.toFixed(2)}
            />
            <text x="32" y="37" textAnchor="middle" className="atlas-dial-text">
              {ps.completedCount}
            </text>
          </svg>
          <div>
            <strong>
              {ps.completedCount} / {ps.totalLessons}
            </strong>
            <span>
              {ps.totalXp > 0
                ? `${ps.totalXp} XP`
                : L("Chapters 1–7", "अध्याय 1–7", "Chapters 1–7")}
            </span>
          </div>
        </div>
      </header>

      <section className="atlas-hero">
        <div className="atlas-hero-left">
          <span className="atlas-hero-kicker">
            {L(`Ch ${Number(activeChapter.code)}`, `अध्याय ${Number(activeChapter.code)}`, `Ch ${Number(activeChapter.code)}`)}
          </span>
          <h2>
            {ps.current
              ? L(...ps.current.lesson.title)
              : L("Complete", "पूर्ण", "Complete")}
          </h2>
          {ps.completedCount > 0 && (
            <p>
              {ps.xp.next
                ? `${L(...ps.xp.current.name)} · ${ps.xp.toNext} XP left`
                : L(...ps.xp.current.name)}
            </p>
          )}
          <div className="atlas-hero-actions">
            {ps.current && (
              <button
                type="button"
                className="pill-pri atlas-hero-btn"
                onClick={() => startLesson(ps.current!.lesson)}
              >
                <span>
                  {ps.completedCount === 0
                    ? L("Start", "शुरू करें", "Start")
                    : L("Continue", "जारी रखें", "Continue")}
                </span>
                <ArrowRight />
              </button>
            )}
            {ps.todayXp > 0 && (
              <div className="atlas-today-meter">
                <span>
                  {L("Today", "आज", "Aaj")} · {ps.todayXp} XP
                </span>
                <div>
                  <i style={{ width: Math.round(ps.dailyPct * 100) + "%" }} />
                </div>
              </div>
            )}
          </div>
        </div>

        <AtlasElevationMap nodes={elevNodes} onJump={jumpToChapter} />
      </section>

      <nav className="atlas-jump-rail" aria-label={L("Chapters", "अध्याय", "Chapters")}>
        {curriculum.map((ch) => {
          const isNow = activeChapter.id === ch.id;
          const chDone = ch.lessons.filter((l) => byId.get(l.id)?.done).length;
          return (
            <button
              key={ch.id}
              type="button"
              className={
                `atlas-jump-chip is-c${ch.track}` +
                (isNow ? " is-active" : chDone === ch.lessons.length ? " is-done" : "")
              }
              onClick={() => jumpToChapter(ch.id)}
            >
              <b>{Number(ch.code)}</b>
              <span>{L(...ch.title)}</span>
            </button>
          );
        })}
      </nav>

      <div className="atlas-chapters">
        {curriculum.map((ch, chIdx) => {
          const chDone = ch.lessons.filter((l) => byId.get(l.id)?.done).length;
          const flipped = chIdx % 2 === 1;
          return (
            <section
              key={ch.id}
              id={"atlas-" + ch.id}
              className={
                `atlas-spread is-ch-${chIdx}` + (flipped ? " is-flipped" : "")
              }
            >
              <aside className="atlas-poster">
                <div className="atlas-poster-top">
                  <span className="atlas-ch-badge">
                    {L("Chapter", "अध्याय", "Chapter")} {Number(ch.code)}
                  </span>
                  {chDone > 0 && (
                    <span className="atlas-ch-count">
                      {chDone} of {ch.lessons.length}
                    </span>
                  )}
                </div>
                <div className="atlas-poster-canvas">
                  <ChapterPosterArt chapterIdx={chIdx} />
                </div>
                <div className="atlas-poster-copy">
                  <h3>{L(...ch.title)}</h3>
                </div>
              </aside>

              <div className="atlas-trail">
                {ch.lessons.map((lesson, idx) => {
                  const st = byId.get(lesson.id)!;
                  const nextSt = ch.lessons[idx + 1]
                    ? byId.get(ch.lessons[idx + 1].id)
                    : null;
                  const isPipe = lesson.mode === 1;
                  const stateCls = st.done
                    ? "is-done"
                    : st.isCurrent
                      ? "is-current"
                      : "";
                  const tagText = st.done
                    ? L("Done", "पूर्ण", "Done")
                    : st.isCurrent
                      ? ps.completedCount === 0
                        ? L("Start", "शुरू", "Start")
                        : L("Next", "अगला", "Next")
                      : isPipe
                        ? "Pipeline"
                        : "";
                  return (
                    <div
                      key={lesson.id}
                      className={
                        "atlas-stop-row" +
                        (idx % 2 === 1 ? " is-offset" : "")
                      }
                    >
                      <div className="atlas-rail-col" aria-hidden="true">
                        <span className={"atlas-rail-node " + stateCls + (isPipe ? " is-pipe" : "")}>
                          {st.done ? <Check /> : idx + 1}
                        </span>
                        {nextSt && (
                          <span
                            className={
                              "atlas-rail-stem" + (st.done ? " is-done" : "")
                            }
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        className={
                          "atlas-stop-card " +
                          stateCls +
                          (isPipe ? " is-pipe" : "")
                        }
                        onClick={() => startLesson(lesson)}
                      >
                        <div className="atlas-stop-head">
                          <strong>{L(...lesson.title)}</strong>
                          {tagText && (
                            <span className="atlas-stop-tag">{tagText}</span>
                          )}
                        </div>
                        <div className="atlas-stop-foot">
                          <span>
                            {st.total}{" "}
                            {isPipe
                              ? st.total === 1
                                ? "pipeline"
                                : "pipelines"
                              : st.total === 1
                                ? "question"
                                : "questions"}
                          </span>
                          <span className="path-node-pips" aria-hidden="true">
                            {Array.from({ length: Math.min(6, st.total) }, (_, k) => (
                              <i
                                key={k}
                                className={k < st.passed ? "is-hit" : ""}
                              />
                            ))}
                          </span>
                          <ArrowRight className="atlas-stop-arrow" />
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function home() {
  if (quotaLoading || dashHolding) {
    return homeSkeleton();
  }
  const { due, by, acc, master } = stats();
  const h = history();
  const baseT = by.at(-1)?.t ?? p.t;
  const topicPool = practiceQuestions(baseT, p.d);
  const pickedQ =
    topicPool.length > 0
      ? topicPool[homeOffset % topicPool.length]
      : choose(baseT, p.d);
  const t = pickedQ.t ?? baseT;
  const samplePipe = broken(homeOffset, p.d);
  const { streak } = streakAndWeek();
  const byMap = new Map(by.map((x) => [x.t, x]));
  const activeTab = h.length === 0 ? "topics" : homeTab;
  const ps = pathState(h);
  const activeChIdx = ps.current ? ps.current.lesson.chapterIdx : 0;
  const activeChapter = curriculum[activeChIdx];
  const chapterSlice = ps.statuses.filter(
    (s) => s.lesson.chapterIdx === activeChIdx,
  );
  const ringR = 38;
  const ringC = 2 * Math.PI * ringR;
  const ringPct = Math.max(0, Math.min(1, master / topics.length));
  const ringOffset = ringC * (1 - ringPct);

  const launchActive = () => {
    p.t = t;
    p.subject = t < 8 ? 0 : t < 12 ? 1 : 2;
    save();
    mode = homeMode;
    if (homeMode === 0) {
      start(0, "Practice", [
        pickedQ,
        ...topicPool.filter((x) => x.id !== pickedQ.id).slice(0, 2),
      ]);
    } else if (homeMode === 1) {
      start(1, "Broken Solution", [samplePipe]);
    } else {
      start(homeMode);
    }
  };

  const launchLabel = [
    L("Review", "जाँचें", "Review"),
    L("Debug", "सुधारें", "Debug"),
    L("Explain", "समझाएँ", "Explain"),
    L("Start", "शुरू", "Start"),
  ][homeMode];

  return (
    <div key="home-ready" data-layout={dashboardLayout()} className="desk-wrap home-reveal">
      <header className="desk-head">
        <div className="desk-head-copy">
          {streak > 0 && (
            <span className="desk-eyebrow">{streak}d streak</span>
          )}
          <h1 className="desk-title">
            {L("Home", "होम", "Home")}
          </h1>
        </div>
        <div className="desk-head-actions">
          {due.length > 0 && (
            <button
              type="button"
              className="desk-due-pill"
              onClick={() => go("Notebook")}
            >
              <span>Review</span>
              <b>{due.length}</b>
            </button>
          )}
          <button
            type="button"
            className="pill-pri desk-daily-btn"
            data-tour="home-daily"
            onClick={daily}
          >
            <Zap />
            <span>Daily 5</span>
            <ArrowRight />
          </button>
        </div>
      </header>

      {g && g.results.length < g.total && (
        <div className={"resume-bar desk-resume is-mode-" + g.m}>
          <div className="resume-left">
            <span className="resume-emblem" aria-hidden="true">
              <ModeEmblem mode={g.m} size={20} />
            </span>
            <div className="resume-copy">
              <strong>
                {g.lessonTitle ? `${g.kind}: ${g.lessonTitle}` : g.kind}
              </strong>
              <div className="resume-progress-row">
                {g.total <= 12 ? (
                  <span className="resume-pips" aria-hidden="true">
                    {Array.from({ length: g.total }, (_, idx) => (
                      <i
                        key={idx}
                        className={idx < g.results.length ? "is-done" : ""}
                      />
                    ))}
                  </span>
                ) : (
                  <span className="resume-track" aria-hidden="true">
                    <i
                      style={{
                        width:
                          Math.round(
                            (g.results.length / Math.max(1, g.total)) * 100,
                          ) + "%",
                      }}
                    />
                  </span>
                )}
                <span className="resume-meta">
                  {g.results.length} / {g.total}
                </span>
              </div>
            </div>
          </div>
          <div className="resume-actions">
            <button
              type="button"
              className="desk-ghost-btn resume-discard-btn"
              onClick={() => {
                g = null;
                clearSession();
                render();
              }}
            >
              {L("Discard", "हटाएँ", "Discard")}
            </button>
            <button
              type="button"
              className="desk-resume-btn"
              onClick={() => {
                const last = g.results.at(-1);
                const onResult =
                  last &&
                  (last.q === g.base ||
                    (last.q?.id !== undefined && last.q.id === g.base?.id));
                go(onResult ? "result" : "game");
              }}
            >
              <span>{L("Resume", "जारी रखें", "Resume")}</span>
              <ArrowRight />
            </button>
          </div>
        </div>
      )}

      {ps.current && (
        <section
          className={"path-home-card is-t" + activeChapter.track}
          aria-label={L("Path", "क्रम", "Path")}
        >
          <div className="path-home-plate" aria-hidden="true">
            <svg className="path-plate-arcs" viewBox="0 0 120 120" preserveAspectRatio="xMaxYMax slice">
              <circle cx="110" cy="112" r="38" />
              <circle cx="110" cy="112" r="64" />
              <circle cx="110" cy="112" r="92" />
              <circle cx="110" cy="112" r="122" />
            </svg>
            <span className="path-home-num">{activeChapter.code}</span>
          </div>

          <div className="path-home-body">
            <div className="path-home-meta">
              <span className="path-home-chapter">{L(...activeChapter.title)}</span>
              <h2 className="path-home-title">{L(...ps.current.lesson.title)}</h2>
              {ps.todayXp > 0 && (
                <div className="path-home-xp">
                  <div className="path-xp-track">
                    <i style={{ width: Math.round(ps.dailyPct * 100) + "%" }} />
                  </div>
                  <span>{ps.todayXp} XP {L("today", "आज", "aaj")}</span>
                </div>
              )}
            </div>

            <div className="path-step-trail" role="list" aria-label={L("Lessons", "पाठ", "Lessons")}>
              {chapterSlice.map((st, idx) => (
                <React.Fragment key={st.lesson.id}>
                  {idx > 0 && (
                    <span
                      className={"path-step-line" + (chapterSlice[idx - 1].done ? " is-done" : "")}
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    role="listitem"
                    title={L(...st.lesson.title)}
                    aria-label={`${L(...st.lesson.title)}${st.done ? " (done)" : st.isCurrent ? " (up next)" : ""}`}
                    className={
                      "path-step-dot" +
                      (st.done ? " is-done" : st.isCurrent ? " is-current" : "")
                    }
                    onClick={() => startLesson(st.lesson)}
                  >
                    {st.done ? <Check /> : idx + 1}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <div className="path-home-cta">
              <button
                type="button"
                className="pill-pri path-cta-btn"
                onClick={() => startLesson(ps.current!.lesson)}
              >
                <span>
                  {ps.completedCount === 0
                    ? L("Start", "शुरू करें", "Start")
                    : L("Continue", "जारी रखें", "Continue")}
                </span>
                <ArrowRight />
              </button>
              <button
                type="button"
                className="path-browse-link"
                onClick={() => go("Path")}
              >
                {L("Curriculum", "पाठ्यक्रम", "Curriculum")}
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="desk-grid">
        <section
          className={"desk-specimen is-mode-" + homeMode}
          data-tour="home-stage"
          aria-label={L("Challenge", "चुनौती", "Challenge")}
        >
          <div className="desk-modes" role="tablist" aria-label="Practice mode" data-tour="home-modes">
            {modes.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={homeMode === i}
                className={"desk-mode-tab" + (homeMode === i ? " is-active" : "")}
                onClick={() => {
                  homeMode = i;
                  render();
                }}
              >
                <span>{modeLabel(i)}</span>
              </button>
            ))}
          </div>

          <div className="desk-plate">
            <div className="desk-plate-content">
              {homeMode === 1 ? (
                <div className="desk-pipeline">
                  <p className="desk-specimen-lead">{samplePipe.ask}</p>
                  <div className="desk-steps" aria-hidden="true">
                    {(samplePipe.steps || []).slice(0, 3).map((st: string, i: number) => (
                      <div className="desk-step-line" key={i}>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <code>{st}</code>
                      </div>
                    ))}
                  </div>
                </div>
              ) : homeMode === 2 ? (
                <div className="desk-specimen-body">
                  <p className="desk-specimen-ask">{pickedQ.ask}</p>
                </div>
              ) : homeMode === 3 ? (
                <div className="desk-specimen-body">
                  <p className="desk-specimen-ask">
                    {L(
                      "5 claims · confidence",
                      "5 दावे · भरोसा",
                      "5 claims · confidence",
                    )}
                  </p>
                </div>
              ) : (
                <div className="desk-specimen-body">
                  <p className="desk-specimen-ask">{pickedQ.ask}</p>
                </div>
              )}

              <div className="desk-plate-foot">
                <button
                  type="button"
                  className="pill-pri desk-launch-btn"
                  onClick={launchActive}
                >
                  <span>{launchLabel}</span>
                  <ArrowRight />
                </button>
                <div className="desk-plate-secondary">
                  {(homeMode === 0 || homeMode === 1 || homeMode === 2) && (
                    <button
                      type="button"
                      className="desk-ghost-btn"
                      onClick={() => {
                        homeOffset += 1;
                        render();
                      }}
                    >
                      <RotateCcw />
                      <span>{L("Next", "अगला", "Next")}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="desk-ghost-btn"
                    onClick={() => {
                      mode = homeMode;
                      go("Practice");
                    }}
                  >
                    {L("Configure", "कस्टम सेटअप", "Configure")}
                  </button>
                </div>
              </div>
            </div>
            <div className="desk-engrave-wrap" aria-hidden="true">
              <img
                key={`ed-${homeMode}`}
                src={`/brand/engrave-${["glitch", "pipeline", "teach", "trust"][homeMode]}-dark.webp`}
                alt=""
                className="desk-engrave desk-engrave-dark"
                width={640}
                height={480}
                decoding="async"
              />
              <img
                key={`el-${homeMode}`}
                src={`/brand/engrave-${["glitch", "pipeline", "teach", "trust"][homeMode]}-light.webp`}
                alt=""
                className="desk-engrave desk-engrave-light"
                width={640}
                height={480}
                decoding="async"
              />
            </div>
          </div>
        </section>

        <DashboardProgress>
          <aside className="desk-snapshot" aria-label={L("Summary", "सारांश", "Summary")}>
            {h.length === 0 ? (
              <>
                <div className="desk-snap-stage is-empty">
                  <svg className="desk-snap-rings" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <circle cx="260" cy="24" r="78" />
                    <circle cx="260" cy="24" r="120" />
                    <circle cx="70" cy="148" r="64" />
                  </svg>
                  <img
                    className="desk-snap-art"
                    src="/brand/progress-empty-dark.webp"
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                  />
                </div>
                <div className="desk-empty-snap">
                  <h3>{L("No stats yet", "अभी आँकड़े नहीं", "Abhi stats nahi")}</h3>
                  <p>
                    {L("Complete one review.", "एक अभ्यास करें।", "Ek review karo.")}
                  </p>
                  <button
                    type="button"
                    className="desk-ghost-btn"
                    onClick={() => {
                      tourMode = "active";
                      render();
                    }}
                  >
                    {L("Tour", "टूर", "Tour")} <ArrowRight />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="desk-snap-stage">
                  <svg className="desk-snap-rings" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <circle cx="64" cy="80" r="68" />
                    <circle cx="64" cy="80" r="108" />
                    <circle cx="270" cy="20" r="72" />
                  </svg>
                  <div className="desk-ring-row">
                    <svg className="desk-ring" viewBox="0 0 92 92" width="84" height="84" aria-hidden="true">
                      <circle cx="46" cy="46" r={ringR} className="desk-ring-track" />
                      <circle
                        cx="46"
                        cy="46"
                        r={ringR}
                        className="desk-ring-fill"
                        strokeDasharray={ringC.toFixed(2)}
                        strokeDashoffset={ringOffset.toFixed(2)}
                      />
                    </svg>
                    <div className="desk-ring-meta">
                      <strong>
                        {master}
                        <small>/{topics.length}</small>
                      </strong>
                      <span>{L("Mastered", "मास्टर", "Mastered")}</span>
                    </div>
                  </div>
                </div>

                <div className="desk-snap-body">
                  <dl className="desk-stats">
                    <div>
                      <dt>{L("Accuracy", "सटीकता", "Accuracy")}</dt>
                      <dd>{acc}%</dd>
                    </div>
                    <div>
                      <dt>{L("Attempts", "प्रयास", "Attempts")}</dt>
                      <dd>{h.length}</dd>
                    </div>
                    <div>
                      <dt>{L("Due", "देय", "Due")}</dt>
                      <dd>
                        {due.length > 0 ? (
                          <button
                            type="button"
                            className="desk-stat-inline"
                            onClick={() => go("Notebook")}
                          >
                            {due.length}
                          </button>
                        ) : (
                          "0"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>{L("Library", "बैंक", "Library")}</dt>
                      <dd>
                        {bank.length} · {pipelineCount}
                      </dd>
                    </div>
                  </dl>
                </div>
              </>
            )}
          </aside>
        </DashboardProgress>
      </div>

      <section className="home-index desk-index" aria-label="Curriculum and activity">
        <div className="home-tabs" role="tablist" data-tour="home-topics">
          <button
            role="tab"
            aria-selected={activeTab === "topics"}
            className={"home-tab" + (activeTab === "topics" ? " is-active" : "")}
            onClick={() => {
              homeTab = "topics";
              render();
            }}
          >
            Topics <span>{topics.length}</span>
          </button>
          {h.length > 0 && (
            <button
              role="tab"
              aria-selected={activeTab === "recent"}
              className={
                "home-tab" + (activeTab === "recent" ? " is-active" : "")
              }
              onClick={() => {
                homeTab = "recent";
                render();
              }}
            >
              Recent <span>{Math.min(h.length, 6)}</span>
            </button>
          )}
          {h.length === 0 && (
            <button
              className="home-index-link"
              onClick={() => {
                tourMode = "active";
                render();
              }}
            >
              Take tour
            </button>
          )}
          {h.length > 0 && activeTab === "recent" && (
            <button
              className="home-index-link"
              onClick={() => go("Progress")}
            >
              View progress <ArrowRight />
            </button>
          )}
        </div>

        {activeTab === "recent" && h.length > 0 ? (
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
                      className={"log-mark " + (x.ok ? "is-good" : "is-bad")}
                      aria-hidden="true"
                    >
                      {x.ok ? <Check /> : <X />}
                    </span>
                    <div className="log-body">
                      <div className="log-meta-line">
                        <strong>{topicOf(x.q)}</strong>
                        {slip && <em className="log-slip">High confidence</em>}
                      </div>
                      <p>{x.shown?.ask}</p>
                    </div>
                    <span
                      className={
                        "log-score-num " + (x.ok ? "is-good" : "is-bad")
                      }
                    >
                      {x.score}
                      <small>/100</small>
                    </span>
                  </button>
                );
              })}
          </div>
        ) : (
          <div className="track-index">
            {subjects.map((trackName, ti) => {
              const items = topics
                .map((name, i) => ({
                  name,
                  i,
                  stat: byMap.get(i),
                  count: bank.filter((x) => x.t === i).length,
                }))
                .filter((x) => subject(x.i) === trackName);
              const totalChecks = items.reduce((s, x) => s + x.count, 0);
              return (
                <div className={"track-index-band is-t" + ti} key={trackName}>
                  <div className="track-index-aside">
                    <div className="track-index-head">
                      <TrackEmblem track={ti} size={20} />
                      <h4>{trackName}</h4>
                    </div>
                    <span>
                      {items.length} topics · {totalChecks} checks
                    </span>
                  </div>
                  <div className="track-index-grid">
                    {items.map(({ name, i, stat, count }) => {
                      const state = !stat
                        ? ""
                        : stat.rate >= 80
                          ? " is-good"
                          : stat.rate < 50
                            ? " is-bad"
                            : " is-accent";
                      return (
                        <button
                          key={name}
                          className={"topic-tile is-t" + ti + state}
                          onClick={() => {
                            p.t = i;
                            p.subject = ti;
                            save();
                            start(0);
                          }}
                        >
                          <div className="topic-tile-main">
                            <TopicDeckBadge topic={i} track={ti} />
                            <div className="topic-tile-copy">
                              <strong>{name}</strong>
                              <span>
                                {stat
                                  ? `${stat.n} tried · ${count} total`
                                  : `${count} challenges`}
                              </span>
                            </div>
                          </div>
                          {stat ? (
                            <em className={"topic-tile-rate" + state}>
                              {stat.rate}%
                            </em>
                          ) : (
                            <ArrowRight className="topic-tile-arrow" />
                          )}
                          {stat && (
                            <i
                              className={"topic-tile-bar" + state}
                              style={{
                                width: Math.max(6, stat.rate) + "%",
                              }}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function notebook() {
  const mem = screenName === "Memory";
  const showSavedNotes = !mem && nbShowNotes;
  const noteQs: any[] = Array.isArray(p.noteQs) ? p.noteQs : [];
  const allMem = history()
    .filter((x) => x.ok && !x.correct && x.m !== 3)
    .reverse();
  const qList = stats().queue;
  const list = showSavedNotes ? noteQs : mem ? allMem : qList;
  const activeIdx = list.length ? Math.min(nbSelected, list.length - 1) : 0;
  const active = list[activeIdx];
  return (
    <div className="studio-wrap studio-reveal" key={showSavedNotes ? "notes-saved-view" : mem ? "memory-view" : "notebook-view"}>
      <header className="studio-head">
        <div>
          <h1 className="desk-title">
            {showSavedNotes
              ? L("From notes", "नोट्स से", "From notes")
              : mem
                ? L("Memory", "मेमोरी", "Memory")
                : L("Notebook", "नोटबुक", "Notebook")}
          </h1>
        </div>
      </header>

      <div className="home-tabs studio-tabs" data-tour="notebook-tabs">
        <button
          className={"home-tab" + (!mem && !showSavedNotes ? " is-active" : "")}
          onClick={() => {
            nbShowNotes = false;
            nbSelected = 0;
            go("Notebook");
          }}
        >
          {L("Mistakes", "गलतियाँ", "Mistakes")} <span>{qList.length}</span>
        </button>
        <button
          className={"home-tab" + (mem ? " is-active" : "")}
          onClick={() => {
            nbShowNotes = false;
            nbSelected = 0;
            go("Memory");
          }}
        >
          {L("Memory", "मेमोरी", "Memory")} <span>{allMem.length}</span>
        </button>
        <button
          className={"home-tab" + (showSavedNotes ? " is-active" : "")}
          onClick={() => {
            nbShowNotes = true;
            nbSelected = 0;
            go("Notebook");
          }}
        >
          {L("From notes", "नोट्स से", "From notes")} <span>{noteQs.length}</span>
        </button>
      </div>

      {!list.length ? (
        <div className={"studio-empty-card is-dots" + (mem ? " is-teal" : "")}>
          <div className="studio-empty-stage" aria-hidden="true">
            <img
              className="studio-empty-art"
              src="/brand/notebook-empty-dark.webp"
              alt=""
              decoding="async"
            />
          </div>
          <div className="studio-empty-copy">
            <h3>
              {showSavedNotes
                ? L("No saved checks", "कोई सवाल नहीं", "No saved checks")
                : mem
                  ? L("Nothing saved", "कुछ सहेजा नहीं", "Nothing saved")
                  : L("All clear", "कोई गलती नहीं", "All clear")}
            </h3>
            <p>
              {showSavedNotes
                ? L("Generate them from Notes.", "Notes से सवाल बनाएँ।", "Notes se generate karo.")
                : mem
                  ? L("Saved corrections appear here.", "सहेजे सुधार यहाँ दिखेंगे।", "Saved corrections yahan dikhenge.")
                  : L("Missed questions appear here for review.", "गलत हुए सवाल दोहराव के लिए यहाँ दिखेंगे।", "Galat hue sawal review ke liye yahan dikhenge.")}
            </p>
            <button className="pill-pri" onClick={() => go(showSavedNotes ? "Notes" : "Home")}>
              {showSavedNotes
                ? L("Notes", "नोट्स", "Notes")
                : L("Practice", "अभ्यास", "Practice")}{" "}
              <ArrowRight />
            </button>
          </div>
        </div>
      ) : showSavedNotes ? (
        <div className="nb-layout">
          <div className="nb-list" role="listbox" aria-label={L("Saved", "सहेजे", "Saved")}>
            {noteQs.map((q: any, idx: number) => {
              const selected = idx === activeIdx;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  key={q.id || idx}
                  className={"nb-row" + (selected ? " is-active" : "")}
                  onClick={() => {
                    nbSelected = idx;
                    render();
                  }}
                >
                  <span className="notes-file-badge nb-note-badge" aria-hidden="true">
                    <FileText />
                  </span>
                  <span className="nb-row-copy">
                    <strong>{q.ask}</strong>
                    <span className="nb-row-meta">
                      {topicOf(q)}
                      {" · "}
                      {levels[q.d ?? 0] || "Core"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {active && (
            <article className="nb-detail" key={active.id || activeIdx}>
              <div className="desk-plate-meta nb-detail-meta">
                <div className="desk-fig-left">
                  <FileText size={14} aria-hidden="true" />
                  <span className="desk-fig-topic">{topicOf(active)}</span>
                  <span className="desk-fig-rule" aria-hidden="true" />
                  <span className="nb-meta-kind">{active.kind || "Note check"}</span>
                </div>
                <span className="nb-meta-status is-good">
                  {levels[active.d ?? 0] || "Core"}
                </span>
              </div>

              {active.page && (
                <p className="nb-note-source">{active.page}</p>
              )}

              <h2 className="nb-detail-ask">{active.ask}</h2>

              <div className="nb-compare">
                {active.wrong && (
                  <div className="nb-comp-row">
                    <small>{L("Trap", "गलती", "Trap")}</small>
                    <p>{active.wrong}</p>
                  </div>
                )}
                <div className="nb-comp-row is-ref">
                  <small>
                    <Check /> {L("Reference", "सही संदर्भ", "Reference")}
                  </small>
                  <p>{active.right}</p>
                </div>
              </div>

              {active.why && <p className="nb-detail-why">{active.why}</p>}

              <div className="nb-detail-foot">
                <button
                  type="button"
                  className="pill-pri nb-retry-btn"
                  onClick={() => start(0, "My notes", [active])}
                >
                  <span>{L("Practice", "अभ्यास", "Practice")}</span>
                  <ArrowRight />
                </button>
                <button
                  type="button"
                  className="notes-delete-btn"
                  onClick={() => {
                    p.noteQs = noteQs.filter((q: any) => q.id !== active.id);
                    nbSelected = Math.max(0, activeIdx - 1);
                    save();
                    render();
                  }}
                >
                  <Trash2 aria-hidden="true" />
                  <span>{L("Delete", "हटाएँ", "Delete")}</span>
                </button>
                {noteQs.length > 1 && (
                  <span className="nb-pager">
                    {activeIdx + 1} / {noteQs.length}
                  </span>
                )}
              </div>
            </article>
          )}
        </div>
      ) : (
        <div className="nb-layout">
          <div className="nb-list" role="listbox" aria-label={mem ? "Saved corrections" : "Mistakes queue"}>
            {list.map((r: any, idx: number) => {
              const x = r.miss || r;
              const q = x.shown;
              const ti = q.t < 8 ? 0 : q.t < 12 ? 1 : 2;
              const priority = !mem && x.conf === 2;
              const isDue = !mem && r.due <= Date.now();
              const stageDay = [1, 3, 7, 14][Math.min(3, r.i || 0)];
              const selected = idx === activeIdx;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  key={r.time}
                  className={"nb-row" + (selected ? " is-active" : "")}
                  onClick={() => {
                    nbSelected = idx;
                    render();
                  }}
                >
                  <TopicDeckBadge topic={Math.max(0, q.t)} track={ti} />
                  <span className="nb-row-copy">
                    <strong>{q.ask}</strong>
                    <span className="nb-row-meta">
                      {topicOf(q)}
                      {" · "}
                      {mem
                        ? L("Saved", "सहेजा", "Saved")
                        : isDue
                          ? L("Due today", "आज देय", "Due today")
                          : `Day ${stageDay}`}
                    </span>
                  </span>
                  {priority && (
                    <em className="nb-priority">{L("Priority", "प्रमुख", "Priority")}</em>
                  )}
                </button>
              );
            })}
          </div>

          {active && (() => {
            const x = active.miss || active;
            const q = x.shown;
            const ti = q.t < 8 ? 0 : q.t < 12 ? 1 : 2;
            const isDue = !mem && active.due <= Date.now();
            const stageDay = [1, 3, 7, 14][Math.min(3, active.i || 0)];
            return (
              <article className="nb-detail" key={active.time}>
                <div className="desk-plate-meta nb-detail-meta">
                  <div className="desk-fig-left">
                    <TrackEmblem track={ti} size={15} />
                    <span className="desk-fig-topic">{topicOf(q)}</span>
                    <span className="desk-fig-rule" aria-hidden="true" />
                    <span className="nb-meta-kind">{q.kind}</span>
                  </div>
                  <span className={"nb-meta-status" + (isDue ? " is-due" : mem ? " is-good" : "")}>
                    {mem
                      ? L("Saved", "सहेजा", "Saved")
                      : isDue
                        ? L("Due today", "आज देय", "Due today")
                        : `Day ${stageDay} · ${new Date(active.due).toLocaleDateString()}`}
                  </span>
                </div>

                <h2 className="nb-detail-ask">{q.ask}</h2>

                <div className="nb-compare">
                  <div className="nb-comp-row">
                    <small>{L("Your answer", "आपका जवाब", "Tumhara answer")}</small>
                    <p>{x.response || ["Doubt", "Trust"][x.choice]}</p>
                  </div>
                  <div className="nb-comp-row is-ref">
                    <small>
                      <Check /> {L("Reference", "सही संदर्भ", "Reference")}
                    </small>
                    <p>{q.right}</p>
                  </div>
                </div>

                <p className="nb-detail-why">{q.why}</p>

                <div className="nb-detail-foot">
                  <button
                    className="pill-pri nb-retry-btn"
                    onClick={() =>
                      start(
                        mem ? 0 : x.m === 3 ? 0 : x.m,
                        mem ? "Transfer" : "Revision",
                        [mem && !q.page ? choose(q.t, q.d, q.id) : x.q],
                      )
                    }
                  >
                    <span>
                      {mem && !q.page
                        ? L("Apply", "लागू करें", "Apply")
                        : L("Retry", "दोहराएँ", "Retry")}
                    </span>
                    <ArrowRight />
                  </button>
                  {list.length > 1 && (
                    <span className="nb-pager">
                      {activeIdx + 1} / {list.length}
                    </span>
                  )}
                </div>
              </article>
            );
          })()}
        </div>
      )}
    </div>
  );
}

function analytics() {
  const { by, due, master, acc, xp } = stats();
  const h = history();
  const { streak } = streakAndWeek();
  const a = h.filter((x) => x.m !== 3);
  const graded = a.filter((x) => !x.verdictOnly && x.parts.length >= 4);
  const wins = a.filter((x) => x.ok && !x.correct);
  const expScore = graded.length
    ? mean(graded.map((x) => (100 * (x.parts[1] + x.parts[3])) / 45))
    : 0;
  const lvl = 1 + Math.floor(xp / 500);
  const xpInLvl = xp % 500;
  const masterPct = Math.round((master / topics.length) * 100);
  const ringR = 37;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - Math.max(0, Math.min(1, master / topics.length)));

  const byWeakest = [...by].sort((x, y) => x.rate - y.rate || y.n - x.n);
  const byMap = new Map(by.map((x) => [x.t, x]));
  const strongest = by[0];
  const weakest = byWeakest[0];
  const overconfMisses = h.filter((x) => !x.ok && x.conf === 2).length;
  const untriedTopic = topics.findIndex((_, idx) => !byMap.has(idx));

  const nextTopicIdx =
    due.length > 0 && due[0]?.q?.t >= 0
      ? due[0].q.t
      : weakest && weakest.rate < 80
        ? weakest.t
        : untriedTopic >= 0
          ? untriedTopic
          : weakest?.t ?? 0;
  const nextTopicStat = byMap.get(nextTopicIdx);

  const nextSummary =
    due.length > 0
      ? L(
          `${due.length} missed ${due.length === 1 ? "item is" : "items are"} due for review now.`,
          `${due.length} पिछले प्रश्न दोहराने का समय है।`,
          `${due.length} missed sawaal abhi review karne hain.`,
        )
      : overconfMisses > 0
        ? L(
            `${overconfMisses} ${overconfMisses === 1 ? "miss felt" : "misses felt"} very sure. Check assumptions before trusting.`,
            `${overconfMisses} गलतियाँ पूरे भरोसे में हुईं। फ़ैसले से पहले जाँचें।`,
            `${overconfMisses} misses poori sure feeling mein hue. Claim dhyan se check karo.`,
          )
        : weakest && weakest.rate < 80
          ? L(
              `Lowest topic right now: ${weakest.name} at ${weakest.rate}%.`,
              `अभी सबसे कमज़ोर विषय: ${weakest.name} (${weakest.rate}%)।`,
              `Abhi sabse weak topic: ${weakest.name} (${weakest.rate}%).`,
            )
          : untriedTopic >= 0
            ? L(
                `You have tried ${by.length} of ${topics.length} topics. Branch into ${topics[untriedTopic]}.`,
                `आपने ${topics.length} में से ${by.length} विषय किए हैं। अगला: ${topics[untriedTopic]}।`,
                `Aapne ${topics.length} mein se ${by.length} topics try kiye. Agla: ${topics[untriedTopic]}.`,
              )
            : L(
                "Solid coverage across topics. Keep drilling hard variants.",
                "सभी विषयों पर अच्छी पकड़ है। कठिन प्रश्न जारी रखें।",
                "Saare topics solid hain. Hard questions try karo.",
              );

  const recent = h.slice(-20);
  const recentAvg = recent.length ? mean(recent.map((x) => x.score)) : 0;
  const activeBar =
    statsBarIdx >= 0 && statsBarIdx < recent.length ? recent[statsBarIdx] : null;
  const confLabels = [
    L("Unsure", "पक्का नहीं", "Unsure"),
    L("Fairly sure", "कुछ भरोसा", "Fairly sure"),
    L("Very sure", "पूरा भरोसा", "Very sure"),
  ];

  const calibRows = confLabels.map((label, ci) => {
    const items = h.filter((x) => x.conf === ci);
    const hitCount = items.filter((x) => x.ok).length;
    const rate = items.length ? Math.round((hitCount / items.length) * 100) : 0;
    const tone =
      items.length === 0
        ? "is-empty"
        : ci === 2 && rate < 65
          ? "is-warn"
          : ci === 0 && rate >= 70
            ? "is-cool"
            : "is-good";
    const note =
      items.length === 0
        ? "—"
        : ci === 2 && rate < 65
          ? L("Overconfident", "ज़्यादा भरोसा", "Overconfident")
          : ci === 0 && rate >= 70
            ? L("Underconfident", "कम भरोसा", "Underconfident")
            : L("Balanced", "संतुलित", "Balanced");
    return { label, n: items.length, hitCount, rate, tone, note };
  });

  const sureRow = calibRows[2];
  const calibVerdict =
    sureRow.n >= 2 && sureRow.rate < 65
      ? L(
          `Right ${sureRow.rate}% of the time when Very sure. Pause before locking in high certainty.`,
          `पूरे भरोसे में ${sureRow.rate}% सही। लॉक करने से पहले एक बार और जाँचें।`,
          `Very sure par ${sureRow.rate}% right. Submit se pehle assumptions check karo.`,
        )
      : h.length >= 4
        ? L(
            "Accuracy should rise from Unsure to Very sure as your judgment sharpens.",
            "जैसे-जैसे समझ बढ़ेगी, अनिश्चित से पक्के भरोसे तक सटीकता बढ़ती दिखेगी।",
            "Unsure se Very sure tak accuracy upar jaani chahiye.",
          )
        : L(
            "Log a few more confidence ratings to see your calibration curve.",
            "सही पैटर्न देखने के लिए कुछ और प्रश्न हल करें।",
            "Pattern dekhne ke liye kuch aur attempts karo.",
          );

  const modeRows = [0, 1, 2, 3].map((mi) => {
    const items = h.filter((x) => x.m === mi);
    return {
      mi,
      label: modeLabel(mi),
      n: items.length,
      avg: items.length ? mean(items.map((x) => x.score)) : 0,
      okRate: items.length ? mean(items.map((x) => +x.ok * 100)) : 0,
    };
  });

  const trackName = (idx: number) =>
    idx < 8
      ? L("Foundations", "बुनियाद", "Foundations")
      : idx < 12
        ? L("LLMs", "LLMs", "LLMs")
        : L("Frontier", "फ़्रंटियर", "Frontier");

  const dueTopicIds = new Set(due.map((x) => x.q?.t).filter((t) => t >= 0));
  const activeTopicTab =
    statsTopicTab === "due" && dueTopicIds.size === 0 ? "attempted" : statsTopicTab;
  const visibleTopics =
    activeTopicTab === "all"
      ? topics.map((name, t) => {
          const hit = byMap.get(t);
          return { t, name, n: hit?.n || 0, rate: hit?.rate || 0, tried: !!hit };
        })
      : activeTopicTab === "due"
        ? topics
            .map((name, t) => {
              const hit = byMap.get(t);
              return { t, name, n: hit?.n || 0, rate: hit?.rate || 0, tried: !!hit };
            })
            .filter((x) => dueTopicIds.has(x.t))
        : byWeakest.map((x) => ({ ...x, tried: true }));

  const achievementList = [
    { label: "First review", ok: wins.length >= 1 },
    { label: "Well calibrated", ok: h.filter((x) => x.m === 3 && x.ok).length >= 3 },
    {
      label: "Pipeline debugger",
      ok: h.filter((x) => x.m === 1).length >= 3 && mean(h.filter((x) => x.m === 1).map((x) => +x.ok * 100)) >= 80,
    },
    { label: "Error analysis", ok: new Set(wins.map((x) => x.q.kind)).size >= 4 },
    { label: "Clear explanation", ok: a.some((x) => x.score === 100) },
    { label: "10 saved corrections", ok: wins.length >= 10 },
  ];
  const unlocked = achievementList.filter((x) => x.ok);

  return (
    <div className="studio-wrap studio-reveal" key="progress-view">
      <header className="studio-head" data-tour="progress-head">
        <div>
          <h1 className="desk-title">
            {L("Progress", "प्रगति", "Progress")}
          </h1>
        </div>
        {h.length > 0 && (
          <div className="desk-due-pill studio-static-pill">
            <span>Lv {lvl}</span>
            <b>{xp} XP</b>
          </div>
        )}
      </header>

      {!h.length ? (
        <div className="studio-empty-card is-horizon">
          <div className="studio-empty-stage" aria-hidden="true">
            <svg className="studio-horizon-svg" viewBox="0 0 280 292" preserveAspectRatio="none">
              <polygon points="0,220 280,152 280,292 0,292" fill="rgba(255,255,255,0.08)" />
              <polygon points="0,256 280,204 280,292 0,292" fill="rgba(255,255,255,0.08)" />
              <line x1="0" y1="78" x2="280" y2="78" stroke="rgba(255,255,255,0.08)" />
              <line x1="0" y1="146" x2="280" y2="146" stroke="rgba(255,255,255,0.08)" />
            </svg>
            <img
              className="studio-empty-art"
              src="/brand/progress-empty-dark.webp"
              alt=""
              decoding="async"
            />
          </div>
          <div className="studio-empty-copy">
            <h3>{L("No data", "डेटा नहीं", "No data")}</h3>
            <p>
              {L("Finish one review.", "एक अभ्यास करें।", "Ek review karo.")}
            </p>
            <button className="pill-pri" onClick={() => go("Practice")}>
              {L("Practice", "अभ्यास", "Practice")} <ArrowRight />
            </button>
          </div>
        </div>
      ) : (
        <div className="stats-layout">
          <div className="stats-hero-grid">
            <section className="stats-hero-card">
              <svg className="stats-hero-arcs" viewBox="0 0 260 220" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
                <circle cx="240" cy="18" r="78" />
                <circle cx="240" cy="18" r="124" />
                <circle cx="240" cy="18" r="172" />
                <circle cx="240" cy="18" r="222" />
              </svg>
              <div className="stats-hero-top">
                <div className="stats-ring-shell" aria-hidden="true">
                  <svg className="stats-ring-svg" viewBox="0 0 88 88" width="84" height="84">
                    <circle cx="44" cy="44" r={ringR} className="stats-ring-track" />
                    <circle
                      cx="44"
                      cy="44"
                      r={ringR}
                      className="stats-ring-fill"
                      strokeDasharray={ringC.toFixed(2)}
                      strokeDashoffset={ringOffset.toFixed(2)}
                    />
                  </svg>
                  <span className="stats-ring-pct">{masterPct}%</span>
                </div>
                <div className="stats-hero-meta">
                  <span className="stats-hero-label">{L("Topics mastered", "मास्टर विषय", "Topics mastered")}</span>
                  <strong>
                    {master}
                    <small>/ {topics.length}</small>
                  </strong>
                  <p className="stats-hero-sub">
                    {L(
                      "Needs 2+ tries at 80% or higher",
                      "2+ प्रयासों में 80% या अधिक सटीकता",
                      "2+ tries mein 80%+ score chahiye",
                    )}
                  </p>
                </div>
              </div>
              <div className="stats-hero-tiles">
                <div>
                  <span className="stats-kpi-label">{L("Accuracy", "सटीकता", "Accuracy")}</span>
                  <b>{acc}%</b>
                  <span className="stats-kpi-note">{L("Verdict & logic", "फ़ैसला और तर्क", "Verdict + logic")}</span>
                </div>
                <div>
                  <span className="stats-kpi-label">{L("Reasoning", "तर्क", "Reasoning")}</span>
                  <b>{graded.length ? expScore + "%" : "—"}</b>
                  <span className="stats-kpi-note">
                    {graded.length
                      ? L(`${graded.length} graded writes`, `${graded.length} लिखित उत्तर`, `${graded.length} graded writes`)
                      : L("Write to score", "लिखकर देखें", "Likh kar dekho")}
                  </span>
                </div>
                <div>
                  <span className="stats-kpi-label">{L("Attempts", "प्रयास", "Attempts")}</span>
                  <b>{h.length}</b>
                  <span className="stats-kpi-note">
                    {streak > 0
                      ? L(`${streak}d streak`, `${streak} दिन स्ट्रीक`, `${streak}d streak`)
                      : due.length > 0
                        ? L(`${due.length} due now`, `${due.length} बाकी`, `${due.length} due`)
                        : L("All caught up", "सब पूरा", "All clear")}
                  </span>
                </div>
              </div>
            </section>

            <aside className="stats-focus-card">
              <div className="stats-next-head">
                <h3>{L("Recommended next", "आगे क्या करें", "Recommended next")}</h3>
                <p>{nextSummary}</p>
              </div>

              <div className="stats-lvl-block">
                <div className="stats-lvl-row">
                  <span>{L(`Level ${lvl}`, `लेवल ${lvl}`, `Level ${lvl}`)}</span>
                  <strong>{xpInLvl} / 500 XP</strong>
                </div>
                <div className="stats-meter-track" aria-hidden="true">
                  <i style={{ width: Math.round((xpInLvl / 500) * 100) + "%" }} />
                </div>
              </div>

              {strongest && strongest.rate >= 60 && (
                <div className="stats-mini-stat">
                  <span className="stats-mini-label">{L("Strongest", "सबसे मज़बूत", "Strongest")}</span>
                  <div className="stats-mini-val">
                    <strong>{strongest.name}</strong>
                    <em>{strongest.rate}%</em>
                  </div>
                </div>
              )}

              <button
                type="button"
                className="pill-pri stats-focus-cta"
                onClick={() => {
                  if (due.length > 0) {
                    go("Notebook");
                    return;
                  }
                  p.t = nextTopicIdx;
                  p.subject = nextTopicIdx < 8 ? 0 : nextTopicIdx < 12 ? 1 : 2;
                  save();
                  start(0);
                }}
              >
                <span>
                  {due.length > 0
                    ? L(`Review ${due.length} due`, `${due.length} दोहराएँ`, `${due.length} review karo`)
                    : nextTopicStat
                      ? L(`Drill ${topics[nextTopicIdx]}`, `${topics[nextTopicIdx]} अभ्यास`, `${topics[nextTopicIdx]} drill`)
                      : L(`Try ${topics[nextTopicIdx]}`, `${topics[nextTopicIdx]} शुरू करें`, `${topics[nextTopicIdx]} try karo`)}
                </span>
                <ArrowRight />
              </button>
            </aside>
          </div>

          <section className="stats-chart-card">
            <div className="stats-card-head">
              <div>
                <h3>{L("Recent scores", "हालिया स्कोर", "Recent scores")}</h3>
                <p className="stats-card-sub">
                  {activeBar
                    ? `${topicOf(activeBar.q)} · ${modeLabel(activeBar.m)} · ${activeBar.score}/100 · ${confLabels[activeBar.conf ?? 1] || ""}`
                    : L(
                        `Average ${recentAvg}% across your last ${recent.length} ${recent.length === 1 ? "attempt" : "attempts"}. Hover a bar to inspect.`,
                        `पिछले ${recent.length} प्रयासों का औसत ${recentAvg}%। विवरण के लिए बार पर जाएँ।`,
                        `Last ${recent.length} attempts ka avg ${recentAvg}%. Bar hover karke dekho.`,
                      )}
                </p>
              </div>
              <div className="stats-legend" aria-hidden="true">
                <span><i className="is-good" /> 80+</span>
                <span><i className="is-mid" /> 50–79</span>
                <span><i className="is-bad" /> &lt;50</span>
              </div>
            </div>
            <div
              className={"stats-chart-wrap" + (activeBar ? " has-focus" : "")}
              onMouseLeave={() => {
                if (statsBarIdx !== -1) {
                  statsBarIdx = -1;
                  render();
                }
              }}
            >
              <div className="stats-grid-line" style={{ bottom: "80%" }}><span>80</span></div>
              <div className="stats-grid-line" style={{ bottom: "50%" }}><span>50</span></div>
              {recent.length >= 2 && (
                <div className="stats-avg-line" style={{ bottom: recentAvg + "%" }}>
                  <span>avg {recentAvg}</span>
                </div>
              )}
              <div className="stats-bars">
                {recent.map((x, idx) => {
                  const tone = x.score >= 80 ? "is-good" : x.score >= 50 ? "is-mid" : "is-bad";
                  const isFocus = statsBarIdx === idx;
                  return (
                    <button
                      type="button"
                      className={"stats-bar-slot" + (isFocus ? " is-active" : "")}
                      key={`${x.time}-${idx}`}
                      aria-label={`${topicOf(x.q)}, ${modeLabel(x.m)}, ${x.score} out of 100`}
                      onMouseEnter={() => {
                        if (statsBarIdx !== idx) {
                          statsBarIdx = idx;
                          render();
                        }
                      }}
                      onFocus={() => {
                        if (statsBarIdx !== idx) {
                          statsBarIdx = idx;
                          render();
                        }
                      }}
                      onClick={() => {
                        statsBarIdx = statsBarIdx === idx ? -1 : idx;
                        render();
                      }}
                    >
                      <i
                        className={tone}
                        style={{ height: Math.max(6, x.score) + "%" }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="stats-chart-axis" aria-hidden="true">
              <span>{L("Oldest", "पुराने", "Oldest")}</span>
              <span>{L("Latest", "नए", "Latest")}</span>
            </div>
          </section>

          <div className="stats-insights-grid">
            <section className="stats-panel-card">
              <div className="stats-card-head">
                <div>
                  <h3>{L("Confidence check", "भरोसा बनाम सटीकता", "Confidence check")}</h3>
                  <p className="stats-card-sub">
                    {L("Accuracy by how sure you felt", "आपके भरोसे के अनुसार सटीकता", "Aap kitne sure the, uske hisaab se")}
                  </p>
                </div>
              </div>
              <div className="stats-calib-list">
                {calibRows.map((row) => (
                  <div className={"stats-calib-row " + row.tone} key={row.label}>
                    <div className="stats-calib-meta">
                      <strong>{row.label}</strong>
                      <span className="stats-calib-count">
                        {row.n > 0 ? `${row.hitCount}/${row.n} · ${row.note}` : L("No data yet", "अभी डेटा नहीं", "Abhi data nahi")}
                      </span>
                      <em className="stats-calib-pct">{row.n > 0 ? row.rate + "%" : "—"}</em>
                    </div>
                    <div className="stats-meter-track" aria-hidden="true">
                      <i style={{ width: row.n > 0 ? Math.max(4, row.rate) + "%" : "0%" }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="stats-panel-note">{calibVerdict}</p>
            </section>

            <section className="stats-panel-card">
              <div className="stats-card-head">
                <div>
                  <h3>{L("By mode", "मोड के अनुसार", "By mode")}</h3>
                  <p className="stats-card-sub">
                    {L("Average score per practice mode", "हर मोड का औसत स्कोर", "Har mode ka avg score")}
                  </p>
                </div>
              </div>
              <div className="stats-mode-list">
                {modeRows.map((row) => (
                  <button
                    type="button"
                    className="stats-mode-row"
                    key={row.mi}
                    onClick={() => {
                      mode = row.mi;
                      go("Practice");
                    }}
                  >
                    <div className="stats-mode-meta">
                      <span className="stats-mode-name">
                        <ModeEmblem mode={row.mi} size={18} />
                        <strong>{row.label}</strong>
                      </span>
                      <span className="stats-mode-stat">
                        {row.n > 0
                          ? `${row.n} ${row.n === 1 ? "try" : "tries"} · ${row.avg}%`
                          : L("Try mode", "शुरू करें", "Try karo")}
                      </span>
                    </div>
                    <div className="stats-meter-track" aria-hidden="true">
                      <i
                        className={row.n === 0 ? "is-empty" : row.avg >= 80 ? "is-good" : row.avg >= 50 ? "is-mid" : "is-bad"}
                        style={{ width: row.n > 0 ? Math.max(4, row.avg) + "%" : "0%" }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <section className="stats-topics-card">
            <div className="stats-card-head">
              <div>
                <h3>{L("Topics", "विषय", "Topics")}</h3>
                <p className="stats-card-sub">
                  {L(
                    `${by.length} of ${topics.length} attempted. Click any topic to practice.`,
                    `${topics.length} में से ${by.length} विषय किए। अभ्यास के लिए चुनें।`,
                    `${topics.length} mein se ${by.length} topics tried. Drill ke liye click karo.`,
                  )}
                </p>
              </div>
              <div className="stats-filter-tabs" role="tablist" aria-label={L("Filter topics", "विषय फ़िल्टर", "Filter topics")}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTopicTab === "attempted"}
                  className={activeTopicTab === "attempted" ? "is-active" : ""}
                  onClick={() => {
                    statsTopicTab = "attempted";
                    render();
                  }}
                >
                  {L("Attempted", "किए गए", "Attempted")} ({by.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTopicTab === "all"}
                  className={activeTopicTab === "all" ? "is-active" : ""}
                  onClick={() => {
                    statsTopicTab = "all";
                    render();
                  }}
                >
                  {L("All", "सभी", "All")} ({topics.length})
                </button>
                {dueTopicIds.size > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTopicTab === "due"}
                    className={activeTopicTab === "due" ? "is-active" : ""}
                    onClick={() => {
                      statsTopicTab = "due";
                      render();
                    }}
                  >
                    {L("Due", "बाकी", "Due")} ({dueTopicIds.size})
                  </button>
                )}
              </div>
            </div>
            <div className="stats-topic-rows">
              {visibleTopics.map((x) => {
                const ti = x.t < 8 ? 0 : x.t < 12 ? 1 : 2;
                const state = !x.tried
                  ? "is-empty"
                  : x.rate >= 80
                    ? "is-good"
                    : x.rate < 50
                      ? "is-bad"
                      : "is-mid";
                return (
                  <button
                    key={x.t}
                    type="button"
                    className={"stats-topic-row " + state}
                    onClick={() => {
                      p.t = x.t;
                      p.subject = ti;
                      save();
                      start(0);
                    }}
                  >
                    <div className="stats-topic-id">
                      <TopicDeckBadge topic={x.t} track={ti} />
                      <div className="stats-topic-copy">
                        <strong>{x.name}</strong>
                        <span>{trackName(x.t)}{x.tried ? ` · ${x.n} ${x.n === 1 ? "try" : "tries"}` : ""}</span>
                      </div>
                    </div>
                    <div className="stats-topic-meter">
                      <div className="stats-meter-track" aria-hidden="true">
                        <i
                          className={state}
                          style={{ width: x.tried ? Math.max(4, x.rate) + "%" : "0%" }}
                        />
                      </div>
                    </div>
                    <em className={"stats-topic-pct " + state}>
                      {x.tried ? x.rate + "%" : L("New", "नया", "New")}
                    </em>
                  </button>
                );
              })}
            </div>
          </section>

          {unlocked.length > 0 && (
            <section className="stats-seals-card">
              <div className="stats-card-head">
                <h3>{L("Milestones", "उपलब्धियाँ", "Milestones")}</h3>
              </div>
              <div className="stats-seals-grid">
                {achievementList.map(
                  (item, i) =>
                    item.ok && (
                      <div className="stats-seal-tile" key={item.label}>
                        <AchievementSeal index={i} size={24} />
                        <span>{item.label}</span>
                      </div>
                    ),
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function isCoverCaption(text: string): boolean {
  const t = String(text || "").trim().toLowerCase();
  if (!t) return true;
  if (
    /^(the image is|this image shows|a (green|blue|dark|white|black|colorful)|an illustration of|a diagram showing|cover page)/i.test(
      t,
    )
  ) {
    return true;
  }
  const words = t.split(/\s+/).filter(Boolean).length;
  return words < 22;
}

function cleanOcrText(raw: string): string {
  return String(raw || "")
    .replace(/\r\n?/g, "\n")
    // Rejoin OCR word-wrap hyphens: "busi-\nnesses" or "busi- nesses" -> "businesses"
    .replace(/([A-Za-z]{2,})-\s*\n\s*([a-z]{2,})/g, "$1$2")
    .replace(/([A-Za-z]{2,})-\s+([a-z]{2,})/g, (m, a, b) => {
      // Keep common intentional spaced fragments minimal; merge obvious split words
      const commonPrefixes = new Set(["non", "pre", "post", "sub", "anti", "multi", "semi", "self", "co", "re", "un", "cross", "high", "low", "full", "real", "open", "well", "end", "fast", "long", "short"]);
      return commonPrefixes.has(a.toLowerCase()) ? m : a + b;
    })
    // Merge single hard line wraps inside paragraphs while keeping blank-line paragraph breaks
    .split(/\n{2,}/)
    .map((para) => para.replace(/\n+/g, " ").replace(/[ \t]{2,}/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}

function findFirstContentPage(pages: any[]): number {
  const idx = pages.findIndex((pg) => {
    const cleaned = cleanOcrText(pg?.text || "");
    return !isCoverCaption(cleaned) && cleaned.split(/\s+/).length >= 45;
  });
  if (idx >= 0) return idx;
  const fallback = pages.findIndex((pg) => !isCoverCaption(pg?.text || ""));
  return fallback >= 0 ? fallback : 0;
}

function buildDocumentSample(pages: any[], maxChars = 10500): string {
  const valid = pages
    .map((pg, i) => ({
      i,
      num: pg.number || i + 1,
      text: cleanOcrText(pg?.text || ""),
    }))
    .filter((x) => x.text.length > 0);
  if (!valid.length) return "";
  const substantive = valid.filter((x) => !isCoverCaption(x.text));
  const pool = substantive.length ? substantive : valid;
  // Sample evenly across the whole parsed document so books don't stop at page 1
  const totalLen = pool.reduce((sum, x) => sum + x.text.length + 14, 0);
  if (totalLen <= maxChars) {
    return pool.map((x) => `[Page ${x.num}]\n${x.text}`).join("\n\n");
  }
  const perPage = Math.max(260, Math.floor(maxChars / Math.min(pool.length, 14)) - 16);
  const step = pool.length <= 14 ? 1 : pool.length / 14;
  const picked: typeof pool = [];
  for (let k = 0; k < Math.min(pool.length, 14); k++) {
    picked.push(pool[Math.min(pool.length - 1, Math.floor(k * step))]);
  }
  const out = picked
    .map((x) => {
      const clip = x.text.length > perPage ? x.text.slice(0, perPage).replace(/\s+\S*$/, "") + "…" : x.text;
      return `[Page ${x.num}]\n${clip}`;
    })
    .join("\n\n");
  return out.slice(0, maxChars);
}

function buildTopicSource(
  topicName: string,
  pages: any[],
  currentPage: any,
  scope: "all" | "page",
  maxChars = 9000,
): { source: string; label: string } {
  const fileTitle = String(currentPage?.name || "").split(" • p. ")[0] || "Notes";
  if (scope === "page" || pages.length <= 1) {
    return {
      source: cleanOcrText(currentPage?.text || "").slice(0, maxChars),
      label: currentPage?.name || fileTitle,
    };
  }
  const stopWords = new Set(["the", "and", "for", "with", "from", "into", "that", "this", "over", "using", "based", "data"]);
  const terms = topicName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  const scored = pages
    .map((pg, i) => {
      const text = cleanOcrText(pg?.text || "");
      const low = text.toLowerCase();
      let score = isCoverCaption(text) ? -10 : 0;
      if (low.includes(topicName.toLowerCase())) score += 10;
      for (const term of terms) {
        const hits = low.split(term).length - 1;
        score += Math.min(5, hits);
      }
      return { num: pg.number || i + 1, text, score };
    })
    .filter((x) => x.text.length > 0 && x.score >= 0)
    .sort((a, b) => b.score - a.score || a.num - b.num);
  const chosen = (scored.length ? scored : [{ num: currentPage.number || 1, text: cleanOcrText(currentPage.text), score: 0 }]).slice(0, 3);
  const budget = Math.floor(maxChars / chosen.length) - 18;
  const source = chosen
    .map((x) => `[Page ${x.num}]\n${x.text.slice(0, budget)}`)
    .join("\n\n")
    .slice(0, maxChars);
  const label = `${fileTitle} • p. ${chosen.map((x) => x.num).join(", ")}`;
  return { source, label };
}

function saveNoteQuestion(q: any, topic: string, pageName: string) {
  const entry = {
    ...q,
    custom: topic,
    t: -1,
    d: p.d,
    id: Date.now(),
    page: pageName,
    savedAt: Date.now(),
  };
  const existing = Array.isArray(p.noteQs) ? p.noteQs : [];
  p.noteQs = [entry, ...existing].slice(0, 60);
  save();
  return entry;
}

function handleNotesFile(file: File | undefined) {
  if (!file || !live()) return;
  const maxBytes = hosted ? 4194304 : 5242880;
  const maxMb = hosted ? 4 : 5;
  const okExt = /\.(pdf|png|jpe?g)$/i.test(file.name || "");
  const okMime = ["application/pdf", "image/png", "image/jpeg", ""].includes(file.type || "");
  if (!okExt && !okMime) {
    error = "Upload a PDF, PNG, or JPG file.";
    render();
    return;
  }
  if (file.size === 0 || file.size > maxBytes) {
    error = file.size === 0 ? "File is empty." : `Choose a file under ${maxMb} MB.`;
    render();
    return;
  }
  wait("Document AI • Reading pages…", async () => {
    const f = new FormData();
    f.append("file", file);
    const pages = await api("pages", f);
    if (!pages.length) throw Error("No readable pages.");
    p.notes = pages.map((r: any) => ({
      ...r,
      name: file.name + " • p. " + r.number,
    }));
    p.notesTotalPages = Math.max(pages.length, getLastPagesTotal());
    p.noteTopics = [];
    pageIndex = findFirstContentPage(p.notes);
    notesScope = p.notes.length > 1 ? "all" : "page";
    notesEditing = false;
    notesSideTab = "topics";
    save();
  });
}

function notes() {
  const maxMb = hosted ? 4 : 5;
  const totalPages = p.notes.length;
  const safeIdx = totalPages ? Math.min(totalPages - 1, Math.max(0, pageIndex)) : 0;
  if (safeIdx !== pageIndex) pageIndex = safeIdx;
  const page = p.notes[safeIdx];
  const fileTitle = page ? String(page.name || "").split(" • p. ")[0] || page.name : "";
  const effectiveScope: "all" | "page" = totalPages > 1 ? notesScope : "page";
  const cleanedText = page ? cleanOcrText(page.text) : "";
  const paragraphs = cleanedText ? cleanedText.split(/\n{2,}/).filter(Boolean) : [];
  const wordCount = cleanedText ? cleanedText.split(/\s+/).length : 0;
  const docTopics: string[] = Array.isArray(p.noteTopics)
    ? p.noteTopics.map((s: string) => s.trim()).filter(Boolean)
    : [];
  const pageTopics: string[] = Array.isArray(page?.topics)
    ? page.topics.map((s: string) => s.trim()).filter(Boolean)
    : [];
  const extractedTopics = effectiveScope === "all" ? docTopics : pageTopics;
  const noteQs: any[] = Array.isArray(p.noteQs) ? p.noteQs : [];

  const fileInputProps = {
    type: "file" as const,
    accept: ".pdf,.png,.jpg,.jpeg",
    className: "notes-file-input",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      handleNotesFile(file);
    },
  };

  const dragHandlers = {
    onDragOver: (e: React.DragEvent) => {
      if (!live()) return;
      e.preventDefault();
      if (!notesDragOver) {
        notesDragOver = true;
        render();
      }
    },
    onDragLeave: (e: React.DragEvent) => {
      if (e.currentTarget.contains(e.relatedTarget as Node)) return;
      if (notesDragOver) {
        notesDragOver = false;
        render();
      }
    },
    onDrop: (e: React.DragEvent) => {
      if (!live()) return;
      e.preventDefault();
      notesDragOver = false;
      const file = e.dataTransfer?.files?.[0];
      render();
      handleNotesFile(file);
    },
  };

  const runExtract = () => {
    if (!page || !live()) return;
    const rawLimit = 9500;
    let payload =
      effectiveScope === "all"
        ? buildDocumentSample(p.notes, rawLimit)
        : cleanOcrText(page.text).slice(0, rawLimit);
    while (payload.length > 500 && JSON.stringify(payload).length > 11800) {
      payload = payload.slice(0, Math.floor(payload.length * 0.8));
    }
    if (!payload.trim()) return;
    wait(
      effectiveScope === "all"
        ? `Finding topics across ${totalPages} pages…`
        : "Finding topics on this page…",
      async () => {
        const found = (await ai("topics", payload)).text
          .split("|")
          .map((s: string) => s.trim())
          .filter(Boolean);
        if (effectiveScope === "all") {
          p.noteTopics = found;
        } else {
          page.topics = found;
        }
        notesSideTab = "topics";
        save();
      },
    );
  };

  const generateForTopic = (topicName: string) => {
    if (!page || !live()) return;
    const { source: rawSource, label } = buildTopicSource(topicName, p.notes, page, effectiveScope);
    let source = rawSource;
    const buildPayload = (src: string) => ({
      topic: topicName,
      source: src,
      level: levels[p.d],
      grade: p.grade,
      goal: p.goal,
    });
    while (source.length > 400 && JSON.stringify(buildPayload(source)).length > 11800) {
      source = source.slice(0, Math.floor(source.length * 0.8));
    }
    wait("Creating question…", async () => {
      const q = await ai("question", buildPayload(source));
      const savedQ = saveNoteQuestion(q, topicName, label);
      start(0, "My notes", [savedQ]);
    });
  };

  const openSavedTab = () => {
    nbShowNotes = true;
    nbSelected = 0;
    go("Notebook");
  };

  return (
    <div className="studio-wrap studio-reveal notes-wrap" key="notes-studio">
      <header className="notes-head">
        <div className="notes-head-title">
          <h1 className="notes-title">
            {L("Notes", "नोट्स", "Notes")}
          </h1>
        </div>
        {page && (
          <div className="notes-head-actions">
            {live() && (
              <label
                className="notes-upload-btn"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.querySelector("input")?.click();
                  }
                }}
              >
                <Upload aria-hidden="true" />
                <span>{L("Upload", "अपलोड", "Upload")}</span>
                <input {...fileInputProps} />
              </label>
            )}
            <button
              type="button"
              className="notes-delete-btn"
              onClick={() => {
                p.notes = [];
                p.notesTotalPages = 0;
                p.noteTopics = [];
                pageIndex = 0;
                notesEditing = false;
                save();
                render();
              }}
            >
              <Trash2 aria-hidden="true" />
              <span>{L("Clear file", "फ़ाइल हटाएँ", "Clear file")}</span>
            </button>
          </div>
        )}
      </header>

      {!page ? (
        <div className="notes-empty-stack" data-tour="notes-panel">
          <div
            className={"notes-empty-card" + (notesDragOver ? " is-drag" : "")}
            {...dragHandlers}
          >
            <div className="notes-empty-visual" aria-hidden="true">
              <BrandArt name="notes-upload" className="notes-empty-art" />
            </div>
            <div className="notes-empty-body">
              <div className="notes-drop-zone">
                <span className="notes-drop-icon" aria-hidden="true">
                  <Upload />
                </span>
                <h2>
                  {notesDragOver
                    ? L("Drop file", "फ़ाइल छोड़ें", "File drop karo")
                    : L("PDF / image", "PDF / इमेज", "PDF / image")}
                </h2>
                <p>
                  {L(`${maxMb} MB · 20p`, `${maxMb} MB · 20 पन्ने`, `${maxMb} MB · 20p`)}
                </p>
                {live() ? (
                  <label
                    className="pill-pri notes-cta-label"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.currentTarget.querySelector("input")?.click();
                      }
                    }}
                  >
                    <Upload aria-hidden="true" />
                    <span>{L("Browse", "चुनें", "Browse")}</span>
                    <input {...fileInputProps} />
                  </label>
                ) : (
                  <button type="button" className="pill-pri" onClick={() => go("Settings")}>
                    <span>{L("Add key", "की जोड़ें", "Key add karo")}</span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {noteQs.length > 0 && (
            <section className="notes-saved-shelf" aria-label={L("Saved", "सहेजे", "Saved")}>
              <div className="notes-shelf-head">
                <span className="studio-kicker">
                  {L("Saved", "सहेजे", "Saved")} ({noteQs.length})
                </span>
                <button type="button" className="notes-link-btn" onClick={openSavedTab}>
                  <span>{L("Notebook", "नोटबुक", "Notebook")}</span>
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
              <div className="notes-shelf-grid">
                {noteQs.slice(0, 4).map((q: any) => (
                  <button
                    key={q.id}
                    type="button"
                    className="notes-shelf-card"
                    onClick={() => start(0, "My notes", [q])}
                  >
                    <strong>{q.ask}</strong>
                    <span>{topicOf(q)} · {levels[q.d ?? 0] || "Core"}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div
          className={"notes-grid" + (notesDragOver ? " is-drag" : "")}
          data-tour="notes-panel"
          {...dragHandlers}
        >
          <section className="notes-sheet" aria-label={fileTitle}>
            <div className="notes-doc-bar">
              <div className="notes-doc-meta">
                <FileText className="notes-doc-icon" aria-hidden="true" />
                <strong className="notes-doc-title" title={fileTitle}>
                  {fileTitle}
                </strong>
              </div>

              <div className="notes-bar-controls">
                <button
                  type="button"
                  className={"notes-mode-btn" + (notesEditing ? " is-active" : "")}
                  onClick={() => {
                    if (notesEditing) save();
                    notesEditing = !notesEditing;
                    render();
                  }}
                >
                  {notesEditing ? L("Done", "पूरा", "Done") : L("Edit", "बदलें", "Edit")}
                </button>

                {totalPages > 1 ? (
                  <div className="notes-pager" aria-label={L("Pages", "पन्ने", "Pages")}>
                    <button
                      type="button"
                      className="notes-page-btn"
                      aria-label={L("Prev", "पिछला", "Prev")}
                      disabled={safeIdx <= 0}
                      onClick={() => {
                        pageIndex = Math.max(0, safeIdx - 1);
                        render();
                      }}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <input
                      type="number"
                      className="notes-page-jump"
                      min={1}
                      max={totalPages}
                      aria-label={L("Page", "पन्ना", "Page")}
                      value={safeIdx + 1}
                      onChange={(e) => {
                        const n = parseInt(e.target.value, 10);
                        if (!Number.isNaN(n)) {
                          pageIndex = Math.min(totalPages - 1, Math.max(0, n - 1));
                          render();
                        }
                      }}
                    />
                    <span className="notes-pager-total">/ {totalPages}</span>
                    <button
                      type="button"
                      className="notes-page-btn"
                      aria-label={L("Next", "अगला", "Next")}
                      disabled={safeIdx >= totalPages - 1}
                      onClick={() => {
                        pageIndex = Math.min(totalPages - 1, safeIdx + 1);
                        render();
                      }}
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <span className="notes-pager-total">p. 1</span>
                )}
              </div>
            </div>

            {notesEditing ? (
              <textarea
                className="notes-editor"
                spellCheck={false}
                aria-label={L("Text", "टेक्स्ट", "Text")}
                value={page.text}
                placeholder={L("Text…", "टेक्स्ट…", "Text…")}
                onChange={(e) => {
                  page.text = e.target.value;
                  page.topics = [];
                  render();
                }}
                onBlur={save}
              />
            ) : (
              <div className="notes-reader">
                {paragraphs.length > 0 ? (
                  paragraphs.map((para, i) => <p key={i}>{para}</p>)
                ) : (
                  <p className="notes-reader-empty">
                    {L("No text found.", "टेक्स्ट नहीं मिला।", "Text nahi mila.")}
                  </p>
                )}
              </div>
            )}

            <div className="notes-editor-foot">
              <span className="notes-word-count">
                {wordCount} {wordCount === 1 ? L("word", "शब्द", "word") : L("words", "शब्द", "words")}
                {" · "}
                {L("Verify OCR", "OCR जाँचें", "OCR check")}
                {Number(p.notesTotalPages) > totalPages && (
                  <>
                    {" · "}
                    <span className="notes-trunc-notice">
                      {L(
                        `First ${totalPages} of ${p.notesTotalPages} pages`,
                        `${p.notesTotalPages} में से पहले ${totalPages} पन्ने`,
                        `${p.notesTotalPages} mein se pehle ${totalPages} pages`,
                      )}
                    </span>
                  </>
                )}
              </span>

              <div className="notes-foot-actions">
                {totalPages > 1 && (
                  <div className="notes-scope-seg" role="group" aria-label={L("Scope", "स्रोत", "Scope")}>
                    <button
                      type="button"
                      aria-pressed={effectiveScope === "page"}
                      className={"notes-scope-btn" + (effectiveScope === "page" ? " is-active" : "")}
                      onClick={() => {
                        notesScope = "page";
                        notesSideTab = "topics";
                        render();
                      }}
                    >
                      {L("Page", "पन्ना", "Page")}
                    </button>
                    <button
                      type="button"
                      aria-pressed={effectiveScope === "all"}
                      className={"notes-scope-btn" + (effectiveScope === "all" ? " is-active" : "")}
                      onClick={() => {
                        notesScope = "all";
                        notesSideTab = "topics";
                        render();
                      }}
                    >
                      {L(`All ${totalPages}`, `सभी ${totalPages}`, `All ${totalPages}`)}
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  className="pill-pri notes-extract-btn"
                  disabled={!live() || (effectiveScope === "page" && !page.text.trim())}
                  onClick={runExtract}
                >
                  <Sparkles aria-hidden="true" />
                  <span>
                    {extractedTopics.length > 0
                      ? L("Refresh", "फिर निकालें", "Refresh")
                      : L("Extract", "निकालें", "Extract")}
                  </span>
                </button>
              </div>
            </div>
          </section>

          <aside className="notes-side" aria-label={L("Topics", "विषय", "Topics")}>
            <div className="notes-side-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={notesSideTab === "topics"}
                className={"notes-side-tab" + (notesSideTab === "topics" ? " is-active" : "")}
                onClick={() => {
                  notesSideTab = "topics";
                  render();
                }}
              >
                {L("Topics", "विषय", "Topics")}
                {extractedTopics.length > 0 && <span>{extractedTopics.length}</span>}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={notesSideTab === "saved"}
                className={"notes-side-tab" + (notesSideTab === "saved" ? " is-active" : "")}
                onClick={() => {
                  notesSideTab = "saved";
                  render();
                }}
              >
                {L("Saved", "सहेजे", "Saved")}
                {noteQs.length > 0 && <span>{noteQs.length}</span>}
              </button>
            </div>

            <div className="notes-side-scroll">
              {notesSideTab === "saved" ? (
                noteQs.length === 0 ? (
                  <div className="notes-side-empty">
                    <span className="notes-side-empty-icon" aria-hidden="true">
                      <FileText />
                    </span>
                    <h3>{L("Nothing saved", "कुछ सहेजा नहीं", "Nothing saved")}</h3>
                    <p>
                      {L("Checks save here.", "सवाल यहाँ सेव होंगे।", "Checks yahan save.")}
                    </p>
                  </div>
                ) : (
                  <div className="notes-saved-list">
                    {noteQs.map((q: any) => (
                      <div className="notes-saved-row" key={q.id}>
                        <button
                          type="button"
                          className="notes-saved-main"
                          onClick={() => start(0, "My notes", [q])}
                        >
                          <strong>{q.ask}</strong>
                          <span>
                            {topicOf(q)} · {levels[q.d ?? 0] || "Core"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="notes-icon-btn"
                          aria-label={L("Delete", "हटाएँ", "Delete")}
                          onClick={() => {
                            p.noteQs = noteQs.filter((x: any) => x.id !== q.id);
                            save();
                            render();
                          }}
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )
              ) : extractedTopics.length === 0 ? (
                <div className="notes-side-empty">
                  <span className="notes-side-empty-icon" aria-hidden="true">
                    <Sparkles />
                  </span>
                  <h3>{L("No topics", "विषय नहीं", "No topics")}</h3>
                  <p>
                    {L("Extract first.", "पहले निकालें।", "Pehle nikalo.")}
                  </p>
                </div>
              ) : (
                <div className="notes-topic-list">
                  {extractedTopics.map((s: string) => {
                    const existing = noteQs.find(
                      (q: any) =>
                        q.custom === s &&
                        (effectiveScope === "all"
                          ? String(q.page || "").startsWith(fileTitle)
                          : q.page === page.name),
                    );
                    return (
                      <div className="notes-topic-row" key={s}>
                        <button
                          type="button"
                          className="notes-topic-card"
                          disabled={!live() && !existing}
                          onClick={() => {
                            if (existing) {
                              start(0, "My notes", [existing]);
                            } else {
                              generateForTopic(s);
                            }
                          }}
                        >
                          <span className="notes-topic-name">{s}</span>
                          {existing ? (
                            <span className="notes-saved-mark" aria-label={L("Saved", "सहेजा", "Saved")}>
                              <Check aria-hidden="true" />
                            </span>
                          ) : (
                            <ArrowRight aria-hidden="true" />
                          )}
                        </button>
                        {existing && live() && (
                          <button
                            type="button"
                            className="notes-icon-btn"
                            title={L("Regenerate", "नया बनाएँ", "Regenerate")}
                            aria-label={L("Regenerate", "नया बनाएँ", "Regenerate")}
                            onClick={() => generateForTopic(s)}
                          >
                            <RotateCcw aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {notesSideTab === "topics" && extractedTopics.length > 0 ? (
              <div className="notes-side-foot">
                <div className="notes-foot-row">
                  <span className="notes-diff-label">
                    {L("Level", "स्तर", "Level")}
                  </span>
                  {noteQs.length > 0 && (
                    <button type="button" className="notes-link-btn" onClick={openSavedTab}>
                      <span>{L("Notebook", "नोटबुक", "Notebook")}</span>
                      <ArrowRight aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="notes-diff-seg" role="group" aria-label={L("Level", "स्तर", "Level")}>
                  {levels.map((lv, i) => (
                    <button
                      key={lv}
                      type="button"
                      aria-pressed={p.d === i}
                      className={"notes-diff-btn" + (p.d === i ? " is-active" : "")}
                      onClick={() => {
                        p.d = i;
                        save();
                        render();
                      }}
                    >
                      {lv}
                    </button>
                  ))}
                </div>
              </div>
            ) : noteQs.length > 0 ? (
              <button type="button" className="notes-link-btn" onClick={openSavedTab}>
                <span>{L("Notebook", "नोटबुक", "Notebook")}</span>
                <ArrowRight aria-hidden="true" />
              </button>
            ) : null}
          </aside>
        </div>
      )}
    </div>
  );
}

const IconPath = ({ active }: { active?: boolean }) => (
  <Compass strokeWidth={active ? 2.15 : 1.7} />
);
const IconBoards = ({ active }: { active?: boolean }) => (
  <Trophy strokeWidth={active ? 2.15 : 1.7} />
);

function currentSeasonId(nowMs = Date.now()) {
  const ist = new Date(nowMs + 5.5 * 3600 * 1000);
  const dow = ist.getUTCDay();
  const daysSinceMon = (dow + 6) % 7;
  const monStart = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - daysSinceMon);
  const thuIstMs = monStart + 3 * 86400 * 1000;
  const thuYear = new Date(thuIstMs).getUTCFullYear();
  const jan1 = Date.UTC(thuYear, 0, 1);
  const weekNum = Math.floor((thuIstMs - jan1) / (7 * 86400 * 1000)) + 1;
  return {
    seasonId: `${thuYear}-W${String(Math.max(1, weekNum)).padStart(2, "0")}`,
    weekStartMs: monStart - 5.5 * 3600 * 1000,
  };
}

function localArenaStats(): LocalArenaStats {
  const h = history();
  const { seasonId, weekStartMs } = currentSeasonId();
  const { xp, streak } = { xp: stats().xp, streak: streakAndWeek().streak };
  const seasonXp = h
    .filter((x: any) => Number(x.time) >= weekStartMs)
    .reduce((sum: number, x: any) => sum + Number(x.score || 0) + Number(x.bonusXp || 0), 0);

  const hunterItems = h.filter((x: any) => x.m === 0 || x.m === 1);
  const hunterAvg = hunterItems.length ? mean(hunterItems.map((x: any) => x.score)) : 0;
  // Volume-smoothed rating so 1 lucky score doesn't beat consistent accuracy.
  const hunterScore = hunterItems.length
    ? (hunterAvg * hunterItems.length + 50 * 2) / (hunterItems.length + 2)
    : 0;

  const calibItems = h.filter((x: any) => x.m === 3 && Number(x.conf) >= 0);
  const confProb = [0.45, 0.72, 0.94];
  const calibScore = calibItems.length
    ? 100 * (1 - calibItems.reduce((s: number, x: any) => {
        const pr = confProb[Math.min(2, Math.max(0, Number(x.conf)))] ?? 0.5;
        const y = x.ok ? 1 : 0;
        return s + (pr - y) * (pr - y);
      }, 0) / calibItems.length)
    : 0;

  const teacherItems = h.filter((x: any) => x.m === 2);
  const teacherAvg = teacherItems.length ? mean(teacherItems.map((x: any) => x.score)) : 0;
  const teacherScore = teacherItems.length
    ? (teacherAvg * teacherItems.length + 50 * 1.5) / (teacherItems.length + 1.5)
    : 0;

  return {
    seasonId,
    seasonXp: Math.round(seasonXp),
    totalXp: Math.round(xp),
    streak,
    attempts: h.length,
    hunterScore: Number(hunterScore.toFixed(1)),
    hunterN: hunterItems.length,
    calibScore: Number(Math.max(0, calibScore).toFixed(1)),
    calibN: calibItems.length,
    teacherScore: Number(teacherScore.toFixed(1)),
    teacherN: teacherItems.length,
  };
}

function syncLeaderboardQuiet() {
  if (!userEmail) return;
  const body = { handle: p.arenaHandle || "", ...localArenaStats() };
  fetch("/api/leaderboard", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-Tark": "1" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

function leaderboards() {
  return (
    <LeaderboardView
      lang={p.lang}
      userEmail={userEmail}
      localStats={localArenaStats()}
      savedHandle={p.arenaHandle || ""}
      onSaveHandle={(handle) => {
        p.arenaHandle = handle;
        save();
        render();
      }}
      onStartDaily={daily}
      onOpenAuth={() => openAuth("signin")}
      onOpenPractice={(m) => {
        if (typeof m === "number") {
          mode = m;
          go("Practice");
        } else {
          go("Practice");
        }
      }}
    />
  );
}

const navItems: { key: string; label: string; Icon: any; hideSm?: boolean }[] = [
  { key: "Home", label: "Home", Icon: IconHome },
  { key: "Path", label: "Path", Icon: IconPath },
  { key: "Practice", label: "Practice", Icon: IconPractice },
  { key: "Boards", label: "Boards", Icon: IconBoards },
  { key: "Notebook", label: "Notebook", Icon: IconNotebook },
  { key: "Memory", label: "Memory", Icon: IconMemory, hideSm: true },
  { key: "Notes", label: "Notes", Icon: IconNotes },
  { key: "Progress", label: "Progress", Icon: IconProgress },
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
  if (meta) meta.setAttribute("content", isDark ? "#0e100f" : "#f6f6f3");
}
applyTheme();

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
      Path: pathView,
      Welcome: profile,
      Settings: profile,
      Practice: picker,
      Boards: leaderboards,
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
    <ErrorBoundary
      onReset={() => {
        g = null;
        busy = "";
        error = "";
        clearSession();
        go("Home");
      }}
    >
      <a className="skip-link" href="#main-content">
        {L("Skip to content", "मुख्य सामग्री पर जाएँ", "Content par jao")}
      </a>
      {land && (
        <header
          className={
            "site-header" + (headerDetached ? " is-detached" : "")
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
              <a href="#modes">{L("Modes", "मोड", "Modes")}</a>
              <a href="#topics">{L("Topics", "विषय", "Topics")}</a>
            </nav>
            <div className="site-nav-tools">
              <span className="lang-select-wrap">
                <Languages />
                {select(p.lang, langs, (i) => (p.lang = i))}
              </span>
              {themeBtn(L("Theme", "थीम", "Theme"))}
              {authBooting ? (
                ctaPlaceholder("nav")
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
        <main id="main-content" tabIndex={-1} className={isAuth ? "is-auth" : "is-landing"}>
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
                <small className="demo-label">{L("Demo", "डेमो", "Demo")}</small>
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
                  {L("Exit", "बाहर", "Exit")}
                  <X />
                </button>
              </div>
            </div>
          </header>
          <main id="main-content" tabIndex={-1} className="demo-main">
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
        <div className={"app-shell" + (sbCollapsed ? " is-collapsed" : "")}>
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

          <aside
            className="sidebar"
            aria-label="Primary navigation"
            inert={!!busy}
          >
            <div className="sidebar-top">
              <button
                className="sb-brand"
                title="Tark"
                aria-label="Tark landing"
                onClick={() => go("landing")}
              >
                <span className="rail-logo" aria-hidden="true">
                  <TarkLogo size={20} />
                </span>
                <span className="sb-wordmark">Tark</span>
              </button>
              <button
                className="sb-collapse"
                title="Collapse sidebar (Ctrl+B)"
                aria-label="Collapse sidebar"
                tabIndex={sbCollapsed ? -1 : 0}
                aria-hidden={sbCollapsed}
                onClick={toggleSidebar}
              >
                <IconPanel />
              </button>
            </div>

            {sbCollapsed && (
              <button
                type="button"
                className="sb-expand-btn"
                title="Expand sidebar (Ctrl+B)"
                aria-label="Expand sidebar"
                onClick={toggleSidebar}
              >
                <IconPanel />
              </button>
            )}

            <nav className="sidebar-nav">
              {navItems.map(({ key, label, Icon, hideSm }) => {
                const active = key === screenName;
                const sbDue = key === "Notebook" ? stats().due : null;
                const dueNav = sbDue ? sbDue.length : 0;
                const urgentNav =
                  !!sbDue && sbDue.some((x) => x.miss?.conf === 2);
                const display =
                  key === "Memory" ? "Corrections" : key === "Notes" ? "Study notes" : label;
                return (
                  <button
                    key={key}
                    title={sbCollapsed ? display : undefined}
                    aria-label={display}
                    aria-current={active ? "page" : undefined}
                    className={
                      "sb-link" +
                      (active ? " is-active" : "") +
                      (hideSm ? " sb-link-hide-sm" : "")
                    }
                    onClick={() => {
                      if (key === "Notebook") {
                        nbShowNotes = false;
                        nbSelected = 0;
                      }
                      go(key);
                    }}
                  >
                    <span className="sb-icon-slot" aria-hidden="true">
                      <Icon active={active} />
                    </span>
                    <span className="sb-label">{display}</span>
                    {dueNav > 0 && (
                      <em className={"sb-badge" + (urgentNav ? " is-bad" : "")}>
                        {dueNav}
                      </em>
                    )}
                  </button>
                );
              })}

              <div className="sb-section" aria-hidden={sbCollapsed}>
                <span className="sb-section-label">Quick topics</span>
                {[1, 0, 8, 10].map((ti) => (
                  <button
                    key={ti}
                    className="sb-topic"
                    tabIndex={sbCollapsed ? -1 : 0}
                    onClick={() => {
                      p.t = ti;
                      p.subject = ti < 8 ? 0 : ti < 12 ? 1 : 2;
                      save();
                      start(0);
                    }}
                  >
                    <TopicGlyph topic={ti} />
                    <span>{topics[ti]}</span>
                  </button>
                ))}
              </div>
            </nav>

            <div className="sidebar-bottom">
              <div className="sb-expand-extras" aria-hidden={sbCollapsed}>
                {(quotaLoading || dashHolding) && !getByok() ? (
                  <div className="sb-quota" aria-hidden="true">
                    <span className="skel skel-sb-label" />
                    <span className="skel skel-sb-bar skel-d1" />
                  </div>
                ) : (
                  hosted &&
                  dailyLimit > 0 &&
                  (!userEmail || quotaScope === "account" || !!getByok()) && (
                    <div className="sb-quota">
                      <span>
                        {getByok()
                          ? "BYOK active"
                          : `${dailyRemaining} / ${dailyLimit} daily calls`}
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
                <button
                  className="sb-tour-row"
                  tabIndex={sbCollapsed ? -1 : 0}
                  onClick={() => {
                    tourMode = "active";
                    render();
                  }}
                >
                  <IconGuide />
                  <span>Guide</span>
                  {!p.tourDone && <em className="sb-new-tag">New</em>}
                </button>
                <div className="sb-tools">
                  <button
                    className="icon-btn"
                    title={p.mute ? "Unmute" : "Mute"}
                    aria-label="Mute"
                    tabIndex={sbCollapsed ? -1 : 0}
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
                    tabIndex={sbCollapsed ? -1 : 0}
                    onClick={() => go("Settings")}
                  >
                    <Settings />
                  </button>
                </div>
              </div>

              <div className="rail-collapsed-theme" aria-hidden={!sbCollapsed}>
                {themeBtn("Switch theme", true)}
              </div>

              <div className="sb-account-row">
                {authBooting || quotaLoading || dashHolding ? (
                  <span
                    className="rail-avatar-skel"
                    role="status"
                    aria-busy="true"
                    aria-label="Loading account"
                  >
                    <HalftoneWave
                      angle={0.95}
                      phase={4.2}
                      pitch={2.8}
                      speed={0.9}
                      reduceMotion={p.motion}
                    />
                  </span>
                ) : (
                  <button
                    className="sb-account-btn"
                    title={userEmail || "Guest account (sign in)"}
                    aria-label={userEmail || "Account"}
                    onClick={() => (userEmail ? go("Settings") : openAuth("signin"))}
                  >
                    <span className="sb-avatar-slot" aria-hidden="true">
                      <span className="rail-avatar btn-settle">{initial}</span>
                    </span>
                    <span className="sb-account-meta">
                      <strong>{userEmail ? userEmail.split("@")[0] : "Guest"}</strong>
                      <span>{userEmail ? "Account" : "Sign in"}</span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          </aside>

          <div className="app-sheet">
            <main id="main-content" tabIndex={-1} className={"app-main" + (isHome ? " is-home-main" : "")}>
              <fieldset disabled={!!busy}>{content()}</fieldset>
              <footer className="app-footer">
                <div className="footer-credit">
                  <span>Powered by</span>
                  <SarvamLogo />
                </div>
              </footer>
            </main>
          </div>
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
      {tourMode && !dashHolding && !inDemo && !isAuth && !land && (
        <Tutorial
          mode={tourMode}
          lang={p.lang}
          currentRoute={screenName}
          reduceMotion={!!p.motion}
          onStartTour={() => {
            tourMode = "active";
            render();
          }}
          onNavigate={(route) => go(route)}
          onFinish={(returnHome) => finishTour(returnHome)}
        />
      )}
    </ErrorBoundary>,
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
window.addEventListener("pointerdown", () => warmSfx(), { once: true, passive: true });
window.addEventListener(
  "click",
  (e) => {
    const btn = (e.target as HTMLElement | null)?.closest("button");
    if (!btn || (btn as HTMLButtonElement).disabled) return;
    if (
      !btn.classList.contains("learn-hint-btn") &&
      btn.matches(
        ".sb-link, .desk-mode-tab, .studio-mode-card, .studio-track-btn, .studio-topic-btn, .path-mini-node, .path-node, .atlas-stop-card, .atlas-jump-chip, .res-style-btn, .home-tab, .desk-ghost-btn, .pill-sec, .onboard-opt, .onboard-switch, .onboard-seg-btn, .notes-topic-card, .notes-page-btn, .notes-side-tab, .notes-diff-btn, .notes-saved-main, .notes-shelf-card, .notes-scope-btn, .notes-mode-btn",
      )
    ) {
      playSfx("tap", { muted: p.mute });
    }
  },
  true,
);

window.addEventListener("keydown", (e) => {
  warmSfx();
  if (e.key === "Escape" && showSignOut) {
    showSignOut = false;
    render();
    return;
  }
  const tag = (e.target as HTMLElement | null)?.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  const recording = rec?.state === "recording";
  if (
    screenName === "game" &&
    g &&
    !g.review &&
    !busy &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !typing
  ) {
    const k = e.key.toLowerCase();
    if (g.m !== 1 && g.m !== 2 && (k === "1" || k === "d")) {
      g.choice = 0;
      saveSession(true);
      playSfx("select", { muted: p.mute });
      render();
      return;
    }
    if (g.m !== 1 && g.m !== 2 && (k === "2" || k === "t")) {
      g.choice = 1;
      saveSession(true);
      playSfx("select", { muted: p.mute });
      render();
      return;
    }
    if (k === "h" && !recording && g.hint.length < 3 && !g.hintBusy && g.m !== 3) {
      e.preventDefault();
      hint();
      return;
    }
  }
  if (
    screenName === "game" &&
    g &&
    !g.review &&
    !busy &&
    !recording &&
    (e.metaKey || e.ctrlKey) &&
    e.key === "Enter"
  ) {
    const ready =
      g.conf >= 0 &&
      (g.m === 2 || g.choice >= 0) &&
      (g.m === 3 || g.m === 0 || !!g.input.trim());
    if (ready) {
      e.preventDefault();
      playSfx("submit", { muted: p.mute });
      submit();
      return;
    }
  }
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === "b" &&
    !typing &&
    screenName !== "Auth" &&
    screenName !== "landing" &&
    screenName !== "Welcome" &&
    !(g && g.kind === "Demo")
  ) {
    e.preventDefault();
    toggleSidebar();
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
}, 6000);

// Run /api/auth/me BEFORE /api/state so an expired 1h access cookie is
// refreshed via __Host-tark-rt before quota scope is read.
authCall("me")
  .catch(() => ({ ok: false, data: { configured: false } }))
  .then(async (a: any) => {
    authConfigured = !!a?.data?.configured;
    if (a?.data?.authenticated && a?.data?.user?.email) {
      userEmail = String(a.data.user.email).toLowerCase();
      setSessionHint(true);
    } else {
      userEmail = "";
      setSessionHint(false);
    }

    try {
      const saved = JSON.parse(
        localStorage.getItem(profileKey(userEmail)) || "{}",
      );
      if (saved && Object.keys(saved).length) {
        Object.assign(p, saved);
        if (saved.themeV !== THEME_VERSION) {
          p.light = true;
          p.themeV = THEME_VERSION;
          localStorage.setItem(profileKey(userEmail), JSON.stringify(p));
        }
      }
    } catch {}

    authBooting = false;
    g = loadSession(userEmail);
    if (!bootUserNavigated) {
      if (userEmail && (screenName === "landing" || screenName === "Home")) {
        screenName = "Home";
        if (!p.tourDone && !history().length) {
          tourMode = "invite";
        }
      } else if (!userEmail && screenName === "Home") {
        screenName = "landing";
      }
    }
    writeThemePref(!!p.light);
    clearTimeout(bootUnlock);

    const expectAccount = !!userEmail;
    try {
      const r = await api("state");
      hosted = !!r.hosted;
      configured = r.configured;
      if (!hosted) {
        Object.assign(p, r.data);
        if (r.data?.themeV !== THEME_VERSION) {
          p.light = true;
          p.themeV = THEME_VERSION;
        }
      }
      const nextScope = r.quotaScope === "account" ? "account" : "guest";
      if (expectAccount && nextScope !== "account") {
        dailyLimit = 0;
        dailyRemaining = 0;
        quotaScope = "guest";
        render();
        refreshQuota(true, 3);
        return;
      }
      dailyLimit = Number(r.dailyLimit) || 0;
      dailyRemaining = Number(r.dailyRemaining) || 0;
      quotaScope = nextScope;
      quotaLoading = false;
      render();
    } catch {
      if (expectAccount) {
        render();
        refreshQuota(true, 2);
        return;
      }
      quotaLoading = false;
      error = "Local server unreachable. Changes may not persist.";
      render();
    }
  });
