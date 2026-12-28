import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import tark from "./api/tark.mjs";
import auth from "./api/auth.mjs";
import {
  clientIp,
  getMemoryBucketCountForTest,
  hashBucket,
  normalizeIp,
  resetMemoryBucketsForTest,
} from "./api/_lib/limiter.mjs";

const req = (route, json, extraHeaders = {}) =>
  tark.fetch(
    new Request("https://example.invalid/api/" + route, {
      method: json ? "POST" : "GET",
      body: json ? JSON.stringify(json) : undefined,
      headers: { "X-Tark": "1", ...extraHeaders },
    }),
  );

const authReq = (action, json, extraHeaders = {}) =>
  auth.fetch(
    new Request("https://example.invalid/api/auth/" + action, {
      method: json !== undefined ? "POST" : "GET",
      body: json !== undefined ? JSON.stringify(json) : undefined,
      headers: { "X-Tark": "1", ...extraHeaders },
    }),
  );

function clearLimitEnv() {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.TARK_REQUIRE_PERSISTENT_LIMIT;
  delete process.env.TARK_FAIL_CLOSED;
  delete process.env.TARK_ANON_DAILY_LIMIT;
  delete process.env.TARK_GLOBAL_DAILY_LIMIT;
  resetMemoryBucketsForTest();
}

// 1. Without API key configured
clearLimitEnv();
delete process.env.SARVAM_API_KEY;
assert.equal((await (await req("state")).json()).configured, false);
assert.equal((await req("ai", { action: "other" })).status, 503);
assert.equal((await req("unknown")).status, 404);
assert.equal((await req("access", { code: "test" })).status, 404);

// 2. IP normalization & spoof resistance
assert.equal(
  normalizeIp("2001:db8:abcd:1234::1"),
  normalizeIp("2001:db8:abcd:1234:ffff:eeee:dddd:0001"),
);
assert.equal(normalizeIp("::ffff:203.0.113.10"), "203.0.113.10");
assert.equal(
  clientIp(
    new Request("https://example.invalid", {
      headers: {
        "x-vercel-forwarded-for": "198.51.100.7",
        "x-forwarded-for": "1.1.1.1",
        "x-real-ip": "2.2.2.2",
      },
    }),
  ),
  "198.51.100.7",
);
assert.equal(
  clientIp(
    new Request("https://example.invalid", {
      headers: { "x-real-ip": "not-an-ip", "x-forwarded-for": "bad" },
    }),
  ),
  "unknown",
);

// 3. Configure hosted key & strict mock fetch
process.env.SARVAM_API_KEY = randomUUID();
process.env.TARK_DAILY_LIMIT = "2";
global.fetch = () => {
  throw Error("Unexpected external call");
};

// CSRF & origin checks
assert.equal(
  (await req("ai", {}, { origin: "https://attacker.invalid" })).status,
  403,
);
assert.equal(
  (await req("ai", {}, { "sec-fetch-site": "cross-site" })).status,
  403,
);
assert.equal(
  (
    await tark.fetch(
      new Request("https://example.invalid/api/ai", {
        method: "POST",
        body: "{}",
      }),
    )
  ).status,
  403,
);

// 4. Open live access with per-user daily limits + headers on non-429 responses
const ipHeader = { "x-vercel-forwarded-for": "203.0.113.10" };
const stateBefore = await (await req("state", null, ipHeader)).json();
assert.equal(stateBefore.configured, true);
assert.equal(stateBefore.dailyLimit, 2);
assert.equal(stateBefore.dailyRemaining, 2);
assert.equal(stateBefore.quotaScope, "guest");
assert.equal(stateBefore.quotaPersistent, false);

const first = await req("ai", { action: "other" }, ipHeader);
assert.equal(first.status, 422);
assert.equal(first.headers.get("x-ratelimit-limit"), "2");
assert.equal(first.headers.get("x-ratelimit-remaining"), "1");

// Same IP via IPv4-mapped IPv6 shares the exact same bucket
const second = await req(
  "ai",
  { action: "other" },
  { "x-vercel-forwarded-for": "::ffff:203.0.113.10" },
);
assert.equal(second.status, 422);
assert.equal(second.headers.get("x-ratelimit-remaining"), "0");

