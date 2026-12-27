import assert from "node:assert/strict";
import { toSpokenText, truncateForSpeech } from "./speech.ts";

// Ranges, decimals, & thresholds (exact recorded-demo complaint!)
assert.equal(toSpokenText("0.2-1.2"), "0 point 2 to 1 point 2");
assert.equal(toSpokenText("0.0–0.2"), "0 point 0 to 0 point 2");
assert.equal(toSpokenText("1.2+"), "1 point 2 or more");
assert.equal(toSpokenText("20+"), "20 or more");
assert.equal(toSpokenText("0–1M"), "0 to 1 million");
assert.equal(toSpokenText("~95–99%"), "about 95 to 99 percent");
assert.match(toSpokenText("Lower temperature (e.g. 0.0–0.2) vs 1.2+"), /0 point 0 to 0 point 2/);
assert.match(toSpokenText("Lower temperature (e.g. 0.0–0.2) vs 1.2+"), /1 point 2 or more/);
assert.equal(toSpokenText("p = 0.01"), "p equals 0 point 0 1");
assert.equal(toSpokenText("4× faster"), "4 times faster");

// Negative numbers, infinity, subtraction, prose hyphens
assert.match(toSpokenText("dim=-1"), /minus 1/);
assert.match(toSpokenText("Set future logit entries to −∞ before softmax"), /negative infinity/);
assert.match(toSpokenText("e^(−∞)"), /e to the negative infinity/);
assert.match(toSpokenText("relative offset (m − n)"), /m minus n/);
assert.doesNotMatch(toSpokenText("fine-tuning cross-entropy"), /minus/);
assert.match(toSpokenText("fine-tuning cross-entropy"), /fine tuning cross entropy/);

// Attention / linear algebra / tensor shapes / scientific notation
assert.match(toSpokenText("QKᵀ / √d_k"), /Q K transpose/);
assert.match(toSpokenText("QKᵀ / √d_k"), /divided by square root of d sub k/);
assert.match(toSpokenText("‖a‖ = ‖b‖ = 1"), /norm of a equals norm of b equals 1/);
assert.match(toSpokenText("O(N²)"), /N squared/);
assert.match(toSpokenText("512×512×3"), /512 by 512 by 3/);
assert.match(toSpokenText("1e-4"), /1 times 10 to the minus 4/);
assert.match(toSpokenText("80/20 split"), /80 to 20 split/);
assert.match(toSpokenText("500k tokens and 100B params"), /500 thousand tokens and 100 billion params/);
assert.match(toSpokenText("tok/s"), /tokens per second/);

// Code lines from Broken Solution
assert.match(toSpokenText("optimizer.zero_grad()"), /optimizer dot zero grad/);
assert.match(toSpokenText("scores = (Q @ K.T) / sqrt(d_k)"), /Q times K transpose/);
assert.match(toSpokenText("model.eval()"), /model dot eval/);
assert.match(toSpokenText("nn.CrossEntropyLoss()(logits, targets)"), /cross entropy loss/);

// Acronyms & hyphenated acronyms
assert.match(toSpokenText("PR-AUC and ROC-AUC on RLHF/DPO/GRPO"), /P R A U C/);
assert.match(toSpokenText("PR-AUC and ROC-AUC on RLHF/DPO/GRPO"), /R O C A U C/);
assert.match(toSpokenText("PR-AUC and ROC-AUC on RLHF/DPO/GRPO"), /R L H F, D P O, or G R P O/);
assert.match(toSpokenText("FP16 vs BF16 vs INT4"), /F P 16/);
assert.match(toSpokenText("FP16 vs BF16 vs INT4"), /B F 16/);
assert.match(toSpokenText("FP16 vs BF16 vs INT4"), /int 4/);

// Truncation respects sentence / word boundaries
const long = "First sentence here. " + "word ".repeat(260);
const cut = truncateForSpeech(long, 120);
assert.ok(cut.length <= 120);
assert.ok(!cut.endsWith("wo"));

// Hindi mode uses natural Hindi connectors
assert.equal(toSpokenText("0.2-1.2", true), "0 point 2 se 1 point 2");
assert.equal(toSpokenText("1.2+", true), "1 point 2 ya zyada");

// Parenthesized division, power operator, absolute value
assert.match(toSpokenText("(W − K + 2P)/S + 1"), /divided by S/);
assert.match(toSpokenText("loss = (diff ** 2).mean()"), /diff squared/);
assert.match(toSpokenText("|0.90 − 0.50| = 0.40"), /absolute value of/);

// No raw ugly symbols survive
const nasty = toSpokenText(
  "ΔW = (α/r)BA, θ₁ → θ₂, ±0.5, x ≠ y, p ≤ 0.01, a ≥ 1, ≈ 99%",
);
assert.doesNotMatch(nasty, /[Δαθ→±≠≤≥≈%₁₂]/);

console.log("Speech verbalizer tests passed");
