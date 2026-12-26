# Glitch Guru

**Think smarter than AI.** A Class 10 practice game for the Learn a New Skill track. Students check Guru’s claims, explain corrections in English, Hindi or Hinglish, and apply what they taught Guru.

![Landing page](screenshots/landing.png)

## Run locally

Use Python 3.12 with pip and Node 24 with npm. Extract the whole ZIP into a writable directory. For AI features, copy .env.example to .env and set SARVAM_API_KEY there. Keep the file private. The archive excludes keys, recordings, student data and the installed dependencies.

On Windows double-click **Start Glitch Guru.cmd**. First run requires an internet connection to install Python packages. Open http://127.0.0.1:8248 and select **Try 60-Second Demo**. Leave the console open. Ctrl+C stops the server. If Python points to a managed environment without pip, use a standard Python 3.12 installation. The bundled dist directory lets judges skip the JavaScript build.

For a clean source build on macOS or Linux, run the following from the extracted project.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run build
python -m uvicorn server:app --host 127.0.0.1 --port 8248 --no-access-log
```

After source edits rerun npm run build. The API serves the built application from the same origin. Use Settings to force local text practice, change speed, reduce motion or choose the light theme. Offline means the installed local server and browser work without Sarvam or internet. A hosted copy needs its server.

## Demo path and learning design

See [the pitch and rehearsal guide](DEMO.md). Choose Doubt, explain why negative five works, select confidence and submit. Then check the roots of 49. Try a fresh browser profile to see a clean history. Use separate browser profiles for separate students. Anyone sharing the same browser profile shares its progress.

- **Catch the Glitch** mixes correct and incorrect claims. **Broken Solution** generates linear equations and rebuilds the correct sequence. **Teach the AI** collects an explanation and a follow-up. **Trust or Doubt** shuffles two true and three false claims, then compares confidence to outcomes.
- Activity is worth 30 for the decision, 35 for reasoning, 25 for the answer and 10 for clarity. Teaching uses the first 30 for concept identification. Trust uses 100 for the verdict. A successful explanation needs a correct decision, reasoning and answer. A topic becomes mastered at 80% across at least two attempts. One level is earned per 500 XP.
- The next practice level falls after a miss or two hints. It rises after a run of unassisted successes. The queue schedules misses after one day, then successful reviews at intervals of 3, 7 and 14 days. Misses reset the interval. High-confidence misses have priority.
- The memory view retrieves successful corrections from guest history. No model training occurs. The dashboard uses the latest saved attempt data. The daily mix uses a day-based rotation with up to two previous misses.
- bank.ts contains 64 authored items across 16 topics. Each has a task, reference, changed answer, rationale, clue and error class. The altered claim is the fault location. Topic, difficulty and progressive clues are derived at runtime. The topic and task define the learning objective. Extra broken solutions store their own first bad index. Reference-based live grading accepts equivalent answers. mathcheck.py compares small arithmetic expressions, units and pairs of roots without evaluating user code.
- Offline, a narrow root pattern handles the demo. Other free-form answers use a transparent, student-scored checklist. Review and dispute are available for ambiguous grades. Scores are for practice and include self-assessments. They are unsuitable for formal assessment.

## Architecture and API boundaries

```mermaid
flowchart LR
  B[React + TypeScript + KaTeX] -->|same origin, guest cookie| F[FastAPI]
  B --> Q[Local bank and game state]
  F --> D[(SQLite or PostgreSQL)]
  F --> M[SymPy checks]
  F -->|audio in memory| S[Saaras v4]
  F -->|validated JSON| A[Sarvam 105B]
  F -->|text| V[Bulbul v4 Flash]
  F -->|document parse job| P[Document AI]
