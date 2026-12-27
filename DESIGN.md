# Design System — Tark

Daylight Studio Paper (light toggle) and Obsidian Electric Navy (dark). Grounded in a precision ML proof bench framed with continuous blueprint rails and seam crosshairs: open canvas, crisp `1px` matrix borders, starlight/carbon ink, and the electric-navy indigo ramp (`#02010A` / `#04052E` / `#140152` / `#22007C` / `#0D00A4`) paired with semantic proof-red and verified-emerald.

## Tokens (`style.css`)

| Role | Light | Dark (`.dark`) |
| --- | --- | --- |
| `--canvas` | `#f7f7f4` | `#02010a` |
| `--surface` | `#ffffff` | `#04052e` |
| `--surface-subtle` | `#eae9ff` | `#140152` |
| `--ink` | `#0a0a18` | `#eef0ff` |
| `--ink-2` | `#414360` | `#a9add4` |
| `--ink-3` | `#575978` | `#8388b8` |
| `--line` | `#dcdde8` | `#181a52` |
| `--line-strong` | `#bebfe0` | `#22007c` |
| `--accent` | `#0d00a4` | `#6368ff` |
| `--accent-deep` | `#0d00a4` | `#0d00a4` |
| `--good` | `#0b7a4b` | `#37b97e` |
| `--bad` | `#c82824` | `#ff6b66` |

## Typography

Self-hosted via `@fontsource-variable/*` to comply with strict CSP (`font-src 'self' data:`):
- Display & UI: `Schibsted Grotesk Variable` with `Noto Sans Devanagari Variable` fallback for Hindi.
- Code & tabular metrics only: `Geist Mono Variable` (`font-variant-numeric: tabular-nums`).

## Assets

- `LossSurface.tsx` draws the cobalt loss landscape on the landing page and the desktop account panel. The light account panel reverses the mesh to white on cobalt.
- `TarkLogo.tsx` — geometric sliced-T brand mark (`--logo-a` carbon/white, `--logo-b` cobalt).
- `Tark.tsx` — geometric calibration reticle status mark (`confident`, `confused`, `listening`, `speaking`, `thinking`, `learning`, `celebrating`).

## Layout & Rules

- No card-itus: prefer open canvas spacing and single-axis `1px solid var(--line)` hairlines; reserve bordered surfaces for true optical sheets, active challenges, modals, and forms.
- The hero pairs a two-line headline with the loss landscape. The interactive code example immediately below starts with the answer hidden. Account screens prioritize the form and hide the illustration at 860px and below.
- App shell uses a `228px` sticky left sidebar on desktop collapsing to a `60px` bottom dock + slim mobile top bar below `820px`.
- Respect `prefers-reduced-motion` and the in-app `.still` toggle.
