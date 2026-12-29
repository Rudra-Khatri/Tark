import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Pencil, RefreshCw } from "lucide-react";

export type BoardId = "season" | "overall" | "streak" | "hunter" | "calib" | "teacher";

export interface LocalArenaStats {
  seasonId: string;
  seasonXp: number;
  totalXp: number;
  streak: number;
  attempts: number;
  hunterScore: number;
  hunterN: number;
  calibScore: number;
  calibN: number;
  teacherScore: number;
  teacherN: number;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  isMe: boolean;
  handle: string;
  score: number;
  seasonXp: number;
  totalXp: number;
  streak: number;
  attempts: number;
  hunterN: number;
  calibN: number;
  teacherN: number;
  badges: string[];
  gapToAbove?: number;
  aboveHandle?: string;
  aboveRank?: number;
}

export interface LeaderboardPayload {
  configured: boolean;
  board: BoardId;
  seasonId: string;
  nextResetIso: string;
  totalPlayers: number;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
  badgeLeaders: Record<string, string>;
}

interface Props {
  lang: number;
  userEmail: string;
  localStats: LocalArenaStats;
  savedHandle: string;
  onSaveHandle: (handle: string) => void;
  onStartDaily: () => void;
  onOpenAuth: () => void;
  onOpenPractice: (mode?: number) => void;
}

interface BadgeDef {
  id: string;
  img: string;
  tierCls: string;
  name: [string, string, string];
  rule: [string, string, string];
  progress: (
    s: LocalArenaStats,
    me: LeaderboardEntry | null,
    configured: boolean,
  ) => { pct: number; label: string; owned: boolean };
}

