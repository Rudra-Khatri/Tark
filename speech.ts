const SUPERSCRIPT_DIGITS: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁻": " minus ",
  "⁺": " plus ",
  "ⁿ": " to the n",
};

const GREEK: Array<[string, string]> = [
  ["θ₁", "theta 1"],
  ["θ₂", "theta 2"],
  ["θ", "theta"],
  ["α", "alpha"],
  ["β", "beta"],
  ["γ", "gamma"],
  ["δ", "delta"],
  ["Δ", "delta "],
  ["∂", "partial "],
  ["ε", "epsilon"],
  ["ϵ", "epsilon"],
  ["λ", "lambda"],
  ["μ", "mu"],
  ["σ'", "sigma prime"],
  ["σ", "sigma"],
  ["Σ", "sum of "],
  ["π", "pi"],
  ["ρ", "rho"],
  ["τ", "tau"],
  ["φ", "phi"],
  ["ω", "omega"],
  ["Ω", "ohms"],
  ["η", "eta"],
  ["κ", "kappa"],
];

const HYPHEN_ACRONYMS: Array<[RegExp, string]> = [
  [/\bPR-AUC\b/g, "P R A U C"],
  [/\bROC-AUC\b/g, "R O C A U C"],
  [/\bF1-score\b/gi, "F 1 score"],
  [/\blog-probs?\b/gi, (m) => (m.toLowerCase().endsWith("s") ? "log probabilities" : "log probability")] as any,
];

const ACRONYMS: Array<[RegExp, string]> = [
  [/\bAUC\b/g, "A U C"],
  [/\bECE\b/g, "E C E"],
  [/\bMSE\b/g, "M S E"],
  [/\bMAE\b/g, "M A E"],
  [/\bBCE\b/g, "B C E"],
  [/\bRMSE\b/g, "R M S E"],
  [/\bRLHF\b/g, "R L H F"],
  [/\bGRPO\b/g, "G R P O"],
  [/\bDPO\b/g, "D P O"],
  [/\bPPO\b/g, "P P O"],
  [/\bSFT\b/g, "S F T"],
  [/\bLoRA\b/g, "Lora"],
  [/\bQLoRA\b/g, "Q Lora"],
  [/\bNF4\b/g, "N F 4"],
  [/\bFP32\b/g, "F P 32"],
  [/\bFP16\b/g, "F P 16"],
  [/\bFP8\b/g, "F P 8"],
  [/\bBF16\b/g, "B F 16"],
  [/\bINT4\b/g, "int 4"],
  [/\bINT8\b/g, "int 8"],
  [/\bKV\b/g, "K V"],
  [/\bGQA\b/g, "G Q A"],
  [/\bMQA\b/g, "M Q A"],
  [/\bMHA\b/g, "M H A"],
  [/\bRoPE\b/g, "rope"],
  [/\bMoE\b/g, "M o E"],
  [/\bHBM\b/g, "H B M"],
  [/\bSRAM\b/g, "S ram"],
  [/\bVRAM\b/g, "V ram"],
  [/\bFLOPs\b/g, "flops"],
  [/\bGBDTs\b/g, "G B D T s"],
  [/\bGBDT\b/g, "G B D T"],
  [/\bkNN\b/g, "k nearest neighbors"],
  [/\bPCA\b/g, "P C A"],
  [/\bHNSW\b/g, "H N S W"],
  [/\bIVF\b/g, "I V F"],
  [/\bANN\b/g, "A N N"],
  [/\bRAG\b/g, "rag"],
  [/\bBM25\b/g, "B M 25"],
  [/\bCoT\b/g, "chain of thought"],
  [/\bViT\b/g, "vision transformer"],
  [/\bVAE\b/g, "V A E"],
  [/\bCFG\b/g, "C F G"],
  [/\bSwiGLU\b/g, "Swi-glue"],
  [/\bGeLU\b/g, "Gelu"],
  [/\bReLU\b/g, "Re-lu"],
  [/\bRMSNorm\b/g, "R M S norm"],
  [/\bLayerNorm\b/g, "layer norm"],
  [/\bBatchNorm\b/g, "batch norm"],
  [/\bInfoNCE\b/g, "info N C E"],
  [/\bMMLU\b/g, "M M L U"],
  [/\bXGBoost\b/g, "X G Boost"],
  [/\bLightGBM\b/g, "Light G B M"],
  [/\bStandardScaler\b/g, "standard scaler"],
  [/\bCrossEntropyLoss\b/g, "cross entropy loss"],
  [/\bPyTorch\b/g, "Pie Torch"],
  [/\bLLMs\b/g, "L L Ms"],
  [/\bLLM\b/g, "L L M"],
  [/\bMLP\b/g, "M L P"],
  [/\bCNN\b/g, "C N N"],
  [/\bRNN\b/g, "R N N"],
  [/\bNLP\b/g, "N L P"],
  [/\bGPUs\b/g, "G P Us"],
  [/\bGPU\b/g, "G P U"],
  [/\bCPU\b/g, "C P U"],
  [/\bTPU\b/g, "T P U"],
  [/\bAPI\b/g, "A P I"],
  [/\bURL\b/g, "U R L"],
  [/\bSQL\b/g, "S Q L"],
  [/\bHTML\b/g, "H T M L"],
  [/\bRGB\b/g, "R G B"],
  [/\bCSV\b/g, "C S V"],
  [/\bJSON\b/g, "J son"],
  [/\bPDFs\b/g, "P D Fs"],
  [/\bPDF\b/g, "P D F"],
  [/\bCLS\b/g, "C L S"],
  [/\bMRI\b/g, "M R I"],
  [/\bJPEG\b/g, "J peg"],
  [/\bRMS\b/g, "R M S"],
  [/\bNaN\b/g, "not a number"],
  [/\bOOM\b/g, "out of memory"],
  [/\bLR\b/g, "learning rate"],
  [/\bKL\b/g, "K L"],
  [/\bML\b/g, "M L"],
  [/\bAI\b/g, "A I"],
  [/\bRL\b/g, "R L"],
  [/\bF1\b/g, "F 1"],
  [/\bIDs\b/g, "I Ds"],
  [/\bID\b/g, "I D"],
];

