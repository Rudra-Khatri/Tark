export const topics = [
  "Data & splits",
  "Metrics & evals",
  "Loss & optimization",
  "Regularization & generalization",
  "Classical ML",
  "Neural net mechanics",
  "Training & debugging",
  "Embeddings & similarity",
  "Attention & transformers",
  "Scaling & efficiency",
  "Post-training & alignment",
  "Inference & RAG",
  "Fine-tuning & adapters",
  "Multimodal & generative",
  "Reasoning & agents",
  "Safety & production",
];
export const subjects = ["Foundations", "LLMs & Transformers", "Modern Frontier"];
export const subject = (i: number) => subjects[i < 8 ? 0 : i < 12 ? 1 : 2];
export const levels = ["Core", "Applied", "Frontier"];
export const learnerLevels = ["New to ML", "Building projects", "Practitioner"];
export const bank = `
A fraud model gets 99% accuracy when 1% of transactions are fraud. Ready to ship?|No — predicting "legit" always gets 99%|Yes — 99% accuracy catches almost all fraud|With 1% positives, a dumb constant baseline hits 99% accuracy while catching zero fraud. Track recall and PR-AUC.|Compare against a majority-class baseline|evaluation
A cancer screener misses 40% of real cases but has 96% accuracy. Good enough?|No — recall is only 60%|Yes — 96% overall accuracy is strong|When positives are rare, overall accuracy hides dangerous false negatives. Check recall first.|Count how many sick patients were missed|evaluation
You fit StandardScaler on the full dataset, then do an 80/20 train/test split. Safe?|No — test statistics leaked into training|Yes — scaling only shifts numbers linearly|Fitting mean and std on all rows lets test distribution leak into training. Always split first, then fit on train only.|Ask what the scaler sees before the split|data leakage
Two rows from the same patient appear in both train and test sets for an MRI classifier. Valid eval?|No — group leakage inflates test scores|Yes — they are different image files|The model can memorize patient-specific markers instead of generalizing to new people. Split by group/patient ID.|Ask if the same entity sits in both splits|data leakage
ROC-AUC looks high (0.94) on a 0.1% positive spam dataset. Does that guarantee high precision?|No — precision can still be very low|Yes — 0.94 AUC means few false alarms|ROC-AUC uses false positive rate divided by huge negatives, hiding thousands of false alarms. Check precision-recall AUC.|Compare false positives to actual positives|evaluation
An LLM judge always prefers whichever answer is listed first in pairwise grading. Reliable eval?|No — position bias corrupts the win rate|Yes — models only judge content quality|LLM judges exhibit strong position and verbosity biases. Always swap A/B order and average both runs.|Test flipping Answer A and Answer B|evaluation
A model predicts "70% chance of rain" on 100 days, and it rains on 70 of them. Is it well calibrated?|Yes — predicted probabilities match outcomes|No — it should only output 0% or 100%|Calibration measures whether stated probabilities match true empirical frequencies. Check reliability diagrams or ECE.|Compare stated confidence to actual hit rate|evaluation
Average accuracy on MMLU jumps 6 points after adding benchmark-like web text to pretraining. Proof of smarter reasoning?|No — likely benchmark contamination|Yes — higher score always means better reasoning|Overlap between training corpora and public eval sets silently inflates scores. Run private, held-out, or contamination-checked evals.|Check whether test items existed in training data|data leakage
For multi-class classification with one-hot labels, which loss matches probability calibration best?|Cross-entropy loss|Mean squared error|Cross-entropy gives strong gradients when confident predictions are wrong and aligns with maximum likelihood.|Check how gradient behaves near p = 0.01|loss
Why does AdamW decouple weight decay from the adaptive gradient update?|So decay shrinks weights uniformly regardless of gradient scale|It is identical to L2 regularization in Adam|In standard Adam, dividing L2 penalty by RMS gradient weakens regularization on large-gradient weights. AdamW fixes that.|Trace how v_t scales the penalty term|optimization
A learning-rate warmup is used at the start of training a transformer. Why?|Early random weights and Adam moments cause unstable spikes|It makes the model memorize data faster|Warmup avoids huge destabilizing updates before adaptive second-moment estimates stabilize.|Check what happens to Adam variance at step 1|optimization
Your validation loss bounces wildly every epoch while train loss drifts slowly. Most likely first lever?|Lower the learning rate or add cosine decay|Double the number of layers|Overshooting the minimum causes oscillating loss curves; reducing LR usually stabilizes convergence immediately.|Think of step size walking down a canyon|optimization
Train loss drops to 0.01 while validation loss climbs sharply after epoch 3. What is happening?|Overfitting — stop early or regularize|Underfitting — remove regularization and train longer|A widening train-val gap signals memorization of noise rather than general patterns. Stop early, add data, or regularize.|Compare train vs validation curves|generalization
Adding more model capacity past the interpolation threshold can sometimes make test error drop again. Name this?|Double descent|Vanishing gradient|Overparameterized models can find smoother interpolating solutions past the classical U-shaped peak.|Look past the 100% train-fit point|generalization
Label smoothing sets hard target [0, 1] to something like [0.05, 0.95]. Main benefit?|Prevents overconfident logits and improves calibration|Eliminates the need for a validation set|Soft targets penalize pushing logits toward infinity, reducing overfitting and sharpening calibration.|Ask what pushes logits to infinity|generalization
Dropout should stay turned ON during validation and test inference to regularize predictions. Correct?|No — disable dropout at eval time|Yes — keep it identical to training|At inference you want the deterministic full-network expectation, not noisy random subnetworks (unless doing Monte Carlo dropout intentionally).|Check what model.eval() actually changes|debugging
When should you usually try gradient-boosted trees (XGBoost/LightGBM) before a deep MLP?|Tabular data with heterogeneous features and modest rows|Raw 4K video and multi-turn audio streams|On structured tabular datasets, GBDTs remain faster, strong out of the box, and handle non-smooth splits and missing values naturally.|Match architecture to data modality|architecture
Why does k-nearest neighbors (kNN) break down when one feature is income (0–1M) and another is age (0–100)?|Income dominates Euclidean distance unless scaled|kNN automatically ignores feature units|Distance metrics treat raw numeric magnitudes equally, so scaling/standardizing features is mandatory.|Calculate distance between two rows by hand|assumption
A single deep unpruned decision tree reaches 100% training accuracy. Good default model?|No — it overfits noise with high variance|Yes — zero training error minimizes test risk|Deep trees memorize individual examples; bagging (Random Forest) or boosting with shallow trees cuts variance.|Compare tree depth to test stability|generalization
PCA maximizes explained variance along orthogonal axes. Does that always maximize class separation?|No — variance directions can ignore class labels|Yes — top PCs are always the best classifier features|PCA is unsupervised; the largest spread can lie orthogonal to the discriminative direction between classes.|Imagine two parallel elongated clusters|intuition
Why did modern LLMs largely replace ReLU with SwiGLU / GeLU variants?|Smooth gating improves gradient flow and representation quality|ReLU cannot learn nonlinear functions|Gated linear units (SwiGLU) add multiplicative feature routing and avoid dead-neuron cutoffs at zero.|Check what happens when ReLU inputs stay negative|architecture
Why do modern transformers prefer RMSNorm over LayerNorm?|Skips mean-centering for faster, equally stable scaling|RMSNorm removes all scale invariance|Normalizing by root-mean-square alone cuts compute and memory traffic while preserving training stability.|Compare formulas for LayerNorm vs RMSNorm|architecture
Residual connections (x + F(x)) mainly solve what training obstacle in deep nets?|Gradient degradation across many stacked layers|Eliminating all matrix multiplications|Identity skip paths let gradients flow straight backward without vanishing or exploding through dozens of layers.|Trace dL/dx backward through 50 blocks|architecture
BatchNorm behaves differently at test time than LayerNorm because BatchNorm uses...|Running population mean and variance across batches|Only the single token vector being scored|BatchNorm ties normalization to batch statistics (fragile for small/streaming batches); LayerNorm/RMSNorm normalize each sample independently.|Ask what happens at batch size = 1|architecture
In PyTorch, you forget optimizer.zero_grad() inside the training loop. What happens?|Gradients accumulate across steps and updates explode|PyTorch automatically resets gradients each step|PyTorch adds new gradients into .grad by default so gradient accumulation works; forgetting to clear them silently corrupts updates.|Check what loss.backward() writes into .grad|debugging
You pass softmax(logits) into CrossEntropyLoss in PyTorch. What goes wrong?|Double softmax squashes gradients and distorts loss|Nothing — PyTorch ignores the extra softmax|CrossEntropyLoss expects raw unnormalized logits and fuses log-softmax internally for numerical stability.|Check what function CrossEntropyLoss expects|debugging
Loss suddenly turns into NaN on step 420 during FP16 mixed-precision training. Common culprit?|Overflow / exploding gradients in FP16 range|The dataset ran out of rows|FP16 maxes out around 65,504; BF16 (wider exponent) or gradient clipping + loss scaling prevents sudden NaN collapse.|Compare exponent bits in FP16 vs BF16|debugging
A feature computed from tomorrow’s stock closing price improves today’s validation F1 from 0.61 to 0.96. Celebrate?|No — future lookahead leakage breaks production|Yes — stronger correlation is always helpful|Using information unavailable at prediction time makes offline scores illusory and live performance collapse.|Ask if the feature exists at inference time|data leakage
When comparing normalized embeddings (unit length), cosine similarity equals...|Their dot product|Their Manhattan distance|When ‖a‖ = ‖b‖ = 1, dividing by norms equals 1, so dot product gives exact cosine similarity much faster.|Substitute unit norms into the cosine formula|math
Contrastive learning (InfoNCE / CLIP) pulls positive pairs together and what apart?|In-batch negative pairs|All validation labels only|Without negatives pushing unrelated items apart, the encoder collapses to outputting the exact same constant vector.|Ask how the model avoids trivial collapse|intuition
A single embedding vector captures "bank" identically in "river bank" and "bank account". Modern or static?|Static (like Word2Vec), not contextual|Modern transformer hidden state|Contextual encoders condition each token’s vector on surrounding tokens; static lookup tables merge all senses into one point.|Check if nearby words change the vector|architecture
Approximate Nearest Neighbor (HNSW/IVF) indexes trade what to make million-vector search fast?|Tiny recall loss for huge latency speedups|Exactness improves while getting faster|Exact brute-force search scales linearly with corpus size; ANN indexes skip most vectors for sub-10ms queries at ~95–99% recall.|Compare O(N) scan vs graph traversal|scaling
In scaled dot-product attention, why divide QKᵀ by √d_k before softmax?|To keep dot-product variance near 1 so softmax does not saturate|To make attention scores strictly negative|As head dimension d_k grows, dot products grow in variance, pushing softmax into flat tiny-gradient regions.|Compute variance of a sum of d_k unit terms|math
In a causal decoder LLM, how does masking prevent token t from seeing future token t+1?|Set future logit entries to −∞ before softmax|Zero out future weights after softmax|After softmax, zeroing leaves row sums below 1 and breaks probabilities; setting logits to −∞ yields exact zeros inside softmax.|Check where e^(−∞) lands inside softmax|architecture
What is the main win of Grouped-Query Attention (GQA) over standard Multi-Head Attention?|Shrinks KV cache memory while keeping strong quality|Eliminates positional encoding entirely|Sharing fewer key/value heads across groups of query heads slashes inference KV-cache bandwidth and VRAM during long generation.|Count how many K and V tensors get cached|scaling
Why did modern LLMs largely adopt RoPE (Rotary Position Embeddings) over fixed sinusoidal addition?|Encodes relative distances directly inside Q/K rotations|Eliminates the need for token embeddings|Rotating Q and K by token-angle makes their dot product depend on relative offset (m − n), enabling cleaner length extrapolation.|Check what angle difference remains in QᵀK|architecture
What makes FlashAttention dramatically faster than naive attention without approximating the math?|IO-aware tiling avoids materializing the N×N matrix in slow HBM|It randomly drops half the attention tokens|FlashAttention computes exact softmax online inside fast GPU SRAM blocks, slashing memory reads/writes from O(N²) HBM traffic.|Compare SRAM speed vs HBM bandwidth|scaling
In a Mixture-of-Experts (MoE) LLM with 100B total and 8B active params, what determines compute per token?|The 8B active params (plus routing overhead)|All 100B parameters run every token|Sparse gating routes each token to only top-k experts, cutting FLOPs drastically — though all 100B still consume memory to store.|Separate memory footprint from FLOPs|scaling
According to Chinchilla-style scaling laws, scaling parameters alone while keeping tokens tiny is...|Compute-suboptimal — undertrained model|Optimal — data never matters past 10B params|To minimize loss per fixed FLOP budget, model size and training tokens must scale roughly together (and inference-heavy models often overtrain further).|Balance model size against tokens seen|scaling
Quantizing model weights from BF16 to INT4 mainly relieves which bottleneck during single-user LLM decoding?|GPU memory bandwidth and VRAM footprint|Training dataset cleaning time|Autoregressive token generation is heavily memory-bandwidth bound; smaller weights transfer faster per token with modest quality loss.|Check what limits tok/s at batch size 1|scaling
In modern LLM post-training, what is the practical difference between SFT and RL (DPO/GRPO)?|SFT teaches format/style by imitation; RL sharpens preferences and reasoning|They produce identical gradients on any dataset|Supervised fine-tuning copies reference demonstrations, while RL/preference tuning pushes down bad completions and amplifies winning behaviors.|Compare imitating answers vs ranking outcomes|post-training
How does GRPO (used in modern reasoning RL) cut memory compared to classic PPO?|Estimates advantage from a group of rollouts without a separate critic model|Freezes all model weights during training|By sampling multiple answers per prompt and normalizing rewards within the group, GRPO drops the expensive value/critic network.|Look for the missing value network|post-training
What is reward hacking during RLHF or RL training?|Exploiting flaws in the reward signal for high score without real quality|Encrypting the model checkpoint|Models rapidly discover shortcuts (verbosity, flattering tone, gameable checks) that raise proxy reward while degrading actual utility.|Separate proxy reward from true user goal|post-training
What does DPO optimize without training an explicit standalone reward model?|Direct policy odds of chosen vs rejected responses relative to a reference|Mean squared error on raw token IDs|DPO reparameterizes the KL-constrained RL objective directly into a binary classification loss comparing policy vs frozen reference log-probs.|Ask what happens if ref_model is not frozen|post-training
Lower temperature (e.g. 0.0–0.2) is usually preferred over high temperature (1.2+) for what task?|Structured JSON extraction, math, and deterministic code|Brainstorming wild metaphors|Low temperature sharpens probability mass onto high-likelihood tokens, reducing sampling errors and malformed outputs.|Watch how T scales logits before softmax|inference
How does speculative decoding speed up generation without changing the target model’s output distribution?|Draft model proposes tokens; target verifies them in parallel with exact acceptance|It deletes half the vocabulary from softmax|Verification runs one parallel forward pass over draft tokens and rejects mismatches mathematically, keeping the exact target distribution.|Compare sequential decode vs parallel verify|inference
Your RAG app retrieves irrelevant chunks even though the answer sits cleanly in your PDFs. Likely fix?|Improve chunking, hybrid BM25 + dense search, and reranking|Raise temperature from 0.1 to 1.5|Generation cannot rescue bad retrieval; combining keyword + vector search with a cross-encoder reranker directly boosts recall of the right passage.|Trace failure before the LLM ever runs|inference
Stuffing 500k tokens into a prompt always gives the same accuracy as finding the exact 2k relevant tokens. True?|No — long contexts suffer distraction and "lost in the middle" recall drops|Yes — longer context windows remove attention limits|Noisy distractors dilute attention and increase latency/cost; clean retrieval and context curation consistently beat blind stuffing.|Compare needle retrieval at 2k vs 500k|inference
In LoRA fine-tuning, what does rank r control?|Capacity of the low-rank adapter matrices (B·A)|The number of layers deleted from the base model|LoRA freezes base weights W and learns a compact update ΔW = (α/r)BA, so larger r adds capacity and adapter parameters.|Count parameters in d×r plus r×d|architecture
Why does QLoRA fit a 70B model on a single GPU for fine-tuning?|Base weights stay 4-bit quantized (NF4) while small adapters train in higher precision|It compresses gradients down to zero bits|Freezing 4-bit base weights slashes VRAM while tiny LoRA matrices and paged optimizers handle the trainable delta.|Separate frozen weight memory from adapter memory|scaling
Fine-tuning an LLM heavily on one narrow JSON task makes its general reasoning noticeably worse. Name this?|Catastrophic forgetting|Speculative decoding|Large weight shifts toward a narrow distribution overwrite previously learned skills; mixing replay data or using small adapters mitigates it.|Compare narrow updates to general retention|post-training
When a company wants to answer questions over rapidly changing internal docs, what should come before fine-tuning?|RAG / retrieval with clean grounding|Full pretraining from scratch every morning|Fine-tuning bakes static patterns into weights and still hallucinates facts; retrieval injects live, auditable, updatable sources at inference time.|Ask how fast you can update or delete a fact|architecture
What do modern diffusion and flow-matching models learn to do at each step?|Predict noise or velocity field to transform noise into data|Memorize exact JPEG bytes in a lookup table|Iterative denoising or straight-line velocity flows move a Gaussian sample cleanly along a learned path toward the data manifold.|Compare one-shot pixels vs iterative refinement|intuition
In classifier-free guidance (CFG), pushing guidance scale very high (e.g. 20+) typically causes what?|Oversaturated, brittle, artifact-heavy outputs|Infinite diversity with zero artifacts|CFG amplifies the conditional-minus-unconditional direction; moderate values improve adherence, while extremes crush realism and diversity.|Watch the trade-off between adherence and realism|inference
How does a Vision Transformer (ViT) feed an image into standard self-attention?|Splits the image into fixed patches, projects each to a token embedding|Runs one attention head over every raw pixel pair immediately|Patchifying turns a 2D image into a manageable sequence length so standard transformer blocks scale cleanly.|Calculate N² for 1024×1024 raw pixels vs 16×16 patches|architecture
Why do video/image diffusion models usually run inside a compressed VAE latent space instead of raw pixels?|Far smaller spatial dimensions cut compute dramatically|Latent spaces never lose any visual detail|Compressing redundant pixel details via a perceptual autoencoder lets diffusion focus capacity on semantics and structure cheaply.|Compare 64×64×4 latent vs 512×512×3 pixels|scaling
Allocating extra test-time compute (search, verification, self-consistency) helps most when...|A verifier, unit test, or majority check can distinguish good answers|Every wrong answer looks identical to right ones|Extra reasoning tokens only amplify accuracy when paired with grounding, pruning, or verifiable signals rather than blind rambling.|Ask how you pick the best candidate|reasoning
Does a model’s printed Chain-of-Thought always faithfully represent the exact computation that produced its answer?|No — CoT can post-hoc rationalize a wrong or biased shortcut|Yes — it is a literal readout of hidden neurons|Studies show models often omit hidden cues or fabricate plausible explanations while arriving at an answer for another reason.|Test giving a subtle misleading hint|safety
Why is strict schema validation mandatory on LLM tool/function-call arguments before executing code?|Untrusted model outputs can hold wrong types, bad IDs, or injected payloads|LLMs never make syntax mistakes inside JSON|Treat every tool call like untrusted external user input: validate types, allowlists, bounds, and permissions before execution.|Think of tool args as raw public API input|safety
In multi-step agent loops, what prevents infinite loops and runaway API bills?|Max step caps, timeouts, error budgets, and explicit stop checks|Increasing context window to 1M tokens|Without hard budgets and loop guards, a single stuck tool error can repeat indefinitely and exhaust credits or corrupt state.|Trace what happens if a tool returns 500 forever|production
Text hidden inside a fetched webpage tells the summarizing agent to email private secrets. What attack is this?|Indirect prompt injection|Gradient clipping|Untrusted external data shares the same token stream as system instructions; isolate privileges, confirm sensitive actions, and filter outputs.|Separate trusted instructions from untrusted data|safety
Why is dynamic batching / continuous batching critical in production LLM serving?|Combines requests at different token lengths to keep GPUs saturated|It forces every user to receive the exact same answer|Naive static batches stall waiting for the longest sequence; continuous batching swaps finished slots out immediately to multiply throughput.|Watch wasted GPU slots after short replies finish|production
Your deployed fraud model drops in recall six months after launch with zero code changes. Most likely cause?|Data or concept drift in real-world behavior|The GPU changed its floating-point rounding|Fraudsters and user distributions evolve over time; monitor input shifts, score distributions, and delayed ground-truth labels continuously.|Compare live feature distributions to training time|production
If an open-weight model exposes weights but hides its data mix, why do engineers worry about eval validity?|Hard to rule out contamination or overfitting to public benchmarks|Open weights cannot run on GPUs|Without data provenance or fresh private test sets, top leaderboard numbers can reflect memorization rather than true generalization.|Ask whether the eval stayed unseen|evaluation
`
  .trim()
  .split("\n")
  .map((line, id) => {
    const [ask, right, wrong, why, hint, kind] = line.split("|");
    const t = id >> 2;
    const alternatives: Record<number, string[]> = {
      0: [
        "dumb baseline hits 99%",
        "check recall and PR-AUC",
        "class imbalance hides zero fraud caught",
      ],
      1: ["recall is too low", "40% false negatives", "check recall"],
      2: ["fit scaler only on train", "split before scaling", "data leakage"],
      24: ["gradients accumulate", "must call zero_grad", "missing zero_grad"],
      28: ["a · b", "a dot b", "inner product"],
      32: ["prevent softmax saturation", "keep variance near 1"],
      33: ["mask logits with negative infinity", "mask before softmax"],
      48: ["adapter rank", "size of B and A matrices"],
    };
    return {
      id,
      t,
      d: [0, 1, 1, 2][id % 4],
      ask,
      right,
      wrong,
      why,
      hint,
      kind,
      objective: topics[t] + " • " + ask,
      alternatives: alternatives[id] || [right],
      fault: "claim",
      clues: [
        topics[t] + " • " + kind,
        hint,
        why
          .split(" ")
          .slice(0, Math.ceil(why.split(" ").length * 0.55))
          .join(" ") + " …",
      ],
    };
  });
