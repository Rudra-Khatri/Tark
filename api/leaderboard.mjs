import crypto from "node:crypto";
import { consumeQuotas, hashBucket } from "./_lib/limiter.mjs";

const ACCESS_COOKIE = "__Host-tark-at";
const BOARDS = new Set(["season", "overall", "streak", "hunter", "calib", "teacher"]);
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 86400 * 1000;
const WEEK_MS = 7 * DAY_MS;
const MIN_HUNTER_N = 5;
const MIN_CALIB_N = 5;
const MIN_TEACHER_N = 3;

const authUserCache = new Map();

function reply(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

function getCookie(req, name) {
  const header = req.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return "";
      }
    }
  }
  return "";
}

function hashId(raw) {
  const salt =
    process.env.TARK_RATE_LIMIT_SALT?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "tark-lb-local";
  return crypto
    .createHash("sha256")
    .update(`lb:${salt}:${raw}`)
    .digest("hex")
    .slice(0, 32);
}

export function getSeasonInfo(nowMs = Date.now()) {
  // Weekly seasons anchored to Monday 00:00 IST.
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const dow = ist.getUTCDay(); // 0=Sun..6=Sat
  const daysSinceMon = (dow + 6) % 7;
  const monStartIstMs = Date.UTC(
    ist.getUTCFullYear(),
    ist.getUTCMonth(),
    ist.getUTCDate() - daysSinceMon,
  );
  const nextResetMs = monStartIstMs + WEEK_MS - IST_OFFSET_MS;
  const thuIstMs = monStartIstMs + 3 * 86400000;
  const thuYear = new Date(thuIstMs).getUTCFullYear();
  const jan1IstMs = Date.UTC(thuYear, 0, 1);
  const weekNum = Math.floor((thuIstMs - jan1IstMs) / WEEK_MS) + 1;
  const seasonId = `${thuYear}-W${String(Math.max(1, weekNum)).padStart(2, "0")}`;
  return {
    seasonId,
    nextResetIso: new Date(nextResetMs).toISOString(),
  };
}

function getSupabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
  const anonKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!rawUrl || !serviceKey) return null;
  try {
    if (new URL(rawUrl).protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { url: rawUrl, anonKey, serviceKey };
}

async function resolveVerifiedUser(req, cfg) {
  const token = getCookie(req, ACCESS_COOKIE);
  if (!token || token.length < 20 || token.length > 4096 || !cfg?.anonKey) return null;
  const now = Date.now();
  const key = crypto.createHash("sha256").update(token).digest("hex").slice(0, 24);
  const cached = authUserCache.get(key);
  if (cached && cached.expiresAt > now) return cached.user;
  try {
    const r = await fetch(`${cfg.url}/auth/v1/user`, {
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return null;
    const data = await r.json();
    if (
      typeof data?.id !== "string" ||
      !/^[a-f0-9-]{8,64}$/i.test(data.id) ||
      !data?.email_confirmed_at
    ) {
      return null;
    }
    const emailLocal = String(data.email || "").split("@")[0] || "Builder";
    const user = { id: data.id.toLowerCase(), defaultHandle: sanitizeHandle(emailLocal) };
    if (authUserCache.size > 400) authUserCache.clear();
    authUserCache.set(key, { user, expiresAt: now + 60000 });
    return user;
  } catch {
    return null;
  }
}

export function sanitizeHandle(raw) {
  const clean = String(raw || "")
    .replace(/@.*/g, "")
    .replace(/[^A-Za-z0-9 _.-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
  return clean.length >= 2 ? clean : "Builder";
}

function clampNum(v, min, max, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampInt(v, min, max, fallback = 0) {
  return Math.round(clampNum(v, min, max, fallback));
}

function scoreForBoard(row, board, seasonId) {
  switch (board) {
    case "season":
      return row.season_id === seasonId ? row.season_xp : 0;
    case "overall":
      return row.total_xp;
    case "streak":
      return row.streak;
    case "hunter":
      return row.hunter_n >= MIN_HUNTER_N ? row.hunter_score : -1;
    case "calib":
      return row.calib_n >= MIN_CALIB_N ? row.calib_score : -1;
    case "teacher":
      return row.teacher_n >= MIN_TEACHER_N ? row.teacher_score : -1;
    default:
      return 0;
  }
}

function publicRow(row, board, rank, seasonId, meId, badgeMap) {
  const badges = badgeMap.get(row.user_id) || [];
  return {
    rank,
    id: row.user_id.slice(0, 12),
    isMe: !!meId && row.user_id === meId,
    handle: row.handle,
    score:
      board === "hunter" || board === "calib" || board === "teacher"
        ? Number(scoreForBoard(row, board, seasonId).toFixed(1))
        : scoreForBoard(row, board, seasonId),
    seasonXp: row.season_id === seasonId ? row.season_xp : 0,
    totalXp: row.total_xp,
    streak: row.streak,
    attempts: row.attempts,
    hunterN: row.hunter_n,
    calibN: row.calib_n,
    teacherN: row.teacher_n,
    badges,
  };
}

function computeBadges(rows, seasonId) {
  const map = new Map();
  const leaders = {};
  const add = (uid, badgeId) => {
    if (!uid) return;
    if (!map.has(uid)) map.set(uid, []);
    const list = map.get(uid);
    if (!list.includes(badgeId)) list.push(badgeId);
  };

  const seasonTop = [...rows]
    .filter((r) => r.season_id === seasonId && r.season_xp > 0)
    .sort((a, b) => b.season_xp - a.season_xp || b.total_xp - a.total_xp)[0];
  const overallTop = [...rows]
    .filter((r) => r.total_xp > 0)
    .sort((a, b) => b.total_xp - a.total_xp || b.attempts - a.attempts)[0];
  const sovereign = seasonTop || overallTop;
  if (sovereign) {
    add(sovereign.user_id, "sovereign");
    leaders.sovereign = sovereign.handle;
  }

  const hunterTop = [...rows]
    .filter((r) => r.hunter_n >= MIN_HUNTER_N)
    .sort((a, b) => b.hunter_score - a.hunter_score || b.hunter_n - a.hunter_n)[0];
  if (hunterTop) {
    add(hunterTop.user_id, "hunter");
    leaders.hunter = hunterTop.handle;
  }

  const streakTop = [...rows]
    .filter((r) => r.streak >= 3)
    .sort((a, b) => b.streak - a.streak || b.total_xp - a.total_xp)[0];
  if (streakTop) leaders.streak = streakTop.handle;
  for (const r of rows) {
    if (r.streak >= 7) add(r.user_id, "streak");
  }

  const oracleTop = [...rows]
    .filter((r) => r.calib_n >= MIN_CALIB_N)
    .sort((a, b) => b.calib_score - a.calib_score || b.calib_n - a.calib_n)[0];
  if (oracleTop) {
    add(oracleTop.user_id, "oracle");
    leaders.oracle = oracleTop.handle;
  }

  const teacherTop = [...rows]
    .filter((r) => r.teacher_n >= MIN_TEACHER_N)
    .sort((a, b) => b.teacher_score - a.teacher_score || b.teacher_n - a.teacher_n)[0];
  if (teacherTop) {
    add(teacherTop.user_id, "architect");
    leaders.architect = teacherTop.handle;
  }

  const centurionTop = [...rows]
    .filter((r) => r.attempts >= 100)
    .sort((a, b) => b.attempts - a.attempts)[0];
  if (centurionTop) leaders.centurion = centurionTop.handle;
  for (const r of rows) {
    if (r.attempts >= 100) add(r.user_id, "centurion");
  }

  return { map, leaders };
}

export function supabaseServiceHeaders(serviceKey, extra = {}) {
  const headers = {
    apikey: serviceKey,
    "Content-Type": "application/json",
    ...extra,
  };
  // Legacy JWT service_role keys need Authorization Bearer; new sb_secret_ keys use apikey only.
  if (!serviceKey.startsWith("sb_secret_")) {
    headers.Authorization = "Bearer " + serviceKey;
  }
  return headers;
}

async function sbFetch(cfg, path, init = {}) {
  return fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: supabaseServiceHeaders(cfg.serviceKey, init.headers || {}),
    signal: AbortSignal.timeout(7000),
  });
}

function isMissingTable(status, txt) {
  return status === 404 || txt.includes("42P01") || txt.includes("PGRST205");
}

export async function GET(req) {
  const url = new URL(req.url);
  const rawBoard = url.searchParams.get("board") || "season";
  const board = BOARDS.has(rawBoard) ? rawBoard : "season";
  const { seasonId, nextResetIso } = getSeasonInfo();
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return reply({
      configured: false,
      board,
      seasonId,
      nextResetIso,
      totalPlayers: 0,
      entries: [],
      me: null,
      badgeLeaders: {},
    });
  }

  try {
    const ip = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const burst = await consumeQuotas([
      {
        key: hashBucket("lb_get_ip", ip),
        windowId: String(Math.floor(Date.now() / 60000)),
        limit: 60,
        cost: 1,
        ttlSec: 70,
      },
    ]);
    if (!burst.ok) {
      return reply({ error: "Too many requests." }, 429);
    }
  } catch (e) {
    if (e?.status === 503) return reply({ error: "Service unavailable." }, 503);
  }

  const user = await resolveVerifiedUser(req, cfg);
  const meId = user ? hashId(user.id) : "";

  try {
    const r = await sbFetch(
      cfg,
      "tark_leaderboard?select=user_id,handle,season_id,season_xp,total_xp,streak,attempts,hunter_score,hunter_n,calib_score,calib_n,teacher_score,teacher_n&order=total_xp.desc&limit=250",
    );
    if (!r.ok) {
      const txt = await r.text();
      if (isMissingTable(r.status, txt)) {
        return reply({
          configured: false,
          board,
          seasonId,
          nextResetIso,
          totalPlayers: 0,
          entries: [],
          me: null,
          badgeLeaders: {},
        });
      }
      return reply({ error: "Leaderboard unavailable." }, 502);
    }
    const rows = await r.json();
    const list = Array.isArray(rows) ? rows : [];
    const { map: badgeMap, leaders: badgeLeaders } = computeBadges(list, seasonId);

    const eligible = list
      .map((row) => ({ row, val: scoreForBoard(row, board, seasonId) }))
      .filter((x) => {
        if (board === "season" || board === "overall" || board === "streak") {
          return x.val > 0;
        }
        return x.val >= 0;
      })
      .sort((a, b) => {
        if (b.val !== a.val) return b.val - a.val;
        if (b.row.attempts !== a.row.attempts) return b.row.attempts - a.row.attempts;
        return b.row.total_xp - a.row.total_xp;
      });

    const entries = eligible
      .slice(0, 25)
      .map((x, idx) => publicRow(x.row, board, idx + 1, seasonId, meId, badgeMap));

    let me = null;
    if (meId) {
      const idx = eligible.findIndex((x) => x.row.user_id === meId);
      if (idx >= 0) {
        const selfRow = publicRow(eligible[idx].row, board, idx + 1, seasonId, meId, badgeMap);
        const above = idx > 0 ? eligible[idx - 1] : null;
        me = {
          ...selfRow,
          gapToAbove: above
            ? Number(Math.max(0, above.val - eligible[idx].val).toFixed(1))
            : 0,
          aboveHandle: above ? above.row.handle : "",
          aboveRank: above ? idx : 0,
        };
      } else {
        const rawSelf = list.find((x) => x.user_id === meId);
        if (rawSelf) {
          me = {
            ...publicRow(rawSelf, board, 0, seasonId, meId, badgeMap),
            rank: 0,
            gapToAbove: 0,
            aboveHandle: "",
            aboveRank: 0,
          };
        }
      }
    }

    return reply({
      configured: true,
      board,
      seasonId,
      nextResetIso,
      totalPlayers: list.length,
      entries,
      me,
      badgeLeaders,
    });
  } catch {
    return reply({ error: "Leaderboard unavailable." }, 502);
  }
}

export async function POST(req) {
  try {
    const url = new URL(req.url);
    const fetchSite = req.headers.get("sec-fetch-site");
    const origin = req.headers.get("origin");
    if (
      req.headers.get("x-tark") !== "1" ||
      (fetchSite && fetchSite !== "same-origin") ||
      (origin && origin !== url.origin)
    ) {
      return reply({ error: "Forbidden." }, 403);
    }
    const cfg = getSupabaseConfig();
    if (!cfg) {
      return reply({ ok: false, configured: false }, 200);
    }
    const user = await resolveVerifiedUser(req, cfg);
    if (!user) {
      return reply({ error: "Sign in to join the leaderboard." }, 401);
    }

    const meId = hashId(user.id);
    const hourWin = String(Math.floor(Date.now() / (3600 * 1000)));
    const q = await consumeQuotas([
      {
        key: hashBucket("lb_sync", meId),
        windowId: hourWin,
        limit: 30,
        cost: 1,
        ttlSec: 3610,
      },
    ]);
    if (!q.ok) {
      return reply({ error: "Too many leaderboard updates." }, 429);
    }

    let body;
    try {
      const raw = await req.text();
      if (Buffer.byteLength(raw) > 4096) return reply({ error: "Payload too large." }, 413);
      body = JSON.parse(raw);
    } catch {
      return reply({ error: "Invalid request." }, 422);
    }

    const { seasonId } = getSeasonInfo();
    const existingRes = await sbFetch(
      cfg,
      `tark_leaderboard?user_id=eq.${encodeURIComponent(meId)}&select=*&limit=1`,
    );
    if (!existingRes.ok) {
      const txt = await existingRes.text();
      if (isMissingTable(existingRes.status, txt)) {
        return reply({ ok: false, configured: false }, 200);
      }
      return reply({ error: "Leaderboard unavailable." }, 502);
    }
    const existingRows = await existingRes.json();
    const existing = Array.isArray(existingRows) ? existingRows[0] : null;

    const handle =
      typeof body?.handle === "string" && body.handle.trim()
        ? sanitizeHandle(body.handle)
        : existing?.handle || user.defaultHandle;

    const totalXpIn = clampInt(body?.totalXp, 0, existing ? 1000000 : 50000, existing?.total_xp || 0);
    const seasonXpIn = clampInt(body?.seasonXp, 0, 250000, existing?.season_id === seasonId ? existing.season_xp : 0);
    const attemptsIn = clampInt(body?.attempts, 0, existing ? 20000 : 500, existing?.attempts || 0);
    const streakIn = clampInt(body?.streak, 0, existing ? 365 : 120, existing?.streak || 0);
    const hunterNIn = clampInt(body?.hunterN, 0, attemptsIn, 0);
    const calibNIn = clampInt(body?.calibN, 0, attemptsIn, 0);
    const teacherNIn = clampInt(body?.teacherN, 0, attemptsIn, 0);
    const hunterScoreIn = Number(clampNum(body?.hunterScore, 0, 100, 0).toFixed(2));
    const calibScoreIn = Number(clampNum(body?.calibScore, 0, 100, 0).toFixed(2));
    const teacherScoreIn = Number(clampNum(body?.teacherScore, 0, 100, 0).toFixed(2));

    // Guard against sudden single-request stat inflation and second-device wipes.
    const prevTotalXp = Number(existing?.total_xp || 0);
    const prevSeasonXp = existing?.season_id === seasonId ? Number(existing.season_xp || 0) : 0;
    const prevAttempts = Number(existing?.attempts || 0);
    const prevStreak = Number(existing?.streak || 0);
    if (existing) {
      const xpJump = totalXpIn - prevTotalXp;
      const attJump = attemptsIn - prevAttempts;
      const streakJump = streakIn - prevStreak;
      if (xpJump > 2500 || attJump > 50 || streakJump > 2) {
        return reply({ error: "Score jump exceeds sync limit." }, 422);
      }
    }
    const isSmallerDevice =
      !!existing && (attemptsIn < prevAttempts - 1 || totalXpIn < prevTotalXp - 140);
    const totalXp = isSmallerDevice ? prevTotalXp : totalXpIn;
    const seasonXp = Math.min(isSmallerDevice ? prevSeasonXp : seasonXpIn, totalXp);
    const attempts = isSmallerDevice ? prevAttempts : attemptsIn;
    const streak = isSmallerDevice ? prevStreak : streakIn;
    const hunterN = isSmallerDevice && hunterNIn < Number(existing?.hunter_n || 0) ? Number(existing.hunter_n || 0) : hunterNIn;
    const calibN = isSmallerDevice && calibNIn < Number(existing?.calib_n || 0) ? Number(existing.calib_n || 0) : calibNIn;
    const teacherN = isSmallerDevice && teacherNIn < Number(existing?.teacher_n || 0) ? Number(existing.teacher_n || 0) : teacherNIn;
    const hunterScore = isSmallerDevice && hunterNIn < Number(existing?.hunter_n || 0) ? Number(existing.hunter_score || 0) : hunterScoreIn;
    const calibScore = isSmallerDevice && calibNIn < Number(existing?.calib_n || 0) ? Number(existing.calib_score || 0) : calibScoreIn;
    const teacherScore = isSmallerDevice && teacherNIn < Number(existing?.teacher_n || 0) ? Number(existing.teacher_score || 0) : teacherScoreIn;

    const row = {
      user_id: meId,
      handle,
      season_id: seasonId,
      season_xp: seasonXp,
      total_xp: totalXp,
      streak,
      attempts,
      hunter_score: hunterScore,
      hunter_n: hunterN,
      calib_score: calibScore,
      calib_n: calibN,
      teacher_score: teacherScore,
      teacher_n: teacherN,
      updated_at: new Date().toISOString(),
    };

    const upsertRes = await sbFetch(cfg, "tark_leaderboard?on_conflict=user_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row),
    });
    if (!upsertRes.ok) {
      return reply({ error: "Could not save leaderboard score." }, 502);
    }
    return reply({ ok: true, configured: true, handle, seasonId });
  } catch (e) {
    if (e?.status === 503) {
      return reply({ error: "Leaderboard temporarily unavailable." }, 503);
    }
    return reply({ error: "Leaderboard unavailable." }, 502);
  }
}

export default { fetch: (req) => (req.method === "POST" ? POST(req) : GET(req)) };
