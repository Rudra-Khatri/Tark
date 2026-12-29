import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Flame, Pencil, RefreshCw, Trophy } from "lucide-react";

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
  tier: [string, string, string];
  tierCls: string;
  name: [string, string, string];
  rule: [string, string, string];
  progress: (s: LocalArenaStats, me: LeaderboardEntry | null, configured: boolean) => { pct: number; label: string; owned: boolean };
}

const BOARD_TABS: { id: BoardId; label: [string, string, string]; unit: string; minNote?: [string, string, string] }[] = [
  { id: "season", label: ["This week", "इस हफ़्ते", "Is hafte"], unit: "XP" },
  { id: "overall", label: ["All time", "कुल XP", "All time"], unit: "XP" },
  { id: "streak", label: ["Streak", "लगातार दिन", "Streak"], unit: "d" },
  { id: "hunter", label: ["Glitch Hunter", "गलती शिकारी", "Glitch Hunter"], unit: "%", minNote: ["Min 5 checks", "कम से कम 5 प्रयास", "Min 5 checks"] },
  { id: "calib", label: ["Calibration", "भरोसा सटीकता", "Calibration"], unit: "%", minNote: ["Min 5 rated", "कम से कम 5 दावे", "Min 5 rated"] },
  { id: "teacher", label: ["Teacher", "शिक्षक", "Teacher"], unit: "%", minNote: ["Min 3 lessons", "कम से कम 3 पाठ", "Min 3 lessons"] },
];

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: "sovereign",
    img: "/brand/badges/badge-sovereign.webp",
    tier: ["MYTHIC · #1 ONLY", "मिथिक · #1", "MYTHIC · #1"],
    tierCls: "is-gold",
    name: ["Apex Sovereign", "शीर्ष विजेता", "Apex Sovereign"],
    rule: ["Hold #1 on This week XP. Can be stolen anytime.", "इस हफ़्ते XP में #1 रहें।", "Is hafte XP mein #1 raho."],
    progress: (s, me, cfg) => {
      const owned = !!me?.badges?.includes("sovereign") || (cfg && me?.rank === 1 && s.seasonXp > 0);
      return { pct: owned ? 100 : Math.min(95, (s.seasonXp / 1000) * 100), label: owned ? "Reigning #1" : `${s.seasonXp} XP this week`, owned };
    },
  },
  {
    id: "hunter",
    img: "/brand/badges/badge-glitch-hunter.webp",
    tier: ["APEX · #1 BOARD", "शीर्ष · #1", "APEX · #1"],
    tierCls: "is-copper",
    name: ["Glitch Hunter", "गलती शिकारी", "Glitch Hunter"],
    rule: ["Lead the flaw-detection board (min 5 checks).", "गलती पहचान बोर्ड पर #1 (5+ प्रयास)।", "Glitch board par #1 (5+ checks)."],
    progress: (s, me) => {
      const owned = !!me?.badges?.includes("hunter");
      const ready = s.hunterN >= 5;
      return { pct: owned ? 100 : ready ? Math.min(95, s.hunterScore) : (s.hunterN / 5) * 100, label: owned ? "Board leader" : ready ? `${s.hunterScore.toFixed(0)}% score` : `${s.hunterN}/5 checks`, owned };
    },
  },
  {
    id: "streak",
    img: "/brand/badges/badge-streak.webp",
    tier: ["ELITE · 7D RUN", "एलिट · 7 दिन", "ELITE · 7D"],
    tierCls: "is-emerald",
    name: ["Iron Streak", "अटूट लय", "Iron Streak"],
    rule: ["Practice 7 consecutive days without missing.", "लगातार 7 दिन अभ्यास करें।", "7 din lagatar practice karo."],
    progress: (s, me) => {
      const owned = s.streak >= 7 || !!me?.badges?.includes("streak");
      return { pct: Math.min(100, (s.streak / 7) * 100), label: `${s.streak}/7 days`, owned };
    },
  },
  {
    id: "oracle",
    img: "/brand/badges/badge-oracle.webp",
    tier: ["APEX · #1 BOARD", "शीर्ष · #1", "APEX · #1"],
    tierCls: "is-chrome",
    name: ["Calibrated Mind", "सटीक परख", "Calibrated Mind"],
    rule: ["Lead Trust or Doubt calibration (min 5 rated).", "भरोसा सटीकता बोर्ड पर #1 (5+ दावे)।", "Calibration board par #1 (5+ rated)."],
    progress: (s, me) => {
      const owned = !!me?.badges?.includes("oracle");
      const ready = s.calibN >= 5;
      return { pct: owned ? 100 : ready ? Math.min(95, s.calibScore) : (s.calibN / 5) * 100, label: owned ? "Board leader" : ready ? `${s.calibScore.toFixed(0)}% precision` : `${s.calibN}/5 rated`, owned };
    },
  },
  {
    id: "architect",
    img: "/brand/badges/badge-architect.webp",
    tier: ["APEX · #1 BOARD", "शीर्ष · #1", "APEX · #1"],
    tierCls: "is-teal",
    name: ["Master Teacher", "श्रेय शिक्षक", "Master Teacher"],
    rule: ["Lead Teach the AI clarity board (min 3 sessions).", "Teach the AI बोर्ड पर #1 (3+ सत्र)।", "Teacher board par #1 (3+ sessions)."],
    progress: (s, me) => {
      const owned = !!me?.badges?.includes("architect");
      const ready = s.teacherN >= 3;
      return { pct: owned ? 100 : ready ? Math.min(95, s.teacherScore) : (s.teacherN / 3) * 100, label: owned ? "Board leader" : ready ? `${s.teacherScore.toFixed(0)}% mastery` : `${s.teacherN}/3 sessions`, owned };
    },
  },
  {
    id: "centurion",
    img: "/brand/badges/badge-centurion.webp",
    tier: ["PRESTIGE · 100+", "प्रतिष्ठा · 100+", "PRESTIGE · 100+"],
    tierCls: "is-gold",
    name: ["Centurion", "शतकवीर", "Centurion"],
    rule: ["Complete 100 graded ML reasoning checks.", "100 जाँचे गए अभ्यास पूरे करें।", "100 graded checks poore karo."],
    progress: (s, me) => {
      const owned = s.attempts >= 100 || !!me?.badges?.includes("centurion");
      return { pct: Math.min(100, (s.attempts / 100) * 100), label: `${s.attempts}/100 checks`, owned };
    },
  },
];

