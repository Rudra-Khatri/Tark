// Draw the surface in strips, back to front, so the nearer slopes hide the grid behind them.
const steps = 48;
function project(u: number, v: number) {
  const peak = (x: number, y: number, width: number) =>
    Math.exp(-((u - x) ** 2 + (v - y) ** 2) / width);
  const height =
    202 * peak(0.54, 0.31, 0.046) +
    132 * peak(0.19, 0.73, 0.043) +
    75 * peak(0.92, 0.83, 0.04) +
    28 * Math.cos(5 * u + 2 * v) ** 2;
  return [300 + 280 * u - 268 * v, 165 + 106 * u + 128 * v - height]
    .map((n) => n.toFixed(1))
    .join(",");
}
const rows = Array.from({ length: steps + 1 }, (_, j) =>
  Array.from({ length: steps + 1 }, (_, i) => project(i / steps, j / steps)),
);
const mesh = rows.slice(1).map((row, j) => {
  const back = rows[j];
  const edges = row.map((point, i) => `M${back[i]}L${point}`).join("");
  return (
    <g key={j}>
      <path
        d={`M${back.join(" ")}L${[...row].reverse().join(" ")}Z`}
        fill="var(--plot-ground)"
        stroke="none"
      />
      <path d={`M${back.join(" ")}${edges}`} />
    </g>
  );
});

export function LossSurface() {
  return (
    <svg
      className="loss-surface"
      viewBox="0 -34 610 468"
      aria-hidden="true"
      fill="none"
    >
      <g stroke="currentColor" strokeWidth="1">
        <path d="M32 305 312 411 580 283" />
        <path
          d={`M32 305L${rows[steps][0]} M312 411L${rows[steps][steps]} M580 283L${rows[0][steps]}`}
          strokeDasharray="3 5"
        />
        <path d="M26 305h12 M312 405v12 M574 283h12" />
      </g>
      <g stroke="var(--plot-line)" strokeWidth="1.05" strokeLinejoin="round">
        {mesh}
        <path d={`M${rows[steps].join(" ")}`} />
      </g>
      <g transform={`translate(${rows[15][26]})`}>
        <path d="M0 0 38 -31H114" stroke="currentColor" />
        <text x="77" y="-40" textAnchor="middle">
          L(θ)
        </text>
        <circle
          r="7"
          fill="var(--bad)"
          stroke="var(--plot-ground)"
          strokeWidth="2"
        />
      </g>
      <text x="137" y="375">
        θ₁
      </text>
      <text x="449" y="369">
        θ₂
      </text>
    </svg>
  );
}
