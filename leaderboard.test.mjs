import assert from "node:assert/strict";
import { GET, POST, getSeasonInfo, sanitizeHandle, supabaseServiceHeaders } from "./api/leaderboard.mjs";

// sb_secret_ keys must omit Authorization Bearer; legacy JWT keys keep it.
assert.equal(supabaseServiceHeaders("sb_secret_test").Authorization, undefined);
assert.equal(supabaseServiceHeaders("sb_secret_test").apikey, "sb_secret_test");
assert.equal(supabaseServiceHeaders("eyJhbGciOi").Authorization, "Bearer eyJhbGciOi");

// Handle sanitization removes emails, special chars, and enforces length bounds.
assert.equal(sanitizeHandle("alice@example.com"), "alice");
assert.equal(sanitizeHandle("  Rudra_K!@# "), "Rudra_K");
assert.equal(sanitizeHandle("x"), "Builder");
assert.equal(sanitizeHandle("A".repeat(40)).length, 20);

// Season info anchors weekly reset to Monday 00:00 IST.
const mon = getSeasonInfo(Date.parse("2026-12-28T00:00:00+05:30"));
const sun = getSeasonInfo(Date.parse("2026-12-27T23:59:00+05:30"));
assert.notEqual(mon.seasonId, sun.seasonId);
assert.match(mon.seasonId, /^\d{4}-W\d{2}$/);
assert.ok(new Date(mon.nextResetIso).getTime() > Date.parse("2026-12-28T00:00:00+05:30"));

// GET returns honest configured:false payload when Supabase env is absent.
const savedUrl = process.env.SUPABASE_URL;
const savedKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
try {
  const res = await GET(new Request("https://tark.local/api/leaderboard?board=hunter"));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.configured, false);
  assert.equal(data.board, "hunter");
  assert.deepEqual(data.entries, []);

  // POST rejects missing X-Tark header.
  const bad = await POST(new Request("https://tark.local/api/leaderboard", { method: "POST" }));
  assert.equal(bad.status, 403);
} finally {
  if (savedUrl !== undefined) process.env.SUPABASE_URL = savedUrl;
  if (savedKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = savedKey;
}

console.log("Leaderboard API, handle sanitization, and season reset tests passed");
