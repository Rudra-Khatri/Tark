<p align="center">
  <img src="assets/tark-logo.svg" width="68" height="68" alt="Tark logo" />
</p>

<h1 align="center">Tark</h1>

<p align="center">
  <strong>Think smarter than AI.</strong><br />
  An interactive machine learning reasoning app from core foundations to frontier LLMs.
</p>

<p align="center">
  <a href="https://tark-weld-rho.vercel.app/">https://tark-weld-rho.vercel.app/</a>
</p>

## Brand identity

Tark uses a geometric 45-degree sliced `T` mark representing cutting through a flawed claim to inspect the reasoning inside.

| Role | Color | Hex |
| --- | --- | --- |
| Primary canvas (dark) | Shadow Grey | `#181D27` |
| Panel surface | Deep Space Blue | `#172A3A` |
| Raised / active surface | Dark Teal | `#004346` |
| Secondary surface tint | Dark Spruce | `#254D32` |
| Primary action & logo A | Vanilla Custard | `#D0DB97` |
| Logo B & secondary accent | Emerald | `#69B578` |
| Structural green | Fern | `#3A7D44` |
| Info / math / code accent | Pearl Aqua | `#75DDDD` |
| Borders & muted accents | Pacific Cyan | `#508991` |
| Success / progress / mastery | Mint Leaf | `#09BC8A` |

Typography uses `Space Grotesk` (display), `Inter` (UI/body), and `JetBrains Mono` (code, math, and tabular metrics), with a detached liquid-glass floating navbar and a dark-first theme paired with a harmonized light mode.

## Sarvam AI integration

Tark uses 4 Sarvam AI products across the hosted Vercel backend (`api/tark.mjs`) and the local Python server (`server.py`):

| Product | Model / Endpoint | What it powers |
| --- | --- | --- |
| **Sarvam-105B** | `sarvam-105b` (`v2/chat/completions`) | JSON-schema grading, hints, Socratic follow-ups, alternate explanations, translation, topic extraction, question generation |
| **Saaras v4** | `saaras:v4` (`speech-to-text`, `mode: codemix`) | Voice transcription in English, Hindi, and Hinglish |
| **Bulbul v4 Flash** | `bulbul:v4-flash` (`text-to-speech`) | Spoken prompts and feedback (`en-IN`, `hi-IN`) |
| **Document AI** | `doc-ai/v1/job/parse` | PDF, PNG, and JPG notes/paper parsing (up to 20 pages) |

## How Tark works

- **4 modes:**
  - **Catch the Glitch:** mix of accurate and subtly flawed ML claims. Pick Trust or Doubt and explain why.
  - **Broken Solution:** real PyTorch, causal attention, DPO, and data-pipeline bugs. Find the earliest broken step.
  - **Teach the AI:** explain an ML concept and answer a Socratic follow-up.
  - **Trust or Doubt:** five rapid claims tracking confidence against accuracy.
- **64 ML challenges across 16 topics and 3 tracks:**
  - **Foundations:** Data & splits, Metrics & evals, Loss & optimization, Regularization & generalization, Classical ML, Neural net mechanics, Training & debugging, Embeddings & similarity.
  - **LLMs & Transformers:** Attention & transformers, Scaling & efficiency, Post-training & alignment, Inference & RAG.
  - **Modern Frontier:** Fine-tuning & adapters, Multimodal & generative, Reasoning & agents, Safety & production.
- **Scoring:** Detection/Concept 30, Reasoning 35, Answer 25, Clarity 10. Trust or Doubt is 100 for the verdict.
- **Retention:** Misses resurface at 1, 3, 7, and 14 days with high-confidence slips prioritized. "Things You Taught Tark" pulls past corrections into transfer tasks (retrieval from history, no model retraining).
- **Profiles:** Email-only signup/sign-in stores separate local profiles per email in the browser (no password). Guest mode also works without signing in.
- **Languages:** English, हिन्दी, and Hinglish.

## Using the hosted site and BYOK

Open https://tark-weld-rho.vercel.app/.

- **Shared daily limit:** Live Sarvam AI requests use a per-user daily limit (resets at 00:00 IST, configurable via `TARK_DAILY_LIMIT`, default 40 calls/day per IP, with a tighter cap for Document AI OCR). Limits return HTTP `429` with `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.
- **In-app BYOK (Bring Your Own Key):** On both the hosted site and local runs, open **Settings -> Sarvam API key (BYOK)** and paste your own key to bypass the shared daily cap. The key lives only in `sessionStorage` for that browser tab and is forwarded per request via `X-Sarvam-Key` without being logged or stored server-side.
- In-memory counters on Vercel apply per warm serverless instance. For strict global quotas across cold starts, pair them with Vercel Firewall rate limiting and a spend cap in the Sarvam AI dashboard.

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
- `TarkLogo.tsx`, `SarvamLogo.tsx`, `assets/tark-logo.svg`: custom sliced T mark and official Sarvam AI logo
- `style.css`: dual-palette dark/light tokens, liquid-glass navbar, auth stage, responsive layout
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