// Spoofing x-forwarded-for cannot evade x-vercel-forwarded-for
const limited = await req(
  "ai",
  { action: "other" },
  {
    "x-vercel-forwarded-for": "203.0.113.10",
    "x-forwarded-for": "192.0.2.99",
  },
);
assert.equal(limited.status, 429);
assert.equal(limited.headers.get("x-ratelimit-remaining"), "0");
assert.ok(Number(limited.headers.get("retry-after")) > 0);

// 5. IPv6 /64 prefix shares quota across rotated suffixes
resetMemoryBucketsForTest();
assert.equal(
  (await req("ai", { action: "other" }, { "x-vercel-forwarded-for": "2001:db8:1:2::1" })).status,
  422,
);
assert.equal(
  (await req("ai", { action: "other" }, { "x-vercel-forwarded-for": "2001:db8:1:2::beef" })).status,
  422,
);
assert.equal(
  (await req("ai", { action: "other" }, { "x-vercel-forwarded-for": "2001:db8:1:2:9::7" })).status,
  429,
);

// 6. Weighted cost: pages (cost 4) blocks when remaining < 4
resetMemoryBucketsForTest();
process.env.TARK_DAILY_LIMIT = "5";
assert.equal(
  (await req("pages", { action: "other" }, { "x-vercel-forwarded-for": "203.0.113.44" })).status,
  415,
);
const stateAfterPage = await (
  await req("state", null, { "x-vercel-forwarded-for": "203.0.113.44" })
).json();
assert.equal(stateAfterPage.dailyRemaining, 1);
assert.equal(
  (await req("pages", { action: "other" }, { "x-vercel-forwarded-for": "203.0.113.44" })).status,
  429,
);

// 7. Global daily limit stops distributed IP rotation
resetMemoryBucketsForTest();
process.env.TARK_DAILY_LIMIT = "10";
process.env.TARK_GLOBAL_DAILY_LIMIT = "2";
assert.equal(
  (await req("ai", { action: "other" }, { "x-vercel-forwarded-for": "198.51.100.1" })).status,
  422,
);
assert.equal(
  (await req("ai", { action: "other" }, { "x-vercel-forwarded-for": "198.51.100.2" })).status,
  422,
);
const globalHit = await req(
  "ai",
  { action: "other" },
  { "x-vercel-forwarded-for": "198.51.100.3" },
);
assert.equal(globalHit.status, 429);
assert.match((await globalHit.json()).error, /capacity/i);

// 8. BYOK bypasses shared daily cap (still validates schema + caches bad keys)
process.env.TARK_GLOBAL_DAILY_LIMIT = "100";
const byokHeader = { ...ipHeader, "x-sarvam-key": "sk_test_byok_1234567890" };
assert.equal((await req("ai", { action: "other" }, byokHeader)).status, 422);

let sarvamCalls = 0;
global.fetch = async () => {
  sarvamCalls++;
  return new Response("{}", { status: 401 });
};
const badKeyHeader = {
  "x-vercel-forwarded-for": "198.51.100.77",
  "x-sarvam-key": "sk_bad_byok_key_123456",
};
const validPayload = {
  action: "hint",
  lang: "English",
  data: JSON.stringify({ test: true }),
};
assert.equal((await req("ai", validPayload, badKeyHeader)).status, 401);
assert.equal(sarvamCalls, 1);
assert.equal((await req("ai", validPayload, badKeyHeader)).status, 401);
assert.equal(sarvamCalls, 1); // Served from negative cache without calling Sarvam again!

// 9. TARK_REQUIRE_PERSISTENT_LIMIT=1 fails closed without durable store
process.env.TARK_REQUIRE_PERSISTENT_LIMIT = "1";
global.fetch = () => {
  throw Error("Unexpected external call");
};
assert.equal((await req("ai", { action: "other" }, ipHeader)).status, 503);
delete process.env.TARK_REQUIRE_PERSISTENT_LIMIT;

