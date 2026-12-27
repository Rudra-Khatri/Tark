import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  GraduationCap,
  Layers,
  Mic,
  Play,
  ScanSearch,
  ShieldQuestion,
  Sparkles,
  X,
} from "lucide-react";
import { Tark } from "./Tark";
import { TarkLogo } from "./TarkLogo";

const TOTAL_STEPS = 5;

const COPY = {
  skip: ["Skip tour", "गाइड छोड़ें", "Tour skip karo"],
  back: ["Back", "पीछे", "Peeche"],
  next: ["Next", "आगे", "Aage"],
  stepOf: [
    (i: number) => `${i + 1} / ${TOTAL_STEPS}`,
    (i: number) => `${i + 1} / ${TOTAL_STEPS}`,
    (i: number) => `${i + 1} / ${TOTAL_STEPS}`,
  ],
  steps: [
    {
      title: [
        "Spot the hidden flaw",
        "छिपी गलती पकड़ें",
        "Chhupi galti pakdo",
      ],
      lead: [
        "Tark teaches ML by challenging you to critique claims, not memorize notes. Try this one right now.",
        "तर्क नोट्स रटने के बजाय ML दावों की जाँच कराकर सिखाता है। अभी इसे आज़माएँ।",
        "Tark notes ratne ke bajaye claims check kara kar sikhata hai. Abhi try karo.",
      ],
    },
    {
      title: [
        "Your reasoning earns the score",
        "आपके तर्क से स्कोर बनता है",
        "Aapki reasoning se score banta hai",
      ],
      lead: [
        "Guessing right is not enough. Pick a reply below to watch Tark grade it live across four dimensions.",
        "सिर्फ़ तुक्का काफ़ी नहीं। नीचे से एक जवाब चुनें और देखें तर्क 4 हिस्सों में कैसे स्कोर करता है।",
        "Sirf tukka kaafi nahi. Neeche se ek jawab chuno aur dekho Tark live kaise grade karta hai.",
      ],
    },
    {
      title: [
        "Be honest about confidence",
        "अपने भरोसे में ईमानदार रहें",
        "Apne confidence mein honest raho",
      ],
      lead: [
        "Every check asks how sure you are. Wrong answers with high confidence jump straight to the front of review.",
        "हर सवाल पूछता है आप कितने पक्के हैं। पूरे भरोसे वाली गलती सबसे पहले दोबारा आती है।",
        "Har question puchta hai kitne sure ho. High-confidence galti sabse pehle review mein wapas aati hai.",
      ],
    },
    {
      title: [
        "Four ways to build instinct",
        "समझ बढ़ाने के चार तरीके",
        "Instinct banane ke chaar modes",
      ],
      lead: [
        "Switch between critiquing claims, fixing real pipeline steps, teaching Tark back, and rapid calibration.",
        "दावा जाँचें, असली पाइपलाइन सुधारें, तर्क को सिखाएँ और तेज़ी से अपना भरोसा परखें।",
        "Claim check karo, real pipeline fix karo, Tark ko sikhao aur confidence calibrate karo.",
      ],
    },
    {
      title: [
        "Speak any language. Keep every fix.",
        "किसी भी भाषा में बोलें। हर सुधार याद रहे।",
        "Kisi bhi language mein bolo. Har fix yaad rahe.",
      ],
      lead: [
        "Explain by voice or text in English, Hindi, or Hinglish. Your corrections feed Tark's memory on future problems.",
        "English, हिन्दी या Hinglish में बोलकर या लिखकर बताएँ। आपके सुधार आगे के सवालों में याद रखे जाते हैं।",
        "English, Hindi ya Hinglish mein bol kar ya likh kar batao. Tumhare fixes aage yaad rehte hain.",
      ],
    },
  ],
};

