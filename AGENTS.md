# Agent Instructions

## Auto-Commit & Fast Push
- After completing **every** update or change in this repository, immediately run quick verification (e.g. `node hosted.test.mjs`, syntax/JSON checks, and `npm run build` if `node_modules` is installed), then **`git add -A && git commit -m "<clear message>" && git push origin main`** right away so Vercel auto-deploys without waiting to be asked.
- Keep commits small, focused, and clearly described.

## Project Conventions
- **Name:** Always use **Tark** (never "Guru" or "Glitch Guru"). Keep the `"Catch the Glitch"` mode name as-is.
- **Hosting:** Deployed on **Vercel** (`vercel.json` + `api/tark.mjs` + `api/_lib/prompts.json`). Do not add Netlify files or references.
- **No offline practice:** Live AI runs through Sarvam AI; do not reintroduce offline practice toggles, local grading fallbacks, or offline labels.
- **Secrets & Security:**
  - Never commit `.env` files, API keys, or access codes.
  - Hosted environment variables: `SARVAM_API_KEY` and `TARK_ACCESS_CODE` (Production only, never prefixed with `VITE_`).
  - Keep `api/_lib/prompts.json` aligned with `instructions` in `server.py` when editing prompt contracts.
  - Preserve strict CSP (`img-src 'self' data:`) and security headers in `vercel.json`.
