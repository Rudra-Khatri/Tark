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
    tag: "HOME · STAGE",
    target: '[data-tour="home-stage"]',
    title: [
      "Start with one live claim",
      "एक लाइव दावे से शुरू करें",
      "Ek live claim se shuru karo",
    ],
    body: [
      "Read the claim, identify the error, and explain your reasoning, or debug a pipeline step.",
      "दावा पढ़ें, गलती पकड़ें और कारण साबित करें, या टूटी पाइपलाइन सुधारें।",
      "Claim padho, galti pakdo aur reasoning explain karo, ya pipeline debug karo.",
    ],
  },
  {
    route: "Home",
    tag: "HOME · MODES",
    target: '[data-tour="home-modes"]',
    title: [
      "Four ways to train",
      "अभ्यास के चार तरीके",
      "Practice ke chaar modes",
    ],
    body: [
      "Critique claims, fix pipeline bugs step by step, teach Tark back, or test your confidence.",
      "दावा जाँचें, पाइपलाइन सुधारें, तर्क को सिखाएँ या भरोसा परखें।",
      "Claim check karo, pipeline bugs fix karo, Tark ko sikhao ya confidence test karo.",
    ],
  },
  {
    route: "Home",
    tag: "HOME · SPRINT",
    target: '[data-tour="home-daily"]',
    title: [
      "Daily 5 quick run",
      "डेली 5 तेज़ अभ्यास",
      "Daily 5 quick run",
    ],
    body: [
      "Short on time? Launch five targeted questions from due reviews and weaker topics.",
      "कम समय है? देय दोहराव और कमज़ोर विषयों से 5 तेज़ सवाल तुरंत चलाएँ।",
      "Time kam hai? Due reviews aur weak topics se 5 fast questions start karo.",
    ],
  },
  {
    route: "Home",
    tag: "HOME · TOPICS",
    target: '[data-tour="home-topics"]',
    title: [
      "Switch between topics and history",
      "विषय और इतिहास बदलें",
      "Topics aur history switch karo",
    ],
    body: [
      "Jump straight into any of the 16 ML topics below or switch to Recent to revisit your last checks.",
      "नीचे किसी भी विषय पर क्लिक करें या हाल के सवाल देखने के लिए Recent चुनें।",
      "Neeche kisi bhi topic par click karo ya Recent tab se last checks dekho.",
    ],
  },
  {
    route: "Practice",
    tag: "PRACTICE · STUDIO",
    target: '[data-tour="practice-panel"]',
    title: [
      "Configure any session",
      "अपना अभ्यास सेट करें",
      "Apna session set karo",
    ],
    body: [
      "Pick a mode, track, topic, and Core to Frontier difficulty, or generate a fresh variation.",
      "मोड, ट्रैक, विषय और कठिनाई चुनें, या नया सवाल तैयार करें।",
      "Mode, track, topic aur Core se Frontier difficulty chuno, ya fresh variation banao.",
    ],
  },
  {
    route: "Notebook",
    tag: "NOTEBOOK · MEMORY",
    target: '[data-tour="notebook-tabs"]',
    title: [
      "Notebook & Memory",
      "नोटबुक और याददाश्त",
      "Notebook aur Memory",
    ],
    body: [
      "Missed questions return on Days 1, 3, 7, and 14 with high-confidence misses first. Saved corrections appear in Memory.",
      "छूटे सवाल 1, 3, 7, 14 दिन बाद लौटते हैं। आपके सिखाए सुधार Memory में रहते हैं।",
      "Misses Day 1, 3, 7 aur 14 par wapas aate hain. Tumhare fixes Memory mein rehte hain.",
    ],
  },
  {
    route: "Notes",
    tag: "NOTES · OCR",
    target: '[data-tour="notes-panel"]',
    title: [
      "Turn your notes into checks",
      "अपने नोट्स से सवाल बनाएँ",
      "Apne notes se checks banao",
    ],
    body: [
      "Upload PDFs, slides, or photos. Sarvam parses them so you can quiz yourself on your own material.",
      "PDF, स्लाइड या फ़ोटो अपलोड करें। Sarvam उनसे अभ्यास सवाल बना देता है।",
      "PDF, slides ya photos upload karo. Sarvam unse questions bana deta hai.",
    ],
  },
  {
    route: "Progress",
    tag: "PROGRESS · ANALYTICS",
    target: '[data-tour="progress-head"]',
    title: [
      "Track real mastery",
      "अपनी असली प्रगति देखें",
      "Apni real mastery dekho",
    ],
    body: [
      "Accuracy, explanation scores, and topic progress appear here. Replay this tour anytime from Settings.",
      "सटीकता, तर्क स्कोर और प्रगति यहाँ दिखते हैं। Settings से यह टूर कभी भी दोबारा चलाएँ।",
      "Accuracy, explanation aur progress yahan milega. Settings se tour kabhi bhi replay karo.",
    ],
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
          {[
            "8 quick stops across the real app, takes about 30 seconds.",
            "असली ऐप के 8 मुख्य हिस्से, करीब 30 सेकंड।",
            "Real app ke 8 stops, sirf 30 seconds lagenge.",
          ][lang]}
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
              aria-label={["Previous step", "पिछला", "Peeche"][lang]}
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
              aria-label={["Skip tour", "गाइड छोड़ें", "Tour skip karo"][lang]}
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