const BOARD_TABS: {
  id: BoardId;
  label: [string, string, string];
  minNote?: [string, string, string];
}[] = [
  { id: "season", label: ["This week", "इस हफ़्ते", "Is hafte"] },
  { id: "overall", label: ["All time", "कुल XP", "All time"] },
  { id: "streak", label: ["Streak", "लय", "Streak"] },
  {
    id: "hunter",
    label: ["Glitch Hunter", "गलती शिकारी", "Glitch Hunter"],
    minNote: ["Min 5 checks", "5+ प्रयास", "Min 5 checks"],
  },
  {
    id: "calib",
    label: ["Calibration", "भरोसा", "Calibration"],
    minNote: ["Min 5 rated", "5+ दावे", "Min 5 rated"],
  },
  {
    id: "teacher",
    label: ["Teacher", "शिक्षक", "Teacher"],
    minNote: ["Min 3 sessions", "3+ सत्र", "Min 3 sessions"],
  },
];

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: "sovereign",
    img: "/brand/badges/badge-sovereign.webp",
    tierCls: "is-gold",
    name: ["Apex Sovereign", "शीर्ष विजेता", "Apex Sovereign"],
    rule: ["#1 weekly XP", "#1 साप्ताहिक XP", "#1 weekly XP"],
    progress: (s, me, cfg) => {
      const owned =
        !!me?.badges?.includes("sovereign") ||
        (cfg && me?.rank === 1 && s.seasonXp > 0);
      return {
        pct: owned ? 100 : Math.min(95, (s.seasonXp / 1000) * 100),
        label: owned ? "Reigning #1" : `${s.seasonXp.toLocaleString()} XP`,
        owned,
      };
    },
  },
  {
    id: "hunter",
    img: "/brand/badges/badge-glitch-hunter.webp",
    tierCls: "is-copper",
    name: ["Glitch Hunter", "गलती शिकारी", "Glitch Hunter"],
    rule: ["#1 flaw detection", "#1 गलती पहचान", "#1 flaw detection"],
    progress: (s, me) => {
      const owned = !!me?.badges?.includes("hunter");
      const ready = s.hunterN >= 5;
      return {
        pct: owned
          ? 100
          : ready
            ? Math.min(95, s.hunterScore)
            : (s.hunterN / 5) * 100,
        label: owned
          ? "Board leader"
          : ready
            ? `${s.hunterScore.toFixed(0)}%`
            : `${s.hunterN}/5`,
        owned,
      };
    },
  },
  {
    id: "streak",
    img: "/brand/badges/badge-streak.webp",
    tierCls: "is-emerald",
    name: ["Iron Streak", "अटूट लय", "Iron Streak"],
    rule: ["7-day streak", "7 दिन की लय", "7-day streak"],
    progress: (s, me) => {
      const owned = s.streak >= 7 || !!me?.badges?.includes("streak");
      return {
        pct: Math.min(100, (s.streak / 7) * 100),
        label: `${s.streak}/7d`,
        owned,
      };
    },
  },
  {
    id: "oracle",
    img: "/brand/badges/badge-oracle.webp",
    tierCls: "is-chrome",
    name: ["Calibrated Mind", "सटीक परख", "Calibrated Mind"],
    rule: ["#1 calibration", "#1 भरोसा स्कोर", "#1 calibration"],
    progress: (s, me) => {
      const owned = !!me?.badges?.includes("oracle");
      const ready = s.calibN >= 5;
      return {
        pct: owned
          ? 100
          : ready
            ? Math.min(95, s.calibScore)
            : (s.calibN / 5) * 100,
        label: owned
          ? "Board leader"
          : ready
            ? `${s.calibScore.toFixed(0)}%`
            : `${s.calibN}/5`,
        owned,
      };
    },
  },
  {
    id: "architect",
    img: "/brand/badges/badge-architect.webp",
    tierCls: "is-teal",
    name: ["Master Teacher", "श्रेय शिक्षक", "Master Teacher"],
    rule: ["#1 Teach the AI", "#1 Teach the AI", "#1 Teach the AI"],
    progress: (s, me) => {
      const owned = !!me?.badges?.includes("architect");
      const ready = s.teacherN >= 3;
      return {
        pct: owned
          ? 100
          : ready
            ? Math.min(95, s.teacherScore)
            : (s.teacherN / 3) * 100,
        label: owned
          ? "Board leader"
          : ready
            ? `${s.teacherScore.toFixed(0)}%`
            : `${s.teacherN}/3`,
        owned,
      };
    },
  },
  {
    id: "centurion",
    img: "/brand/badges/badge-centurion.webp",
    tierCls: "is-gold",
    name: ["Centurion", "शतकवीर", "Centurion"],
    rule: ["100 checks", "100 अभ्यास", "100 checks"],
    progress: (s, me) => {
      const owned = s.attempts >= 100 || !!me?.badges?.includes("centurion");
      return {
        pct: Math.min(100, (s.attempts / 100) * 100),
        label: `${s.attempts}/100`,
        owned,
      };
    },
  },
];

const BADGE_MAP = new Map(BADGE_DEFS.map((b) => [b.id, b]));

