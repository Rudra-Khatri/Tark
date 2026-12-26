# Verification record

## Checks
- `node hosted.test.mjs` — access gate, origin/CSRF protection, cookie integrity, secret rotation, and unknown route handling.
- `python -m pytest -q` — 64-item ML bank structure, bounded metric equivalence (`mathcheck.py`), upload rejection, and session isolation.
- `tsc && vite build` — run via Vercel on every push to `main`.

## Remaining manual verification
- [ ] Technical review of all 64 ML questions, translations, and pipeline bug scenarios across all 3 tracks.
- [ ] Physical microphone testing, mobile viewport checks, and live OCR on real ML notes/paper PDFs.
- [ ] Load testing, edge WAF rate limiting in Vercel Firewall, and Sarvam AI spend caps.
