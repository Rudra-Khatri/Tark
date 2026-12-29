import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";
import { TarkLogo } from "./TarkLogo";

interface TourStep {
  route: string;
  tag: string;
  target: string;
  fallback?: string;
  title: [string, string, string];
  body: [string, string, string];
}

const STEPS: TourStep[] = [
  {
    route: "Home",
    tag: "HOME",
    target: '[data-tour="home-stage"]',
    title: ["Live claim", "लाइव दावा", "Live claim"],
    body: ["Judge, explain, or debug.", "जाँचें, समझाएँ या सुधारें।", "Judge, explain ya debug karo."],
  },
  {
    route: "Home",
    tag: "MODES",
    target: '[data-tour="home-modes"]',
    title: ["Four modes", "चार मोड", "Chaar modes"],
    body: ["Claims, pipelines, dialogue, confidence.", "दावे, पाइपलाइन, संवाद, भरोसा।", "Claims, pipelines, dialogue, confidence."],
  },
  {
    route: "Home",
    tag: "DAILY 5",
    target: '[data-tour="home-daily"]',
    title: ["Daily 5", "डेली 5", "Daily 5"],
    body: ["Five quick targeted reviews.", "पाँच तेज़ अभ्यास।", "Paanch quick reviews."],
  },
  {
    route: "Home",
    tag: "TOPICS",
    target: '[data-tour="home-topics"]',
    title: ["Topics & history", "विषय और इतिहास", "Topics aur history"],
    body: ["Pick any topic or Recent.", "कोई विषय या हाल के सवाल।", "Topic ya Recent chuno."],
  },
  {
    route: "Practice",
    tag: "PRACTICE",
    target: '[data-tour="practice-panel"]',
    title: ["Session setup", "सत्र सेटअप", "Session setup"],
    body: ["Mode, topic, and level.", "मोड, विषय और स्तर।", "Mode, topic aur level."],
  },
  {
    route: "Notebook",
    tag: "NOTEBOOK",
    target: '[data-tour="notebook-tabs"]',
    title: ["Notebook", "नोटबुक", "Notebook"],
    body: ["Due reviews and saved notes.", "दोहराव और सहेजे सवाल।", "Reviews aur saved notes."],
  },
  {
    route: "Notes",
    tag: "NOTES",
    target: '[data-tour="notes-panel"]',
    title: ["Study notes", "नोट्स", "Study notes"],
    body: ["Quiz yourself from PDFs.", "PDF से सवाल बनाएँ।", "PDF se quiz banao."],
  },
  {
    route: "Progress",
    tag: "PROGRESS",
    target: '[data-tour="progress-head"]',
    title: ["Progress", "प्रगति", "Progress"],
    body: ["Accuracy, scores, and mastery.", "सटीकता, स्कोर और प्रगति।", "Accuracy, score aur mastery."],
  },
];

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 8;


function getTargetRect(step: TourStep): { el: Element | null; rect: Rect } {
  const candidates = [step.target, step.fallback || "", ".app-main", "body"].filter(
    Boolean,
  );
  for (const sel of candidates) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) {
      return {
        el,
        rect: {
          x: r.left - PAD,
          y: r.top - PAD,
          w: r.width + PAD * 2,
          h: r.height + PAD * 2,
        },
      };
    }
  }
  return {
    el: null,
    rect: {
      x: window.innerWidth / 2 - 120,
      y: window.innerHeight / 2 - 60,
      w: 240,
      h: 120,
    },
  };
}