function speakAbbreviations(s: string, hindi: boolean): string {
  return (
    s
      // Latin & prose abbreviations MUST run BEFORE dotted-identifier / decimal rules
      .replace(/\be\.\s*g\.?(?=\s|,|;|:|\)|$)/gi, hindi ? "jaise," : "for example,")
      .replace(/\bi\.\s*e\.?(?=\s|,|;|:|\)|$)/gi, hindi ? "yaani," : "that is,")
      .replace(/\bet\s+al\.?(?=\s|,|;|:|\)|$)/gi, "and others")
      .replace(/\betc\.(?=\s|,|;|:|\)|$)/gi, hindi ? "aadi" : "etcetera")
      .replace(/\betc\b/gi, hindi ? "aadi" : "etcetera")
      .replace(/\bvs\.(?=\s|$)/gi, "versus")
      .replace(/\bvs\b/gi, "versus")
      .replace(/\bcf\.(?=\s)/gi, "compare")
      .replace(/\bapprox\.?(?=\s|$)/gi, hindi ? "lagbhag" : "approximately")
      .replace(/\bavg\.?(?=\s|$)/gi, "average")
      .replace(/\bstd\.?(?=\s|,|;|:|\)|$)/g, "standard deviation")
      .replace(/\bw\/o\b/gi, "without")
      .replace(/\bw\//gi, "with ")
      .replace(/\bn\/a\b/gi, "not applicable")
      .replace(/\bfig\.(?=\s*\d)/gi, "figure")
      .replace(/\beq\.(?=\s*\d)/gi, "equation")
      .replace(/\bsec\.(?=\s*\d)/gi, "section")
      .replace(/\bno\.(?=\s*\d)/gi, "number")
      .replace(/\bvol\.(?=\s*\d)/gi, "volume")
      .replace(/\bch\.(?=\s*\d)/gi, "chapter")
      .replace(/\bseq\s+len\b/gi, "sequence length")
      .replace(/\bparams\b/gi, "parameters")
      .replace(/\bparam\b/gi, "parameter")
      .replace(/\bctx\b/gi, "context")
      .replace(/\bprobs\b/gi, "probabilities")
      .replace(/\bprob\b/gi, "probability")
      .replace(/\bvals\b/gi, "values")
      .replace(/\bval\b/gi, "validation")
      .replace(/\bidx\b/gi, "index")
      .replace(/\bevals\b/gi, "evaluations")
      .replace(/(?<!\.)\beval\b(?!\s*\()/gi, "evaluation")
      .replace(/\bP(\d{2})\s*\/\s*P(\d{2})\b/g, "P $1 and P $2")
      .replace(/\bP(90|95|99|50)\b/g, "P $1")
  );
}

