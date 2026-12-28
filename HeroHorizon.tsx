import React from "react";

// Real ML reasoning prompts, PyTorch traps, and Hindi/Hinglish intuition lines
// drifting across the receding calibration horizon beneath the hero.
const HORIZON_ROWS: { text: string; tone?: "em" | "teal" | "warm" }[][] = [
  [
    { text: "99% accuracy on 1% fraud?" },
    { text: "Split before StandardScaler", tone: "em" },
    { text: "Mask logits to -∞ before softmax" },
    { text: "optimizer.zero_grad()", tone: "warm" },
    { text: "Recall before headline accuracy" },
    { text: "Group split by patient ID", tone: "teal" },
  ],
  [
    { text: "Rare cases mein recall check karo", tone: "em" },
    { text: "रटने से सीखना अलग है" },
    { text: "eval() disables dropout", tone: "teal" },
    { text: "गलती पकड़कर कारण साबित करो", tone: "warm" },
    { text: "Majority baseline hits 99%" },
    { text: "Test set ko tuning se door rakho" },
  ],
  [
    { text: "cross_entropy(logits[:-1], labels[1:])", tone: "teal" },
    { text: "scores = (Q @ K.T) / sqrt(d_k)" },
    { text: "logits - logits.max()", tone: "em" },
    { text: "FP16 NaN → switch to BF16", tone: "warm" },
    { text: "Freeze base weights for LoRA" },
    { text: "preds.squeeze(-1) fixes broadcast" },
  ],
  [
    { text: "Accuracy hides false negatives", tone: "warm" },
    { text: "KV cache shrinks with GQA", tone: "em" },
    { text: "अनुमान नहीं, प्रमाण जाँचो" },
    { text: "Validate tool JSON before exec" },
    { text: "Freeze ref_model in DPO", tone: "teal" },
    { text: "Divide loss by accum_steps" },
  ],
  [
    { text: "Cosine ignores vector length" },
    { text: "FlashAttention stays in SRAM", tone: "em" },
    { text: "Shuffling time series leaks future", tone: "warm" },
    { text: "Calibration gap = |conf − acc|" },
    { text: "Retrieve before fine-tuning", tone: "teal" },
    { text: "1 token shift bhool gaye?" },
  ],
];

export function HeroHorizon({ reduceMotion = false }: { reduceMotion?: boolean }) {
  return (
    <div
      className={"hero-horizon" + (reduceMotion ? " is-still" : "")}
      aria-hidden="true"
    >
      <div className="hero-horizon-dots" />
      <div className="hero-horizon-plane">
        {HORIZON_ROWS.map((items, rowIdx) => (
          <div
            key={rowIdx}
            className={"hero-marquee" + (rowIdx % 2 === 1 ? " is-rev" : "")}
            style={{ "--row-dur": `${52 + rowIdx * 9}s` } as React.CSSProperties}
          >
            {[0, 1].map((dup) => (
              <div className="hero-marquee-track" key={dup}>
                {items.map((item, i) => (
                  <span
                    key={`${dup}-${i}`}
                    className={item.tone ? `hz-item is-${item.tone}` : "hz-item"}
                  >
                    {item.text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="hero-horizon-fade" />
    </div>
  );
}
