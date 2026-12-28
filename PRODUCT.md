# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

ML learners, builders, and practitioners preparing for interviews, sharpening debugging instincts, or pressure-testing intuition across foundations through modern LLMs. Often studying in English, Hindi, or Hinglish, switching between reading claims, writing/speaking explanations, and reviewing uploaded notes or papers.

## Product Purpose

Tark teaches modern machine learning through critique rather than passive reading: users inspect flawed AI claims, debug broken training/attention/DPO pipelines step by step, teach concepts back to the model under Socratic questioning, and calibrate their confidence against accuracy.

## Positioning

Instead of flashcards or passive lectures, Tark pairs 304 authored ML failure cases and 12 multi-step broken pipelines with live Sarvam AI evaluation across four dimensions (Detection/Concept 30, Reasoning 35, Answer 25, Clarity 10), multilingual voice/text input (English, Hindi, Hinglish), spaced review that prioritizes high-confidence mistakes, and retrieval-backed memory of past corrections.

## Operating Context

Browser-based single-page app deployed on Vercel (`api/tark.mjs`, `api/auth.mjs`), with Supabase-proxied email + 6-digit OTP accounts, guest access, optional tab-scoped BYOK Sarvam API key, and daily hosted quotas resetting at 00:00 IST.

## Capabilities and Constraints

- Four modes: `Catch the Glitch`, `Broken Solution`, `Teach the AI`, `Trust or Doubt`.
- 304 authored challenges across 16 topics and 3 tracks (`Foundations`, `LLMs & Transformers`, `Modern Frontier`).
- Live Sarvam AI integration: `Sarvam-105B` (grading, hints, follow-ups, alternate explanations, translation, topic extraction, variations), `Saaras v4` (codemix STT), `Bulbul v4` (TTS), `Document AI` (PDF/PNG/JPG notes parsing).
- No offline practice toggles, local grading fallbacks, or offline labels.
- Strict CSP in `vercel.json` (`default-src 'self'; img-src 'self' data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'`). All fonts and imagery must be self-hosted.
- Keep the name **Tark** and the mode name **`Catch the Glitch`**.

## Brand Commitments

- Name: **Tark** (never "Guru" or "Glitch Guru").
- Attribution: `SarvamLogo` credit for Sarvam AI.
- Prior visual constraints (old dark-teal obsidian palette, pixel-art buddy/desk boxes, glass pill navbar, dashed notched ticket stamps, ambient dot-grid clock sidebar, Space Grotesk/Inter/JetBrains Mono pairing) were explicitly removed by the user so the redesign starts completely fresh.

## Evidence on Hand

- `bank.ts`: 304 authored ML challenges across 16 topics.
- `engine.ts`: 12 real broken ML pipeline exercises.
- `SarvamLogo.tsx`: official Sarvam AI wordmark and emblem.
- `TarkLogo.tsx`: geometric sliced-T brand mark (eligible for refinement or restyling in the new visual system).

## Product Principles

- Critique and proof over passive reading: every surface foregrounds an actual ML claim, bug, or reasoning check.
- Honest confidence: distinguish lucky guesses from verified understanding and surface overconfident errors first.
- Multilingual by default: English, Hindi, and Hinglish feel first-class across prompts, inputs, and speech.
- Respect focus: fast scanability, low chrome, clear hierarchy across desktop and mobile.
