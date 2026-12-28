import assert from "node:assert/strict";
import { toSpokenText, truncateForSpeech } from "./speech.ts";

// Latin & prose abbreviations (the exact "e dot g" complaint!)
assert.equal(
  toSpokenText("Lower temperature (e.g. 0.0–0.2) vs 1.2+"),
  "Lower temperature for example, 0 point 0 to 0 point 2 versus 1 point 2 or more",
);
assert.match(toSpokenText("e.g"), /for example/);
assert.match(toSpokenText("i.e. bias drops"), /that is,/);
assert.match(toSpokenText("etc."), /etcetera/);
assert.match(toSpokenText("FP16 vs. BF16"), /versus/);
assert.match(toSpokenText("approx. 14 GB"), /approximately 14 gigabytes/);
assert.match(toSpokenText("mean and std"), /standard deviation/);
assert.match(toSpokenText("8B active params"), /8 billion active parameters/);
assert.match(toSpokenText("w/o freezing"), /without freezing/);
assert.match(toSpokenText("NaN and OOM"), /not a number and out of memory/);
assert.match(toSpokenText("P95/P99 latency"), /P 95 and P 99/);
assert.match(toSpokenText("Valid eval?"), /Valid evaluation\?/);
assert.match(toSpokenText("model.eval()"), /model dot eval mode/);
assert.match(toSpokenText("log-probs"), /log probabilities/);
assert.match(toSpokenText("1/2 and 1/4"), /one half and one quarter/);
assert.match(toSpokenText("ln(4)"), /natural log of 4/);
assert.match(toSpokenText("O(N²)"), /big O of N squared/);
assert.match(toSpokenText("σ'(0)"), /sigma prime of 0/);
assert.match(toSpokenText("2MKN"), /2 times M times K times N/);
assert.match(toSpokenText("dL/dx"), /d L by d x/);
assert.match(toSpokenText("x + F(x)"), /x plus F of x/);

// Ranges, decimals, & thresholds
assert.equal(toSpokenText("0.2-1.2"), "0 point 2 to 1 point 2");
assert.equal(toSpokenText("0.0–0.2"), "0 point 0 to 0 point 2");
assert.equal(toSpokenText("1.2+"), "1 point 2 or more");
assert.equal(toSpokenText("20+"), "20 or more");
assert.equal(toSpokenText("0–1M"), "0 to 1 million");
assert.equal(toSpokenText("~95–99%"), "about 95 to 99 percent");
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
assert.match(toSpokenText("512×512×3"), /512 by 512 by 3/);
assert.match(toSpokenText("1e-4"), /1 times 10 to the minus 4/);
assert.match(toSpokenText("80/20 split"), /80 to 20 split/);
assert.match(toSpokenText("500k tokens and 100B params"), /500 thousand tokens and 100 billion parameters/);
assert.match(toSpokenText("tok/s"), /tokens per second/);

// Code lines from Broken Solution
assert.match(toSpokenText("optimizer.zero_grad()"), /optimizer dot zero grad/);
assert.match(toSpokenText("scores = (Q @ K.T) / sqrt(d_k)"), /Q times K transpose/);
assert.match(toSpokenText("nn.CrossEntropyLoss()(logits, targets)"), /cross entropy loss/);
assert.match(toSpokenText("loss = (diff ** 2).mean()"), /diff squared dot mean/);

// Parenthesized division & absolute value
assert.match(toSpokenText("(W − K + 2P)/S + 1"), /divided by S/);
assert.match(toSpokenText("|0.90 − 0.50| = 0.40"), /absolute value of/);

// Acronyms & hyphenated acronyms
assert.match(toSpokenText("PR-AUC and ROC-AUC on RLHF/DPO/GRPO"), /P R A U C/);
assert.match(toSpokenText("PR-AUC and ROC-AUC on RLHF/DPO/GRPO"), /R O C A U C/);
assert.match(toSpokenText("PR-AUC and ROC-AUC on RLHF/DPO/GRPO"), /R L H F, D P O, or G R P O/);

// Truncation respects sentence / word boundaries
const long = "First sentence here. " + "word ".repeat(260);
const cut = truncateForSpeech(long, 120);
assert.ok(cut.length <= 120);
assert.ok(!cut.endsWith("wo"));

// Hindi mode uses natural Hindi connectors
assert.equal(toSpokenText("0.2-1.2", true), "0 point 2 se 1 point 2");
assert.equal(toSpokenText("1.2+", true), "1 point 2 ya zyada");
assert.match(toSpokenText("e.g. 0.2-1.2", true), /jaise,/);

// Structured pause cues stay intact for question -> claim separation
const claimSpoken = toSpokenText('Ready to ship? … Claim. No — predicting "legit" always gets 99%', false);
assert.match(claimSpoken, /…\s*Claim\./);

// No raw ugly symbols survive
const nasty = toSpokenText(
  "ΔW = (α/r)BA, θ₁ → θ₂, ±0.5, x ≠ y, p ≤ 0.01, a ≥ 1, ≈ 99% & #1",
);
assert.doesNotMatch(nasty, /[Δαθ→±≠≤≥≈%₁₂&#]/);

console.log("Speech verbalizer tests passed");
