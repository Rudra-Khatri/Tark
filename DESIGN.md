# Design System — Tark

Daylight Studio Paper (default) and Anodized Graphite (dark toggle). Grounded in a precision ML proof bench: open paper ground, crisp single-axis hairlines, razor carbon ink, and one decisive Blueprint Cobalt accent paired with semantic proof-red and verified-emerald.

## Tokens (`style.css`)

| Role | Light (default) | Dark (`.dark`) |
| --- | --- | --- |
| `--canvas` | `#f7f7f4` | `#0e1014` |
| `--surface` | `#ffffff` | `#15181e` |
| `--surface-subtle` | `#efefea` | `#1c2028` |
| `--ink` | `#101114` | `#f2f3f5` |
| `--ink-2` | `#4a4d57` | `#a5aab5` |
| `--ink-3` | `#595d68` | `#8d93a1` |
| `--line` | `#e2e3dc` | `#232730` |
| `--line-strong` | `#c5c7be` | `#343a47` |
| `--accent` | `#1b4dff` | `#5980ff` |
| `--good` | `#0b7a4b` | `#37b97e` |
| `--bad` | `#c82824` | `#f0645c` |

## Typography

Self-hosted via `@fontsource-variable/*` to comply with strict CSP (`font-src 'self' data:`):
- Display & UI: `Schibsted Grotesk Variable` with `Noto Sans Devanagari Variable` fallback for Hindi.
- Code & tabular metrics only: `Geist Mono Variable` (`font-variant-numeric: tabular-nums`).

## Assets

- `public/tark-calibration-plate.jpg` — high-key studio photograph of ceramic grid, straightedge, and glass prism refracting a cobalt beam (landing page visual plate).
- `public/tark-auth-plate.jpg` — matte anodized graphite aluminum blocks and smoked-glass prism with cobalt beam (auth split left panel).
- `TarkLogo.tsx` — geometric sliced-T brand mark (`--logo-a` carbon/white, `--logo-b` cobalt).
- `Tark.tsx` — geometric calibration reticle status mark (`confident`, `confused`, `listening`, `speaking`, `thinking`, `learning`, `celebrating`).

## Layout & Rules

- No card-itus: prefer open canvas spacing and single-axis `1px solid var(--line)` hairlines; reserve bordered surfaces for true optical sheets, active challenges, modals, and forms.
- Landing hero pairs single-color display typography with a live interactive Proof Bench (`Spot it yourself` clickable line inspection + redline diff reveal).
- App shell uses a `228px` sticky left sidebar on desktop collapsing to a `60px` bottom dock + slim mobile top bar below `820px`.
- Respect `prefers-reduced-motion` and the in-app `.still` toggle.