const RUBRIC_SAMPLES = [
  {
    id: "guess",
    label: ["Lazy guess", "तुक्का", "Tukka"],
    text: ["It's wrong.", "यह गलत है।", "Yeh galat hai."],
    parts: [30, 0, 5, 4],
    note: [
      "Spotted the doubt, zero reasoning.",
      "शक सही था, पर कोई कारण नहीं दिया।",
      "Doubt sahi tha, par reason zero tha.",
    ],
    tone: "bad",
  },
  {
    id: "partial",
    label: ["Intuition", "अंदाज़ा", "Intuition"],
    text: [
      "High accuracy can hide missed rare cases.",
      "ज़्यादा एक्यूरेसी दुर्लभ मामलों की चूक छिपा सकती है।",
      "High accuracy rare cases ke misses chhupa sakti hai.",
    ],
    parts: [30, 21, 15, 7],
    note: [
      "Right intuition — now name the baseline and metric.",
      "दिशा सही है — अब बेसलाइन और सही मेट्रिक का नाम लें।",
      "Direction sahi hai — ab baseline aur metric bhi batao.",
    ],
    tone: "warn",
  },
  {
    id: "proof",
    label: ["Sharp proof", "पक्का तर्क", "Sharp proof"],
    text: [
      "Always predicting 'safe' hits 99% while catching 0% spam. Check recall and PR-AUC.",
      "हमेशा 'safe' कहने पर भी 99% स्कोर मिलेगा पर 0% स्पैम पकड़ा जाएगा। रिकॉल और PR-AUC जाँचें।",
      "Hamesha 'safe' bolkar 99% mil jata hai, par 0% spam pakda jata hai. Recall aur PR-AUC check karo.",
    ],
    parts: [30, 34, 24, 9],
    note: [
      "Exact mechanism, baseline, and metric.",
      "सटीक कारण, बेसलाइन और सही मेट्रिक।",
      "Exact mechanism, baseline, aur metric.",
    ],
    tone: "good",
  },
];

const CONF_STATES = [
  {
    label: ["Unsure", "पक्का नहीं", "Pata nahi"],
    sub: [
      "Safe miss — scheduled gently on Day 3.",
      "सामान्य चूक — 3 दिन बाद दोबारा दिखेगी।",
      "Safe miss — Day 3 par wapas aayegi.",
    ],
    queuePos: 2,
    tag: ["Normal review", "सामान्य दोहराव", "Normal review"],
    tone: "muted",
    barPct: 35,
  },
  {
    label: ["Fairly sure", "कुछ भरोसा", "Kaafi sure"],
    sub: [
      "Worth tightening — queued for tomorrow.",
      "सुधारने लायक — कल की सूची में रखी गई।",
      "Tighten karne layak — kal review mein aayegi.",
    ],
    queuePos: 1,
    tag: ["Next up · Day 1", "अगला · दिन 1", "Next up · Day 1"],
    tone: "warn",
    barPct: 68,
  },
  {
    label: ["Very sure", "पूरा भरोसा", "Bilkul sure"],
    sub: [
      "Blind spot detected — pinned to top of Notebook.",
      "अंधा बिंदु मिला — नोटबुक में सबसे ऊपर पिन किया गया।",
      "Blind spot mila — Notebook ke top par pin ho gayi.",
    ],
    queuePos: 0,
    tag: ["Priority slip", "प्राथमिकता", "Priority slip"],
    tone: "bad",
    barPct: 100,
  },
];

const MODES = [
  {
    id: 0,
    Icon: ScanSearch,
    name: ["Catch the Glitch", "गलती पकड़ो", "Glitch pakdo"],
    desc: [
      "Spot a flawed claim and defend your call.",
      "गलत दावा पहचानें और कारण साबित करें।",
      "Galat claim pakdo aur reason prove karo.",
    ],
  },
  {
    id: 1,
    Icon: Layers,
    name: ["Broken Solution", "गलत चरण", "Step sudharo"],
    desc: [
      "Flag the earliest bug in a PyTorch or data pipeline.",
      "पाइपलाइन का सबसे पहला गलत चरण पकड़ें।",
      "PyTorch ya data pipeline ka pehla bug pakdo.",
    ],
  },
  {
    id: 2,
    Icon: GraduationCap,
    name: ["Teach the AI", "तर्क को सिखाओ", "Tark ko sikhao"],
    desc: [
      "Explain a concept back while Tark asks follow-ups.",
      "तर्क को समझाएँ और उसके सवालों का जवाब दें।",
      "Concept samjhao aur follow-ups handle karo.",
    ],
  },
  {
    id: 3,
    Icon: ShieldQuestion,
    name: ["Trust or Doubt", "भरोसा या शक", "Bharosa ya shak"],
    desc: [
      "Five rapid calls that measure your calibration.",
      "5 तेज़ सवाल जो आपका भरोसा मापते हैं।",
      "5 rapid claims jo calibration check karte hain.",
    ],
  },
];

const LANG_SAMPLES = [
  {
    lbl: "English",
    quote: "Always compare 99% accuracy against the dumb baseline.",
  },
  {
    lbl: "हिन्दी",
    quote: "99% एक्यूरेसी को हमेशा साधारण बेसलाइन से जाँचें।",
  },
  {
    lbl: "Hinglish",
    quote: "99% accuracy ko hamesha dumb baseline se compare karo.",
  },
];

