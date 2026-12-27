import { createHmac, createHash } from "node:crypto";
import { isIP } from "node:net";

const MAX_MEMORY_BUCKETS = 2000;
const memoryBuckets = new Map();

function getPepper() {
  return (
    process.env.TARK_RATE_LIMIT_SALT?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.SARVAM_API_KEY?.trim() ||
    "tark-local-dev-salt"
  );
}

export function hashBucket(namespace, rawId) {
  const digest = createHmac("sha256", getPepper())
    .update(namespace + ":" + String(rawId || "unknown"))
    .digest("hex")
    .slice(0, 32);
  return `tark:rl:${namespace}:${digest}`;
}

export function hashToken(raw) {
  return createHash("sha256").update(String(raw || "")).digest("hex");
}

function expandIpv6(addr) {
  // Handle IPv4-mapped suffix like ::ffff:203.0.113.10
  let v6 = addr.toLowerCase();
  const lastColon = v6.lastIndexOf(":");
  if (lastColon !== -1 && v6.slice(lastColon + 1).includes(".")) {
    const v4 = v6.slice(lastColon + 1);
    if (isIP(v4) !== 4) return null;
    const octets = v4.split(".").map(Number);
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    v6 = v6.slice(0, lastColon + 1) + hi + ":" + lo;
  }
  const halves = v6.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if (halves.length === 2) {
    const missing = 8 - left.length - right.length;
    if (missing < 0) return null;
    return [...left, ...Array(missing).fill("0"), ...right].map((h) =>
      h.padStart(4, "0"),
    );
  }
  if (left.length !== 8) return null;
  return left.map((h) => h.padStart(4, "0"));
}

export function normalizeIp(raw) {
  if (typeof raw !== "string") return "";
  const candidate = raw.trim().replace(/^\[|\]$/g, "").split("%")[0];
  const ver = isIP(candidate);
  if (ver === 4) return candidate;
  if (ver !== 6) return "";
  const parts = expandIpv6(candidate);
  if (!parts) return "";
  // Collapse IPv4-mapped IPv6 (::ffff:a.b.c.d) to canonical IPv4.
  if (
    parts.slice(0, 5).every((p) => p === "0000") &&
    parts[5] === "ffff"
  ) {
    const hi = parseInt(parts[6], 16);
    const lo = parseInt(parts[7], 16);
    return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  // Collapse IPv6 addresses to their /64 prefix to prevent trivial suffix rotation.
  return parts.slice(0, 4).join(":") + "::/64";
}

export function clientIp(req) {
  // Prefer edge-verified headers that clients cannot spoof on Vercel.
  const vercelFwd = req.headers.get("x-vercel-forwarded-for");
  if (vercelFwd) {
    const first = normalizeIp(vercelFwd.split(",")[0]);
    if (first) return first;
  }
  const cf = normalizeIp(req.headers.get("cf-connecting-ip") || "");
  if (cf) return cf;

  const realIp = normalizeIp(req.headers.get("x-real-ip") || "");
  if (realIp) return realIp;

  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd.split(",").map((s) => normalizeIp(s)).filter(Boolean);
    if (parts.length) return parts[0];
  }
  return "unknown";
}

export function getBackendKind() {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (redisUrl && redisToken) {
    try {
      if (new URL(redisUrl).protocol === "https:") return "redis";
    } catch {}
  }
  const supaUrl = process.env.SUPABASE_URL?.trim();
  const supaService = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (supaUrl && supaService) {
    try {
      if (new URL(supaUrl).protocol === "https:") return "supabase";
    } catch {}
  }
  return "memory";
}

export function isPersistentRequired() {
  return process.env.TARK_REQUIRE_PERSISTENT_LIMIT === "1";
}

export function istDayKey(now = Date.now()) {
  const istOffsetMs = 5.5 * 3600000;
  return new Date(now + istOffsetMs).toISOString().slice(0, 10);
}

