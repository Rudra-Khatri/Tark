import { useLayoutEffect, useRef, useState } from "react";
import { MoveHorizontal, Pause, Play } from "lucide-react";

const steps = 48;
const rowLen = steps + 1;
const cycle = 16000;
const VB_W = 610;
const VB_H = 468;
const VB_TOP = -34;

// Preallocated coordinate buffers eliminate per-frame string/array GC pressure.
const px = new Float32Array(rowLen * rowLen);
const py = new Float32Array(rowLen * rowLen);

const wrap = (value: number) => ((value % cycle) + cycle) % cycle;

interface Palette {
  ink: string;
  line: string;
  ground: string;
  bad: string;
  font: string;
}

function resolveCssVar(cs: CSSStyleDeclaration, raw: string): string {
  let cur = raw.trim();
  for (let i = 0; i < 6; i++) {
    const m = cur.match(/^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/);
    if (!m) return cur;
    cur = cs.getPropertyValue(m[1]).trim() || (m[2] || "").trim();
  }
  return cur;
}

function readPalette(canvas: HTMLCanvasElement): Palette {
  const wrapEl = canvas.parentElement || canvas;
  const cs = getComputedStyle(wrapEl);
  const ccs = getComputedStyle(canvas);
  const ink = cs.color || "#4a4d57";
  const line = resolveCssVar(cs, cs.getPropertyValue("--plot-line")) || ink;
  const ground =
    resolveCssVar(cs, cs.getPropertyValue("--plot-ground")) || "#f7f7f4";
  const bad = resolveCssVar(cs, cs.getPropertyValue("--bad")) || "#c82824";
  const mono = ccs.fontFamily || "ui-monospace, monospace";
  return { ink, line, ground, bad, font: `500 18px ${mono}` };
}

function drawSurface(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  time: number,
) {
  const scale = canvas.width / VB_W;
  if (!(scale > 0)) return;

  ctx.setTransform(scale, 0, 0, scale, 0, -VB_TOP * scale);
  ctx.clearRect(0, VB_TOP, VB_W, VB_H);

  const phase = time * ((2 * Math.PI) / cycle);
  const sway = Math.sin(phase);
  const wave = Math.sin(2 * phase);
  const centerU = 0.54 + 0.11 * sway;
  const centerV = 0.31 - 0.09 * sway;
  const rise = 163 + 39 * Math.cos(phase);
  const shoulder = 133 + 33 * wave;
  const ridge = 96 - 21 * Math.cos(3 * phase);
  const sx = 0.19 + 0.06 * wave;
  const sy = 0.73 + 0.06 * sway;
  const rx = 0.92 - 0.09 * (1 - Math.cos(phase));
  const w1 = 1 / (0.046 + 0.01 * wave);
  const w2 = 1 / 0.043;
  const w3 = 1 / 0.04;

  const projectX = (u: number, v: number) => 300 + 280 * u - 268 * v;
  const projectY = (u: number, v: number) => {
    const du1 = u - centerU;
    const dv1 = v - centerV;
    const du2 = u - sx;
    const dv2 = v - sy;
    const du3 = u - rx;
    const dv3 = v - 0.83;
    const c = Math.cos(5 * u + 2 * v - phase);
    const height =
      rise * Math.exp(-(du1 * du1 + dv1 * dv1) * w1) +
      shoulder * Math.exp(-(du2 * du2 + dv2 * dv2) * w2) +
      ridge * Math.exp(-(du3 * du3 + dv3 * dv3) * w3) +
      28 * c * c;
    return 165 + 106 * u + 128 * v - height;
  };

  for (let j = 0; j < rowLen; j++) {
    const v = j / steps;
    const rowOff = j * rowLen;
    for (let i = 0; i < rowLen; i++) {
      const u = i / steps;
      const idx = rowOff + i;
      px[idx] = projectX(u, v);
      py[idx] = projectY(u, v);
    }
  }

  // Axes & ticks
  ctx.lineWidth = 1;
  ctx.lineJoin = "miter";
  ctx.strokeStyle = palette.ink;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(32, 305);
  ctx.lineTo(312, 411);
  ctx.lineTo(580, 283);
  ctx.moveTo(26, 305);
  ctx.lineTo(38, 305);
  ctx.moveTo(312, 405);
  ctx.lineTo(312, 417);
  ctx.moveTo(574, 283);
  ctx.lineTo(586, 283);
  ctx.stroke();

  // Dashed projection guides to outer mesh corners
  const bl = steps * rowLen;
  const br = bl + steps;
  const tr = steps;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(32, 305);
  ctx.lineTo(px[bl], py[bl]);
  ctx.moveTo(312, 411);
  ctx.lineTo(px[br], py[br]);
  ctx.moveTo(580, 283);
  ctx.lineTo(px[tr], py[tr]);
  ctx.stroke();

  // Paint strips back to front so nearer slopes occlude ridges behind them
  ctx.setLineDash([]);
  ctx.fillStyle = palette.ground;
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1.05;
  ctx.lineJoin = "round";

  for (let j = 0; j < steps; j++) {
    const back = j * rowLen;
    const front = back + rowLen;

    ctx.beginPath();
    ctx.moveTo(px[back], py[back]);
    for (let i = 1; i < rowLen; i++) {
      ctx.lineTo(px[back + i], py[back + i]);
    }
    for (let i = steps; i >= 0; i--) {
      ctx.lineTo(px[front + i], py[front + i]);
    }
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(px[back], py[back]);
    for (let i = 1; i < rowLen; i++) {
      ctx.lineTo(px[back + i], py[back + i]);
    }
    for (let i = 0; i < rowLen; i++) {
      ctx.moveTo(px[back + i], py[back + i]);
      ctx.lineTo(px[front + i], py[front + i]);
    }
    ctx.stroke();
  }

  // Front ridge edge
  ctx.beginPath();
  ctx.moveTo(px[bl], py[bl]);
  for (let i = 1; i < rowLen; i++) {
    ctx.lineTo(px[bl + i], py[bl + i]);
  }
  ctx.stroke();

  // Marker & leader label L(θ)
  const mx = projectX(centerU, centerV);
  const my = projectY(centerU, centerV);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 1;
  ctx.lineJoin = "miter";
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(mx + 38, my - 31);
  ctx.lineTo(mx + 114, my - 31);
  ctx.stroke();

  ctx.font = palette.font;
  ctx.fillStyle = palette.ink;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.fillText("L(θ)", mx + 77, my - 40);

  ctx.beginPath();
  ctx.arc(mx, my, 7, 0, Math.PI * 2);
  ctx.fillStyle = palette.bad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.ground;
  ctx.stroke();

  // Axis labels
  ctx.fillStyle = palette.ink;
  ctx.textAlign = "left";
  ctx.fillText("θ₁", 137, 375);
  ctx.fillText("θ₂", 449, 369);

  canvas.setAttribute("aria-valuenow", String(Math.round((time / cycle) * 100)));
}