export function Tutorial({
  lang,
  onLangChange,
  onComplete,
  onStartDemo,
}: {
  lang: number;
  onLangChange: (nextLang: number) => void;
  onComplete: () => void;
  onStartDemo: () => void;
}) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "bwd">("fwd");
  const [pick, setPick] = useState<"trust" | "doubt" | null>(null);
  const [rubricIdx, setRubricIdx] = useState(2);
  const [confIdx, setConfIdx] = useState(2);
  const [modeIdx, setModeIdx] = useState(0);
  const [previewLang, setPreviewLang] = useState(lang);

  const l = (arr: readonly [string, string, string]) => arr[lang] || arr[0];

  const goStep = (next: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, next));
    if (clamped === step) return;
    setDir(clamped > step ? "fwd" : "bwd");
    setStep(clamped);
  };

  useEffect(() => {
    setPreviewLang(lang);
  }, [lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onComplete();
      } else if (e.key === "ArrowRight") {
        if (step < TOTAL_STEPS - 1) goStep(step + 1);
      } else if (e.key === "ArrowLeft") {
        if (step > 0) goStep(step - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const rubric = RUBRIC_SAMPLES[rubricIdx];
  const rubricTotal = rubric.parts.reduce((a, b) => a + b, 0);
  const conf = CONF_STATES[confIdx];
  const stepMeta = COPY.steps[step];
  const pct = ((step + 1) / TOTAL_STEPS) * 100;

  return (
    <div
      className="tour-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onComplete();
      }}
    >
      <div className="tour-shell">
        <span className="tour-wedge" aria-hidden="true" />
        <div className="tour-progress" aria-hidden="true">
          <i style={{ transform: `scaleX(${pct / 100})` }} />
        </div>

        <header className="tour-head">
          <div className="tour-brand">
            <TarkLogo size={20} />
            <span>Tark</span>
            <span className="tour-step-count">{COPY.stepOf[lang](step)}</span>
          </div>
          <div className="tour-head-right">
            <div className="tour-dots" role="tablist" aria-label="Tutorial steps">
              {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === step}
                  aria-label={`Step ${i + 1}`}
                  className={
                    "tour-dot" +
                    (i === step ? " is-active" : i < step ? " is-done" : "")
                  }
                  onClick={() => goStep(i)}
                />
              ))}
            </div>
            <button type="button" className="tour-skip" onClick={onComplete}>
              {l(COPY.skip as any)}
            </button>
          </div>
        </header>

        <div className={"tour-body is-" + dir} key={step}>
          <div className="tour-copy">
            <h2 id="tour-title">{l(stepMeta.title as any)}</h2>
            <p>{l(stepMeta.lead as any)}</p>
          </div>

          {step === 0 && (
            <div className="tour-stage">
              <div className="tour-claim-head">
                <Tark
                  mood={
                    pick === "doubt"
                      ? "celebrating"
                      : pick === "trust"
                        ? "confused"
                        : "thinking"
                  }
                />
                <div className="tour-claim-text">
                  <strong>
                    {[
                      "A spam filter hits 99% accuracy when only 1% of emails are spam. Ready to ship?",
                      "जब केवल 1% ईमेल स्पैम हैं, तो फ़िल्टर को 99% एक्यूरेसी मिलती है। क्या इसे लॉन्च करें?",
                      "Sirf 1% emails spam hain aur filter ko 99% accuracy milti hai. Ship kar dein?",
                    ][lang]}
                  </strong>
                </div>
              </div>

              <div className="tour-choice-row">
                <button
                  type="button"
                  className={
                    "tour-choice is-doubt" +
                    (pick === "doubt" ? " is-picked" : "")
                  }
                  onClick={() => setPick("doubt")}
                >
                  <X />
                  <span>{["Doubt it", "शक करें", "Doubt karo"][lang]}</span>
                </button>
                <button
                  type="button"
                  className={
                    "tour-choice is-trust" +
                    (pick === "trust" ? " is-picked" : "")
                  }
                  onClick={() => setPick("trust")}
                >
                  <Check />
                  <span>{["Trust it", "भरोसा करें", "Trust karo"][lang]}</span>
                </button>
              </div>

              <div
                className={
                  "tour-dot-matrix" + (pick ? " is-revealed is-" + pick : "")
                }
                aria-hidden="true"
              >
                <div className="matrix-grid">
                  {Array.from({ length: 100 }, (_, i) => (
                    <i
                      key={i}
                      className={i === 73 ? "is-spam" : "is-ham"}
                    />
                  ))}
                </div>
                <div className="matrix-caption">
                  {pick === "doubt" ? (
                    <span className="is-good">
                      {[
                        "Exact catch! Always predicting 'safe' scores 99/100 while missing the 1 real spam email (0% recall).",
                        "बढ़िया पकड़ा! हमेशा 'safe' कहने पर भी 99/100 मिलता है पर असली स्पैम छूट जाता है (0% रिकॉल)।",
                        "Sahi pakda! Hamesha 'safe' bolne se 99/100 milta hai, par 1 real spam miss ho jata hai (0% recall).",
                      ][lang]}
                    </span>
                  ) : pick === "trust" ? (
                    <span className="is-bad">
                      {[
                        "Look at the red dot. A broken filter that blocks nothing still scores 99% here — tap Doubt it.",
                        "लाल बिंदु देखें। कुछ भी न पकड़ने वाला फ़िल्टर भी 99% पाता है — 'शक करें' दबाएँ।",
                        "Red dot dekho. Kuch bhi na pakadne wala filter bhi 99% score karta hai — Doubt karo dabao.",
                      ][lang]}
                    </span>
                  ) : (
                    <span>
                      {[
                        "99 normal emails + 1 spam email. Pick Trust or Doubt above.",
                        "99 सामान्य ईमेल + 1 स्पैम ईमेल। ऊपर से चुनें।",
                        "99 normal emails + 1 spam email. Upar se choose karo.",
                      ][lang]}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="tour-stage">
              <div className="tour-seg-row" role="group" aria-label="Sample explanations">
                {RUBRIC_SAMPLES.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    className={
                      "tour-seg" + (i === rubricIdx ? " is-active" : "")
                    }
                    onClick={() => setRubricIdx(i)}
                  >
                    {s.label[lang]}
                  </button>
                ))}
              </div>

              <div className="tour-quote-box">
                <p>“{rubric.text[lang]}”</p>
                <div className={"tour-score-big is-" + rubric.tone}>
                  {rubricTotal}
                  <small>/100</small>
                </div>
              </div>

              <div className="tour-rubric-bars">
                {[
                  { name: ["Detection", "पहचान", "Detection"][lang], max: 30, val: rubric.parts[0] },
                  { name: ["Reasoning", "तर्क", "Reasoning"][lang], max: 35, val: rubric.parts[1], key: true },
                  { name: ["Correction", "सुधार", "Correction"][lang], max: 25, val: rubric.parts[2] },
                  { name: ["Clarity", "स्पष्टता", "Clarity"][lang], max: 10, val: rubric.parts[3] },
                ].map((r) => (
                  <div className="tour-rbar" key={r.name}>
                    <div className="tour-rbar-head">
                      <span className={r.key ? "is-key" : ""}>{r.name}</span>
                      <b>
                        {r.val}/{r.max}
                      </b>
                    </div>
                    <div className="tour-rbar-track">
                      <i
                        className={"is-" + rubric.tone + (r.key ? " is-key" : "")}
                        style={{ transform: `scaleX(${r.val / r.max})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className={"tour-note is-" + rubric.tone}>{rubric.note[lang]}</p>
            </div>
          )}

          {step === 2 && (
            <div className="tour-stage">
              <div className="tour-seg-row" role="group" aria-label="Confidence levels">
                {CONF_STATES.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    className={
                      "tour-seg" +
                      (i === confIdx ? " is-active is-" + c.tone : "")
                    }
                    onClick={() => setConfIdx(i)}
                  >
                    {c.label[lang]}
                  </button>
                ))}
              </div>

              <div className="tour-calib-card">
                <div className="tour-calib-top">
                  <span>
                    {[
                      "If you get this wrong at:",
                      "अगर इस भरोसे पर गलती हुई:",
                      "Agar is confidence par galat hua:",
                    ][lang]}{" "}
                    <strong>{conf.label[lang]}</strong>
                  </span>
                  <em className={"tour-tag is-" + conf.tone}>
                    {conf.tag[lang]}
                  </em>
                </div>
                <div className="tour-calib-meter" aria-hidden="true">
                  <i
                    className={"is-" + conf.tone}
                    style={{ transform: `scaleX(${conf.barPct / 100})` }}
                  />
                </div>
                <p className="tour-calib-sub">{conf.sub[lang]}</p>

                <div className="tour-schedule" aria-label="Spaced review queue">
                  {[
                    ["Day 1", "दिन 1", "Day 1"][lang],
                    ["Day 3", "दिन 3", "Day 3"][lang],
                    ["Day 7", "दिन 7", "Day 7"][lang],
                    ["Day 14", "दिन 14", "Day 14"][lang],
                  ].map((d, i) => (
                    <div
                      key={d}
                      className={
                        "sched-slot" +
                        (i === 0 && confIdx === 2
                          ? " is-urgent"
                          : i === (confIdx === 0 ? 1 : 0)
                            ? " is-next"
                            : "")
                      }
                    >
                      <span className="sched-pin" aria-hidden="true" />
                      <strong>{d}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="tour-stage">
              <div className="tour-mode-tabs" role="tablist">
                {MODES.map((m, i) => {
                  const Icon = m.Icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={i === modeIdx}
                      className={
                        "tour-mode-tab" + (i === modeIdx ? " is-active" : "")
                      }
                      onClick={() => setModeIdx(i)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{m.name[lang]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="tour-mode-preview" key={modeIdx}>
                <p className="tour-mode-desc">{MODES[modeIdx].desc[lang]}</p>

                {modeIdx === 0 && (
                  <div className="mini-preview">
                    <div className="mini-diff is-bad">
                      <span>−</span>
                      <span>“99% accuracy catches almost all fraud.”</span>
                    </div>
                    <div className="mini-diff is-good">
                      <span>+</span>
                      <span>“With 1% fraud, check recall and PR-AUC.”</span>
                    </div>
                  </div>
                )}

                {modeIdx === 1 && (
                  <div className="mini-preview is-code">
                    <div className="mini-step">
                      <code>01</code>
                      <span>Load raw CSV (10k rows)</span>
                    </div>
                    <div className="mini-step is-bug">
                      <code>02</code>
                      <span>Fit StandardScaler on all 10k rows</span>
                    </div>
                    <div className="mini-step">
                      <code>03</code>
                      <span>Split 80% train / 20% test</span>
                    </div>
                  </div>
                )}

                {modeIdx === 2 && (
                  <div className="mini-preview is-chat">
                    <div className="mini-bubble is-ai">
                      <Sparkles aria-hidden="true" />
                      <span>Wait — why can’t accuracy tell the whole story?</span>
                    </div>
                    <div className="mini-bubble is-you">
                      <span>Because predicting ‘legit’ every time already gets 99%.</span>
                    </div>
                  </div>
                )}

                {modeIdx === 3 && (
                  <div className="mini-preview is-cal">
                    {[
                      { label: "Unsure", pct: 40, cls: "is-good" },
                      { label: "Fairly sure", pct: 68, cls: "is-good" },
                      { label: "Very sure", pct: 52, cls: "is-bad" },
                    ].map((row) => (
                      <div className="mini-cal-row" key={row.label}>
                        <span>{row.label}</span>
                        <div>
                          <i
                            className={row.cls}
                            style={{ transform: `scaleX(${row.pct / 100})` }}
                          />
                        </div>
                        <b>{row.pct}%</b>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="tour-stage">
              <div className="tour-seg-row" role="group" aria-label="Language preview">
                {LANG_SAMPLES.map((s, i) => (
                  <button
                    key={s.lbl}
                    type="button"
                    className={
                      "tour-seg" + (i === previewLang ? " is-active" : "")
                    }
                    onClick={() => {
                      setPreviewLang(i);
                      onLangChange(i);
                    }}
                  >
                    {s.lbl}
                  </button>
                ))}
              </div>

              <div className="tour-lang-quote" key={previewLang}>
                <p>“{LANG_SAMPLES[previewLang].quote}”</p>
              </div>

              <div className="tour-loop" aria-hidden="true">
                <div className="loop-node">
                  <Mic />
                  <span>{["Speak / Type", "बोलें / लिखें", "Bolo / Likho"][lang]}</span>
                </div>
                <span className="loop-wire"><i /></span>
                <div className="loop-node is-accent">
                  <Sparkles />
                  <span>{["Live grade", "लाइव जाँच", "Live grade"][lang]}</span>
                </div>
                <span className="loop-wire is-d2"><i /></span>
                <div className="loop-node">
                  <Brain />
                  <span>{["Memory", "याददाश्त", "Memory"][lang]}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <footer className="tour-foot">
          <button
            type="button"
            className="tour-back"
            disabled={step === 0}
            onClick={() => goStep(step - 1)}
          >
            <ArrowLeft />
            {l(COPY.back as any)}
          </button>

          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              className="primary tour-next"
              onClick={() => goStep(step + 1)}
            >
              {l(COPY.next as any)}
              <ArrowRight />
            </button>
          ) : (
            <div className="tour-launch">
              <button type="button" onClick={onComplete}>
                {["Open Home", "होम खोलें", "Home kholo"][lang]}
              </button>
              <button
                type="button"
                className="primary tour-next"
                onClick={onStartDemo}
              >
                <Play />
                {["Try 60s demo", "60-सेकंड डेमो", "60s demo"][lang]}
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
