import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import guru from "./api/guru.mjs";
const req = (route, json, cookie = "", extraHeaders = {}) =>
  guru.fetch(
    new Request("https://example.invalid/api/" + route, {
      method: json ? "POST" : "GET",
      body: json ? JSON.stringify(json) : undefined,
      headers: { "X-Guru": "1", cookie, ...extraHeaders },
    }),
  );
delete process.env.GURU_ACCESS_CODE;
assert.equal((await (await req("state")).json()).configured, false);
assert.equal((await req("unknown")).status, 404);
process.env.GURU_ACCESS_CODE = randomUUID();
process.env.SARVAM_API_KEY = randomUUID();
global.fetch = () => {
  throw Error("Unexpected external call");
};
assert.equal((await req("access", { code: "invalid" })).status, 403);
assert.equal(
  (
    await req(
      "access",
      { code: process.env.GURU_ACCESS_CODE },
      "",
      { origin: "https://attacker.invalid" },
    )
  ).status,
  403,
);
assert.equal(
  (
    await req(
      "access",
      { code: process.env.GURU_ACCESS_CODE },
      "",
      { "sec-fetch-site": "cross-site" },
    )
  ).status,
  403,
);
for (const op of ["speak", "ai", "listen", "pages"])
  assert.equal((await req(op, {})).status, 403);
const auth = await req("access", { code: process.env.GURU_ACCESS_CODE });
const cookie = auth.headers.get("set-cookie");
assert.match(cookie, /HttpOnly; Secure; SameSite=Strict/);
assert.equal(
  (await (await req("state", null, cookie)).json()).configured,
  true,
);
assert.equal((await req("ai", { action: "other" }, cookie)).status, 422);
assert.equal(
  (await req("speak", {}, cookie.replace(/\.[a-f0-9]+/, ".abcd"))).status,
  403,
);
process.env.GURU_ACCESS_CODE = randomUUID();
assert.equal((await req("ai", {}, cookie)).status, 403);
console.log("Access protection verified");