export function LossSurface({
  reduceMotion,
  lang,
  themeKey,
}: {
  reduceMotion: boolean;
  lang: number;
  themeKey?: number;
}) {
  const plot = useRef<HTMLCanvasElement>(null);
  const paletteRef = useRef<Palette | null>(null);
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

  const paintNow = (refreshPalette = false) => {
    const canvas = plot.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (refreshPalette || !paletteRef.current) {
      paletteRef.current = readPalette(canvas);
    }
    drawSurface(canvas, ctx, paletteRef.current, time.current);
  };

  useLayoutEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion = () => {
      if (preference.matches || reduceMotion) setPaused(true);
    };
    respectMotion();
    preference.addEventListener("change", respectMotion);
    return () => preference.removeEventListener("change", respectMotion);
  }, [reduceMotion]);

  // Repaint synchronously when theme changes so View Transitions capture exact end colors.
  useLayoutEffect(() => {
    paintNow(true);
  }, [themeKey]);

  useLayoutEffect(() => {
    const canvas = plot.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round((w * VB_H) / VB_W));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      paletteRef.current = readPalette(canvas);
      drawSurface(canvas, ctx, paletteRef.current, time.current);
    };

    resize();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    let active = true;
    document.fonts?.ready
      .then(() => {
        if (active) paintNow(true);
      })
      .catch(() => {});

    if (paused) {
      return () => {
        active = false;
        ro?.disconnect();
      };
    }

    let frame = 0;
    let last = 0;
    let visible = false;
    function tick(now: number) {
      if (now - last >= 32) {
        if (!drag.current && last) {
          time.current = wrap(time.current + Math.min(now - last, 80));
          if (!paletteRef.current) paletteRef.current = readPalette(canvas);
          drawSurface(canvas, ctx, paletteRef.current, time.current);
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
    observer.observe(canvas);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      ro?.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [paused]);

  const action = paused
    ? t3("Play animation", "चलाएँ", "Chalao")
    : t3("Pause animation", "रोकें", "Roko");
  return (
    <div className="loss-surface">
      <canvas
        ref={plot}
        width={VB_W}
        height={VB_H}
        className="loss-plot"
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
          paintNow();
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
          paintNow();
        }}
      />
      <div className="plot-tools">
        <MoveHorizontal aria-hidden="true" />
        <span>
          {t3("Drag to inspect loss surface", "लॉस सतह देखने के लिए खींचें", "Loss surface dekhne ke liye drag karo")}
        </span>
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