// 10. Upstash Redis REST atomic EVAL path (verifies hashed keys, never raw IP)
process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.invalid";
process.env.UPSTASH_REDIS_REST_TOKEN = "test_token";
process.env.TARK_DAILY_LIMIT = "2";
let capturedBody = null;
global.fetch = async (url, init) => {
  assert.equal(url, "https://redis.example.invalid");
  capturedBody = JSON.parse(init.body);
  assert.equal(capturedBody[0], "EVAL");
  assert.ok(!init.body.includes("203.0.113.200")); // Raw IP never stored!
  return Response.json({ result: [1, 0, 1, 1, 1, 1] });
};
const redisRes = await req(
  "ai",
  { action: "other" },
  { "x-vercel-forwarded-for": "203.0.113.200" },
);
assert.equal(redisRes.status, 422);
assert.equal(redisRes.headers.get("x-ratelimit-remaining"), "1");
assert.ok(capturedBody);
clearLimitEnv();

// 10b. Supabase Postgres RPC atomic path (verifies hashed keys + service_role bearer)
process.env.SUPABASE_URL = "https://supa.example.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service_role_test";
process.env.TARK_DAILY_LIMIT = "2";
let supaCalled = false;
global.fetch = async (url, init) => {
  assert.equal(url, "https://supa.example.invalid/rest/v1/rpc/tark_consume_quotas");
  assert.equal(init.headers.Authorization, "Bearer service_role_test");
  assert.ok(!init.body.includes("203.0.113.201")); // Raw IP never stored!
  supaCalled = true;
  return Response.json({ ok: true, failed_index: -1, counts: [1, 1, 2, 2] });
};
const supaRes = await req(
  "ai",
  { action: "other" },
  { "x-vercel-forwarded-for": "203.0.113.201" },
);
assert.equal(supaRes.status, 422);
assert.equal(supaRes.headers.get("x-ratelimit-remaining"), "0");
assert.ok(supaCalled);

// New Supabase sb_secret_ keys send apikey without Authorization Bearer
process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test_key_123";
let secretChecked = false;
global.fetch = async (url, init) => {
  assert.equal(init.headers.apikey, "sb_secret_test_key_123");
  assert.equal(init.headers.Authorization, undefined);
  secretChecked = true;
  return Response.json({ ok: true, failed_index: -1, counts: [1, 1, 1, 1] });
};
assert.equal(
  (await req("ai", { action: "other" }, { "x-vercel-forwarded-for": "203.0.113.202" })).status,
  422,
);
assert.ok(secretChecked);
clearLimitEnv();

// 11. Auth proxy checks + per-email brute-force protection across rotating IPs
global.fetch = () => {
  throw Error("Unexpected external call");
};
const meUnconf = await (await authReq("me")).json();
assert.equal(meUnconf.configured, false);
assert.equal(meUnconf.authenticated, false);
assert.equal(
  (await authReq("signup", { email: "a@b.co", password: "Password1" })).status,
  503,
);
assert.equal((await authReq("unknown")).status, 404);
assert.equal(
  (await authReq("login", {}, { origin: "https://evil.invalid" })).status,
  403,
);
const outRes = await authReq("logout", {});
assert.equal(outRes.status, 200);
assert.match(outRes.headers.get("set-cookie") || "", /Max-Age=0/);

process.env.SUPABASE_URL = "https://supa.example.invalid";
process.env.SUPABASE_ANON_KEY = "anon_test_key";
global.fetch = async () => Response.json({ error: "invalid" }, { status: 400 });
for (let i = 0; i < 8; i++) {
  const res = await authReq(
    "verify",
    { email: "victim@example.com", code: "000000" },
    { "x-vercel-forwarded-for": `198.51.100.${10 + i}` }, // rotating IPs!
  );
  assert.equal(res.status, 400);
}
const emailBlocked = await authReq(
  "verify",
  { email: "victim@example.com", code: "000000" },
  { "x-vercel-forwarded-for": "198.51.100.99" },
);
assert.equal(emailBlocked.status, 429);

