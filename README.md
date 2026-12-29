<p align="center">
  <a href="https://tark-weld-rho.vercel.app/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/readme/banner-dark.webp" />
      <source media="(prefers-color-scheme: light)" srcset="assets/readme/banner-light.webp" />
      <img src="assets/readme/banner-light.webp" alt="Tark — Spot flaws. Explain why. 100+ ML challenges, 4 modes, powered by Sarvam AI." width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://tark-weld-rho.vercel.app/">
    <img src="assets/badges/badge-live.svg" alt="Live App — tark-weld-rho.vercel.app" height="34" />
  </a>
  <img src="assets/badges/badge-sarvam.svg" alt="Sarvam AI — 4 Models Integrated" height="34" />
  <img src="assets/badges/badge-challenges.svg" alt="304 ML Challenges across 16 topics" height="34" />
  <img src="assets/badges/badge-pipelines.svg" alt="12 Broken Pipelines" height="34" />
  <img src="assets/badges/badge-languages.svg" alt="English, Hindi, and Hinglish" height="34" />
  <img src="assets/badges/badge-modes.svg" alt="4 Practice Modes" height="34" />
</p>

An interactive machine learning reasoning app covering core foundations through modern LLMs, fine-tuning, reasoning, and production AI. Spot flawed AI claims, debug broken pipelines, explain why in English, Hindi, or Hinglish, and track your confidence calibration.

**Live site:** https://tark-weld-rho.vercel.app/

## Sarvam AI integration

Tark integrates **4 Sarvam AI products** through both the hosted Vercel backend ([`api/tark.mjs`](api/tark.mjs)) and the local FastAPI server ([`server.py`](server.py)), using identical prompt schemas ([`api/_lib/prompts.json`](api/_lib/prompts.json) ↔ `server.py`).

| Product | Model / Endpoint | App route | Quota cost | How Tark uses it |
| --- | --- | --- | --- | --- |
| **Sarvam-105B** | `sarvam-105b` (`POST v2/chat/completions`, strict `json_schema`) | `POST /api/ai` | `1` | Structured grading, progressive hints, Socratic follow-ups, alternate explanations, translation, topic extraction, and question generation |
| **Saaras v4** | `saaras:v4` (`POST speech-to-text`, `mode: codemix`) | `POST /api/listen` | `2` | Hands-free voice answers in English, Hindi, and Hinglish code-mixing (`WAV`, `WebM`, `Ogg`, up to 4 MB) |
| **Bulbul v4 Flash** | `bulbul:v4-flash` (`POST text-to-speech`, `enable_preprocessing: true`) | `POST /api/speak` | `1` | Spoken prompts, `"Claim under review"` cues, and graded feedback in `en-IN` (`simran_en_customer`) and `hi-IN` (`ishita_hi_devotional`) |
| **Document AI** | `doc-ai/v1/job/parse` (`/status` + `/results` polling; `SarvamAI.doc_ai` SDK locally) | `POST /api/pages` | `4` | Async parsing of `PDF`, `PNG`, and `JPG` notes, slides, and papers into page text blocks (up to 20 pages, 6,000 chars/page) |

### How each tool is utilized

- **Sarvam-105B (`POST /api/ai`)** — called with `reasoning_effort: "none"`, `temperature: 0.15`, `max_tokens: 650`, and strict JSON Schema validation for **7 structured actions**:
  - `grade`: Scores the learner's reasoning against the verified reference (`reason`, `answer`, `clear`, `certain`, plus concise mentor feedback) in English, हिन्दी, or Hinglish. Paired with deterministic non-answer guards on both client and server so blank or filler responses (e.g. `"idk"`, `"guess"`) cannot receive unearned credit.
  - `question`: Generates fresh ML challenges from parsed study notes or rephrased variations while preserving verified `right`/`wrong` strings.
  - `hint`: Returns 3-level progressive clues (under 16 words each) that guide thinking without revealing the answer.
  - `follow`: Generates one focused Socratic follow-up question in **Teach the AI** probing edge cases, intuition, or production trade-offs.
  - `explain`: Rewrites the verified answer in a single requested style (`Simpler`, `Mnemonic`, `Example`, `Diagram`, `Steps`, or `Hindi`) under 40 words strictly matched to the requested language.
  - `translate`: Translates all six question fields (`ask`, `right`, `wrong`, `why`, `hint`, `kind`) into Devanagari Hindi or Latin-script Hinglish while keeping math and ML terms (`AdamW`, `LoRA`, `RoPE`, `KV cache`, `PR-AUC`, `DPO`, `GRPO`, `FlashAttention`) intact.
  - `topics`: Extracts up to 5 study topics (pipe-separated) from uploaded document excerpts.