function formatCountdown(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return "Resetting";
  const mins = Math.floor(diff / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

function formatScore(board: BoardId, val: number) {
  if (board === "streak") return `${val}d`;
  if (board === "season" || board === "overall") return `${val.toLocaleString()} XP`;
  return `${val.toFixed(1)}%`;
}

function formatDelta(board: BoardId, val: number) {
  if (board === "streak") return `${val}d`;
  if (board === "season" || board === "overall") return `${val.toLocaleString()} XP`;
  return `${val.toFixed(1)}%`;
}

export function LeaderboardView({
  lang,
  userEmail,
  localStats,
  savedHandle,
  onSaveHandle,
  onStartDaily,
  onOpenAuth,
  onOpenPractice,
}: Props) {
  const L = (en: string, hi: string, mix = en) => [en, hi, mix][lang];
  const [view, setView] = useState<"rankings" | "badges">("rankings");
  const [board, setBoard] = useState<BoardId>("season");
  const [data, setData] = useState<LeaderboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [err, setErr] = useState("");
  const [editingHandle, setEditingHandle] = useState(false);
  const [draftHandle, setDraftHandle] = useState(savedHandle);
  const [tick, setTick] = useState(0);

  const reqSeqRef = useRef(0);

  const fetchBoard = async (target: BoardId, preserveErr = false) => {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    if (!preserveErr) setErr("");
    try {
      const r = await fetch(`/api/leaderboard?board=${target}`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!r.ok) throw new Error("Unavailable");
      const json = (await r.json()) as LeaderboardPayload;
      if (seq === reqSeqRef.current) setData(json);
    } catch {
      if (seq === reqSeqRef.current) {
        setErr(L("Rankings unavailable.", "रैंकिंग लोड नहीं हुई।", "Rankings load nahi hui."));
      }
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const syncNow = async (nextHandle?: string) => {
    if (!userEmail) return;
    setSyncing(true);
    setErr("");
    let failed = false;
    try {
      const r = await fetch("/api/leaderboard", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-Tark": "1" },
        body: JSON.stringify({ handle: nextHandle ?? savedHandle, ...localStats }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) {
        failed = true;
        setErr(json?.error || L("Sync failed.", "सिंक विफल।", "Sync fail hua."));
      } else if (json?.handle) {
        onSaveHandle(json.handle);
        setDraftHandle(json.handle);
      }
      await fetchBoard(board, failed);
    } catch {
      setErr(L("Sync failed.", "सिंक विफल।", "Sync fail hua."));
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchBoard(board);
  }, [board, userEmail]);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, []);

  void tick;
  const activeTab = BOARD_TABS.find((t) => t.id === board)!;
  const entries = data?.entries || [];
  const podium = entries.slice(0, 3);
  const runners = entries.slice(3);
  const configured = !!data?.configured;
  const countdown = data?.nextResetIso ? formatCountdown(data.nextResetIso) : "";
  const earnedCount = BADGE_DEFS.filter(
    (b) => b.progress(localStats, data?.me ?? null, configured).owned,
  ).length;
  const currentHandle =
    data?.me?.handle || savedHandle || (userEmail ? userEmail.split("@")[0] : "");

  const chaseBadge = (badgeId: string) => {
    if (badgeId === "hunter") onOpenPractice(0);
    else if (badgeId === "oracle") onOpenPractice(3);
    else if (badgeId === "architect") onOpenPractice(2);
    else onStartDaily();
  };

  const chaseBoard = () => {
    if (board === "hunter") onOpenPractice(0);
    else if (board === "calib") onOpenPractice(3);
    else if (board === "teacher") onOpenPractice(2);
    else onStartDaily();
  };

  const eligibility = (() => {
    if (board === "season") {
      return {
        ok: localStats.seasonXp > 0,
        note: L("Finish one session to enter this week.", "इस हफ़्ते जुड़ने को एक सत्र पूरा करें।", "Is hafte enter karne ko ek session complete karo."),
        cta: L("Start Daily 5", "Daily 5 शुरू करें", "Start Daily 5"),
      };
    }
    if (board === "overall") {
      return {
        ok: localStats.totalXp > 0,
        note: L("Earn XP from one session to rank.", "रैंक पाने को एक सत्र पूरा करें।", "Rank paane ko ek session complete karo."),
        cta: L("Start Daily 5", "Daily 5 शुरू करें", "Start Daily 5"),
      };
    }
    if (board === "streak") {
      return {
        ok: localStats.streak > 0,
        note: L("Complete a check today to start your streak.", "लय शुरू करने को आज एक अभ्यास करें।", "Streak shuru karne ko aaj ek check karo."),
        cta: L("Start Daily 5", "Daily 5 शुरू करें", "Start Daily 5"),
      };
    }
    if (board === "hunter") {
      const left = Math.max(0, 5 - localStats.hunterN);
      return {
        ok: left === 0,
        note: `${localStats.hunterN}/5 ${L("checks · finish", "प्रयास ·", "checks ·")} ${left} ${L("more to enter.", "और पूरे करें।", "aur karo.")}`,
        cta: L("Practice Glitch", "Glitch अभ्यास", "Practice Glitch"),
      };
    }
    if (board === "calib") {
      const left = Math.max(0, 5 - localStats.calibN);
      return {
        ok: left === 0,
        note: `${localStats.calibN}/5 ${L("rated · finish", "दावे ·", "rated ·")} ${left} ${L("more to enter.", "और पूरे करें।", "aur karo.")}`,
        cta: L("Practice Calibration", "Calibration अभ्यास", "Practice Calibration"),
      };
    }
    const left = Math.max(0, 3 - localStats.teacherN);
    return {
      ok: left === 0,
      note: `${localStats.teacherN}/3 ${L("sessions · finish", "सत्र ·", "sessions ·")} ${left} ${L("more to enter.", "और पूरे करें।", "aur karo.")}`,
      cta: L("Practice Teach", "Teach अभ्यास", "Practice Teach"),
    };
  })();

  const activeCrest =
    board === "hunter"
      ? BADGE_MAP.get("hunter")!
      : board === "calib"
        ? BADGE_MAP.get("oracle")!
        : board === "teacher"
          ? BADGE_MAP.get("architect")!
          : board === "streak"
            ? BADGE_MAP.get("streak")!
            : BADGE_MAP.get("sovereign")!;

  const primaryCrestFor = (entry: LeaderboardEntry, rank: number) => {
    if (rank === 1) return activeCrest;
    return entry.badges[0] ? BADGE_MAP.get(entry.badges[0]) || null : null;
  };

  return (
    <div className="studio-wrap studio-reveal lb-wrap" key="lb-view">
      <header className="lb-head">
        <div>
          <h1 className="desk-title">
            {L("Leaderboards", "लीडरबोर्ड", "Leaderboards")}
          </h1>
          {(data?.seasonId || countdown) && (
            <p className="lb-sub">
              {data?.seasonId}
              {countdown && ` · ${L("Resets", "रीसेट", "Reset")} ${countdown}`}
            </p>
          )}
        </div>

        <div className="lb-controls">
          <div className="lb-seg" role="tablist" aria-label={L("View", "दृश्य", "View")}>
            <button
              type="button"
              role="tab"
              aria-selected={view === "rankings"}
              className={"lb-seg-btn" + (view === "rankings" ? " is-active" : "")}
              onClick={() => setView("rankings")}
            >
              {L("Rankings", "रैंकिंग", "Rankings")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "badges"}
              className={"lb-seg-btn" + (view === "badges" ? " is-active" : "")}
              onClick={() => setView("badges")}
            >
              {L("Badges", "बैज", "Badges")} <span>{earnedCount}</span>
            </button>
          </div>

          {userEmail ? (
            <div className="lb-user-tools">
              {editingHandle ? (
                <form
                  className="lb-handle-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (draftHandle.trim().length >= 2) {
                      setEditingHandle(false);
                      syncNow(draftHandle.trim());
                    }
                  }}
                >
                  <input
                    type="text"
                    maxLength={20}
                    aria-label={L("Handle", "नाम", "Handle")}
                    value={draftHandle}
                    onChange={(e) => setDraftHandle(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="lb-icon-btn is-pri"
                    aria-label={L("Save", "सेव", "Save")}
                    disabled={syncing}
                  >
                    <Check />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  className="lb-handle-pill"
                  onClick={() => {
                    setDraftHandle(currentHandle);
                    setEditingHandle(true);
                  }}
                >
                  <span>{currentHandle}</span>
                  <Pencil aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="lb-icon-btn"
                title={L("Sync score", "स्कोर सिंक", "Sync score")}
                aria-label={L("Sync score", "स्कोर सिंक", "Sync score")}
                disabled={syncing || loading}
                onClick={() => syncNow()}
              >
                <RefreshCw className={syncing ? "spin" : ""} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button type="button" className="pill-pri lb-signin-btn" onClick={onOpenAuth}>
              {L("Sign in", "साइन इन", "Sign in")}
            </button>
          )}
        </div>
      </header>

      {err && (
        <p className="lb-alert" role="alert">
          {err}
        </p>
      )}

      {view === "rankings" ? (
        <>
          <div className="lb-tabs" role="tablist" aria-label={L("Boards", "बोर्ड", "Boards")}>
            {BOARD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={board === tab.id}
                className={"lb-tab" + (board === tab.id ? " is-active" : "")}
                onClick={() => setBoard(tab.id)}
              >
                {tab.label[lang]}
              </button>
            ))}
          </div>

          {!loading && data && !configured && (
            <p className="lb-inline-note">
              {L(
                "Live rankings need supabase/003_leaderboard.sql in Supabase SQL Editor.",
                "लाइव रैंकिंग के लिए Supabase में supabase/003_leaderboard.sql चलाएँ।",
                "Live rankings ke liye Supabase mein supabase/003_leaderboard.sql run karo.",
              )}
            </p>
          )}

          {loading ? (
            <div className="lb-podium-skel" aria-busy="true">
              <span className="skel" />
              <span className="skel is-tall" />
              <span className="skel" />
            </div>
          ) : configured && entries.length === 0 ? (
            <div className="lb-empty">
              <img
                src={activeCrest.img}
                alt={activeCrest.name[0]}
                className="lb-empty-crest"
              />
              <h2>{L("Season open", "सीज़न खुला है", "Season open")}</h2>
              <p>
                {userEmail
                  ? eligibility.ok
                    ? L("Sync your score to claim #1.", "#1 पर आने को स्कोर सिंक करें।", "Score sync karke #1 pakdo.")
                    : eligibility.note
                  : activeTab.minNote
                    ? activeTab.minNote[lang]
                    : L("Claim #1 this week.", "इस हफ़्ते #1 बनें।", "Is hafte #1 bano.")}
              </p>
              <button
                type="button"
                className="pill-pri"
                disabled={syncing}
                onClick={() => {
                  if (!userEmail) onOpenAuth();
                  else if (eligibility.ok) syncNow();
                  else chaseBoard();
                }}
              >
                <span>
                  {!userEmail
                    ? L("Sign in", "साइन इन", "Sign in")
                    : eligibility.ok
                      ? L("Claim #1", "#1 बनें", "Claim #1")
                      : eligibility.cta}
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          ) : !configured ? (
            <div className="lb-empty">
              <img
                src={activeCrest.img}
                alt={activeCrest.name[0]}
                className="lb-empty-crest"
              />
              <h2>{formatScore(board, board === "season" ? localStats.seasonXp : board === "overall" ? localStats.totalXp : board === "streak" ? localStats.streak : board === "hunter" ? localStats.hunterScore : board === "calib" ? localStats.calibScore : localStats.teacherScore)}</h2>
              <p>{L("Your current score", "आपका वर्तमान स्कोर", "Tumhara current score")}</p>
              <div className="lb-empty-actions">
                <button type="button" className="pill-pri" onClick={onStartDaily}>
                  <span>Daily 5</span>
                  <ArrowRight aria-hidden="true" />
                </button>
                <button type="button" className="desk-ghost-btn" onClick={() => setView("badges")}>
                  {L("View badges", "बैज देखें", "Badges dekho")}
                </button>
              </div>
            </div>
          ) : (
            <>
              <section className="lb-podium" aria-label={L("Top 3", "शीर्ष 3", "Top 3")}>
                {[podium[1], podium[0], podium[2]].map((entry, slot) => {
                  const rank = slot === 0 ? 2 : slot === 1 ? 1 : 3;
                  if (!entry) {
                    return (
                      <div className={"lb-plinth is-vacant is-r" + rank} key={"open-" + rank}>
                        <span className="lb-rank-num">#{rank}</span>
                        <span className="lb-open-label">{L("Open", "खाली", "Open")}</span>
                      </div>
                    );
                  }
                  const crest = primaryCrestFor(entry, rank);
                  return (
                    <article
                      key={entry.id}
                      className={`lb-plinth is-r${rank}${entry.isMe ? " is-me" : ""}`}
                    >
                      <span className="lb-rank-num">#{rank}</span>
                      <div className="lb-plinth-crest-wrap">
                        {crest ? (
                          <img
                            src={crest.img}
                            alt={crest.name[0]}
                            className="lb-plinth-crest"
                            decoding="async"
                          />
                        ) : (
                          <span className="lb-plinth-initial" aria-hidden="true">
                            {entry.handle[0]?.toUpperCase() || "B"}
                          </span>
                        )}
                      </div>
                      <strong className="lb-plinth-handle">{entry.handle}</strong>
                      <div className="lb-plinth-score">{formatScore(board, entry.score)}</div>
                    </article>
                  );
                })}
              </section>

              {runners.length > 0 && (
                <div className="lb-table" role="table" aria-label={L("Rankings", "रैंकिंग", "Rankings")}>
                  <div className="lb-row is-head" role="row">
                    <span role="columnheader">#</span>
                    <span role="columnheader">{L("Player", "खिलाड़ी", "Player")}</span>
                    <span role="columnheader">{L("Badge", "बैज", "Badge")}</span>
                    <span role="columnheader" className="is-num">{L("Score", "स्कोर", "Score")}</span>
                  </div>
                  {runners.map((entry) => {
                    const topBadge = entry.badges[0] ? BADGE_MAP.get(entry.badges[0]) : null;
                    const gap = entry.isMe ? data?.me?.gapToAbove : 0;
                    return (
                      <div
                        key={entry.id}
                        role="row"
                        className={"lb-row" + (entry.isMe ? " is-me" : "")}
                      >
                        <span role="cell" className="lb-col-rank">{entry.rank}</span>
                        <span role="cell" className="lb-col-player">
                          <strong>{entry.handle}</strong>
                          {entry.isMe && gap && gap > 0 ? (
                            <span className="lb-chase-inline">
                              {formatDelta(board, gap)} {L("to", "से", "to")} #{data?.me?.aboveRank}
                            </span>
                          ) : null}
                        </span>
                        <span role="cell" className="lb-col-crest">
                          {topBadge && (
                            <img
                              src={topBadge.img}
                              title={topBadge.name[lang]}
                              alt={topBadge.name[0]}
                              className="lb-mini-crest"
                            />
                          )}
                        </span>
                        <span role="cell" className="lb-col-score is-num">
                          <b>{formatScore(board, entry.score)}</b>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {data?.me && data.me.rank > 0 && (data.me.rank <= 3 || data.me.rank > 25) && (
                <p className="lb-inline-note">
                  {data.me.rank === 1
                    ? L("You hold #1.", "आप #1 पर हैं।", "Tum #1 par ho.")
                    : L(
                        `${data.me.rank > 25 ? `You are #${data.me.rank}. ` : ""}${formatDelta(board, Number(data.me.gapToAbove || 0))} to pass #${data.me.aboveRank} ${data.me.aboveHandle}.`,
                        `${data.me.rank > 25 ? `आप #${data.me.rank} पर हैं। ` : ""}#${data.me.aboveRank} ${data.me.aboveHandle} से आगे बढ़ने को ${formatDelta(board, Number(data.me.gapToAbove || 0))}।`,
                        `${data.me.rank > 25 ? `Tum #${data.me.rank} par ho. ` : ""}#${data.me.aboveRank} ${data.me.aboveHandle} ko pass karne ke liye ${formatDelta(board, Number(data.me.gapToAbove || 0))}.`,
                      )}
                </p>
              )}
            </>
          )}
        </>
      ) : (
        <section className="lb-badge-grid" aria-label={L("Badges", "बैज", "Badges")}>
          {BADGE_DEFS.map((b) => {
            const prog = b.progress(localStats, data?.me ?? null, configured);
            const holder = data?.badgeLeaders?.[b.id];
            return (
              <button
                key={b.id}
                type="button"
                className={`lb-badge-card ${b.tierCls}${prog.owned ? " is-owned" : ""}`}
                onClick={() => chaseBadge(b.id)}
              >
                <div className="lb-badge-stage">
                  <img
                    src={b.img}
                    alt={b.name[0]}
                    className="lb-badge-art"
                    loading="lazy"
                    decoding="async"
                  />
                  {prog.owned && (
                    <span className="lb-owned-chip" aria-label="Earned">
                      <Check aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="lb-badge-body">
                  <h3>{b.name[lang]}</h3>
                  <p>
                    {b.rule[lang]}
                    {holder ? ` · ${holder}` : ""}
                  </p>
                  <div className="lb-badge-prog">
                    <div className="lb-badge-track">
                      <i style={{ width: Math.round(prog.pct) + "%" }} />
                    </div>
                    <span>{prog.label}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
