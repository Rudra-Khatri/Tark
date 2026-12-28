import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";

interface TourStep {
  route: string;
  target: string;
  fallback?: string;
  title: [string, string, string];
  body: [string, string, string];
  prefer?: "bottom" | "top" | "right" | "left";
}

const STEPS: TourStep[] = [
  {
    route: "Home",
    target: '[data-tour="home-stage"]',
    title: [
      "Start with one live claim",
      "एक लाइव दावे से शुरुआत करें",
      "Ek live claim se shuru karo",
    ],
    body: [
      "This is your next challenge. Read the claim, spot what is flawed, and defend your reasoning — or jump into a broken pipeline.",
      "यहाँ आपका अगला सवाल है। दावा पढ़ें, गलती पकड़ें और तर्क समझाएँ — या सीधे टूटी पाइपलाइन सुधारें।",
      "Yeh tumhara next challenge hai. Claim padho, galti pakdo aur reasoning explain karo — ya pipeline debug karo.",
    ],
    prefer: "bottom",
  },
  {
    route: "Home",
    target: '[data-tour="home-modes"]',
    title: [
      "Four practice modes",
      "अभ्यास के चार तरीके",
      "Practice ke chaar modes",
    ],
    body: [
      "Switch how you train: critique claims, fix pipeline bugs step by step, teach Tark back, or test your confidence.",
      "दावा जाँचें, पाइपलाइन के चरण सुधारें, तर्क को सिखाएँ या अपना भरोसा परखें।",
      "Claim check karo, pipeline bugs fix karo, Tark ko sikhao ya apna confidence test karo.",
    ],
    prefer: "top",
  },
  {
    route: "Home",
    target: '[data-tour="home-daily"]',
    title: [
      "Daily 5 quick run",
      "डेली 5 तेज़ अभ्यास",
      "Daily 5 quick run",
    ],
    body: [
      "Short on time? Launch a focused five-question set pulled from due reviews and weaker topics.",
      "कम समय है? देय दोहराव और कमज़ोर विषयों से 5 तेज़ सवाल तुरंत शुरू करें।",
      "Time kam hai? Due reviews aur weak topics se 5 fast questions turant start karo.",
    ],
    prefer: "bottom",
  },
  {
    route: "Home",
    target: '[data-tour="home-topics"]',
    title: [
      "Browse all 16 topics",
      "सभी 16 विषय देखें",
      "Saare 16 topics dekho",
    ],
    body: [
      "Click any topic across Foundations, LLMs & Transformers, and Modern Frontier to jump straight in. Dots track your progress.",
      "Foundations से Frontier तक किसी भी विषय पर क्लिक कर सीधे शुरू करें। बिंदु आपकी प्रगति दिखाते हैं।",
      "Foundations se Frontier tak kisi bhi topic par click karke seedha jump karo. Dots progress dikhate hain.",
    ],
    prefer: "top",
  },
  {
    route: "Practice",
    target: '[data-tour="practice-panel"]',
    title: [
      "Configure any session",
      "अपना अभ्यास सेट करें",
      "Apna session set karo",
    ],
    body: [
      "Choose your mode, track, topic, and starting difficulty from Core to Frontier — or generate a fresh variation with Sarvam.",
      "मोड, ट्रैक, विषय और कठिनाई चुनें — या Sarvam से नया सवाल तैयार करें।",
      "Mode, track, topic aur Core se Frontier difficulty chuno — ya Sarvam se fresh variation banao.",
    ],
    prefer: "right",
  },
  {
    route: "Notebook",
    target: '[data-tour="notebook-tabs"]',
    title: [
      "Notebook & Memory",
      "नोटबुक और याददाश्त",
      "Notebook aur Memory",
    ],
    body: [
      "Missed questions return on Days 1, 3, 7, and 14 with overconfident slips first. Corrections you teach Tark stay inside Memory.",
      "छूटे सवाल 1, 3, 7 और 14 दिन बाद लौटते हैं। जो सुधार आप तर्क को सिखाते हैं, वे Memory में रहते हैं।",
      "Misses Day 1, 3, 7 aur 14 par wapas aate hain — overconfident slips pehle. Tumhare fixes Memory mein rehte hain.",
    ],
    prefer: "bottom",
  },
  {
    route: "Notes",
    target: '[data-tour="notes-panel"]',
    title: [
      "Turn your notes into checks",
      "अपने नोट्स से सवाल बनाएँ",
      "Apne notes se checks banao",
    ],
    body: [
      "Upload PDFs, slides, or photos. Sarvam parses the pages so you can pick any topic and quiz yourself on your own material.",
      "PDF, स्लाइड या फ़ोटो अपलोड करें। Sarvam उन्हें पढ़कर आपके अपने नोट्स से सवाल बना देता है।",
      "PDF, slides ya photos upload karo. Sarvam pages read karke unse practice questions banata hai.",
    ],
    prefer: "bottom",
  },
  {
    route: "Progress",
    target: '[data-tour="progress-head"]',
    title: [
      "Watch your calibration sharpen",
      "अपनी समझ और भरोसा देखें",
      "Apni mastery aur calibration dekho",
    ],
    body: [
      "Track accuracy, explanation scores, topic mastery, and achievements as you practice. You can replay this tour anytime in Settings.",
      "सटीकता, तर्क स्कोर और उपलब्धियाँ यहाँ दिखती हैं। आप यह टूर Settings से कभी भी दोबारा चला सकते हैं।",
      "Accuracy, explanation score aur mastery yahan dikhega. Settings se yeh tour kabhi bhi replay kar sakte ho.",
    ],
    prefer: "bottom",
  },
];

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 8;
const POP_GAP = 16;
const EDGE = 14;
const LERP = 0.18;

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function getTargetRect(step: TourStep): { el: Element | null; rect: Rect } {
  const candidates = [
    step.target,
    step.fallback || "",
    ".app-main",
    "body",
  ].filter(Boolean);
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

function computePopoverPos(
  spot: Rect,
  popW: number,
  popH: number,
  prefer: TourStep["prefer"] = "bottom",
): { x: number; y: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bottomSafe = vw <= 820 ? 74 : EDGE;
  const usableH = vh - bottomSafe;

  // Clamp visible spot portion for tall sections so popover stays anchored on screen
  const visTop = Math.max(EDGE, spot.y);
  const visBot = Math.min(usableH, spot.y + spot.h);
  const visLeft = Math.max(EDGE, spot.x);
  const visRight = Math.min(vw - EDGE, spot.x + spot.w);

  const spaceBottom = usableH - (spot.y + spot.h) - POP_GAP;
  const spaceTop = spot.y - EDGE - POP_GAP;
  const spaceRight = vw - EDGE - (spot.x + spot.w) - POP_GAP;
  const spaceLeft = spot.x - EDGE - POP_GAP;

  const fits = (side: "bottom" | "top" | "right" | "left") => {
    if (side === "bottom") return spaceBottom >= popH;
    if (side === "top") return spaceTop >= popH;
    if (side === "right") return spaceRight >= popW;
    return spaceLeft >= popW;
  };

  const order: Array<"bottom" | "top" | "right" | "left"> = [
    prefer,
    "bottom",
    "top",
    "right",
    "left",
  ].filter((v, i, a): v is "bottom" | "top" | "right" | "left" => a.indexOf(v) === i);

  const side =
    order.find(fits) ||
    (spaceBottom >= spaceTop ? "bottom" : "top");

  let x = visLeft;
  let y = visBot + POP_GAP;

  if (side === "bottom") {
    x = spot.x + (spot.w - popW) / 2;
    y = spot.y + spot.h + POP_GAP;
  } else if (side === "top") {
    x = spot.x + (spot.w - popW) / 2;
    y = spot.y - popH - POP_GAP;
  } else if (side === "right") {
    x = spot.x + spot.w + POP_GAP;
    y = visTop + Math.min(24, Math.max(0, (visBot - visTop - popH) / 2));
  } else {
    x = spot.x - popW - POP_GAP;
    y = visTop + Math.min(24, Math.max(0, (visBot - visTop - popH) / 2));
  }

  // If element spans past both top & bottom, float popover cleanly near top-right corner
  if (spot.y < EDGE && spot.y + spot.h > usableH && !fits("right") && !fits("left")) {
    x = Math.min(vw - popW - EDGE, visRight - popW);
    y = EDGE + 12;
  }

  return {
    x: clamp(x, EDGE, Math.max(EDGE, vw - popW - EDGE)),
    y: clamp(y, EDGE, Math.max(EDGE, usableH - popH)),
  };
}

export function Tutorial({
  lang,
  currentRoute,
  reduceMotion,
  onNavigate,
  onFinish,
}: {
  lang: number;
  currentRoute: string;
  reduceMotion: boolean;
  onNavigate: (route: string) => void;
  onFinish: (returnHome: boolean) => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(0);
  const navRef = useRef(onNavigate);
  const finishRef = useRef(onFinish);
  navRef.current = onNavigate;
  finishRef.current = onFinish;
  stepRef.current = stepIdx;

  const animRef = useRef({
    cur: { x: 0, y: 0, w: 0, h: 0 },
    tgt: { x: 0, y: 0, w: 0, h: 0 },
    popCur: { x: 0, y: 0 },
    popTgt: { x: 0, y: 0 },
    init: false,
    raf: 0,
    alive: true,
    stepTimer: 0,
  });

  const isStill = () =>
    reduceMotion ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("still");

  const applyDOM = (s: Rect, p: { x: number; y: number }) => {
    const f = frameRef.current;
    const pop = popRef.current;
    if (f) {
      f.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
      f.style.width = `${Math.max(0, s.w).toFixed(1)}px`;
      f.style.height = `${Math.max(0, s.h).toFixed(1)}px`;
    }
    if (pop) {
      pop.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    }
  };

  const kick = (snap = false) => {
    const a = animRef.current;
    if (!a.alive) return;
    if (snap || isStill() || !a.init) {
      a.cur = { ...a.tgt };
      a.popCur = { ...a.popTgt };
      a.init = true;
      applyDOM(a.cur, a.popCur);
      return;
    }
    if (a.raf) return;
    const tick = () => {
      a.raf = 0;
      if (!a.alive) return;
      const dx = a.tgt.x - a.cur.x;
      const dy = a.tgt.y - a.cur.y;
      const dw = a.tgt.w - a.cur.w;
      const dh = a.tgt.h - a.cur.h;
      const px = a.popTgt.x - a.popCur.x;
      const py = a.popTgt.y - a.popCur.y;
      if (
        Math.abs(dx) < 0.35 &&
        Math.abs(dy) < 0.35 &&
        Math.abs(dw) < 0.35 &&
        Math.abs(dh) < 0.35 &&
        Math.abs(px) < 0.35 &&
        Math.abs(py) < 0.35
      ) {
        a.cur = { ...a.tgt };
        a.popCur = { ...a.popTgt };
        applyDOM(a.cur, a.popCur);
        return;
      }
      a.cur.x += dx * LERP;
      a.cur.y += dy * LERP;
      a.cur.w += dw * LERP;
      a.cur.h += dh * LERP;
      a.popCur.x += px * LERP;
      a.popCur.y += py * LERP;
      applyDOM(a.cur, a.popCur);
      a.raf = requestAnimationFrame(tick);
    };
    a.raf = requestAnimationFrame(tick);
  };

  const measureAndAim = (snap = false, scrollIntoView = false) => {
    const st = STEPS[stepRef.current];
    const { el, rect } = getTargetRect(st);
    if (scrollIntoView && el) {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const bottomSafe = window.innerWidth <= 820 ? 90 : 32;
      const outOfView = r.top < 36 || r.bottom > vh - bottomSafe;
      if (outOfView) {
        el.scrollIntoView({
          behavior: isStill() ? "auto" : "smooth",
          block: "center",
        });
      }
    }
    const popEl = popRef.current;
    const popW = popEl?.offsetWidth || Math.min(336, window.innerWidth - 28);
    const popH = popEl?.offsetHeight || 190;
    const nextPop = computePopoverPos(rect, popW, popH, st.prefer);
    const a = animRef.current;
    a.tgt = rect;
    a.popTgt = nextPop;
    kick(snap);
  };

  // Navigate to step's real route, scroll target into view, then lock spotlight smoothly
  useEffect(() => {
    const a = animRef.current;
    a.alive = true;
    const st = STEPS[stepIdx];
    if (currentRoute !== st.route) {
      navRef.current(st.route);
    }
    // Wait briefly so synchronous root.render commits the real DOM node on route change
    window.clearTimeout(a.stepTimer);
    let r1 = 0;
    let r2 = 0;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        measureAndAim(!a.init, true);
        // Re-lock cleanly after smooth scroll completes
        a.stepTimer = window.setTimeout(() => {
          if (a.alive) measureAndAim(false, false);
        }, 380);
      });
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      window.clearTimeout(a.stepTimer);
    };
  }, [stepIdx]);

  // Keep cutout pixel-locked on scroll & resize
  useEffect(() => {
    const a = animRef.current;
    a.alive = true;
    const onMove = () => measureAndAim(true, false);
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onMove, { passive: true });
    return () => {
      a.alive = false;
      if (a.raf) cancelAnimationFrame(a.raf);
      window.clearTimeout(a.stepTimer);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finishRef.current(false);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (stepRef.current < STEPS.length - 1) {
          setStepIdx((i) => i + 1);
        } else {
          finishRef.current(true);
        }
      } else if (e.key === "ArrowLeft") {
        if (stepRef.current > 0) setStepIdx((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const st = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div className="spot-layer" role="dialog" aria-modal="true" aria-labelledby="spot-title">
      <div className="spot-shield" />
      <div className="spot-frame" ref={frameRef} aria-hidden="true">
        <span className="spot-corner is-tl" />
        <span className="spot-corner is-tr" />
        <span className="spot-corner is-bl" />
        <span className="spot-corner is-br" />
      </div>

      <div className="spot-pop" ref={popRef}>
        <div className="spot-pop-head">
          <div className="spot-meta">
            <span className="spot-count">
              {stepIdx + 1} / {STEPS.length}
            </span>
            <div className="spot-dots" aria-hidden="true">
              {STEPS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  className={
                    "spot-dot" +
                    (i === stepIdx ? " is-active" : i < stepIdx ? " is-done" : "")
                  }
                  onClick={() => setStepIdx(i)}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            className="spot-close"
            aria-label={["Skip tour", "गाइड छोड़ें", "Tour skip karo"][lang]}
            onClick={() => finishRef.current(false)}
          >
            <X />
          </button>
        </div>

        <div className="spot-pop-copy" key={stepIdx}>
          <h3 id="spot-title">{st.title[lang] || st.title[0]}</h3>
          <p>{st.body[lang] || st.body[0]}</p>
        </div>

        <div className="spot-pop-foot">
          {stepIdx > 0 ? (
            <button
              type="button"
              className="spot-back"
              onClick={() => setStepIdx(stepIdx - 1)}
            >
              <ArrowLeft />
              {["Back", "पीछे", "Peeche"][lang]}
            </button>
          ) : (
            <button
              type="button"
              className="spot-skip"
              onClick={() => finishRef.current(false)}
            >
              {["Skip", "छोड़ें", "Skip"][lang]}
            </button>
          )}
          {isLast ? (
            <button
              type="button"
              className="spot-next"
              onClick={() => finishRef.current(true)}
            >
              <Check />
              {["Done", "समाप्त", "Done"][lang]}
            </button>
          ) : (
            <button
              type="button"
              className="spot-next"
              onClick={() => setStepIdx(stepIdx + 1)}
            >
              {["Next", "आगे", "Aage"][lang]}
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