function speakLatex(expr: string): string {
  return expr
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1 over $2")
    .replace(/\\sqrt\{([^{}]+)\}/g, "square root of $1")
    .replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]+)\}/g, "$1")
    .replace(/\\infty\b/g, "infinity")
    .replace(/\\cdot\b/g, " dot ")
    .replace(/\\times\b/g, " times ")
    .replace(/\\pm\b/g, " plus or minus ")
    .replace(/\\leq?\b/g, " less than or equal to ")
    .replace(/\\geq?\b/g, " greater than or equal to ")
    .replace(/\\neq?\b/g, " not equal to ")
    .replace(/\\approx\b/g, " approximately ")
    .replace(/\\to\b|\\rightarrow\b/g, " gives ")
    .replace(/\\in\b/g, " in ")
    .replace(/\\sum\b/g, "sum of ")
    .replace(/\\ln\b/g, "natural log of ")
    .replace(/\\log\b/g, "log of ")
    .replace(/\\exp\b/g, "e to the ")
    .replace(/\\theta\b/g, "theta")
    .replace(/\\alpha\b/g, "alpha")
    .replace(/\\beta\b/g, "beta")
    .replace(/\\gamma\b/g, "gamma")
    .replace(/\\delta\b/g, "delta")
    .replace(/\\Delta\b/g, "delta")
    .replace(/\\epsilon\b|\\varepsilon\b/g, "epsilon")
    .replace(/\\lambda\b/g, "lambda")
    .replace(/\\mu\b/g, "mu")
    .replace(/\\sigma\b/g, "sigma")
    .replace(/\\pi\b/g, "pi")
    .replace(/\^\{([^{}]+)\}/g, " to the power of $1")
    .replace(/_\{([^{}]+)\}/g, " sub $1")
    .replace(/[{}]/g, " ")
    .replace(/\\/g, " ");
}

