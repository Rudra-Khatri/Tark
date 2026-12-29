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
    correction: "Split first, then fit on training data and transform both splits.",
  },
  {
    t: 6,
    ask: "Independent minibatch updates starting with empty gradients",
    kind: "debugging",
    steps: [
      "logits = model(x)",
      "loss = cross_entropy(logits, y)",
      "loss.backward()",
      "optimizer.step()  # repeat without clearing gradients",
    ],
    fix: [
      "logits = model(x)",
      "loss = cross_entropy(logits, y)",
      "loss.backward()",
      "optimizer.step(); optimizer.zero_grad()",
    ],
    bad: 3,
    why: "A reset after stepping or before the next backward pass prevents unintended accumulation.",
    hint: "Look for what happens to .grad on the next iteration.",
    correction: "optimizer.step(); optimizer.zero_grad()",
  },
  {
    t: 8,
    ask: "Causal self-attention block",
    kind: "architecture",
    steps: [
      "scores = (Q @ K.T) / sqrt(d_k)  # single 2D head",
      "weights = softmax(scores, dim=-1)",
      "weights = weights.masked_fill(future_mask, 0)",
      "out = weights @ V",
    ],
    fix: [
      "scores = (Q @ K.T) / sqrt(d_k)  # single 2D head",
      'scores = scores.masked_fill(future_mask, float("-inf"))',
      "weights = softmax(scores, dim=-1)",
      "out = weights @ V",
    ],
    bad: 2,
    why: "Masking after softmax leaves probability rows summing below 1. Mask logits to −∞ before softmax.",
    hint: "Ask when probabilities must sum to 1.",
    correction: "Mask future scores before normalization, then apply softmax.",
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
      "probs = torch.softmax(logits, dim=-1)",
      "loss = nn.CrossEntropyLoss()(logits, targets)",
      "loss.backward()",
    ],
    bad: 2,
    why: "nn.CrossEntropyLoss already applies log-softmax internally; passing softmax outputs double-normalizes and shrinks gradients.",
    hint: "Check what input range CrossEntropyLoss expects.",
    correction: "loss = nn.CrossEntropyLoss()(logits, targets)",
  },
  {
    t: 3,
    ask: "Deterministic evaluation with standard dropout",
    kind: "debugging",
    steps: [
      "Load best checkpoint weights",
      "Run val batches with model still in train() mode",
      "Compute accuracy across validation set",
      "Select winner model by val accuracy",
    ],
    fix: [
      "Load best checkpoint weights",
      "Switch to eval mode and run validation without gradients",
      "Compute accuracy across validation set",
      "Select winner model by val accuracy",
    ],
    bad: 1,
    why: "Leaving model.train() active keeps dropout and batch-norm updates running during evaluation, corrupting metrics.",
    hint: "Check what layers behave differently at eval time.",
    correction: "Switch to eval mode and run validation without gradients",
  },
  {
    t: 10,
    ask: "DPO fine-tuning setup",
    kind: "post-training",
    steps: [
      "Copy policy to ref_model. Both participate in autograd.",
      "Optimize policy and reference together through both log ratios",
      "Compute DPO log-ratio loss on chosen vs rejected",
      "Step optimizer after backward()",
    ],
    fix: [
      "Copy policy to ref_model. Both participate in autograd.",
      "Freeze reference and optimize only the policy",
      "Compute DPO log-ratio loss on chosen vs rejected",
      "Step optimizer after backward()",
    ],
    bad: 1,
    why: "Standard DPO uses a fixed reference. Updating it changes the baseline in the preference loss.",
    hint: "Ask which model anchors KL divergence.",
    correction: "Freeze reference and optimize only the policy",
  },
  {
    t: 6,
    ask: "Tensor broadcasting loss bug",
    kind: "debugging",
    steps: [
      "preds = model(x)  # shape (32, 1)",
      "targets = y  # shape (32,)",
      "diff = preds - targets",
      "loss = (diff ** 2).mean()",
    ],
    fix: [
      "preds = model(x)  # shape (32, 1)",
      "targets = y  # shape (32,)",
      "diff = preds.squeeze(-1) - targets",
      "loss = (diff ** 2).mean()",
    ],
    bad: 2,
    why: "Subtracting (32, 1) and (32,) silently broadcasts into a (32, 32) pairwise matrix instead of comparing each prediction to its own label.",
    hint: "Right-align the two tensor shapes before subtracting.",
    correction: "diff = preds.squeeze(-1) - targets",
  },
  {
    t: 2,
    ask: "Manual softmax stability",
    kind: "math",
    steps: [
      "logits = torch.tensor([1000., 1001., 1002.], dtype=torch.float32)",
      "exps = torch.exp(logits)",
      "probs = exps / exps.sum()",
      "return probs",
    ],
    fix: [
      "logits = torch.tensor([1000., 1001., 1002.], dtype=torch.float32)",
      "exps = torch.exp(logits - logits.max())",
      "probs = exps / exps.sum()",
      "return probs",
    ],
    bad: 1,
    why: "Raw exp(1000) overflows float32 to inf and gives NaN. Subtracting max(logits) first preserves exact probabilities without overflow.",
    hint: "Check what shift leaves softmax unchanged.",
    correction: "exps = torch.exp(logits - logits.max())",
  },
  {
    t: 2,
    ask: "Match one mean gradient across four equal micro-batches",
    kind: "optimization",
    steps: [
      "optimizer.zero_grad()",
      "for x, y in four_equal_batches:  # mean loss per batch",
      "  loss = cross_entropy(model(x), y); loss.backward()",
      "optimizer.step()",
    ],
    fix: [
      "optimizer.zero_grad()",
      "for x, y in four_equal_batches:  # mean loss per batch",
      "  loss = cross_entropy(model(x), y) / 4; loss.backward()",
      "optimizer.step()",
    ],
    bad: 2,
    why: "PyTorch sums gradients into .grad across micro-batches, so omitting / accum_steps scales the effective gradient by 4×.",
    hint: "Check the magnitude inside .grad after four backward calls.",
    correction: "  loss = cross_entropy(model(x), y) / 4; loss.backward()",
  },
  {
    t: 6,
    ask: "Next-token causal label shift",
    kind: "debugging",
    steps: [
      "logits = model(input_ids)  # (T,V), input_ids is (T,), no internal shift",
      "loss = cross_entropy(logits, input_ids)",
      "loss.backward()",
      "optimizer.step()",
    ],
    fix: [
      "logits = model(input_ids)  # (T,V), input_ids is (T,), no internal shift",
      "loss = cross_entropy(logits[:-1], input_ids[1:])",
      "loss.backward()",
      "optimizer.step()",
    ],
    bad: 1,
    why: "Without shifting logits[:-1] against labels[1:], the model learns to copy the current token instead of predicting the next one.",
    hint: "Check which token position each logit should predict.",
    correction: "loss = cross_entropy(logits[:-1], input_ids[1:])",
  },
  {
    t: 0,
    ask: "Daily sales forecast split",
    kind: "data leakage",
    steps: [
      "Load 3 years of daily revenue rows sorted by date",
      "train, test = train_test_split(rows, shuffle=True)",
      "Fit gradient-boosted regressor on train",
      "Report MAE on test",
    ],
    fix: [
      "Load 3 years of daily revenue rows sorted by date",
      "Split chronologically: first 80% train, last 20% test",
      "Fit gradient-boosted regressor on train",
      "Report MAE on test",
    ],
    bad: 1,
    why: "Randomly shuffling time-series data leaks future seasonality and trend signals into training folds.",
    hint: "Check whether training rows come strictly before test rows.",
    correction: "Split chronologically: first 80% train, last 20% test",
  },
  {
    t: 12,
    ask: "LoRA fine-tuning setup",
    kind: "debugging",
    steps: [
      "Attach rank-16 LoRA to a 7B model. All parameters require gradients.",
      "Optimize all parameters with AdamW",
      "Run training batches on 1k examples",
      "Save adapter checkpoint",
    ],
    fix: [
      "Attach rank-16 LoRA to a 7B model. All parameters require gradients.",
      "Freeze base weights and optimize only adapters",
      "Run training batches on 1k examples",
      "Save adapter checkpoint",
    ],
    bad: 1,
    why: "With gradients on the entire model, AdamW also updates the base and stores moments for it. Saving only the adapter then loses those base changes.",
    hint: "Check which weights should have requires_grad=True.",
    correction: "Freeze base weights and optimize only adapters",
  },
];