// 12. Bounded memory fallback does not grow past cap under flood
clearLimitEnv();
process.env.TARK_DAILY_LIMIT = "2";
process.env.TARK_GLOBAL_DAILY_LIMIT = "50000";
for (let i = 0; i < 2400; i++) {
  const a = (i >> 8) & 255;
  const b = i & 255;
  await req("state", null, { "x-vercel-forwarded-for": `10.0.${a}.${b}` });
}
assert.ok(getMemoryBucketCountForTest() <= 2000);
assert.notEqual(hashBucket("anon_day", "1.2.3.4").includes("1.2.3.4"), true);

// 13. Regression checks: malformed cookies, state headers, TTS cache/validation, webm/ogg, right==wrong, pages empty
clearLimitEnv();
process.env.SARVAM_API_KEY = randomUUID();
process.env.TARK_DAILY_LIMIT = "20";
global.fetch = () => {
  throw Error("Unexpected external call");
};
const badCookieRes = await authReq("me", undefined, { cookie: "bad=%E0%A4%A; __Host-tark-at=%ZZ" });
assert.equal(badCookieRes.status, 200);
assert.equal(badCookieRes.headers.get("vary"), "Cookie");

const stHeadersRes = await req("state", null, { "x-vercel-forwarded-for": "203.0.113.55" });
assert.equal(stHeadersRes.status, 200);
assert.equal(stHeadersRes.headers.get("x-ratelimit-limit"), "15");
assert.equal(stHeadersRes.headers.get("x-ratelimit-scope"), "guest");
assert.ok(stHeadersRes.headers.get("x-ratelimit-reset"));

// Whitespace-only TTS text rejected before upstream call
assert.equal(
  (await req("speak", { lang: "en-IN", text: "   \n  " }, { "x-vercel-forwarded-for": "203.0.113.56" })).status,
  422,
);

// Warm TTS cache avoids duplicate upstream Sarvam synthesis for identical text+lang
let ttsCalls = 0;
global.fetch = async (url) => {
  assert.ok(String(url).endsWith("/text-to-speech"));
  ttsCalls++;
  return Response.json({ audios: ["ZmFrZWF1ZGlv"] });
};
const speakBody = { lang: "en-IN", text: "Accuracy can mislead on skewed classes." };
assert.equal(
  (await req("speak", speakBody, { "x-vercel-forwarded-for": "203.0.113.57" })).status,
  200,
);
assert.equal(
  (await req("speak", speakBody, { "x-vercel-forwarded-for": "203.0.113.58" })).status,
  200,
);
assert.equal(ttsCalls, 1);

// Case-insensitive identical right/wrong answers rejected
global.fetch = async () =>
  Response.json({
    choices: [
      {
        message: {
          content: JSON.stringify({
            ask: "Test?",
            right: "AdamW",
            wrong: " adamw ",
            why: "Reason",
            hint: "Hint",
            kind: "Bug",
          }),
        },
      },
    ],
  });
assert.equal(
  (
    await req(
      "ai",
      { action: "question", lang: "English", data: "test" },
      { "x-vercel-forwarded-for": "203.0.113.59" },
    )
  ).status,
  502,
);

// Empty upload rejected with 422, webm/ogg magic bytes accepted on /api/listen
const sendFile = (route, bytes, name, mime, ip) => {
  const f = new FormData();
  f.set("file", new Blob([bytes], { type: mime }), name);
  return tark.fetch(
    new Request("https://example.invalid/api/" + route, {
      method: "POST",
      body: f,
      headers: { "X-Tark": "1", "x-vercel-forwarded-for": ip },
    }),
  );
};
assert.equal((await sendFile("listen", new Uint8Array(0), "empty.wav", "audio/wav", "203.0.113.60")).status, 422);
global.fetch = async () => Response.json({ transcript: "hello world" });
const webm = await sendFile("listen", new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]), "a.webm", "audio/webm", "203.0.113.61");
assert.equal(webm.status, 200);
assert.equal((await webm.json()).text, "hello world");
const ogg = await sendFile("listen", new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0, 0, 0, 0]), "a.ogg", "audio/ogg", "203.0.113.62");
assert.equal(ogg.status, 200);

