import { clientIp, consumeQuotas, hashBucket } from "./_lib/limiter.mjs";

const ACTIONS = new Set(["me", "signup", "verify", "resend", "login", "logout"]);
const ACCESS_COOKIE = "__Host-tark-at";
const REFRESH_COOKIE = "__Host-tark-rt";
const ACCESS_MAX_AGE = 3600;
const REFRESH_MAX_AGE = 7 * 86400;

async function allowAuthRate(namespace, id, limit, windowSec) {
  const win = String(Math.floor(Date.now() / (windowSec * 1000)));
  const res = await consumeQuotas([
    {
      key: hashBucket(namespace, id),
      windowId: win,
      limit,
      cost: 1,
      ttlSec: windowSec + 10,
    },
  ]);
  return res.ok;
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!k) continue;
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = "";
    }
  }
  return out;
}

function cookieHeader(name, value, maxAge) {
  return (
    name +
    "=" +
    encodeURIComponent(value) +
    "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
    maxAge
  );
}

function clearCookies() {
  return [cookieHeader(ACCESS_COOKIE, "", 0), cookieHeader(REFRESH_COOKIE, "", 0)];
}

function sessionCookies(accessToken, refreshToken, expiresIn) {
  const headers = [
    cookieHeader(
      ACCESS_COOKIE,
      accessToken,
      Math.max(60, Math.min(86400, Number(expiresIn) || ACCESS_MAX_AGE)),
    ),
  ];
  if (refreshToken) {
    headers.push(cookieHeader(REFRESH_COOKIE, refreshToken, REFRESH_MAX_AGE));
  }
  return headers;
}

function reply(data, status = 200, setCookies = [], extraHeaders = {}) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  });
  for (const c of setCookies) headers.append("Set-Cookie", c);
  return new Response(JSON.stringify(data), { status, headers });
}

async function readJson(req, maxBytes = 4096) {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw 413;
  const raw = await req.text();
  if (Buffer.byteLength(raw) > maxBytes) throw 413;
  return JSON.parse(raw);
}

function validEmail(raw) {
  if (typeof raw !== "string") return "";
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "";
  }
  return email;
}

function validPassword(raw) {
  if (typeof raw !== "string") return false;
  return raw.length >= 8 && raw.length <= 128 && /[a-zA-Z]/.test(raw) && /\d/.test(raw);
}

function getConfig() {
  const rawUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
  const anonKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";
  if (!rawUrl || !anonKey) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { base: rawUrl + "/auth/v1", anonKey };
}

function safeCode(res) {
  const raw = String(res?.data?.error_code || res?.data?.code || "");
  return /^[a-z0-9_]{1,40}$/i.test(raw) ? raw : "";
}

async function supa(cfg, path, { method = "POST", body, token } = {}) {
  const headers = {
    apikey: cfg.anonKey,
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch(cfg.base + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(6000),
  });
  let data = null;
  try {
    data = await r.json();
  } catch {}
  return { ok: r.ok, status: r.status, data };
}

function safeUser(u) {
  if (!u || typeof u !== "object" || !u.email) return null;
  return {
    id: String(u.id || ""),
    email: String(u.email),
    verified: !!u.email_confirmed_at,
  };
}