- **Saaras v4 (`POST /api/listen`)** — validates audio magic bytes (`WAV`/`WebM`/`Ogg`), transcribes spoken explanations with `mode: "codemix"` so English ML terminology inside Hindi/Hinglish speech transcribes naturally, and populates the reasoning box for grading.
- **Bulbul v4 Flash (`POST /api/speak`)** — synthesizes single clips or multi-segment sequences (up to 8 segments, 1,200 chars total) with **server-side PCM WAV stitching** and configurable silent pauses (up to 1,500 ms) between the question, `"Claim under review"`, and the claim text. Returns per-segment `timings` (`startMs`, `endMs`) so Tark aligns smooth word-by-word highlighting directly to playback, backed by a bounded 48-entry cache for shared-key requests (15-min TTL on Vercel, `lru_cache(48)` locally).
- **Document AI (`POST /api/pages`)** — validates file magic bytes (`PDF`/`PNG`/`JPG`, up to 4 MB), creates an async `output_format: "json"` parse job, polls until completion, and extracts up to 20 pages. On Vercel, responses include `X-Tark-Total-Pages` and `X-Tark-Pages-Truncated` so the UI discloses truncation when longer PDFs are uploaded.

### End-to-end tool flow

- **Practice & grading:** `Saaras v4` (optional voice input) → `Sarvam-105B` (`hint`, `follow`, `grade`, `explain`, `translate`) → `Bulbul v4 Flash` (spoken playback with synced highlights). In **Catch the Glitch**, skipping the optional explanation grades verdict-only without calling Sarvam-105B.
- **Notes-to-practice:** `Document AI` parses uploaded PDFs/images into page blocks → Tark samples evenly across the parsed document → `Sarvam-105B` (`topics` + `question`) turns them into saved ML challenges.
- **Bring Your Own Key (BYOK):** Users can enter their own key in **Settings** (`sessionStorage` only, sent via `X-Sarvam-Key`) to run all 4 tools without counting against the shared daily quota.

## How Tark works

- **4 modes:**
  - **Catch the Glitch:** mix of accurate and subtly flawed ML claims. Pick Trust or Doubt and explain why.
  - **Broken Solution:** real PyTorch, causal attention, DPO, and data-pipeline bugs. Find the earliest broken step.
  - **Teach the AI:** explain an ML concept and answer a Socratic follow-up.
  - **Trust or Doubt:** five rapid claims tracking confidence against accuracy.
- **304 ML challenges across 16 topics and 3 tracks:**
  - **Foundations:** Data & splits, Metrics & evals, Loss & optimization, Regularization & generalization, Classical ML, Neural net mechanics, Training & debugging, Embeddings & similarity.
  - **LLMs & Transformers:** Attention & transformers, Scaling & efficiency, Post-training & alignment, Inference & RAG.
  - **Modern Frontier:** Fine-tuning & adapters, Multimodal & generative, Reasoning & agents, Safety & production.
- **Scoring:** Detection/Concept 30, Reasoning 35, Answer 25, Clarity 10. Trust or Doubt is 100 for the verdict.
- **Retention:** Misses resurface at 1, 3, 7, and 14 days with high-confidence slips prioritized. "Things You Taught Tark" pulls past corrections into transfer tasks (retrieval from history, no model retraining).
- **Profiles:** Email-only signup/sign-in stores separate local profiles per email in the browser (no password). Guest mode also works without signing in.
- **Languages:** English, हिन्दी, and Hinglish.

<table>
  <tr>
    <td align="center" width="33%">
      <img src="assets/readme/mode-catch-glitch.webp" alt="Catch the Glitch — Prove the logic" width="100%" />
      <br />
      <sub><strong>Catch the Glitch</strong> — spot subtly flawed ML claims and prove why.</sub>
    </td>
    <td align="center" width="33%">
      <img src="assets/readme/mode-broken-pipeline.webp" alt="Broken Solution — 99% accuracy can miss every fraud case" width="100%" />
      <br />
      <sub><strong>Broken Solution</strong> — debug real PyTorch, attention, DPO, and data-pipeline bugs.</sub>
    </td>
    <td align="center" width="33%">
      <img src="assets/readme/mode-teach-ai.webp" alt="Teach the AI — Explain the logic" width="100%" />
      <br />
      <sub><strong>Teach the AI</strong> — explain a concept and defend it through Socratic follow-ups.</sub>
    </td>
  </tr>
</table>

<div align="center">
  <table>
    <tr>
      <td align="center" width="244">
        <img src="assets/readme/mode-trust-doubt.webp" alt="Trust or Doubt — How sure are you, really?" width="220" />
      </td>
      <td align="left" valign="middle">
        <strong>Trust or Doubt — Confidence Calibration</strong>
        <br /><br />
        Five rapid claims tracking your certainty against actual accuracy, available in English, हिन्दी, and Hinglish.
        <br /><br />
        <a href="https://tark-weld-rho.vercel.app/">Try Tark free &rarr;</a>
      </td>
    </tr>
  </table>
</div>

## Using the hosted site and BYOK

Open https://tark-weld-rho.vercel.app/.