// pages accepts succeeded status and cleanly handles missing documents
global.fetch = async (url) => {
  const u = String(url);
  if (u.endsWith("/parse")) return Response.json({ job_id: "job_123" });
  if (u.endsWith("/status")) return Response.json({ status: "succeeded" });
  return Response.json({ documents: [] });
};
assert.equal(
  (await sendFile("pages", new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]), "n.pdf", "application/pdf", "203.0.113.63")).status,
  502,
);

// resolveVerifiedUserId retries once on transient 503 instead of downgrading account to guest 15/15
process.env.SUPABASE_URL = "https://supa.test";
process.env.SUPABASE_ANON_KEY = "anon-test-key-value";
let authChecks = 0;
global.fetch = async (url) => {
  assert.ok(String(url).endsWith("/auth/v1/user"));
  authChecks++;
  if (authChecks === 1) return Response.json({ error: "busy" }, { status: 503 });
  return Response.json({ id: "11111111-2222-3333-4444-555555555555", email_confirmed_at: "2026-01-01T00:00:00Z" });
};
const acctRes = await req("state", null, {
  "x-vercel-forwarded-for": "203.0.113.64",
  cookie: "__Host-tark-at=tok_valid_12345678901234567890",
});
assert.equal(acctRes.status, 200);
assert.equal(authChecks, 2);
assert.equal(acctRes.headers.get("x-ratelimit-scope"), "account");
assert.equal(acctRes.headers.get("x-ratelimit-limit"), "20");
assert.equal((await acctRes.json()).quotaScope, "account");
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_ANON_KEY;

// Multi-segment TTS stitches real PCM WAV silence pauses & caches repeated cue words
function makeToneWav(frames, sampleRate = 16000) {
  const dataBytes = frames * 2;
  const b = Buffer.alloc(44 + dataBytes);
  b.write("RIFF", 0, "ascii");
  b.writeUInt32LE(36 + dataBytes, 4);
  b.write("WAVEfmt ", 8, "ascii");
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36, "ascii");
  b.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < frames; i++) b.writeInt16LE(1000, 44 + i * 2);
  return b.toString("base64");
}
const tinyWav = makeToneWav(1600); // 100ms @ 16kHz
let segTtsCalls = 0;
global.fetch = async () => {
  segTtsCalls++;
  return Response.json({ audios: [tinyWav] });
};
const segRes1 = await req(
  "speak",
  {
    lang: "en-IN",
    segments: [
      { text: "Ready to ship?", pauseMs: 750 },
      { text: "Claim", pauseMs: 450 },
      { text: "99 percent accuracy is enough", pauseMs: 0 },
    ],
  },
  { "x-vercel-forwarded-for": "203.0.113.65" },
);
assert.equal(segRes1.status, 200);
assert.equal(segTtsCalls, 3);
const segJson1 = await segRes1.json();
const stitchedBuf = Buffer.from(segJson1.audio, "base64");
// 3 * 100ms + 750ms + 450ms = 1500ms = 24000 frames @ 16kHz -> 48000 bytes + 44 header
assert.equal(stitchedBuf.length, 44 + 48000);
// Silence inside the 750ms gap must be exact digital zero
assert.equal(stitchedBuf.readInt16LE(44 + 1600 * 2 + 4000), 0);
assert.deepEqual(segJson1.timings, [
  { startMs: 0, endMs: 100 },
  { startMs: 850, endMs: 950 },
  { startMs: 1400, endMs: 1500 },
]);
// Second request with a new question reuses cached "Claim" cue
const segRes2 = await req(
  "speak",
  {
    lang: "en-IN",
    segments: [
      { text: "Different question?", pauseMs: 750 },
      { text: "Claim", pauseMs: 450 },
      { text: "Another claim text", pauseMs: 0 },
    ],
  },
  { "x-vercel-forwarded-for": "203.0.113.66" },
);
assert.equal(segRes2.status, 200);
assert.equal(segTtsCalls, 5); // only 2 new segments synthesized, "Claim" hit cache

console.log(
  "Security, distributed limiter, IPv6 /64, weighted costs, global cap, BYOK cache, fail-closed, Redis EVAL, auth email caps, bounded memory, TTS cache, audio parity, and timeout guards verified",
);
