import React from "react";

// 7 bespoke editorial vector plates for the Learning Path exhibition spreads.
// Each plate visually encodes the core mental model of its chapter on a rich color field.
export function ChapterPosterArt({ chapterIdx }: { chapterIdx: number }) {
  switch (chapterIdx) {
    case 0:
      // Chapter 1: Start from zero — 99/1 rare-event matrix + clean split line
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          <defs>
            <radialGradient id="ch1-glow" cx="72%" cy="32%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
          </defs>
          <circle cx="204" cy="84" r="110" fill="url(#ch1-glow)" />
          {/* Clean train/test horizon split */}
          <line x1="184" y1="22" x2="184" y2="238" stroke="rgba(255,255,255,0.38)" strokeWidth="1.4" strokeDasharray="4 5" />
          {/* 10x8 dot grid: 79 emerald-white dots + 1 glowing amber rare case */}
          {Array.from({ length: 8 }, (_, r) =>
            Array.from({ length: 10 }, (_, c) => {
              const cx = 34 + c * 23;
              const cy = 44 + r * 24;
              const isRare = r === 2 && c === 7;
              const isTest = c >= 7;
              return (
                <g key={`${r}-${c}`}>
                  {isRare && (
                    <>
                      <circle cx={cx} cy={cy} r="15" fill="none" stroke="rgba(255,221,150,0.45)" strokeWidth="1.3" />
                      <circle cx={cx} cy={cy} r="26" fill="none" stroke="rgba(255,221,150,0.2)" strokeWidth="1" />
                    </>
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isRare ? 6 : isTest ? 3.8 : 3.2}
                    fill={
                      isRare
                        ? "#ffd57e"
                        : isTest
                          ? "rgba(255,255,255,0.72)"
                          : "rgba(255,255,255,0.28)"
                    }
                  />
                </g>
              );
            }),
          )}
          {/* Subtle calibration arc */}
          <path
            d="M 28 228 Q 112 204, 248 168"
            fill="none"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1.4"
          />
          <circle cx="195" cy="92" r="2.2" fill="#ffd57e" opacity="0.6" />
        </svg>
      );

    case 1:
      // Chapter 2: How models learn — topographic loss contour basin + gradient descent curve
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          <g transform="translate(154 128) rotate(-18)">
            {[116, 92, 70, 50, 32, 16].map((rx, i) => (
              <ellipse
                key={rx}
                cx="0"
                cy="0"
                rx={rx}
                ry={rx * 0.68}
                fill="none"
                stroke={`rgba(255,255,255,${0.12 + i * 0.06})`}
                strokeWidth={i === 5 ? 1.8 : 1.2}
              />
            ))}
          </g>
          {/* Axes crosshairs */}
          <line x1="20" y1="210" x2="262" y2="210" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          <line x1="56" y1="22" x2="56" y2="240" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          {/* Smooth descent path hopping into the minimum */}
          <path
            d="M 48 56 C 84 62, 72 112, 114 114 C 138 115, 134 134, 154 128"
            fill="none"
            stroke="#ffd57e"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {[
            [48, 56, 4.2],
            [80, 88, 3.6],
            [114, 114, 3.8],
            [138, 126, 3.2],
          ].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="rgba(255,255,255,0.88)" />
          ))}
          <circle cx="154" cy="128" r="11" fill="none" stroke="rgba(255,213,126,0.5)" strokeWidth="1.4" />
          <circle cx="154" cy="128" r="5" fill="#ffd57e" />
        </svg>
      );

    case 2:
      // Chapter 3: Applied foundations — margin hyperplane & decision strata
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          {/* Soft stratified regions */}
          <path d="M 0 0 L 188 0 L 96 260 L 0 260 Z" fill="rgba(255,255,255,0.06)" />
          <path d="M 218 0 L 280 0 L 280 260 L 126 260 Z" fill="rgba(0,0,0,0.12)" />
          {/* Margin corridor */}
          <line x1="168" y1="0" x2="76" y2="260" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" strokeDasharray="5 5" />
          <line x1="208" y1="0" x2="116" y2="260" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" strokeDasharray="5 5" />
          <line x1="188" y1="0" x2="96" y2="260" stroke="#ffffff" strokeWidth="2" opacity="0.86" />
          {/* Class A circles */}
          {[
            [54, 62],
            [86, 86],
            [44, 128],
            [118, 66],
            [78, 154],
            [48, 198],
          ].map(([cx, cy], i) => (
            <circle
              key={`a-${i}`}
              cx={cx}
              cy={cy}
              r={i === 3 ? 7 : 5}
              fill={i === 3 ? "#ffffff" : "rgba(255,255,255,0.42)"}
              stroke={i === 3 ? "rgba(255,255,255,0.45)" : "none"}
              strokeWidth="6"
            />
          ))}
          {/* Class B diamonds */}
          {[
            [196, 118],
            [228, 148],
            [184, 178],
            [236, 90],
            [212, 214],
            [158, 224],
          ].map(([x, y], i) => (
            <g key={`b-${i}`} transform={`translate(${x} ${y}) rotate(45)`}>
              <rect
                x={i === 0 ? -6 : -4.5}
                y={i === 0 ? -6 : -4.5}
                width={i === 0 ? 12 : 9}
                height={i === 0 ? 12 : 9}
                rx="1.5"
                fill={i === 0 ? "#ffd57e" : "rgba(255,213,126,0.48)"}
              />
            </g>
          ))}
          {/* Curved nonlinear comparison arc */}
          <path
            d="M 16 218 C 90 198, 122 108, 256 44"
            fill="none"
            stroke="rgba(255,213,126,0.42)"
            strokeWidth="1.6"
          />
        </svg>
      );

    case 3:
      // Chapter 4: Inside transformers — causal attention arcs + token mosaic
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          {/* Upper attention weight mosaic (lower triangular causal mask) */}
          <g transform="translate(36 28)">
            {Array.from({ length: 6 }, (_, r) =>
              Array.from({ length: 6 }, (_, c) => {
                const masked = c > r;
                const w = masked
                  ? 0
                  : r === c
                    ? 0.85
                    : Math.max(0.14, 0.72 - (r - c) * 0.14);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 24}
                    y={r * 20}
                    width="19"
                    height="15"
                    rx="3.5"
                    fill={
                      masked
                        ? "rgba(255,255,255,0.06)"
                        : c === 1 && r >= 3
                          ? `rgba(255,213,126,${w})`
                          : `rgba(255,255,255,${w})`
                    }
                  />
                );
              }),
            )}
          </g>
          {/* Token nodes along bottom */}
          {[46, 84, 122, 160, 198, 236].map((x, i) => (
            <g key={x}>
              <circle
                cx={x}
                cy="222"
                r={i === 4 ? 7 : 5}
                fill={i === 4 ? "#ffd57e" : "rgba(255,255,255,0.72)"}
              />
              {i < 4 && (
                <path
                  d={`M ${x} 217 Q ${(x + 198) / 2} ${156 - (4 - i) * 14}, 198 215`}
                  fill="none"
                  stroke={i === 1 ? "#ffd57e" : "rgba(255,255,255,0.34)"}
                  strokeWidth={i === 1 ? 2.2 : 1.3}
                />
              )}
            </g>
          ))}
        </svg>
      );

    case 4:
      // Chapter 5: LLM engineering — frozen base matrix + slim LoRA low-rank ribbons
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          {/* Frozen base weight slab */}
          <rect
            x="32"
            y="44"
            width="112"
            height="168"
            rx="14"
            fill="rgba(255,255,255,0.1)"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1.5"
          />
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 4 }, (_, c) => (
              <rect
                key={`${r}-${c}`}
                x={46 + c * 22}
                y={60 + r * 24}
                width="14"
                height="14"
                rx="3"
                fill="rgba(255,255,255,0.18)"
              />
            )),
          )}
          {/* Plus connector */}
          <path d="M 157 128 L 171 128 M 164 121 L 164 135" stroke="rgba(255,255,255,0.75)" strokeWidth="2.2" strokeLinecap="round" />
          {/* LoRA factorized slim matrices A & B */}
          <rect
            x="184"
            y="44"
            width="28"
            height="168"
            rx="10"
            fill="rgba(255,213,126,0.28)"
            stroke="#ffd57e"
            strokeWidth="1.6"
          />
          <rect
            x="220"
            y="96"
            width="32"
            height="64"
            rx="10"
            fill="rgba(255,213,126,0.78)"
          />
          {/* Subtle quantized flow lines */}
          <path d="M 88 226 L 88 242 M 198 226 L 198 242" stroke="rgba(255,255,255,0.3)" strokeWidth="1.4" />
          <path d="M 88 234 L 236 234 L 236 170" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" strokeDasharray="3 4" />
        </svg>
      );

    case 5:
      // Chapter 6: Vision, agents & safety — ViT patch grid radiating through shield arc
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          {/* Optical concentric shield arcs */}
          <path d="M 192 26 A 106 106 0 0 1 192 234" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <path d="M 206 50 A 82 82 0 0 1 206 210" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="2" />
          {/* 4x4 tilted patch grid */}
          <g transform="translate(26 52)">
            {Array.from({ length: 4 }, (_, r) =>
              Array.from({ length: 4 }, (_, c) => {
                const hot = (r === 1 && c === 2) || (r === 2 && c === 1);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 32}
                    y={r * 32}
                    width="26"
                    height="26"
                    rx="5"
                    fill={
                      hot
                        ? "rgba(255,222,158,0.85)"
                        : `rgba(255,255,255,${0.12 + ((r + c) % 3) * 0.08})`
                    }
                    stroke="rgba(255,255,255,0.24)"
                    strokeWidth="1"
                  />
                );
              }),
            )}
          </g>
          {/* Signal beams passing to guardrail aperture */}
          <path d="M 156 97 L 234 128 M 156 129 L 234 128 M 156 161 L 234 128" stroke="rgba(255,255,255,0.34)" strokeWidth="1.3" />
          <circle cx="234" cy="128" r="10" fill="none" stroke="#ffdf9c" strokeWidth="1.8" />
          <circle cx="234" cy="128" r="4" fill="#ffdf9c" />
        </svg>
      );

    default:
      // Chapter 7: Deep mastery — scaling law Pareto frontier + summit vertex
      return (
        <svg viewBox="0 0 280 260" className="atlas-art-svg" aria-hidden="true">
          {/* Fine logarithmic grid */}
          {[46, 86, 126, 166, 206].map((y) => (
            <line key={`y-${y}`} x1="28" y1={y} x2="254" y2={y} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          ))}
          {[48, 96, 144, 192, 240].map((x) => (
            <line key={`x-${x}`} x1={x} y1="28" x2={x} y2="222" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          ))}
          {/* Shaded Pareto envelope */}
          <path
            d="M 32 216 Q 76 112, 144 82 T 248 44 L 248 222 L 32 222 Z"
            fill="rgba(255,255,255,0.08)"
          />
          {/* Secondary iso-curve */}
          <path
            d="M 52 220 Q 108 150, 178 118 T 250 86"
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          {/* Primary frontier curve */}
          <path
            d="M 32 216 Q 76 112, 144 82 T 248 44"
            fill="none"
            stroke="#ffe09e"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Summit node */}
          <circle cx="248" cy="44" r="18" fill="none" stroke="rgba(255,224,158,0.28)" strokeWidth="1.2" />
          <circle cx="248" cy="44" r="9" fill="none" stroke="rgba(255,224,158,0.62)" strokeWidth="1.5" />
          <circle cx="248" cy="44" r="4.5" fill="#ffe09e" />
          {[
            [72, 142],
            [144, 82],
            [196, 59],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.6" fill="#ffffff" />
          ))}
        </svg>
      );
  }
}