export const pipelineCount = pipelines.length;

export function broken(i: number, d: number): Q {
  const item = pipelines[i % pipelines.length];
  const base = bank.find((x) => x.t === item.t) || bank[0];
  return {
    ...base,
    id: 1000 + (i % pipelines.length) * 3 + d,
    t: item.t,
    d,
    ask: item.ask,
    clues: [item.kind, item.hint, item.why],
    steps: item.steps,
    fix: item.fix,
    bad: item.bad,
    fault: "step " + (item.bad + 1),
    objective: "Debug " + item.ask,
    alternatives: [item.correction],
    wrong: item.steps[item.bad],
    right: item.correction,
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

let quotaListener:
  ((limit: number, remaining: number, scope: string) => void) | null = null;

export function onQuota(
  fn: (limit: number, remaining: number, scope: string) => void,
) {
  quotaListener = fn;
}

let lastPagesTotal = 0;

export function getLastPagesTotal() {
  return lastPagesTotal;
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
  const scope = r.headers.get("X-RateLimit-Scope") || "";
  if (path === "pages") {
    const total = Number(r.headers.get("X-Tark-Total-Pages"));
    lastPagesTotal = Number.isFinite(total) && total > 0 ? total : 0;
  }
  if (path !== "state" && quotaListener && lim !== null && rem !== null) {
    const nLim = Number(lim);
    const nRem = Number(rem);
    if (Number.isFinite(nLim) && Number.isFinite(nRem))
      quotaListener(nLim, nRem, scope);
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
      throw Error(
        "Your Sarvam API key was rejected. Check or clear it in Settings.",
      );
    }
    let msg = "";
    try {
      const j = await r.json();
      if (typeof j?.error === "string" && j.error.trim() && j.error !== "Request unavailable") {
        msg = j.error.trim();
      }
    } catch {}
    throw Error(msg || "Service unavailable. Please try again in a moment.");
  }
  return r.json();
}
