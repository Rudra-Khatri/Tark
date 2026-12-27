import { bank } from "./bank";
export type Q = (typeof bank)[number] & {
  page?: string;
  steps?: string[];
  fix?: string[];
  bad?: number;
};
export const modes = [
  "Catch the Glitch",
  "Broken Solution",
  "Teach the AI",
  "Trust or Doubt",
];

const pipelines = [
  {
    t: 0,
    ask: "Tabular churn pipeline",
    kind: "data leakage",
    steps: [
      "Load raw customer CSV (10k rows)",
      "Fit StandardScaler on all 10k rows",
      "Split into 80% train and 20% test",
      "Train logistic regression & report F1",
    ],
    fix: [
      "Load raw customer CSV (10k rows)",
      "Split into 80% train and 20% test",
      "Fit StandardScaler on train only; transform test",
      "Train logistic regression & report F1",
    ],
    bad: 1,
    why: "Fitting the scaler before splitting leaks test mean and variance into training.",
    hint: "Check what data the scaler sees before the split.",
  },
  {
    t: 6,
    ask: "PyTorch training loop",
    kind: "debugging",
    steps: [
      "logits = model(x)",
      "loss = cross_entropy(logits, y)",
      "loss.backward()",
      "optimizer.step()  # loop repeats with no reset",
    ],
    fix: [
      "optimizer.zero_grad()",
      "logits = model(x)",
      "loss = cross_entropy(logits, y); loss.backward()",
      "optimizer.step()",
    ],
    bad: 3,
    why: "Without optimizer.zero_grad(), gradients accumulate across every batch and destabilize updates.",
    hint: "Look for what happens to .grad on the next iteration.",
  },
  {
    t: 8,
    ask: "Causal self-attention block",
    kind: "architecture",
    steps: [
      "scores = (Q @ K.T) / sqrt(d_k)",
      "weights = softmax(scores, dim=-1)",
      "weights = apply_causal_mask_zero(weights)",
      "out = weights @ V",
    ],
    fix: [
      "scores = (Q @ K.T) / sqrt(d_k)",
      "scores = scores.masked_fill(future_mask, -inf)",
      "weights = softmax(scores, dim=-1)",
      "out = weights @ V",
    ],
    bad: 2,
    why: "Masking after softmax leaves probability rows summing below 1. Mask logits to −∞ before softmax.",
    hint: "Ask when probabilities must sum to 1.",
  },
  {
    t: 6,
    ask: "Cross-entropy loss setup",
    kind: "debugging",
    steps: [
      "logits = model(x)  # raw scores",
      "probs = torch.softmax(logits, dim=-1)",
      "loss = nn.CrossEntropyLoss()(probs, targets)",
      "loss.backward()",
    ],
    fix: [
      "logits = model(x)  # raw scores",
      "loss = nn.CrossEntropyLoss()(logits, targets)",
      "loss.backward()",
      "optimizer.step()",
    ],
    bad: 2,
    why: "nn.CrossEntropyLoss already applies log-softmax internally; passing softmax outputs double-normalizes and shrinks gradients.",
    hint: "Check what input range CrossEntropyLoss expects.",
  },
  {
    t: 3,
    ask: "Validation evaluation loop",
    kind: "debugging",
    steps: [
      "Load best checkpoint weights",
      "Run val batches with model still in train() mode",
      "Compute accuracy across validation set",
      "Select winner model by val accuracy",
    ],
    fix: [
      "Load best checkpoint weights",
      "Switch to model.eval() inside torch.no_grad()",
      "Compute accuracy across validation set",
      "Select winner model by val accuracy",
    ],
    bad: 1,
    why: "Leaving model.train() active keeps dropout and batch-norm updates running during evaluation, corrupting metrics.",
    hint: "Check what layers behave differently at eval time.",
  },
  {
    t: 10,
    ask: "DPO fine-tuning setup",
    kind: "post-training",
    steps: [
      "Load base policy model and copy ref_model",
      "Pass both policy and ref_model params to optimizer",
      "Compute DPO log-ratio loss on chosen vs rejected",
      "Step optimizer after backward()",
    ],
    fix: [
      "Load base policy model and freeze ref_model",
      "Pass only policy params to optimizer",
      "Compute DPO log-ratio loss on chosen vs rejected",
      "Step optimizer after backward()",
    ],
    bad: 1,
    why: "The reference model must stay frozen as the KL anchor; optimizing it destroys the constraint and collapses outputs.",
    hint: "Ask which model anchors KL divergence.",
  },
];

export function broken(i: number, d: number): Q {
  const item = pipelines[i % pipelines.length];
  return {
    ...bank[item.t * 4],
    id: 1000 + (i % pipelines.length) * 3 + d,
    t: item.t,
    d,
    ask: item.ask,
    steps: item.steps,
    fix: item.fix,
    bad: item.bad,
    fault: "step " + (item.bad + 1),
    objective: "Debug " + item.ask,
    alternatives: [item.fix[item.bad]],
    wrong: item.steps[item.bad],
    right: item.fix[item.bad],
    why: item.why,
    hint: item.hint,
    kind: item.kind,
  };
}

export const mean = (a: number[]) =>
  a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;

const BYOK_SLOT = "tark-byok-key";

export function getByok(): string {
  try {
    return sessionStorage.getItem(BYOK_SLOT) || "";
  } catch {
    return "";
  }
}

export function setByok(key: string) {
  try {
    const clean = key.trim();
    if (clean) sessionStorage.setItem(BYOK_SLOT, clean);
    else sessionStorage.removeItem(BYOK_SLOT);
  } catch {}
}

let quotaListener: ((limit: number, remaining: number) => void) | null = null;

export function onQuota(fn: (limit: number, remaining: number) => void) {
  quotaListener = fn;
}

export async function api(path: string, data?: any) {
  const byok = getByok();
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "X-Tark": "1",
            ...(byok && { "X-Sarvam-Key": byok }),
            ...(!(data instanceof FormData) && {
              "Content-Type": "application/json",
            }),
          },
          body: data instanceof FormData ? data : JSON.stringify(data),
          signal: AbortSignal.timeout(90000),
        }
      : {
          credentials: "same-origin",
          cache: "no-store",
        },
  );
  const lim = r.headers.get("X-RateLimit-Limit");
  const rem = r.headers.get("X-RateLimit-Remaining");
  if (quotaListener && lim !== null && rem !== null) {
    const nLim = Number(lim);
    const nRem = Number(rem);
    if (Number.isFinite(nLim) && Number.isFinite(nRem)) quotaListener(nLim, nRem);
  }
  if (!r.ok) {
    if (r.status === 429) {
      let msg = "";
      try {
        msg = String((await r.json())?.error || "");
      } catch {}
      throw Error(
        /too many|slow down/i.test(msg)
          ? msg
          : msg && msg !== "Daily limit reached"
            ? msg
            : "Daily limit reached. Add your own Sarvam key in Settings or try again after 00:00 IST.",
      );
    }
    if (r.status === 401 && byok) {
      throw Error("Your Sarvam API key was rejected. Check or clear it in Settings.");
    }
    throw Error("Service unavailable. Please try again in a moment.");
  }
  return r.json();
}