export function nextIstMidnightMs(now = Date.now()) {
  const istOffsetMs = 5.5 * 3600000;
  const dayStartIst = Math.floor((now + istOffsetMs) / 86400000) * 86400000;
  return dayStartIst + 86400000 - istOffsetMs;
}

export function nextIstMidnightIso(now = Date.now()) {
  return new Date(nextIstMidnightMs(now)).toISOString();
}

function pruneMemory(now) {
  if (memoryBuckets.size < MAX_MEMORY_BUCKETS) return;
  for (const [k, v] of memoryBuckets) {
    if (v.expiresAt <= now) memoryBuckets.delete(k);
  }
  while (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
    const oldest = memoryBuckets.keys().next().value;
    if (oldest === undefined) break;
    memoryBuckets.delete(oldest);
  }
}

function memoryCheckAtomic(checks, now = Date.now()) {
  // Two-phase check-then-increment mirrors Redis Lua / Postgres transaction atomicity.
  let denied = null;
  const current = checks.map((c) => {
    const id = c.key + ":" + c.windowId;
    const existing = memoryBuckets.get(id);
    const count = !existing || existing.expiresAt <= now ? 0 : existing.count;
    if (!denied && count + c.cost > c.limit) {
      denied = c;
    }
    return { ...c, id, count };
  });

  if (denied) {
    return {
      ok: false,
      failedIndex: checks.indexOf(denied),
      counts: current.map((c) => c.count),
    };
  }

  for (const c of current) {
    if (!memoryBuckets.has(c.id)) pruneMemory(now);
    const nextCount = c.count + c.cost;
    memoryBuckets.set(c.id, {
      count: nextCount,
      expiresAt: now + c.ttlSec * 1000,
    });
  }
  return {
    ok: true,
    failedIndex: -1,
    counts: current.map((c) => c.count + c.cost),
  };
}

function memoryRead(keys, now = Date.now()) {
  return keys.map(({ key, windowId }) => {
    const existing = memoryBuckets.get(key + ":" + windowId);
    if (!existing || existing.expiresAt <= now) return 0;
    return existing.count;
  });
}

// Atomic check-all-then-increment-all Lua script for Upstash Redis REST.
// KEYS[i] = full bucket key, ARGV = [n, (limit, cost, ttlSec)...]
const REDIS_ATOMIC_SCRIPT = `
local n = tonumber(ARGV[1])
local counts = {}
for i = 1, n do
  local c = tonumber(redis.call('GET', KEYS[i]) or '0')
  counts[i] = c
  local limit = tonumber(ARGV[1 + (i - 1) * 3 + 1])
  local cost = tonumber(ARGV[1 + (i - 1) * 3 + 2])
  if c + cost > limit then
    local out = {0, i}
    for j = 1, n do
      if j <= i then out[j + 2] = counts[j] else out[j + 2] = tonumber(redis.call('GET', KEYS[j]) or '0') end
    end
    return out
  end
end
local out = {1, 0}
for i = 1, n do
  local cost = tonumber(ARGV[1 + (i - 1) * 3 + 2])
  local ttl = tonumber(ARGV[1 + (i - 1) * 3 + 3])
  local nextVal = redis.call('INCRBY', KEYS[i], cost)
  if nextVal == cost then
    redis.call('EXPIRE', KEYS[i], ttl)
  end
  out[i + 2] = nextVal
end
return out
`;

async function redisEval(checks) {
  const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
  const keys = checks.map((c) => `${c.key}:${c.windowId}`);
  const argv = [String(checks.length)];
  for (const c of checks) {
    argv.push(String(c.limit), String(c.cost), String(Math.max(1, Math.ceil(c.ttlSec))));
  }
  const r = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["EVAL", REDIS_ATOMIC_SCRIPT, String(keys.length), ...keys, ...argv]),
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error("redis_http_" + r.status);
  const data = await r.json();
  if (!Array.isArray(data?.result) || data.result.length < 2 + checks.length) {
    throw new Error("redis_bad_reply");
  }
  return {
    ok: Number(data.result[0]) === 1,
    failedIndex: Number(data.result[1]) - 1,
    counts: data.result.slice(2).map(Number),
  };
}