function speakCodeIdentifiers(s: string): string {
  return (
    s
      // Strip inline Python comments into a natural pause (keep #1 / #2 labels intact)
      .replace(/\s+#(?!\d)\s*/g, ", ")
      // Common PyTorch / ML calls & dotted attributes
      .replace(/\btorch\.no_grad\(\)/g, "torch no grad")
      .replace(/\btorch\.softmax\b/g, "torch softmax")
      .replace(/\btorch\.exp\b/g, "torch exp")
      .replace(/\btorch\.max\b/g, "torch max")
      .replace(/\bnn\.CrossEntropyLoss\(\)/g, "cross entropy loss")
      .replace(/\bnn\.CrossEntropyLoss\b/g, "cross entropy loss")
      .replace(/\boptimizer\.zero_grad\(\)/g, "optimizer dot zero grad")
      .replace(/\boptimizer\.step\(\)/g, "optimizer dot step")
      .replace(/\bloss\.backward\(\)/g, "loss dot backward")
      .replace(/\bmodel\.eval\(\)/g, "model dot eval mode")
      .replace(/\bmodel\.train\(\)/g, "model dot train mode")
      .replace(/\.requires_grad_\(\s*False\s*\)/g, " freeze gradients")
      .replace(/\.requires_grad\s*=\s*True\b/g, " requires grad true")
      .replace(/\.masked_fill\(/g, " masked fill of ")
      .replace(/\bref_model\b/g, "reference model")
      .replace(/\bd_model\b/g, "d model")
      .replace(/\bd_k\b/g, "d sub k")
      .replace(/\bv_t\b/g, "v sub t")
      .replace(/\bnum_classes\b/g, "number of classes")
      .replace(/\binput_ids\b/g, "input I Ds")
      .replace(/\baccum_steps\b/g, "accumulation steps")
      .replace(/\btop_p\b/g, "top p")
      .replace(/\btop_k\b/g, "top k")
      .replace(/\btrain_test_split\b/g, "train test split")
      .replace(/\bshuffle\s*=\s*True\b/g, "shuffle equals true")
      .replace(/\bshuffle\s*=\s*False\b/g, "shuffle equals false")
      .replace(/\.grad\b/g, " dot grad")
      .replace(/\.T\b/g, " transpose")
      .replace(/(\w+)\s*@\s*(\w+)/g, "$1 times $2")
      // Python slicing
      .replace(/\[:\-1\]/g, " except the last element")
      .replace(/\[1:\]/g, " from index 1 onward")
      // Dotted identifiers (e.g. x.shape, a.mean, (x).mean())
      .replace(/\)\.([A-Za-z_][A-Za-z0-9_]*)/g, ") dot $1")
      .replace(
        /\b([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)/g,
        "$1 dot $2",
      )
      // Snake_case identifiers
      .replace(/\b([a-zA-Z]+)_([a-zA-Z0-9_]+)\b/g, (_, a, b) =>
        `${a} ${b.replaceAll("_", " ")}`,
      )
      // Function-call English phrasing before stripping parens
      .replace(/\bO\(\s*N²\s*\)/g, "big O of N squared")
      .replace(/\bO\(\s*log\s*N\s*\)/gi, "big O of log N")
      .replace(/\bO\(\s*([^)]+)\s*\)/g, "big O of $1")
      .replace(/\bln\(\s*([^)]+)\s*\)/g, "natural log of $1")
      .replace(/\blog\(\s*([^)]+)\s*\)/g, "log of $1")
      .replace(/\bsqrt\(\s*([^)]+)\s*\)/g, "square root of $1")
      .replace(/\bexp\(\s*([^)]+)\s*\)/g, "e to the $1")
      .replace(/\bsoftmax\(\s*([^)]+)\s*\)/g, "softmax of $1")
      .replace(/\bmax\(\s*([^)]+)\s*\)/g, "max of $1")
      .replace(/\bmin\(\s*([^)]+)\s*\)/g, "min of $1")
      .replace(/\brange\(\s*([^)]+)\s*\)/g, "range of $1")
      .replace(/\bsqueeze\(\s*([^)]+)\s*\)/g, "squeeze $1")
      .replace(/σ'\(\s*([^)]+)\s*\)/g, "sigma prime of $1")
      .replace(/\b([fFgGhH])\(\s*([xtn])\s*\)/g, "$1 of $2")
      // Single-element tuple shape: (32,) -> 32
      .replace(/\(\s*(\d+)\s*,\s*\)/g, "$1")
      .replace(/\(\s*\)/g, "")
  );
}

function expandMagnitude(num: string, unit: string): string {
  const u = unit.toLowerCase();
  const word =
    u === "k"
      ? "thousand"
      : u === "m"
        ? "million"
        : u === "b"
          ? "billion"
          : u === "t"
            ? "trillion"
            : unit;
  return `${num} ${word}`;
}

