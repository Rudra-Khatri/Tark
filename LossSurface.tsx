import { useLayoutEffect, useRef, useState } from "react";
import { MoveHorizontal, Pause, Play } from "lucide-react";

const steps = 48;
const cycle = 16000;
const grid = Array.from({ length: steps + 1 }, (_, i) => i / steps);
const wrap = (value: number) => ((value % cycle) + cycle) % cycle;

function draw(svg: SVGSVGElement, time: number) {
  const phase = time * ((2 * Math.PI) / cycle);
  const sway = Math.sin(phase);
  const wave = Math.sin(2 * phase);
  const centerU = 0.54 + 0.11 * sway;
  const centerV = 0.31 - 0.09 * sway;
  const rise = 163 + 39 * Math.cos(phase);
  const shoulder = 133 + 33 * wave;
  const ridge = 96 - 21 * Math.cos(3 * phase);

  function project(u: number, v: number) {
    const peak = (x: number, y: number, width: number) =>
      Math.exp(-((u - x) ** 2 + (v - y) ** 2) / width);
    const height =
      rise * peak(centerU, centerV, 0.046 + 0.01 * wave) +
      shoulder * peak(0.19 + 0.06 * wave, 0.73 + 0.06 * sway, 0.043) +
      ridge * peak(0.92 - 0.09 * (1 - Math.cos(phase)), 0.83, 0.04) +
      28 * Math.cos(5 * u + 2 * v - phase) ** 2;
    const x = 300 + 280 * u - 268 * v;
    const y = 165 + 106 * u + 128 * v - height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }

  // Paint strips back to front so the nearer slopes hide the grid behind them.
  const rows = grid.map((v) => grid.map((u) => project(u, v)));
  const strips = svg.querySelectorAll(".mesh-strip");
  strips.forEach((strip, j) => {
    const back = rows[j];
    const front = rows[j + 1];
    const edges = front.map((point, i) => `M${back[i]}L${point}`).join("");
    const farEdge = `M${back.join(" ")}`;
    strip.firstElementChild.setAttribute(
      "d",
      `${farEdge}L${[...front].reverse().join(" ")}Z`,
    );
    strip.lastElementChild.setAttribute("d", farEdge + edges);
  });
  svg
    .querySelector(".mesh-front")
    .setAttribute("d", `M${rows[steps].join(" ")}`);
  svg
    .querySelector(".mesh-guides")
    .setAttribute(
      "d",
      `M32 305L${rows[steps][0]} M312 411L${rows[steps][steps]} M580 283L${rows[0][steps]}`,
    );
  svg
    .querySelector(".mesh-marker")
    .setAttribute("transform", `translate(${project(centerU, centerV)})`);
  svg.setAttribute("aria-valuenow", String(Math.round((time / cycle) * 100)));
}

export function LossSurface({
  reduceMotion,
  lang,
}: {
  reduceMotion: boolean;
  lang: number;
}) {
  const plot = useRef<SVGSVGElement>(null);
  const time = useRef(0);
  const drag = useRef<{
    id: number;
    x: number;
    start: number;
    width: number;
  } | null>(null);
  const [paused, setPaused] = useState(
    () =>
      reduceMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const t3 = (en: string, hi: string, mix: string) => [en, hi, mix][lang] || en;

  useLayoutEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion = () => {
      if (preference.matches || reduceMotion) setPaused(true);
    };
    respectMotion();
    preference.addEventListener("change", respectMotion);
    return () => preference.removeEventListener("change", respectMotion);
  }, [reduceMotion]);

  useLayoutEffect(() => {
    const svg = plot.current;
    draw(svg, time.current);
    if (paused) return;

    let frame = 0;
    let last = 0;
    let visible = false;
    function tick(now: number) {
      if (now - last >= 32) {
        if (!drag.current && last) {
          time.current = wrap(time.current + Math.min(now - last, 80));
          draw(svg, time.current);
        }
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(svg);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [paused]);

  const action = paused
    ? t3("Play animation", "चलाएँ", "Chalao")
    : t3("Pause animation", "रोकें", "Roko");
  return (
    <div className="loss-surface">
      <svg
        ref={plot}
        viewBox="0 -34 610 468"
        className="loss-plot"
        fill="none"
        tabIndex={0}
        role="slider"
        aria-label={t3(
          "Loss surface animation progress",
          "लॉस ग्राफ़ की स्थिति",
          "Loss graph animation progress",
        )}
        aria-valuemin={0}
        aria-valuemax={100}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            start: time.current,
            width: e.currentTarget.getBoundingClientRect().width,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          time.current = wrap(d.start + ((e.clientX - d.x) / d.width) * cycle);
          draw(e.currentTarget, time.current);
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onKeyDown={(e) => {
          const next = {
            ArrowRight: time.current + cycle / 20,
            ArrowUp: time.current + cycle / 20,
            ArrowLeft: time.current - cycle / 20,
            ArrowDown: time.current - cycle / 20,
            Home: 0,
            End: cycle,
          }[e.key];
          if (next === undefined) return;
          e.preventDefault();
          setPaused(true);
          time.current = Math.max(0, Math.min(cycle, next));
          draw(e.currentTarget, time.current);
        }}
      >
        <g stroke="currentColor">
          <path d="M32 305 312 411 580 283" />
          <path className="mesh-guides" strokeDasharray="3 5" />
          <path d="M26 305h12 M312 405v12 M574 283h12" />
        </g>
        <g stroke="var(--plot-line)" strokeWidth="1.05" strokeLinejoin="round">
          {grid.slice(1).map((_, i) => (
            <g className="mesh-strip" key={i}>
              <path fill="var(--plot-ground)" stroke="none" />
              <path />
            </g>
          ))}
          <path className="mesh-front" />
        </g>
        <g className="mesh-marker">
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
      <div className="plot-tools">
        <MoveHorizontal aria-hidden="true" />
        <span>{t3("Drag to reshape", "बदलने के लिए खींचें", "Badalne ke liye drag karo")}</span>
        <button
          type="button"
          aria-label={action}
          title={action}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
    </div>
  );
}
