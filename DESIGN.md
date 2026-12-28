# Design System — Tark

Warm alabaster paper outer frame (`#f6f6f3`) with a pure-white rounded inset workspace sheet (`#ffffff`) and Anodized Graphite dark mode (`#0e100f` / `#161918`). Grounded in a calm editorial ML review studio: generous breathing room, whisper hairlines, literary serif headlines paired with crisp grotesk UI text, rounded tactile pills, and one restrained botanical emerald accent (`#0d6e4c` / `#45c28e`).

## Tokens (`style.css`)

| Role | Light (default) | Dark (`.dark`) |
| --- | --- | --- |
| `--rail-bg` / `--canvas` | `#f6f6f3` | `#0e100f` |
| `--surface` | `#ffffff` | `#161918` |
| `--stone` | `#efefea` | `#1e2220` |
| `--ink` | `#181816` | `#f1f1ec` |
| `--ink-2` | `#5c5c56` | `#a4a7a1` |
| `--ink-3` | `#787870` | `#7d817b` |
| `--line` | `rgba(24, 24, 22, 0.08)` | `rgba(241, 241, 236, 0.08)` |
| `--line-strong` | `rgba(24, 24, 22, 0.14)` | `rgba(241, 241, 236, 0.15)` |
| `--accent` | `#0d6e4c` | `#45c28e` |
| `--good` | `#0d6e4c` | `#45c28e` |
| `--bad` | `#b8322a` | `#ec7066` |

## Typography

Self-hosted via `@fontsource-variable/*` to comply with strict CSP (`font-src 'self' data:`):
- Display headings & editorial voice: `Newsreader Variable` (weight ~420, italic emerald emphasis where appropriate), falling back to `Noto Sans Devanagari Variable` for Hindi.
- UI & reading prose: `Schibsted Grotesk Variable` with `Noto Sans Devanagari Variable` fallback.
- Code & tabular metrics only: `Geist Mono Variable` (`font-variant-numeric: tabular-nums`).

## Assets

- `TarkIcons.tsx` — custom 24×24 duotone/monoline navigation and mode icons (`IconHome`, `IconPractice`, `IconNotebook`, `IconMemory`, `IconNotes`, `IconProgress`, `IconPanel`, `IconModeDot`), plus signature brand emblems (`ModeEmblem`, `TrackEmblem`, `AchievementSeal`).
- `public/brand/*-{light,dark}.webp` — alpha-matted two-ink editorial monograph illustrations (`notebook-empty`, `progress-empty`, `notes-upload`, `band-sculpture`) tuned directly to `#181816`/`#0d6e4c` (light) and `#eaece7`/`#45c28e` (dark) with theme-adaptive swapping via `.brand-art-light` / `.brand-art-dark`.
- `public/favicon.svg`, `public/apple-touch-icon.png`, `public/icon-512.png`, `public/og-banner.png`, `assets/tark-logo.svg`, and `assets/banner.svg` — unified sliced-T favicons, OpenGraph social banner (1200×630), and README banner on warm alabaster paper with botanical emerald accents.
- `LossSurface.tsx` — interactive emerald loss landscape on the landing page and desktop account panel.
- `TarkLogo.tsx` — geometric sliced-T brand mark (`--logo-a` charcoal/off-white, `--logo-b` emerald).
- `Tark.tsx` — geometric calibration reticle status mark (`confident`, `confused`, `listening`, `speaking`, `thinking`, `learning`, `celebrating`).

## Layout & Rules

- Authenticated app shell uses a dual-rail frame on desktop (`56px` slim icon rail + collapsible `228px` secondary sidebar) bordering a rounded inset `.app-sheet` (`border-radius: 16px`). Below `820px`, it collapses cleanly into a slim top bar and a `60px` fixed bottom dock.
- Home is a purpose-built editorial ML review desk (`1020px` max width inside `.app-sheet`), not a chatbot prompt box or nested rounded card stack: masthead with crisp `5px`-radius `Daily 5` and index-ticket due-review controls, an open two-column hairline-ruled spread pairing the Challenge Specimen (flush underline mode tabs, proof-plate register header `FIG. 001 | Data & splits`, Newsreader claim or 3-line pipeline preview, `5px`-radius `Review` action, `Next sample` cycler) with a `Snapshot` column (flat-capped SVG mastery ring + ruled accuracy/attempts/due rows), above a full-width ruled `Topics` / `Recent` curriculum ledger. Inner panels, the landing code bench, and the loss-surface plot use open single-axis hairline rules instead of stacked rounded boxes.
- Primary landing, close-band, and account CTAs use restrained tactile buttons without gimmicky text overlays.
- Respect `prefers-reduced-motion` and the in-app `.still` toggle.
