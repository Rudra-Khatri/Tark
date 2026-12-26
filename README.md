# Tark

**Think smarter than AI.** An interactive machine learning reasoning app covering core foundations through modern LLMs, fine-tuning, reasoning, and production AI. Spot flawed AI claims, debug broken pipelines, explain why in English, Hindi, or Hinglish, and track your confidence calibration.

**Live site:** https://tark-weld-rho.vercel.app/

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
- **Languages:** English, हिन्दी, and Hinglish.

## Using the hosted site

Open https://tark-weld-rho.vercel.app/.

To keep the public hackathon deployment sustainable, live Sarvam AI requests use a **per-user daily limit** (resets at 00:00 IST, configurable via `TARK_DAILY_LIMIT`, default 40 calls/day per IP, with a smaller cap for Document AI OCR uploads). Limits return HTTP `429` with `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.

Note: In-memory counters on Vercel apply per warm serverless instance. For strict global quotas across cold starts, pair them with Vercel Firewall rate limiting and a spend cap in the Sarvam AI dashboard.

Access to live AI on the hosted deployment is gated by `TARK_ACCESS_CODE` (12h `HttpOnly; Secure; SameSite=Strict` `__Host-tark` cookie).

## Running locally (Bring Your Own Key)

Want unlimited usage with your own Sarvam API key? Run Tark locally.

**Requirements:** Node 24+ and Python 3.12+ with `pip`.

```sh
git clone https://github.com/Rudra-Khatri/Tark.git
cd Tark

# Add your own Sarvam API key (keep .env private)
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

- Secrets (`SARVAM_API_KEY`, `TARK_ACCESS_CODE`) live strictly server-side and are never prefixed with `VITE_` or bundled into `dist/`.
- SHA-256 `timingSafeEqual` comparisons, `__Host-tark` (`HttpOnly; Secure; SameSite=Strict`) cookie, `origin` and `sec-fetch-site: same-origin` checks, and `X-Tark: 1` header check.
- Strict CSP (`default-src 'self'; img-src 'self' data:`), HSTS, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cache-Control: private, no-store` on API replies.
- Magic-byte file checks (WAV, PDF, PNG, JPG), byte-size caps, and 4 MB upload limit on Vercel.
- Rotating `TARK_ACCESS_CODE` invalidates existing session cookies immediately.

## Files

- `main.tsx`: React 19 UI, landing showcase, dashboard, game loop, notebook, analytics, notes
- `bank.ts`: 64 ML challenges across 16 topics and 3 tracks
- `engine.ts`: broken ML pipelines, types, and API helper
- `TarkLogo.tsx`, `SarvamLogo.tsx`: custom sliced T mark and official Sarvam AI logo
- `style.css`: dark/light palette tokens, liquid-glass navbar, responsive layout
- `api/tark.mjs`, `api/_lib/prompts.json`: Vercel serverless API, rate/daily limits, prompt schemas
- `server.py`, `mathcheck.py`: local FastAPI BYOK server and bounded metric check
- `vercel.json`: build config, `/api/*` rewrites, security headers

Keep `api/_lib/prompts.json` aligned with `instructions` in `server.py`.

## Tests

```sh
node hosted.test.mjs   # access gate, CSRF checks, cookie integrity, daily limit
python -m pytest -q    # 64-item ML bank, metric equivalence, uploads, isolation
npm run build          # TypeScript check and Vite production build
```