function speakDecimal(intPart: string, fracPart: string): string {
  if (fracPart.startsWith("0") || fracPart.length >= 3) {
    return `${intPart} point ${[...fracPart].join(" ")}`;
  }
  return `${intPart} point ${fracPart}`;
}

/**
 * Converts ML, math, abbreviations, numeric ranges, symbols, LaTeX, and code
 * into natural human-spoken phrasing before sending text to TTS.
 */
export function toSpokenText(raw: string, hindi = false): string {
  if (!raw) return "";
  const toWord = hindi ? " se " : " to ";
  const orMore = hindi ? " ya zyada" : " or more";

  let s = raw
    .replace(/\r?\n+/g, ". ")
    .replace(/…|\.{3,}/g, " … ")
    // Power operator before stripping markdown asterisks
    .replace(/\*\*\s*2\b/g, " squared")
    .replace(/\*\*\s*3\b/g, " cubed")
    .replace(/\*\*\s*(\d+(?:\.\d+)?)/g, " to the power of $1")
    .replace(/[*`]+/g, "")
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => " " + speakLatex(expr) + " ")
    .replace(/\$([^$]+)\$/g, (_, expr) => " " + speakLatex(expr) + " ")
    .replace(/[“”]/g, '"')
    .replace(/[’‘]/g, "'");

  // Abbreviations FIRST so "e.g." / "i.e." / "vs." / "std" never hit dotted-code regex
  s = speakAbbreviations(s, hindi);

  // Hyphenated acronyms / compounds before prose hyphen stripping
  for (const [re, spoken] of HYPHEN_ACRONYMS) {
    s = s.replace(re, spoken as any);
  }

  // Code / PyTorch expressions before generic operator rewrites
  s = speakCodeIdentifiers(s);

  // Explicit tensor / math shorthand patterns
  s = s
    .replace(/‖([^‖]+)‖/g, "norm of $1")
    .replace(/\|([^|]+)\|/g, "absolute value of $1")
    .replace(/Q\s*K\s*ᵀ/g, "Q K transpose")
    .replace(/Q\s*ᵀ\s*K/g, "Q transpose K")
    .replace(/([A-Za-z])ᵀ/g, "$1 transpose")
    .replace(/e\^\(\s*[−-]∞\s*\)/g, "e to the negative infinity")
    .replace(/e\^\(\s*([^)]+)\s*\)/g, "e to the $1")
    .replace(/([A-Za-z0-9.]+)\s*\^\s*\(\s*([^)]+)\s*\)/g, "$1 to the power of $2")
    .replace(/([A-Za-z0-9.]+)\s*\^\s*([−-]?[A-Za-z0-9]+)/g, "$1 to the power of $2")
    .replace(/Δ\s*W/g, "delta W")
    .replace(/\bdL\s*\/\s*dx\b/g, "d L by d x")
    .replace(/\b2MKN\b/g, "2 times M times K times N")
    .replace(
      /√\s*([A-Za-z0-9_]+(?:\s+sub\s+[A-Za-z0-9]+)?)/g,
      "square root of $1",
    )
    .replace(/√/g, "square root of ");

  // Superscripts (x², N², 10⁻⁶, 0.25¹⁰)
  s = s
    .replace(/²/g, " squared")
    .replace(/³/g, " cubed")
    .replace(/[⁰¹⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]+/g, (seq) =>
      " to the " +
      [...seq].map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch).join(""),
    );

  // Scientific notation: 1e-4, 2.5e6
  s = s.replace(
    /\b(\d+(?:\.\d+)?)e([+-]?\d+)\b/gi,
    (_, mant, exp) =>
      `${mant} times 10 to the ${exp.replace("-", "minus ").replace("+", "")}`,
  );

  // Multi-dimensional shapes: 512×512×3, 1024×1024, N×N
  s = s.replace(
    /\b(\d+(?:\.\d+)?|[NMDHKB])\s*[×xX]\s*(\d+(?:\.\d+)?|[NMDHKB])(?:\s*[×xX]\s*(\d+(?:\.\d+)?|[NMDHKB]))?\b/g,
    (_, a, b, c) => (c ? `${a} by ${b} by ${c}` : `${a} by ${b}`),
  );

  // Multiplier suffix (e.g. 4×, 128×, 2×)
  s = s.replace(/(\d+(?:\.\d+)?)\s*×(?!\s*\d)/g, "$1 times");

  // Approximate prefix (~95–99%)
  s = s.replace(/~\s*(?=\d)/g, hindi ? "lagbhag " : "about ");

  // Numeric ranges: 0.2-1.2, 0.0–0.2, 0–1M, 95–99%, 10 - 20
  s = s.replace(
    /(\d+(?:\.\d+)?)\s*([kKmMbBtT%])?\s*(?:[–—]|(?:\s*-\s*))\s*(\d+(?:\.\d+)?)\s*([kKmMbBtT%])?(?!\w)/g,
    (_, a, ua, b, ub) => {
      const left = ua === "%" ? `${a} percent` : ua ? expandMagnitude(a, ua) : a;
      const right =
        ub === "%" ? `${b} percent` : ub ? expandMagnitude(b, ub) : b;
      return `${left}${toWord}${right}`;
    },
  );

  // Plus-or-more thresholds: 1.2+, 20+, 10B+, 100k+
  s = s.replace(
    /(\d+(?:\.\d+)?)\s*([kKmMbBtT])?\+(?!\s*[A-Za-z0-9])/g,
    (_, num, unit) =>
      `${unit ? expandMagnitude(num, unit) : num}${orMore}`,
  );

  // Tech units & magnitudes
  s = s
    .replace(/\btok\/s\b/gi, "tokens per second")
    .replace(/\b(\d+(?:\.\d+)?)\s*ms\b/g, "$1 milliseconds")
    .replace(/\b(\d+(?:\.\d+)?)\s*GiB\b/g, "$1 gibibytes")
    .replace(/\b(\d+(?:\.\d+)?)\s*GB\b/g, "$1 gigabytes")
    .replace(/\b(\d+(?:\.\d+)?)\s*MB\b/g, "$1 megabytes")
    .replace(/\b(\d+(?:\.\d+)?)\s*KB\b/g, "$1 kilobytes")
    .replace(/\b(\d+(?:\.\d+)?)\s*TB\b/g, "$1 terabytes")
    .replace(/\b(\d+(?:\.\d+)?)([kKmMbBtT])\b(?![a-zA-Z])/g, (_, n, u) =>
      expandMagnitude(n, u),
    )
    // Spaced algebra coefficients (2P, 2d, 2D, 3D)
    .replace(/\b(\d+)([dDP])\b/g, "$1 $2");

  // Percentages
  s = s.replace(/(\d+(?:\.\d+)?)\s*%/g, hindi ? "$1 pratishat" : "$1 percent");

  // Greek letters before slash/math cleanup
  for (const [sym, word] of GREEK) {
    s = s.replaceAll(sym, word);
  }

  // Spoken common fractions before general ratios
  s = s
    .replace(/(?<![\d.])1\s*\/\s*2(?![\d.])/g, "one half")
    .replace(/(?<![\d.])1\s*\/\s*3(?![\d.])/g, "one third")
    .replace(/(?<![\d.])2\s*\/\s*3(?![\d.])/g, "two thirds")
    .replace(/(?<![\d.])1\s*\/\s*4(?![\d.])/g, "one quarter")
    .replace(/(?<![\d.])3\s*\/\s*4(?![\d.])/g, "three quarters");

  // Ratios, A/B, spaced/parenthesized division, and word slashes
  s = s
    .replace(/\b(\d+)\s*\/\s*(\d+)\b/g, "$1 to $2")
    .replace(/\bA\/B\b/g, "A B")
    .replace(/\)\s*\/\s*/g, ") divided by ")
    .replace(/\s+\/\s+/g, " divided by ")
    .replace(/\b([A-Za-z]+)\/([A-Za-z]+)\/([A-Za-z]+)\b/g, "$1, $2, or $3")
    .replace(/\b([A-Za-z]+)\/([A-Za-z]+)\b/g, "$1 or $2")
    .replace(/([A-Za-z0-9])\/([A-Za-z0-9])/g, "$1 over $2")
    .replace(/\s*\/\s*/g, " over ");

  // Explicit decimals so TTS never swallows "." as a sentence pause
  s = s.replace(/\b(\d+)\.(\d+)\b/g, (_, a, b) => speakDecimal(a, b));

  // Math, symbols, & comparison operators
  s = s
    .replace(/−∞|-∞|\binf\b/g, (m) =>
      m.startsWith("−") || m.startsWith("-") ? "negative infinity" : "infinity",
    )
    .replace(/∞/g, "infinity")
    .replace(/#(\d+)/g, "number $1")
    .replace(/\s*&\s*/g, " and ")
    .replace(/\s*@\s*/g, " at ")
    .replace(/=>/g, hindi ? " deta hai " : " gives ")
    .replace(/==/g, " equals ")
    .replace(/!=|≠/g, " is not equal to ")
    .replace(/<=|≤/g, " less than or equal to ")
    .replace(/>=|≥/g, " greater than or equal to ")
    .replace(/≈/g, " approximately equals ")
    .replace(/±/g, " plus or minus ")
    .replace(/→|->/g, hindi ? " deta hai " : " gives ")
    .replace(/←/g, " from ")
    .replace(/×/g, " times ")
    .replace(/÷/g, " divided by ")
    .replace(/·/g, " dot ")
    .replace(/•/g, ", ")
    // Negative numbers (dim=-1, -0.5, −3)
    .replace(/(^|[\s=(,\[])[-−]\s*(\d+)/g, "$1minus $2")
    // Spaced subtraction
    .replace(/\s+[−-]\s+/g, " minus ")
    .replace(/−/g, " minus ")
    .replace(/=/g, " equals ")
    .replace(/\s*\+\s*/g, " plus ")
    .replace(/\s+<\s+/g, " less than ")
    .replace(/\s+>\s+/g, " greater than ")
    // Em/en-dash prose pauses
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\[([^\]]+)\]/g, "$1")
    .replace(/[()]/g, " ")
    // Smooth prose hyphens (fine-tuning -> fine tuning)
    .replace(/([A-Za-z])-([A-Za-z])/g, "$1 $2");

  // ML acronyms & technical vocabulary
  for (const [re, spoken] of ACRONYMS) {
    s = s.replace(re, spoken);
  }

  // Clean stray punctuation & whitespace
  s = s
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/,\s*,+/g, ", ")
    .replace(/\.\s*\.+/g, ". ")
    .replace(/,\s*\./g, ".")
    .replace(/^\s*[,;.]+\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return s;
}

/**
 * Truncates spoken text cleanly at a sentence or word boundary
 * so TTS never cuts off mid-word or mid-number.
 */
export function truncateForSpeech(text: string, maxLen = 1180): string {
  if (text.length <= maxLen) return text;
  const slice = text.slice(0, maxLen);
  const sentenceEnd = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("? "),
    slice.lastIndexOf("! "),
  );
  if (sentenceEnd > maxLen * 0.55) {
    return slice.slice(0, sentenceEnd + 1).trim();
  }
  const wordEnd = slice.lastIndexOf(" ");
  return (wordEnd > 0 ? slice.slice(0, wordEnd) : slice).trim();
}