export function Tutorial({
  mode,
  lang,
  currentRoute,
  reduceMotion,
  onStartTour,
  onNavigate,
  onFinish,
}: {
  mode: "invite" | "active";
  lang: number;
  currentRoute: string;
  reduceMotion: boolean;
  onStartTour: () => void;
  onNavigate: (route: string) => void;
  onFinish: (returnHome: boolean) => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const dockRef = useRef<HTMLDivElement>(null);
  const [tagInside, setTagInside] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(0);
  const navRef = useRef(onNavigate);
  const finishRef = useRef(onFinish);
  navRef.current = onNavigate;
  finishRef.current = onFinish;
  stepRef.current = stepIdx;

  const lastFrame = useRef<Rect | null>(null);

  const applyDOM = (s: Rect) => {
    const f = frameRef.current;
    if (!f) return;
    lastFrame.current = s;
    f.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
    f.style.width = `${Math.max(0, s.w).toFixed(1)}px`;
    f.style.height = `${Math.max(0, s.h).toFixed(1)}px`;
  };

  useLayoutEffect(() => {
    if (mode !== "active") {
      lastFrame.current = null;
      setStepIdx(0);
      return;
    }
    const step = STEPS[stepIdx];
    if (currentRoute !== step.route) {
      navRef.current(step.route);
      return;
    }

    const dock = dockRef.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let raf = 0;
    let moving = false;
    const follow = () => {
      if (moving) return;
      const { rect } = getTargetRect(step);
      applyDOM(rect);
      setTagInside(rect.y < 34);
    };

    const aim = () => {
      cancelAnimationFrame(raf);
      const reserve = dock.offsetHeight + parseFloat(getComputedStyle(dock).bottom);
      root.style.setProperty("--tour-reserve", reserve + "px");
      const { rect } = getTargetRect(step);
      const startY = window.scrollY;
      const available = window.innerHeight - reserve - 16;
      const top = Math.max(36, (available - rect.h) / 2);
      const fits = rect.y >= 34 && rect.y + rect.h <= available;
      const limit = Math.max(0, root.scrollHeight - window.innerHeight);
      const endY = fits ? startY : Math.min(limit, Math.max(0, startY + rect.y - top));
      const dest = { ...rect, y: rect.y + startY - endY };
      const from = lastFrame.current ?? rect;
      setTagInside(dest.y < 34);

      // Use one clock for scrolling and framing, including interrupted steps.
      const instant = reduceMotion || motion.matches || root.classList.contains("still");
      const duration = instant ? 0 : 360 + Math.min(220, Math.abs(endY - startY) / 4);
      const start = performance.now();
      moving = true;
      const tick = (now: number) => {
        const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
        const k = t * t * (3 - 2 * t);
        window.scrollTo(0, startY + (endY - startY) * k);
        if (t === 1) {
          moving = false;
          follow();
          return;
        }
        applyDOM({
          x: from.x + (dest.x - from.x) * k,
          y: from.y + (dest.y - from.y) * k,
          w: from.w + (dest.w - from.w) * k,
          h: from.h + (dest.h - from.h) * k,
        });
        raf = requestAnimationFrame(tick);
      };
      tick(start);
    };

    const interrupt = () => {
      if (!moving) return;
      cancelAnimationFrame(raf);
      moving = false;
      follow();
    };
    aim();
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchmove", interrupt, { passive: true });
    window.addEventListener("resize", aim);
    motion.addEventListener("change", aim);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchmove", interrupt);
      window.removeEventListener("resize", aim);
      motion.removeEventListener("change", aim);
      root.style.removeProperty("--tour-reserve");
    };
  }, [mode, stepIdx, currentRoute, reduceMotion, lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode === "invite") {
        if (e.key === "Escape") finishRef.current(false);
        return;
      }
      if (e.key === "Enter" && e.target instanceof HTMLButtonElement && dockRef.current?.contains(e.target)) return;
      if (e.key === "Escape") {
        finishRef.current(false);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (stepRef.current < STEPS.length - 1) setStepIdx(stepRef.current + 1);
        else finishRef.current(true);
      } else if (e.key === "ArrowLeft") {
        if (stepRef.current > 0) setStepIdx(stepRef.current - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  if (mode === "invite") {
    return (
      <aside className="tour-invite" role="dialog" aria-labelledby="invite-title">
        <div className="tour-invite-top">
          <div className="tour-invite-brand">
            <TarkLogo size={18} />
            <span id="invite-title">
              {["Want a quick tour?", "छोटा टूर देखें?", "Quick tour chahiye?"][lang]}
            </span>
          </div>
          <button
            type="button"
            className="hud-x"
            aria-label={["Dismiss", "बंद करें", "Band karo"][lang]}
            onClick={() => finishRef.current(false)}
          >
            <X />
          </button>
        </div>
        <p>
          {["8 stops · ~30s", "8 हिस्से · ~30 सेकंड", "8 stops · ~30s"][lang]}
        </p>
        <div className="tour-invite-actions">
          <button
            type="button"
            className="hud-ghost"
            onClick={() => finishRef.current(false)}
          >
            {["Not now", "अभी नहीं", "Abhi nahi"][lang]}
          </button>
          <button
            type="button"
            className="hud-primary"
            onClick={onStartTour}
          >
            <Compass />
            {["Take tour", "टूर शुरू करें", "Tour lo"][lang]}
            <ArrowRight />
          </button>
        </div>
      </aside>
    );
  }

  const st = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;
  const pct = ((stepIdx + 1) / STEPS.length) * 100;

  return (
    <div
      className="spot-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hud-title"
    >
      <div className="spot-shield" />

      <div className="spot-frame" ref={frameRef} aria-hidden="true">
        <span className={"spot-tag" + (tagInside ? " is-inside" : "")} key={stepIdx}>
          {String(stepIdx + 1).padStart(2, "0")} · {st.tag}
        </span>
        <span className="spot-corner is-tl" />
        <span className="spot-corner is-tr" />
        <span className="spot-corner is-bl" />
        <span className="spot-corner is-br" />
      </div>

      <div className="tour-hud" ref={dockRef}>
        <div className="hud-rail" aria-hidden="true">
          <i style={{ transform: `scaleX(${pct / 100})` }} />
        </div>

        <div className="hud-content" aria-live="polite" aria-atomic="true">
          <div className="hud-index">
            <b>{String(stepIdx + 1).padStart(2, "0")}</b>
            <span>/{String(STEPS.length).padStart(2, "0")}</span>
          </div>

          <div className="hud-copy" key={stepIdx}>
            <h3 id="hud-title">{st.title[lang] || st.title[0]}</h3>
            <p>{st.body[lang] || st.body[0]}</p>
          </div>

          <div className="hud-actions">
          <button
            type="button"
            className="hud-icon"
            disabled={stepIdx === 0}
            aria-label={["Prev", "पिछला", "Peeche"][lang]}
            onClick={() => setStepIdx(stepIdx - 1)}
          >
              <ArrowLeft />
            </button>
            {isLast ? (
              <button
                type="button"
                className="hud-primary"
                onClick={() => finishRef.current(true)}
              >
                <Check />
                {["Done", "समाप्त", "Done"][lang]}
              </button>
            ) : (
              <button
                type="button"
                className="hud-primary"
                onClick={() => setStepIdx(stepIdx + 1)}
              >
                {["Next", "आगे", "Aage"][lang]}
                <ArrowRight />
              </button>
            )}
            <button
              type="button"
              className="hud-x"
              aria-label={["Skip", "छोड़ें", "Skip"][lang]}
              onClick={() => finishRef.current(false)}
            >
              <X />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
