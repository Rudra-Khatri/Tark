# Tark

**Think smarter than AI.** An interactive machine learning reasoning game — from core foundations to modern LLMs, fine-tuning, reasoning, and production AI. Learners catch flawed AI claims, debug broken ML pipelines, explain their intuition in **English, हिन्दी, or Hinglish**, and calibrate their confidence.

## Sarvam AI Integration

Tark runs **4 Sarvam AI products** end-to-end across both the hosted serverless backend (`api/tark.mjs`) and the optional local Python server (`server.py`):

| Product | Model / Endpoint | Role in Tark |
| --- | --- | --- |
| **Sarvam-105B** | `sarvam-105b` (`v2/chat/completions`) | Strict JSON-schema grading, progressive hints, Socratic follow-ups, alternate explanations, translation, topic extraction, and custom question generation. |
| **Saaras v4** | `saaras:v4` (`speech-to-text`, `mode: codemix`) | Transcribes spoken reasoning in English, Hindi, and Hinglish into editable text. |
| **Bulbul v4 Flash** | `bulbul:v4-flash` (`text-to-speech`) | Narrates prompts, explanations, and feedback in `en-IN` and `hi-IN`. |
| **Document AI** | `doc-ai/v1/job/parse` | Parses uploaded PDF, PNG, and JPG notes or papers (up to 20 pages) into interactive ML challenges. |

## Features & Game Design

- **4 practice modes:**
  - **Catch the Glitch** — mixes accurate and subtly flawed ML claims; call *Trust* or *Doubt* and prove why.
  - **Broken Solution** — real PyTorch, causal attention, DPO, and data-pipeline bugs; pinpoint the earliest broken step.
  - **Teach the AI** — explain an ML concept and answer a targeted Socratic follow-up from Sarvam-105B.
  - **Trust or Doubt** — five rapid claims tracking confidence calibration against outcomes.
- **64 authored ML challenges across 16 topics & 3 tracks:**
  - **Foundations:** Data & splits, Metrics & evals, Loss & optimization, Regularization & generalization, Classical ML, Neural net mechanics, Training & debugging, Embeddings & similarity.
  - **LLMs & Transformers:** Attention & transformers, Scaling & efficiency, Post-training & alignment, Inference & RAG.
  - **Modern Frontier:** Fine-tuning & adapters, Multimodal & generative, Reasoning & agents, Safety & production.
- **Scoring & retention:**
  - Detection / Concept `30` · Reasoning `35` · Answer `25` · Clarity `10` (*Trust or Doubt* = `100` verdict).
  - Spaced review reschedules misses at `1, 3, 7, 14` days, prioritizing high-confidence slips.
  - **Things You Taught Tark** retrieves past corrections on transfer tasks (retrieval from history — no model retraining).
  - **Supported languages:** English, हिन्दी (Devanagari), and Hinglish.

## Setup

### 1. Deploy on Vercel (Hosted)

1. Import this repository at **https://vercel.com/new** (Production branch: `main`).
2. Vercel auto-reads [vercel.json](vercel.json) (`npm run build` → `dist/`, `/api/*` → [api/tark.mjs](api/tark.mjs), security headers & CSP).
3. Add **Production** environment variables in **Settings → Environment Variables** (mark both **Sensitive**, never prefix with `VITE_`):
   - `SARVAM_API_KEY` — your Sarvam AI API key
   - `TARK_ACCESS_CODE` — random secret, **12+ characters** (32+ recommended; generate via `openssl rand -base64 32`)
4. **Redeploy** so the serverless function picks up the variables.
5. Open the live site, expand **+ Unlock AI & voice**, and enter `TARK_ACCESS_CODE` to unlock live Sarvam AI for 12 hours (`__Host-tark` cookie).

### 2. Run Locally (Python + Vite)

**Prerequisites:** Node 24+ and Python 3.12+ with `pip`.

```sh
git clone https://github.com/Rudra-Khatri/Tark.git
cd Tark

# 1. Configure your Sarvam API key (never commit .env)
cp .env.example .env
# Edit .env and set SARVAM_API_KEY=<your-key>

# 2. Install backend dependencies
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt

# 3. Build frontend
npm ci
npm run build

# 4. Run server
python -m uvicorn server:app --host 127.0.0.1 --port 8248 --no-access-log
```

Open **http://127.0.0.1:8248**. On Windows, double-click **Start Tark.cmd**.

### 3. Run with Docker

```sh
docker build -t tark .
docker run --rm -p 127.0.0.1:8000:8000 --env-file .env -v tark-data:/data tark
```

## Security & Privacy

- `SARVAM_API_KEY` and `TARK_ACCESS_CODE` stay strictly server-side (`process.env` / `.env`) — never bundled into `dist/`.
- Constant-time SHA-256 `timingSafeEqual` checks, strict `HttpOnly; Secure; SameSite=Strict` `__Host-tark` cookie (12h TTL), `origin` + `sec-fetch-site === "same-origin"` CSRF checks, and `X-Tark: 1` header verification.
- Strict CSP (`default-src 'self'; img-src 'self' data:`), HSTS, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cache-Control: private, no-store` on API responses.
- Byte-size limits, magic-byte file verification (WAV, PDF, PNG, JPG), and 4 MB upload cap on Vercel (30-second OCR timeout).
- Rotating `TARK_ACCESS_CODE` invalidates all active session cookies immediately.

## Project Structure

- [main.tsx](main.tsx) — React 19 UI, landing workbench, Dashboard, game loop, notebook, analytics, notes
- [bank.ts](bank.ts) — 64 authored ML challenges across 16 topics & 3 tracks
- [engine.ts](engine.ts) — broken ML pipeline scenarios, types, and API wrapper
- [TarkLogo.tsx](TarkLogo.tsx) & [SarvamLogo.tsx](SarvamLogo.tsx) — custom 45° sliced `T` mark and official Sarvam AI logo
- [style.css](style.css) — dual dark/light design tokens, liquid-glass floating navbar, responsive layout
- [api/tark.mjs](api/tark.mjs) & [api/_lib/prompts.json](api/_lib/prompts.json) — Vercel serverless handler & strict JSON prompt schemas
- [server.py](server.py) & [mathcheck.py](mathcheck.py) — optional FastAPI local server & bounded metric equivalence check
- [vercel.json](vercel.json) — build config, `/api/*` rewrites, and security headers

> Keep prompt contracts in `api/_lib/prompts.json` aligned with `instructions` in `server.py`.

## Verification

```sh
node hosted.test.mjs   # Access gate, CSRF/origin checks, cookie integrity, route allowlist
python -m pytest -q    # 64-item ML bank, metric equivalence, upload validation, isolation
npm run build          # TypeScript check + Vite production build
```
