import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import tark from "./api/tark.mjs";

const req = (route, json, extraHeaders = {}) =>
  tark.fetch(
    new Request("https://example.invalid/api/" + route, {
      method: json ? "POST" : "GET",
      body: json ? JSON.stringify(json) : undefined,
      headers: { "X-Tark": "1", ...extraHeaders },
    }),
  );

// Without API key configured
delete process.env.SARVAM_API_KEY;
assert.equal((await (await req("state")).json()).configured, false);
assert.equal((await req("ai", { action: "other" })).status, 503);
assert.equal((await req("unknown")).status, 404);
assert.equal((await req("access", { code: "test" })).status, 404);

// With API key configured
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

// Open live access with per-user daily limits
const ipHeader = { "x-real-ip": "203.0.113.10" };
const stateBefore = await (await req("state", null, ipHeader)).json();
assert.equal(stateBefore.configured, true);
assert.equal(stateBefore.dailyLimit, 2);
assert.equal(stateBefore.dailyRemaining, 2);

assert.equal((await req("ai", { action: "other" }, ipHeader)).status, 422);
assert.equal((await req("ai", { action: "other" }, ipHeader)).status, 422);
const limited = await req("ai", { action: "other" }, ipHeader);
assert.equal(limited.status, 429);
assert.equal(limited.headers.get("x-ratelimit-remaining"), "0");

// BYOK key bypasses the shared daily limit (still validates request schema)
const byokHeader = { ...ipHeader, "x-sarvam-key": "sk_test_byok_1234567890" };
assert.equal((await req("ai", { action: "other" }, byokHeader)).status, 422);

console.log("Security, open access, daily limits, and BYOK verified");