```

- [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/select-output-mode) receives up to 28 seconds of mono WAV in codemix mode. Edit the returned text or record again. The application does not persist raw microphone audio.
- [Sarvam-105B](https://docs.sarvam.ai/api/token-factory/chat-completions) uses v2 structured outputs for grading, hints, follow-ups, language adaptation, re-explanations, topics and question generation. The small chat.py smoke script uses the conversations variant. Running it spends an additional request.
- [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) narrates prompts and feedback. The backend keeps up to 40 synthesized results in memory. Browser controls handle replay, rate and mute.
- [Document AI](https://docs.sarvam.ai/api/getting-started/welcome) parses PDF, PNG and JPG uploads through the Python SDK. Up to 20 pages and 6,000 characters per page are shown. Check OCR before generating a question. Delete material removes extracted pages from the guest profile. Completed attempts and page labels remain in history. Provider-side retention is subject to Sarvam’s terms.

## Data and deployment

001.sql is the idempotent initial migration. The server runs it on startup. Each random guest ID maps to a JSON snapshot containing preferences, attempts, translations and notes. SQLite uses guru.db or DB_PATH. For PostgreSQL set DATABASE_URL to a private PostgreSQL connection string with TLS. Back up the database before changes. Guest cookies are HttpOnly and same-site strict. Clearing the cookie disconnects the profile. Data is not end-to-end encrypted.

```sh
docker build -t glitch-guru .
docker run --rm -p 127.0.0.1:8000:8000 --env-file .env -v guru-data:/data glitch-guru
```

For a private container host, build the Dockerfile, direct traffic to port 8000, set secrets in the host dashboard and mount a persistent volume at /data or use managed PostgreSQL. Terminate HTTPS at a trusted proxy. Set forwarded headers only from the proxy. Keep one worker for in-memory rate limits and audio caching. Check GET / for health. Microphone permission requires localhost or HTTPS.

**Before public launch** require access controls, shared quotas and spend limits, a retention and deletion process, content review, monitoring, backups and a privacy review for minors. Guest history is client-submitted and can be modified by its owner. Schema validation and the instruction boundary reduce model errors but cannot certify generated content or remove all prompt-injection risk. Keep textbook excerpts non-sensitive. This project does not enable billing or deploy itself.

## Tests

Run python -m pytest -q for bank integrity, numerical equivalence, session isolation, error handling and upload rejection. With Chrome installed, start the server and set BASE_URL to its origin, then run npm test. The default Playwright run disables external calls and writes screenshots. LIVE=1 enables credit-consuming tests. WAV may point to a synthetic spoken correction in PCM WAV, and NOTES to a small study page. Use an isolated test database. The browser suite creates a fresh guest and writes screenshots, so avoid private material.

See [verification notes](CHECKLIST.md) for coverage and limitations.

## GitHub and Vercel

Use the repository root as the base and `main` as the production branch. Vercel reads [vercel.json](vercel.json), runs `npm run build`, serves `dist`, applies security headers and routes `/api/*` to the serverless function at `api/guru.mjs`. With Vercel Git integration enabled, each push to `main` triggers a production build. Keep preview deployments free of production secrets.

The hosted version uses same-origin Vercel Functions and browser-local progress. Guest practice does not require a code. Live AI requires `SARVAM_API_KEY` and a separate random `GURU_ACCESS_CODE` (at least 12 characters; 32+ recommended) in Vercel **Production** environment variables (never prefix secrets with `VITE_`). Redeploy after changing or rotating secrets. The browser receives a secure 12-hour `__Host-guru` (`HttpOnly; Secure; SameSite=Strict`) cookie; rotating `GURU_ACCESS_CODE` invalidates existing cookies immediately. Use a separate browser profile on shared devices. The upload limit is 4 MB on Vercel. Longer OCR jobs may hit the 30-second function timeout. In-memory rate limits only apply per warm serverless instance, so configure Vercel Firewall rate limiting and a Sarvam AI spend limit for production protection. The local Python version retains SQLite and SymPy; the hosted function uses structured grading without the Python symbolic cross-check.

Run `node hosted.test.mjs` for the access gate and keep the JSON prompt schemas in `api/_lib/prompts.json` aligned with `server.py` when changing the grading contract.



