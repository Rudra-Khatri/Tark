import { useEffect, useRef } from "react";

interface HalftoneWaveProps {
  className?: string;
  /** Force dark-surface mineral/emerald ink (used inside always-dark close band) */
  forceDark?: boolean;
  /** Grid step in CSS pixels (smaller for pills, larger for cards) */
  step?: number;
  /** Base dot radius multiplier */
  dotScale?: number;
  /** Softness of outer wave falloff */
  vignette?: boolean;
  reduceMotion?: boolean;
}

/**
 * Living wavy halftone moiré field tuned to Tark's botanical emerald,
 * sage-teal, and warm ivory/charcoal palette.
 */
export function HalftoneWave({
  className = "",
  forceDark = false,
  step = 5.5,
  dotScale = 1,
  vignette = true,
  reduceMotion = false,
}: HalftoneWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isStill = () =>
      reduceMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("still");

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      const dark = forceDark || document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, w, h);

      // Subtle velvet tinted field backing
      if (dark) {
        ctx.fillStyle = "rgba(18, 22, 20, 0.9)";
      } else {
        ctx.fillStyle = "rgba(239, 239, 234, 0.92)";
      }
      ctx.fillRect(0, 0, w, h);

      const cols = Math.ceil(w / step) + 4;
      const rows = Math.ceil(h / step) + 4;
      const ox = -step * 2;
      const oy = -step * 2;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const invRx = 1 / Math.max(1, w * 0.58);
      const invRy = 1 / Math.max(1, h * 0.68);
      const freq = 0.048 / Math.max(0.75, step / 6);

      // Three subtly offset spectral bands echoing optical prism dispersion
      // in Tark's botanical palette (emerald, sea-teal, warm mineral sage)
      const channels: [number, string][] = dark
        ? [
            [-0.48, "#29a6a6"], // cool mineral teal offset
            [0.0, "#45c28e"],   // botanical emerald core
            [0.48, "#e6efd0"],  // warm pale sage-champagne crest
          ]
        : [
            [-0.42, "#1c6b70"], // muted slate-teal offset
            [0.0, "#0d6e4c"],   // botanical emerald core
            [0.42, "#6d8546"],  // warm olive-sage offset
          ];

      for (let r = 0; r < rows; r++) {
        const by = oy + r * step;
        for (let c = 0; c < cols; c++) {
          const bx = ox + c * step;

          // Smooth organic ridge + traveling diagonal swell
          const phase1 = bx * freq * 1.18 + by * freq * 0.92 - t * 1.3;
          const phase2 = bx * freq * 0.66 - by * freq * 1.1 + t * 0.9;
          const wv = Math.sin(phase1) * 0.62 + Math.cos(phase2) * 0.38;

          // Displace lattice so dots pinch into silky moiré contour ridges
          const disp = step * 0.44;
          const dx = Math.sin(by * freq * 1.35 + phase1) * disp;
          const dy = Math.cos(bx * freq * 1.25 - phase2) * disp;
          const px = bx + dx;
          const py = by + dy;

          // Elliptical aperture falloff so wave melts softly into rounded edges
          let mask = 1;
          if (vignette) {
            const nx = (px - cx) * invRx;
            const ny = (py - cy) * invRy;
            const d2 = nx * nx + ny * ny;
            mask = Math.max(0, 1 - d2 * 0.56);
            mask = mask * mask * (3 - 2 * mask);
          }

          // Diagonal illuminated crest envelope (matches reference velvet falloff)
          const band = 0.5 + 0.5 * Math.sin((px / w) * 3.1 - (py / h) * 2.1 + t * 0.72);
          const lum = (0.36 + 0.64 * band) * (0.44 + 0.56 * (0.5 + 0.5 * wv)) * mask;
          if (lum < 0.08) continue;

          const baseR = (0.58 + lum * 1.22) * (step / 5.5) * dotScale;
          const disperse = lum * 1.15 * (step / 5.5);

          for (let k = 0; k < 3; k++) {
            const [dir, color] = channels[k];
            ctx.globalAlpha = dark
              ? Math.min(0.96, lum * (k === 1 ? 0.92 : 0.6))
              : Math.min(0.86, lum * (k === 1 ? 0.72 : 0.46));
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(
              px + dir * disperse,
              py + dir * disperse * 0.55,
              baseR * (k === 1 ? 1 : 0.84),
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    resize();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const start = performance.now();
    draw(0.4);

    if (isStill()) {
      return () => {
        ro?.disconnect();
      };
    }

    let raf = 0;
    let visible = true;
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
          })
        : null;
    io?.observe(canvas);

    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden || now - last < 30) return;
      last = now;
      draw((now - start) * 0.001 + 0.4);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
    };
  }, [forceDark, step, dotScale, vignette, reduceMotion]);

  return <canvas ref={canvasRef} className={"halftone-wave " + className} aria-hidden="true" />;
}