async function redisMget(items) {
  const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
  const keys = items.map((c) => `${c.key}:${c.windowId}`);
  const r = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["MGET", ...keys]),
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error("redis_http_" + r.status);
  const data = await r.json();
  if (!Array.isArray(data?.result)) throw new Error("redis_bad_reply");
  return data.result.map((v) => Math.max(0, Number(v) || 0));
}

function supabaseHeaders(serviceKey) {
  const headers = {
    apikey: serviceKey,
    "Content-Type": "application/json",
  };
  // Legacy JWT service_role keys need Authorization Bearer; new sb_secret_ keys use apikey only.
  if (!serviceKey.startsWith("sb_secret_")) {
    headers.Authorization = "Bearer " + serviceKey;
  }
  return headers;
}

async function supabaseConsume(checks) {
  const base = process.env.SUPABASE_URL.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY.trim();
  const r = await fetch(base + "/rest/v1/rpc/tark_consume_quotas", {
    method: "POST",
    headers: supabaseHeaders(serviceKey),
    body: JSON.stringify({
      p_items: checks.map((c) => ({
        bucket_key: c.key,
        window_id: c.windowId,
        lim: c.limit,
        cost: c.cost,
        ttl_sec: Math.max(1, Math.ceil(c.ttlSec)),
      })),
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error("supabase_http_" + r.status);
  const data = await r.json();
  if (!data || typeof data.ok !== "boolean" || !Array.isArray(data.counts)) {
    throw new Error("supabase_bad_reply");
  }
  return {
    ok: data.ok,
    failedIndex: Number(data.failed_index ?? -1),
    counts: data.counts.map((n) => Math.max(0, Number(n) || 0)),
  };
}

async function supabaseRead(items) {
  const base = process.env.SUPABASE_URL.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY.trim();
  const r = await fetch(base + "/rest/v1/rpc/tark_read_quotas", {
    method: "POST",
    headers: supabaseHeaders(serviceKey),
    body: JSON.stringify({
      p_items: items.map((c) => ({
        bucket_key: c.key,
        window_id: c.windowId,
      })),
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error("supabase_http_" + r.status);
  const data = await r.json();
  if (!Array.isArray(data)) throw new Error("supabase_bad_reply");
  return data.map((n) => Math.max(0, Number(n) || 0));
}

export async function consumeQuotas(checks) {
  const backend = getBackendKind();
  if (backend === "memory" && isPersistentRequired()) {
    const err = new Error("Persistent rate limit store not configured");
    err.status = 503;
    throw err;
  }
  try {
    if (backend === "redis") {
      const res = await redisEval(checks);
      return { ...res, backend };
    }
    if (backend === "supabase") {
      const res = await supabaseConsume(checks);
      return { ...res, backend };
    }
  } catch (e) {
    console.error("rate limit backend error", backend, e?.message || e);
    if (isPersistentRequired() || process.env.TARK_FAIL_CLOSED === "1") {
      const err = new Error("Rate limit service unavailable");
      err.status = 503;
      throw err;
    }
    // Fall back to bounded in-memory limiter if persistent store is temporarily unreachable
    // and strict fail-closed mode is disabled.
    const res = memoryCheckAtomic(checks);
    return { ...res, backend: "memory-fallback" };
  }
  const res = memoryCheckAtomic(checks);
  return { ...res, backend: "memory" };
}

export async function readQuotas(items) {
  const backend = getBackendKind();
  try {
    if (backend === "redis") return await redisMget(items);
    if (backend === "supabase") return await supabaseRead(items);
  } catch (e) {
    console.error("rate limit read error", backend, e?.message || e);
  }
  return memoryRead(items);
}

export function resetMemoryBucketsForTest() {
  memoryBuckets.clear();
}

export function getMemoryBucketCountForTest() {
  return memoryBuckets.size;
}