- **Shared daily limit:** Live Sarvam AI requests enforce multi-layer limits (resetting at `00:00 IST`):
  - **Signed-in accounts:** `TARK_DAILY_LIMIT` units/day per verified account (default `40`) plus an anti-Sybil per-IP ceiling (`max(limit * 3, 120)`/day).
  - **Guests:** `TARK_ANON_DAILY_LIMIT` units/day per IP (default `min(limit, 15)`).
  - **Global circuit breaker:** `TARK_GLOBAL_DAILY_LIMIT` units/day across all hosted traffic (default `1000`).
  - **Weighted route costs & bursts:** `ai` = 1, `speak` = 1, `listen` = 2, `pages` (OCR) = 4 (with a dedicated daily document sub-limit), plus `6/10s` and `25/min` burst limits per IP (`60/min` on `GET /api/state`).
  - **IP hardening:** Prefers Vercel's non-spoofable `x-vercel-forwarded-for`, normalizes IPv4-mapped IPv6, and groups IPv6 addresses by `/64` prefix. Identifiers are HMAC-SHA256 hashed before storage.
  - **Auth protection:** `api/auth.mjs` applies per-email limits on OTP `verify` (`8/15m`), `resend` (`3/10m`), `login` (`10/15m`), and `signup` (`3/h` email, `5/h` IP) to block IP-rotation brute force and inbox bombing.
- **Persistent backing store (recommended for Production):** Serverless memory resets on cold starts and is per-instance. `api/_lib/limiter.mjs` automatically uses the first configured atomic store:
  1. **Upstash Redis REST:** set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (uses a single atomic Lua `EVAL`).
  2. **Supabase Postgres RPC:** run `supabase/002_rate_limits.sql` once in Supabase SQL Editor and set `SUPABASE_SERVICE_ROLE_KEY` (uses a row-locked transaction).
  3. Set optional `TARK_RATE_LIMIT_SALT` (random secret) and `TARK_REQUIRE_PERSISTENT_LIMIT=1` to fail closed (`503`) if no durable store is configured.
- **In-app BYOK (Bring Your Own Key):** On both the hosted site and local runs, open **Settings -> Sarvam API key (BYOK)** and paste your own key to bypass the shared daily cap. Invalid keys rejected with `401`/`403` by Sarvam are briefly negative-cached in memory so repeat calls fail fast without hitting upstream. The key lives only in `sessionStorage` for that browser tab and is forwarded per request via `X-Sarvam-Key` without being logged or stored server-side.

## Running locally (BYOK)

**Requirements:** Node 24+ and Python 3.12+ with `pip`.

```sh
git clone https://github.com/Rudra-Khatri/Tark.git
cd Tark

# Optional: configure your key in .env (or paste it in Settings via BYOK)
cp .env.example .env
# Set SARVAM_API_KEY=<your-key> inside .env

# Install Python dependencies
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt

# Build frontend
npm ci
npm run build

# Start server
python -m uvicorn server:app --host 127.0.0.1 --port 8248 --no-access-log
```

Open http://127.0.0.1:8248. On Windows, double-click **Start Tark.cmd**.

With Docker:

```sh
docker build -t tark .
docker run --rm -p 127.0.0.1:8000:8000 --env-file .env -v tark-data:/data tark
```

## Security

- Server `SARVAM_API_KEY` stays strictly server-side and is never prefixed with `VITE_` or bundled into `dist/`.
- BYOK keys stay in tab-scoped `sessionStorage` and are never persisted or echoed by the server.
- Per-user daily quota (`TARK_DAILY_LIMIT`, default 40/day per IP, resetting 00:00 IST), burst rate limiting (`35/min` per IP), `origin` and `sec-fetch-site: same-origin` checks, and `X-Tark: 1` header verification.
- Strict CSP (`default-src 'self'; img-src 'self' data:`), HSTS, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cache-Control: private, no-store` on API replies.
- Magic-byte file checks (WAV, PDF, PNG, JPG), byte-size caps, and 4 MB upload limit on Vercel.

## Files

- `main.tsx`: React 19 UI, landing showcase, email-only auth, BYOK settings, dashboard, game loop, notebook, analytics, notes
- `bank.ts`: 64 ML challenges across 16 topics and 3 tracks
- `engine.ts`: broken ML pipelines, types, BYOK helper, API wrapper
- `TarkLogo.tsx`, `SarvamLogo.tsx`, `assets/`: custom sliced T mark, theme-aware README banner & mode visuals (`assets/readme/`), social/ad exports (`assets/banners/`), SVG badges, and official Sarvam AI logo
- `style.css`: dark/light palette tokens, liquid-glass navbar, auth stage, responsive layout
- `api/tark.mjs`, `api/_lib/prompts.json`: Vercel serverless API, rate/daily limits, BYOK support, prompt schemas
- `server.py`, `mathcheck.py`: local FastAPI BYOK server and bounded metric check
- `vercel.json`: build config, `/api/*` rewrites, security headers

Keep `api/_lib/prompts.json` aligned with `instructions` in `server.py`.

## Tests

```sh
node hosted.test.mjs   # CSRF/origin checks, open live access, daily limit, BYOK bypass
python -m pytest -q    # 64-item ML bank, metric equivalence, uploads, isolation
npm run build          # TypeScript check and Vite production build
```

<p align="center">
  <br />
  <img src="assets/tark-logo.svg" width="28" height="28" alt="Tark" />
  <br />
  <sub>Powered by Sarvam AI</sub>
</p>
