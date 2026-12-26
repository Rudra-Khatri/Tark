# Tark

**Think smarter than AI.** An interactive machine learning reasoning game — from core foundations to modern LLMs, fine-tuning, reasoning, and production AI. Learners catch flawed AI claims, debug broken ML pipelines, explain intuition in English, Hindi, or Hinglish, and calibrate their confidence.

## Hosted Deployment (Vercel)

Use the repository root as the base and `main` as the production branch. Vercel reads [vercel.json](vercel.json), runs `npm run build`, serves `dist`, applies strict security headers, and routes `/api/*` to the serverless function at `api/tark.mjs`. Each push to `main` triggers an automatic production deploy.

Live AI requires:
- **`SARVAM_API_KEY`** — server-side only (never prefixed with `VITE_`)
- **`TARK_ACCESS_CODE`** — random 12+ character secret (32+ recommended), **Production** only, marked **Sensitive**

Redeploy after rotating secrets. Entering the code unlocks Sarvam AI for 12 hours via an `HttpOnly; Secure; SameSite=Strict` `__Host-tark` cookie. Rotating `TARK_ACCESS_CODE` invalidates existing cookies immediately. Uploads are capped at 4 MB with a 30-second OCR timeout.

## Run Locally (Optional Python Server)

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run build
python -m uvicorn server:app --host 127.0.0.1 --port 8248 --no-access-log
```

On Windows, double-click **Start Tark.cmd**. Copy `.env.example` to `.env` and set `SARVAM_API_KEY` locally. Keep `.env` private.

## Curriculum & Game Design

- **16 topics (64 authored challenges)** across 3 tracks:
  - **Foundations:** Data & splits, Metrics & evals, Loss & optimization, Regularization & generalization, Classical ML, Neural net mechanics, Training & debugging, Embeddings & similarity.
  - **LLMs & Transformers:** Attention & transformers, Scaling & efficiency, Post-training & alignment, Inference & RAG.
  - **Modern Frontier:** Fine-tuning & adapters, Multimodal & generative, Reasoning & agents, Safety & production.
- **4 game modes:**
  - **Catch the Glitch** mixes accurate and flawed ML claims.
  - **Broken Solution** presents real ML training, eval, and LLM pipelines to spot the first buggy step.
  - **Teach the AI** collects an explanation and asks a Socratic follow-up.
  - **Trust or Doubt** shuffles five claims and tracks confidence calibration.
- **Scoring & retention:** Detection/Concept `30`, Reasoning `35`, Answer `25`, Clarity `10` (Trust or Doubt = `100` verdict). Spaced review reschedules misses at `1, 3, 7, 14` days, prioritizing high-confidence misses. "Things You Taught Tark" retrieves past corrections from history (no model retraining).

## Architecture

- **Frontend:** React 19 + TypeScript + Vite + KaTeX (`main.tsx`, `engine.ts`, `bank.ts`, `TarkLogo.tsx`, `SarvamLogo.tsx`, `style.css`).
- **Sarvam AI endpoints** (via `api/tark.mjs` on Vercel or `server.py` locally):
  - **Saaras v4** (`speech-to-text`, codemix mode)
  - **Sarvam-105B** (`v2/chat/completions`, strict JSON schema outputs)
  - **Bulbul v4 Flash** (`text-to-speech`)
  - **Document AI** (`doc-ai` PDF/PNG/JPG parsing up to 20 pages)
- Keep prompt schemas in `api/_lib/prompts.json` aligned with `instructions` in `server.py`.

## Tests

- `node hosted.test.mjs` — verifies access gate, origin/CSRF checks, cookie tampering, and unknown-route handling.
- `python -m pytest -q` — verifies question bank integrity, bounded metric equivalence, upload validation, and session isolation.
