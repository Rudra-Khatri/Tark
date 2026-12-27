import { useLayoutEffect, useRef } from "react";

const MAG = 1.22;
const LERP = 0.14;
const SWEEP_DELAY = 380;
const SWEEP_MS = 780;

export function ProofLoupe({
  word,
  restX = 0.56,
  restY = 0.55,
  reduceMotion = false,
}: {
  word: string;
  restX?: number;
  restY?: number;
  reduceMotion?: boolean;
}) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const loupeRef = useRef<HTMLSpanElement>(null);
  const magGhostRef = useRef<HTMLSpanElement>(null);
  const magInkRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const loupe = loupeRef.current;
    const magGhost = magGhostRef.current;
    const magInk = magInkRef.current;
    if (!root || !loupe || !magGhost || !magInk) return;

    const host = (root.closest("h1") as HTMLElement | null) || root;
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isStill = () =>
      reduceMotion ||
      motionMq.matches ||
      Boolean(root.closest(".still"));

    let w = 0;
    let h = 0;
    let d = 0;
    let r = 0;
    let cx = 0;
    let cy = 0;
    let tx = 0;
    let ty = 0;
    let raf = 0;
    let sweepTimer = 0;
    let sweeping = false;
    let sweepStart = 0;
    let sweepFromX = 0;
    let ready = false;
    let active = true;

    const clamp = (v: number, lo: number, hi: number) =>
      Math.max(lo, Math.min(hi, v));

    const easeOutExpo = (t: number) =>
      t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);

    const paint = () => {
      if (!(w > 0 && h > 0 && d > 0)) return;
      const nx = cx / w - 0.5;
      const ny = cy / h - 0.5;
      const gx = 0.032 - nx * 0.026;
      const gy = -0.022 - ny * 0.018;
      const ox = (r - cx).toFixed(2);
      const oy = (r - cy).toFixed(2);
      const origin = `${cx.toFixed(2)}px ${cy.toFixed(2)}px`;
      loupe.style.transform = `translate3d(${(cx - r).toFixed(2)}px, ${(cy - r).toFixed(2)}px, 0)`;
      magInk.style.transformOrigin = origin;
      magInk.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${MAG})`;
      magGhost.style.transformOrigin = origin;
      magGhost.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${MAG}) translate3d(${gx.toFixed(4)}em, ${gy.toFixed(4)}em, 0)`;
    };

    const stopRaf = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const measure = (snap = false) => {
      const rr = root.getBoundingClientRect();
      const lr = loupe.getBoundingClientRect();
      w = rr.width;
      h = rr.height;
      d = lr.width || parseFloat(getComputedStyle(loupe).width) || 0;
      r = d / 2;
      if (!(w > 0 && h > 0 && d > 0)) return;
      tx = restX * w;
      ty = restY * h;
      if (snap || !ready) {
        cx = tx;
        cy = ty;
        ready = true;
      }
      magInk.style.width = `${w.toFixed(2)}px`;
      magInk.style.height = `${h.toFixed(2)}px`;
      magGhost.style.width = `${w.toFixed(2)}px`;
      magGhost.style.height = `${h.toFixed(2)}px`;
      paint();
      root.classList.add("is-ready");
    };

    const tick = (now: number) => {
      raf = 0;
      if (!active) return;

      if (sweeping) {
        const t = Math.min(1, (now - sweepStart) / SWEEP_MS);
        const e = easeOutExpo(t);
        cx = sweepFromX + (tx - sweepFromX) * e;
        cy = ty;
        paint();
        if (t < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          sweeping = false;
        }
        return;
      }

      const dx = tx - cx;
      const dy = ty - cy;
      if (Math.abs(dx) < 0.12 && Math.abs(dy) < 0.12) {
        cx = tx;
        cy = ty;
        paint();
        return;
      }
      cx += dx * LERP;
      cy += dy * LERP;
      paint();
      raf = requestAnimationFrame(tick);
    };

    const startRaf = () => {
      if (!raf && active) raf = requestAnimationFrame(tick);
    };

    const cancelSweep = () => {
      if (sweepTimer) {
        window.clearTimeout(sweepTimer);
        sweepTimer = 0;
      }
      sweeping = false;
    };

    const setTarget = (clientX: number, clientY: number, snap = false) => {
      const rr = root.getBoundingClientRect();
      if (!(rr.width > 0 && rr.height > 0)) return;
      w = rr.width;
      h = rr.height;
      const nextX = clamp(clientX - rr.left, 0.14 * w, 0.88 * w);
      const nextY = clamp(clientY - rr.top, 0.36 * h, 0.66 * h);
      tx = nextX;
      ty = nextY;
      if (snap || isStill()) {
        cx = tx;
        cy = ty;
        paint();
        return;
      }
      startRaf();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      cancelSweep();
      loupe.classList.remove("is-intro");
      loupe.classList.add("is-tracking");
      setTarget(e.clientX, e.clientY, false);
    };

    const onPointerLeave = () => {
      cancelSweep();
      loupe.classList.remove("is-tracking");
      if (!(w > 0 && h > 0)) return;
      tx = restX * w;
      ty = restY * h;
      if (isStill()) {
        cx = tx;
        cy = ty;
        paint();
        return;
      }
      startRaf();
    };

    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) return;
      cancelSweep();
      loupe.classList.remove("is-intro");
      loupe.classList.add("is-tracking");
      setTarget(e.clientX, e.clientY, isStill());
    };

    const onMotionChange = () => {
      if (isStill()) {
        cancelSweep();
        stopRaf();
        measure(true);
      }
    };

    measure(true);

    if (!isStill() && w > 0) {
      sweepFromX = 0.18 * w;
      cx = sweepFromX;
      cy = ty;
      paint();
      loupe.classList.add("is-intro");
      sweepTimer = window.setTimeout(() => {
        if (!active || isStill()) return;
        sweeping = true;
        sweepStart = performance.now();
        startRaf();
      }, SWEEP_DELAY);
    }

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => measure(false))
        : null;
    ro?.observe(root);

    document.fonts?.ready
      .then(() => {
        if (active) measure(true);
      })
      .catch(() => {});

    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("click", onClick);
    motionMq.addEventListener("change", onMotionChange);

    return () => {
      active = false;
      cancelSweep();
      stopRaf();
      ro?.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("click", onClick);
      motionMq.removeEventListener("change", onMotionChange);
    };
  }, [word, restX, restY, reduceMotion]);

  return (
    <span className="hero-flaw" ref={rootRef}>
      <span className="hero-flaw-base">{word}</span>
      <span className="hero-flaw-loupe" ref={loupeRef} aria-hidden="true">
        <span className="hero-flaw-glass">
          <svg
            className="hero-flaw-reticle"
            viewBox="0 0 100 100"
            fill="none"
          >
            <circle cx="50" cy="50" r="39" />
            <line x1="50" y1="0" x2="50" y2="27" />
            <line x1="50" y1="73" x2="50" y2="100" />
            <line x1="0" y1="50" x2="27" y2="50" />
            <line x1="73" y1="50" x2="100" y2="50" />
          </svg>
          <span className="hero-flaw-mag is-ghost" ref={magGhostRef}>
            {word}
          </span>
          <span className="hero-flaw-mag is-ink" ref={magInkRef}>
            {word}
          </span>
          <span className="hero-flaw-specular" />
        </span>
        <span className="hero-flaw-rim" />
        <svg className="hero-flaw-ticks" viewBox="0 0 100 100" fill="none">
          <line x1="50" y1="-8" x2="50" y2="1" />
          <line x1="50" y1="99" x2="50" y2="108" />
          <line x1="-8" y1="50" x2="1" y2="50" />
          <line x1="99" y1="50" x2="108" y2="50" />
          <polygon
            className="hero-flaw-prism"
            points="82,6 93,6 93,17"
          />
        </svg>
      </span>
    </span>
  );
}