const BADGE_MAP = new Map(BADGE_DEFS.map((b) => [b.id, b]));

function formatCountdown(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return "Resetting…";
  const mins = Math.floor(diff / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  return `${h}h ${m}m`;
}

function formatScore(board: BoardId, val: number) {
  if (board === "streak") return `${val}d`;
  if (board === "season" || board === "overall") return `${val.toLocaleString()} XP`;
  return `${val.toFixed(1)}%`;
}

function localValue(board: BoardId, s: LocalArenaStats) {
  if (board === "season") return s.seasonXp;
  if (board === "overall") return s.totalXp;
  if (board === "streak") return s.streak;
  if (board === "hunter") return s.hunterN >= 5 ? s.hunterScore : -1;
  if (board === "calib") return s.calibN >= 5 ? s.calibScore : -1;
  return s.teacherN >= 3 ? s.teacherScore : -1;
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
  const [board, setBoard] = useState<BoardId>("season");
  const [data, setData] = useState<LeaderboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [err, setErr] = useState("");
  const [editingHandle, setEditingHandle] = useState(false);
  const [draftHandle, setDraftHandle] = useState(savedHandle);
  const [tick, setTick] = useState(0);

  const fetchBoard = async (target: BoardId) => {
    setLoading(true);
    setErr("");
    try {
      const r = await fetch(`/api/leaderboard?board=${target}`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!r.ok) throw new Error("Could not load rankings.");
      const json = (await r.json()) as LeaderboardPayload;
      setData(json);
    } catch {
      setErr(L("Rankings unavailable.", "रैंकिंग लोड नहीं हुई।", "Rankings load nahi hui."));
    } finally {
      setLoading(false);
    }
  };

  const syncNow = async (nextHandle?: string) => {
    if (!userEmail) return;
    setSyncing(true);
    setErr("");
    try {
      const r = await fetch("/api/leaderboard", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-Tark": "1",
        },
        body: JSON.stringify({
          handle: nextHandle ?? savedHandle,
          ...localStats,
        }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(json?.error || L("Sync failed.", "सिंक विफल।", "Sync fail hua."));
      } else if (json?.handle) {
        onSaveHandle(json.handle);
        setDraftHandle(json.handle);
      }
      await fetchBoard(board);
    } catch {
      setErr(L("Sync failed.", "सिंक विफल।", "Sync fail hua."));
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchBoard(board);
  }, [board]);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const activeTab = BOARD_TABS.find((t) => t.id === board)!;
  const entries = data?.entries || [];
  const podium = entries.slice(0, 3);
  const runners = entries.slice(3);
  const leaderScore = entries[0]?.score ?? 0;
  const configured = !!data?.configured;
  const myLocalScore = localValue(board, localStats);
  const countdown = data?.nextResetIso ? formatCountdown(data.nextResetIso) : "";
  void tick;

  const badgeLeaderBoard = (badgeId: string) => {
    if (badgeId === "hunter") onOpenPractice(0);
    else if (badgeId === "oracle") onOpenPractice(3);
    else if (badgeId === "architect") onOpenPractice(2);
    else onStartDaily();
  };

  return (
    <div className="studio-wrap studio-reveal lb-wrap" key="lb-view">
      <header className="lb-head">
        <div>
          <h1 className="desk-title">{L("Leaderboards", "लीडरबोर्ड", "Leaderboards")}</h1>
          <div className="lb-meta-row">
            {data?.seasonId && (
              <span className="lb-season-pill">
                <Trophy aria-hidden="true" />
                {data.seasonId}
              </span>
            )}
            {countdown && (
              <span className="lb-reset-timer">
                {L("Resets Mon 00:00 IST", "सोमवार 00:00 IST रीसेट", "Mon 00:00 IST reset")} · <b>{countdown}</b>
              </span>
            )}
            {configured && data && data.totalPlayers > 0 && (
              <span className="lb-player-count">
                {data.totalPlayers} {L("players", "खिलाड़ी", "players")}
              </span>
            )}
          </div>
        </div>

        <div className="lb-head-actions">
          {userEmail && (
            editingHandle ? (
              <form
                className="lb-handle-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = draftHandle.trim();
                  if (clean.length >= 2) {
                    setEditingHandle(false);
                    syncNow(clean);
                  }
                }}
              >
                <input
                  type="text"
                  maxLength={20}
                  aria-label={L("Arena handle", "नाम", "Arena handle")}
                  placeholder="Your handle"
                  value={draftHandle}
                  onChange={(e) => setDraftHandle(e.target.value)}
                />
                <button type="submit" className="lb-mini-btn is-pri" disabled={syncing}>
                  <Check />
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="lb-handle-chip"
                onClick={() => {
                  setDraftHandle(data?.me?.handle || savedHandle || userEmail.split("@")[0]);
                  setEditingHandle(true);
                }}
              >
                <span>{data?.me?.handle || savedHandle || userEmail.split("@")[0]}</span>
                <Pencil aria-hidden="true" />
              </button>
            )
          )}

          {userEmail ? (
            <button
              type="button"
              className="desk-ghost-btn lb-sync-btn"
              disabled={syncing || loading}
              onClick={() => syncNow()}
            >
              <RefreshCw className={syncing ? "spin" : ""} aria-hidden="true" />
              <span>{syncing ? L("Syncing…", "सिंक…", "Syncing…") : L("Sync score", "स्कोर सिंक करें", "Sync score")}</span>
            </button>
          ) : (
            <button type="button" className="pill-pri lb-join-btn" onClick={onOpenAuth}>
              <span>{L("Sign in to compete", "प्रतियोगिता में जुड़ें", "Sign in karo")}</span>
              <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <div className="lb-tabs" role="tablist" aria-label={L("Leaderboard categories", "लीडरबोर्ड श्रेणियाँ", "Leaderboard tabs")}>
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

      {err && (
        <p className="lb-alert" role="alert">
          {err}
        </p>
      )}

      {!loading && data && !configured && (
        <div className="lb-setup-note">
          <Trophy aria-hidden="true" />
          <div>
            <strong>{L("Global boards pending database setup", "ग्लोबल बोर्ड सेटअप बाकी", "Global board setup pending")}</strong>
            <p>
              {L(
                "Run supabase/003_leaderboard.sql in Supabase SQL Editor to turn on live rankings. Your real stats and badge progress are tracked below.",
                "लाइव रैंकिंग चालू करने के लिए Supabase SQL Editor में supabase/003_leaderboard.sql चलाएँ।",
                "Live rankings ke liye Supabase SQL Editor mein supabase/003_leaderboard.sql run karo.",
              )}
            </p>
          </div>
          <button type="button" className="pill-pri" onClick={onStartDaily}>
            <span>Daily 5</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}

      {activeTab.minNote && (
        <p className="lb-board-rule">{activeTab.minNote[lang]}</p>
      )}

      {loading ? (
        <div className="lb-loading" aria-busy="true">
          <div className="lb-podium-skel">
            <span className="skel" />
            <span className="skel is-tall" />
            <span className="skel" />
          </div>
        </div>
      ) : configured && entries.length === 0 ? (
        <div className="lb-empty">
          <img
            src="/brand/badges/badge-sovereign.webp"
            alt=""
            className="lb-empty-crest"
            aria-hidden="true"
          />
          <h2>{L("Season is wide open.", "सीज़न खुला है।", "Season open hai.")}</h2>
          <p>
            {L(
              "Finish a session and sync to claim #1 and take the Apex Sovereign crest.",
              "एक सत्र पूरा करके सिंक करें और #1 पर कब्ज़ा करें।",
              "Ek session complete karke sync karo aur #1 pakdo.",
            )}
          </p>
          <div className="lb-empty-actions">
            {userEmail ? (
              <button type="button" className="pill-pri" onClick={() => syncNow()}>
                <span>{L("Claim #1 slot", "#1 पर जुड़ें", "Sync & claim #1")}</span>
                <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="pill-pri" onClick={onOpenAuth}>
                <span>{L("Sign in to compete", "साइन इन करें", "Sign in karo")}</span>
                <ArrowRight aria-hidden="true" />
              </button>
            )}
            <button type="button" className="desk-ghost-btn" onClick={onStartDaily}>
              Daily 5
            </button>
          </div>
        </div>
      ) : configured && entries.length > 0 ? (
        <>
          <section className="lb-podium" aria-label={L("Top 3 leaders", "शीर्ष 3", "Top 3")}>
            {[podium[1], podium[0], podium[2]].map((entry, slot) => {
              const rank = slot === 0 ? 2 : slot === 1 ? 1 : 3;
              if (!entry) {
                return (
                  <div className={"lb-plinth is-vacant is-r" + rank} key={"open-" + rank}>
                    <span className="lb-rank-num">#{rank}</span>
                    <strong>{L("Open slot", "खाली स्थान", "Open slot")}</strong>
                    <button type="button" className="desk-ghost-btn" onClick={() => (userEmail ? syncNow() : onOpenAuth())}>
                      {L("Take it", "दावा करें", "Take it")}
                    </button>
                  </div>
                );
              }
              const gap = rank === 1 ? 0 : Math.max(0, leaderScore - entry.score);
              const primaryBadge =
                rank === 1
                  ? board === "hunter"
                    ? "hunter"
                    : board === "calib"
                      ? "oracle"
                      : board === "teacher"
                        ? "architect"
                        : board === "streak"
                          ? "streak"
                          : "sovereign"
                  : entry.badges[0];
              const crest = primaryBadge ? BADGE_MAP.get(primaryBadge) : null;
              return (
                <article
                  key={entry.id}
                  className={`lb-plinth is-r${rank}${entry.isMe ? " is-me" : ""}`}
                >
                  <div className="lb-plinth-top">
                    <span className="lb-rank-num">#{rank}</span>
                    {rank === 1 && (
                      <span className="lb-leader-chip">
                        {L("Leader", "शीर्ष", "Leader")}
                      </span>
                    )}
                    {entry.isMe && <span className="lb-you-chip">YOU</span>}
                  </div>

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
                  <span className="lb-plinth-gap">
                    {rank === 1
                      ? `${entry.attempts} checks · ${entry.streak}d`
                      : `−${board === "hunter" || board === "calib" || board === "teacher" ? gap.toFixed(1) + "%" : board === "streak" ? gap + "d" : gap.toLocaleString() + " XP"} behind #1`}
                  </span>

                  {entry.badges.length > 0 && (
                    <div className="lb-crest-strip" aria-label="Earned badges">
                      {entry.badges.slice(0, 4).map((bid) => {
                        const b = BADGE_MAP.get(bid);
                        if (!b) return null;
                        return (
                          <img
                            key={bid}
                            src={b.img}
                            title={b.name[lang]}
                            alt={b.name[0]}
                            className="lb-mini-crest"
                          />
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          {data?.me && data.me.rank > 0 && (
            <div className="lb-me-bar">
              <div className="lb-me-left">
                <span className="lb-me-rank">#{data.me.rank}</span>
                <div>
                  <strong>{data.me.handle}</strong>
                  <span>{formatScore(board, data.me.score)}</span>
                </div>
              </div>
              <div className="lb-me-chase">
                {data.me.rank === 1 ? (
                  <span className="lb-chase-lead">
                    <Flame aria-hidden="true" />
                    {L("Defend the crown.", "ताज बचाए रखें।", "Crown defend karo.")}
                  </span>
                ) : (
                  <span>
                    <b>
                      {board === "hunter" || board === "calib" || board === "teacher"
                        ? `${Number(data.me.gapToAbove || 0).toFixed(1)}%`
                        : board === "streak"
                          ? `${data.me.gapToAbove || 0}d`
                          : `${Number(data.me.gapToAbove || 0).toLocaleString()} XP`}
                    </b>{" "}
                    {L("to pass", "आगे निकलने के लिए:", "se aage:")} #{data.me.aboveRank} {data.me.aboveHandle}
                  </span>
                )}
              </div>
            </div>
          )}

          {runners.length > 0 && (
            <div className="lb-table" role="table" aria-label="Rankings">
              <div className="lb-row is-head" role="row">
                <span role="columnheader">#</span>
                <span role="columnheader">{L("Player", "खिलाड़ी", "Player")}</span>
                <span role="columnheader">{L("Crests", "बैज", "Crests")}</span>
                <span role="columnheader">{L("Streak", "लय", "Streak")}</span>
                <span role="columnheader" className="is-num">{L("Score", "स्कोर", "Score")}</span>
              </div>
              {runners.map((entry) => (
                <div
                  key={entry.id}
                  role="row"
                  className={"lb-row" + (entry.isMe ? " is-me" : "")}
                >
                  <span role="cell" className="lb-col-rank">{entry.rank}</span>
                  <span role="cell" className="lb-col-player">
                    <strong>{entry.handle}</strong>
                    {entry.isMe && <em className="lb-you-chip">YOU</em>}
                  </span>
                  <span role="cell" className="lb-col-crests">
                    {entry.badges.slice(0, 4).map((bid) => {
                      const b = BADGE_MAP.get(bid);
                      return b ? (
                        <img key={bid} src={b.img} title={b.name[lang]} alt={b.name[0]} className="lb-mini-crest" />
                      ) : null;
                    })}
                  </span>
                  <span role="cell" className="lb-col-streak">
                    {entry.streak > 0 ? `${entry.streak}d` : "—"}
                  </span>
                  <span role="cell" className="lb-col-score is-num">
                    <b>{formatScore(board, entry.score)}</b>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : null}

      <section className="lb-cabinet" aria-label={L("Apex badges", "शीर्ष बैज", "Apex badges")}>
        <div className="lb-cabinet-head">
          <div>
            <h2>{L("Apex badges", "शीर्ष बैज", "Apex badges")}</h2>
            <p>
              {L(
                "Earned through real rankings and volume. #1 board crests move when someone beats you.",
                "रैंकिंग और अभ्यास से कमाए गए बैज। #1 बैज नया विजेता ले सकता है।",
                "Real ranking se milte hain. #1 crests koi bhi jeet kar le sakta hai.",
              )}
            </p>
          </div>
          <div className="lb-local-stat">
            <span>{activeTab.label[lang]}</span>
            <b>
              {myLocalScore >= 0
                ? formatScore(board, myLocalScore)
                : L("Unranked", "अयोग्य", "Unranked")}
            </b>
          </div>
        </div>

        <div className="lb-badge-grid">
          {BADGE_DEFS.map((b) => {
            const prog = b.progress(localStats, data?.me ?? null, configured);
            const holder = data?.badgeLeaders?.[b.id];
            return (
              <article
                key={b.id}
                className={`lb-badge-card ${b.tierCls}${prog.owned ? " is-owned" : ""}`}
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
                    <span className="lb-owned-chip">
                      <Check aria-hidden="true" />
                      {L("Earned", "प्राप्त", "Earned")}
                    </span>
                  )}
                </div>

                <div className="lb-badge-body">
                  <span className="lb-badge-tier">{b.tier[lang]}</span>
                  <h3>{b.name[lang]}</h3>
                  <p>{b.rule[lang]}</p>

                  {holder && (
                    <span className="lb-badge-holder">
                      {L("Holder:", "विजेता:", "Holder:")} <b>{holder}</b>
                    </span>
                  )}

                  <div className="lb-badge-prog">
                    <div className="lb-badge-track">
                      <i style={{ width: Math.round(prog.pct) + "%" }} />
                    </div>
                    <span>{prog.label}</span>
                  </div>

                  {!prog.owned && (
                    <button
                      type="button"
                      className="lb-badge-cta"
                      onClick={() => badgeLeaderBoard(b.id)}
                    >
                      <span>{L("Chase badge", "बैज जीतें", "Chase badge")}</span>
                      <ArrowRight aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