export default {
  async fetch(req) {
    try {
      const url = new URL(req.url);
      const action =
        url.searchParams.get("action") || url.pathname.split("/").pop();
      if (!ACTIONS.has(action)) return reply({ error: "Not found" }, 404);

      const cfg = getConfig();
      const cookies = parseCookies(req.headers.get("cookie") || "");

      if (action === "me" && req.method === "GET") {
        const vary = { Vary: "Cookie" };
        if (!cfg) {
          return reply({ configured: false, authenticated: false, user: null }, 200, [], vary);
        }
        const at = cookies[ACCESS_COOKIE] || "";
        const rt = cookies[REFRESH_COOKIE] || "";
        if (!at && !rt) {
          return reply({ configured: true, authenticated: false, user: null }, 200, [], vary);
        }
        if (!(await allowAuthRate("auth_me_ip", clientIp(req), 60, 60))) {
          return reply({ error: "Too many requests." }, 429, [], vary);
        }
        if (at) {
          const check = await supa(cfg, "/user", { method: "GET", token: at });
          if (check.ok && check.data?.email) {
            return reply(
              {
                configured: true,
                authenticated: true,
                user: safeUser(check.data),
              },
              200,
              [],
              vary,
            );
          }
        }
        let refreshStatus = 0;
        if (rt) {
          const refreshed = await supa(cfg, "/token?grant_type=refresh_token", {
            body: { refresh_token: rt },
          });
          refreshStatus = refreshed.status;
          if (refreshed.ok && refreshed.data?.access_token) {
            return reply(
              {
                configured: true,
                authenticated: true,
                user: safeUser(refreshed.data.user),
              },
              200,
              sessionCookies(
                refreshed.data.access_token,
                refreshed.data.refresh_token || rt,
                refreshed.data.expires_in,
              ),
              vary,
            );
          }
        }
        // Only wipe session cookies on definitive auth rejection; keep them on transient upstream failures.
        if (rt && refreshStatus && ![400, 401, 403].includes(refreshStatus)) {
          return reply({ error: "Auth service temporarily unavailable." }, 503, [], vary);
        }
        return reply(
          { configured: true, authenticated: false, user: null },
          200,
          clearCookies(),
          vary,
        );
      }

      const fetchSite = req.headers.get("sec-fetch-site");
      const origin = req.headers.get("origin");
      if (
        req.method !== "POST" ||
        req.headers.get("x-tark") !== "1" ||
        (fetchSite && fetchSite !== "same-origin") ||
        (origin && origin !== url.origin)
      ) {
        return reply({ error: "Forbidden" }, 403);
      }

      const ip = clientIp(req);
      if (action === "logout") {
        const at = cookies[ACCESS_COOKIE] || "";
        if (cfg && at) {
          await supa(cfg, "/logout", { token: at }).catch(() => {});
        }
        return reply({ ok: true }, 200, clearCookies());
      }

      if (!cfg) {
        return reply({ error: "Account auth is not configured yet." }, 503);
      }

      if (action === "resend") {
        if (!(await allowAuthRate("auth_resend_ip", ip, 5, 300))) {
          return reply({ error: "Too many code requests. Wait a minute." }, 429);
        }
        const body = await readJson(req);
        const email = validEmail(body?.email);
        if (!email) return reply({ error: "Enter a valid email address." }, 422);
        if (!(await allowAuthRate("auth_resend_email", email, 3, 600))) {
          return reply(
            { error: "Too many code requests for this email. Wait a few minutes." },
            429,
          );
        }
        const res = await supa(cfg, "/resend", {
          body: { type: "signup", email },
        });
        if (!res.ok) {
          const code = res.status === 429 ? 429 : 400;
          return reply(
            {
              error:
                res.status === 429
                  ? "Please wait before requesting another code."
                  : "Could not resend code. Check the email and try again.",
            },
            code,
          );
        }
        return reply({ ok: true });
      }

      if (!(await allowAuthRate("auth_ip", ip, 20, 300))) {
        return reply({ error: "Too many attempts. Try again shortly." }, 429);
      }

      const body = await readJson(req);
      const email = validEmail(body?.email);
      if (!email) return reply({ error: "Enter a valid email address." }, 422);

      if (action === "signup") {
        if (!(await allowAuthRate("auth_signup_ip", ip, 5, 3600))) {
          return reply(
            { error: "Too many account signups from this network. Try later." },
            429,
          );
        }
        if (!(await allowAuthRate("auth_signup_email", email, 3, 3600))) {
          return reply(
            { error: "Too many signup attempts for this email. Try later." },
            429,
          );
        }
        if (!validPassword(body?.password)) {
          return reply(
            { error: "Use at least 8 characters with a letter and a number." },
            422,
          );
        }
        const res = await supa(cfg, "/signup", {
          body: { email, password: body.password },
        });
        if (!res.ok) {
          const msg = String(
            res.data?.msg ||
              res.data?.error_description ||
              res.data?.message ||
              "",
          );
          const code = safeCode(res);
          console.error("auth signup failed", res.status, code);
          if (/already registered|already exists/i.test(msg)) {
            return reply(
              { error: "An account with this email already exists. Sign in instead." },
              409,
            );
          }
          if (res.status === 429 || /rate_limit|too many/i.test(msg + code)) {
            return reply({ error: "Too many signups right now. Wait a moment." }, 429);
          }
          if (/sending confirmation|smtp|email.*send/i.test(msg + code)) {
            return reply(
              {
                error:
                  "Verification email failed to send. Check Custom SMTP settings in Supabase.",
              },
              502,
            );
          }
          if (/invalid api key|unauthorized|invalid.*key/i.test(msg) || res.status === 401) {
            return reply(
              {
                error: "Supabase API key mismatch. Check Vercel env vars.",
              },
              502,
            );
          }
          if (/signup_disabled|signups not allowed|disabled/i.test(msg + code)) {
            return reply(
              { error: "Email signups are disabled in Supabase." },
              403,
            );
          }
          if (/weak_password|password/i.test(msg + code)) {
            return reply({ error: "Please choose a stronger password." }, 422);
          }
          return reply(
            {
              error: code
                ? `Could not create account (${code}).`
                : "Could not create account. Check your details.",
            },
            400,
          );
        }
        if (res.data?.access_token) {
          return reply(
            {
              ok: true,
              needsVerification: false,
              user: safeUser(res.data.user),
            },
            200,
            sessionCookies(
              res.data.access_token,
              res.data.refresh_token,
              res.data.expires_in,
            ),
          );
        }
        return reply({ ok: true, needsVerification: true, email });
      }

      if (action === "verify") {
        if (!(await allowAuthRate("auth_verify_email", email, 8, 900))) {
          return reply(
            { error: "Too many verification attempts. Wait 15 minutes or resend a code." },
            429,
          );
        }
        const token = typeof body?.code === "string" ? body.code.trim() : "";
        if (!/^\d{6}$/.test(token)) {
          return reply({ error: "Enter the 6-digit verification code." }, 422);
        }
        const res = await supa(cfg, "/verify", {
          body: { type: "signup", email, token },
        });
        if (!res.ok || !res.data?.access_token) {
          return reply(
            { error: "Invalid or expired code. Check your email or resend." },
            res.status === 429 ? 429 : 400,
          );
        }
        return reply(
          { ok: true, user: safeUser(res.data.user) },
          200,
          sessionCookies(
            res.data.access_token,
            res.data.refresh_token,
            res.data.expires_in,
          ),
        );
      }

      if (action === "login") {
        if (!(await allowAuthRate("auth_login_email", email, 10, 900))) {
          return reply(
            { error: "Too many sign-in attempts for this email. Wait a few minutes." },
            429,
          );
        }
        const password = typeof body?.password === "string" ? body.password : "";
        if (!password || password.length > 128) {
          return reply({ error: "Enter your password." }, 422);
        }
        const res = await supa(cfg, "/token?grant_type=password", {
          body: { email, password },
        });
        if (!res.ok || !res.data?.access_token) {
          const msg = String(res.data?.error_description || res.data?.msg || "");
          if (/not confirmed/i.test(msg)) {
            return reply(
              {
                error: "Verify your email with the 6-digit code first.",
                code: "unverified",
              },
              403,
            );
          }
          if (res.status === 429) {
            return reply({ error: "Too many login attempts. Wait a moment." }, 429);
          }
          return reply({ error: "Incorrect email or password." }, 401);
        }
        return reply(
          { ok: true, user: safeUser(res.data.user) },
          200,
          sessionCookies(
            res.data.access_token,
            res.data.refresh_token,
            res.data.expires_in,
          ),
        );
      }

      return reply({ error: "Not found" }, 404);
    } catch (e) {
      if (e?.status === 503) return reply({ error: "Auth service unavailable." }, 503);
      if (e === 413) return reply({ error: "Payload too large." }, 413);
      if (e instanceof SyntaxError) return reply({ error: "Invalid request." }, 422);
      return reply({ error: "Auth service unavailable." }, 502);
    }
  },
};