export interface ElevationNode {
  id: string;
  num: number;
  label: string;
  done: number;
  total: number;
  isCurrent: boolean;
  track: 0 | 1 | 2;
}

const ELEV_POINTS: [number, number][] = [
  [36, 152],
  [98, 128],
  [162, 114],
  [226, 86],
  [292, 72],
  [358, 50],
  [424, 30],
];

export function AtlasElevationMap({
  nodes,
  onJump,
}: {
  nodes: ElevationNode[];
  onJump: (chapterId: string) => void;
}) {
  const pathD = ELEV_POINTS.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = ELEV_POINTS[i - 1];
    const cx = (px + x) / 2;
    return `${acc} C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`;
  }, "");

  const fillD = `${pathD} L 424 180 L 36 180 Z`;

  return (
    <div className="atlas-elev-wrap">
      <svg
        viewBox="0 0 460 184"
        className="atlas-elev-svg"
        role="img"
        aria-label="Seven-chapter progression elevation map"
      >
        <defs>
          <linearGradient id="atlas-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.01)" />
          </linearGradient>
          <linearGradient id="atlas-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8ef0c7" />
            <stop offset="55%" stopColor="#c4e6f2" />
            <stop offset="100%" stopColor="#ffd78c" />
          </linearGradient>
        </defs>

        {/* Subtle topographic iso-lines */}
        {[58, 98, 138].map((y) => (
          <line
            key={y}
            x1="14"
            y1={y}
            x2="446"
            y2={y}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
            strokeDasharray="2 6"
          />
        ))}

        {/* Filled ridge */}
        <path d={fillD} fill="url(#atlas-area)" />
        {/* Main journey spine */}
        <path
          d={pathD}
          fill="none"
          stroke="url(#atlas-line)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Clickable chapter stations */}
        {nodes.slice(0, ELEV_POINTS.length).map((n, i) => {
          const [x, y] = ELEV_POINTS[i];
          const complete = n.total > 0 && n.done >= n.total;
          return (
            <g
              key={n.id}
              className={
                "atlas-station" +
                (n.isCurrent ? " is-now" : complete ? " is-done" : "")
              }
              onClick={() => onJump(n.id)}
            >
              <title>{`${n.num}. ${n.label}`}</title>
              <line
                x1={x}
                y1={y}
                x2={x}
                y2="168"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
              />
              {n.isCurrent && (
                <circle
                  cx={x}
                  cy={y}
                  r="14"
                  fill="rgba(255,255,255,0.16)"
                  stroke="rgba(255,255,255,0.52)"
                  strokeWidth="1.2"
                  className="atlas-station-pulse"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={n.isCurrent ? 7.5 : complete ? 6.5 : 5}
                fill={
                  n.isCurrent
                    ? "#ffffff"
                    : complete
                      ? "#8ef0c7"
                      : "rgba(11,64,46,0.9)"
                }
                stroke="#ffffff"
                strokeWidth={n.isCurrent ? 2.4 : 1.6}
              />
              <text
                x={x}
                y={y - 16}
                textAnchor="middle"
                className="atlas-station-num"
              >
                {n.num}
              </text>
            </g>
          );
        })}

        {/* Quiet start / summit anchors */}
        <text x="36" y="178" textAnchor="start" className="atlas-elev-cap">
          Zero
        </text>
        <text x="424" y="178" textAnchor="end" className="atlas-elev-cap">
          Frontier
        </text>
      </svg>
    </div>
  );
}
