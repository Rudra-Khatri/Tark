// Ordered beginner-to-frontier curriculum built solely from the existing 112 bank items
// and 12 broken pipelines. Every ID 0..111 appears exactly once in ascending conceptual order.
import { bank } from "./bank";
import { Q, broken } from "./engine";

export interface Lesson {
  id: string;
  chapterIdx: number;
  stepIdx: number;
  code: string;
  title: [string, string, string]; // [en, hi, hinglish]
  sub: [string, string, string];
  mode: 0 | 1 | 2;
  questionIds?: number[];
  pipelineIndices?: number[];
}

export interface Chapter {
  id: string;
  code: string;
  track: 0 | 1 | 2; // color palette match: 0 emerald, 1 teal/indigo, 2 terracotta/frontier
  level: 0 | 1 | 2;
  title: [string, string, string];
  desc: [string, string, string];
  lessons: Lesson[];
}

export interface RankTier {
  level: number;
  minXp: number;
  name: [string, string, string];
}

export const rankTiers: RankTier[] = [
  { level: 1, minXp: 0, name: ["Newcomer", "शुरुआती", "Newcomer"] },
  { level: 2, minXp: 250, name: ["Observer", "निरीक्षक", "Observer"] },
  { level: 3, minXp: 650, name: ["Analyst", "विश्लेषक", "Analyst"] },
  { level: 4, minXp: 1200, name: ["Debugger", "डीबगर", "Debugger"] },
  { level: 5, minXp: 1950, name: ["Engineer", "इंजीनियर", "Engineer"] },
  { level: 6, minXp: 2900, name: ["Specialist", "विशेषज्ञ", "Specialist"] },
  { level: 7, minXp: 4100, name: ["Architect", "आर्किटेक्ट", "Architect"] },
];

export const DAILY_XP_GOAL = 250;

export function xpProgress(totalXp: number) {
  let current = rankTiers[0];
  let next: RankTier | null = rankTiers[1];
  for (let i = 0; i < rankTiers.length; i++) {
    if (totalXp >= rankTiers[i].minXp) {
      current = rankTiers[i];
      next = rankTiers[i + 1] || null;
    }
  }
  const span = next ? next.minXp - current.minXp : 1;
  const into = next ? totalXp - current.minXp : 1;
  return {
    current,
    next,
    pct: next ? Math.max(0, Math.min(1, into / span)) : 1,
    toNext: next ? Math.max(0, next.minXp - totalXp) : 0,
  };
}

const RAW_CHAPTERS: Omit<Chapter, "lessons">[] = [
  {
    id: "ch-1",
    code: "01",
    track: 0,
    level: 0,
    title: ["Start from zero", "शून्य से शुरुआत", "Zero se shuruat"],
    desc: [
      "Plain-sense rules before math: testing fairly, rare events, and why headline scores lie.",
      "गणित से पहले सीधी समझ: सही जाँच, दुर्लभ मामले और स्कोर क्यों धोखा देते हैं।",
      "Math se pehle basic intuition: fair testing, rare events, aur score kaise dhokha dete hain.",
    ],
  },
  {
    id: "ch-2",
    code: "02",
    track: 0,
    level: 0,
    title: ["How models learn", "मॉडल कैसे सीखते हैं", "Models kaise seekhte hain"],
    desc: [
      "Loss, overfitting, simple vectors, and your first real training loop checks.",
      "लॉस, ओवरफिटिंग, सरल वेक्टर और आपकी पहली ट्रेनिंग लूप जाँच।",
      "Loss, overfitting, simple vectors aur pehli real training loop checks.",
    ],
  },
  {
    id: "ch-3",
    code: "03",
    track: 0,
    level: 1,
    title: ["Applied foundations", "व्यावहारिक नींव", "Applied foundations"],
    desc: [
      "Real traps in evaluation, tuning, regularization, trees, and PyTorch debugging.",
      "मूल्यांकन, ट्यूनिंग, रेगुलराइज़ेशन और PyTorch डीबगिंग की असली गलतियाँ।",
      "Evaluation, tuning, regularization, trees aur PyTorch debugging ke real traps.",
    ],
  },
  {
    id: "ch-4",
    code: "04",
    track: 1,
    level: 0,
    title: ["Inside transformers", "ट्रांसफॉर्मर की समझ", "Transformers ke andar"],
    desc: [
      "Attention growth, memory cost, temperature, RAG limits, and lightweight adapters.",
      "अटेंशन का आकार, मेमोरी लागत, टेम्परेचर, RAG और LoRA एडॉप्टर।",
      "Attention growth, memory cost, temperature, RAG limits aur LoRA basics.",
    ],
  },
  {
    id: "ch-5",
    code: "05",
    track: 1,
    level: 1,
    title: ["LLM engineering", "LLM इंजीनियरिंग", "LLM engineering"],
    desc: [
      "Causal masking, quantization, DPO, speculative decoding, and broken LLM code.",
      "कॉज़ल मास्किंग, क्वांटाइज़ेशन, DPO और टूटी हुई LLM पाइपलाइन।",
      "Causal masking, quantization, DPO, speculative decoding aur LLM code bugs.",
    ],
  },
  {
    id: "ch-6",
    code: "06",
    track: 2,
    level: 1,
    title: ["Vision, agents & safety", "विज़न, एजेंट व सुरक्षा", "Vision, agents & safety"],
    desc: [
      "Image patches, diffusion, majority voting, tool validation, and prompt injection.",
      "इमेज पैच, डिफ्यूज़न, वोटिंग, टूल वैलिडेशन और प्रॉम्प्ट इंजेक्शन।",
      "Image patches, diffusion, voting, tool validation aur prompt injection.",
    ],
  },
  {
    id: "ch-7",
    code: "07",
    track: 2,
    level: 2,
    title: ["Deep mastery", "गहन महारत", "Deep mastery"],
    desc: [
      "Frontier trade-offs across leakage, vanishing gradients, KV caches, and serving.",
      "लीकेज, वैनिशिंग ग्रेडिएंट, KV कैश और सर्विंग के कठिन सवाल।",
      "Leakage, vanishing gradients, KV cache aur serving ke tough trade-offs.",
    ],
  },
];

type RawLesson = Omit<Lesson, "chapterIdx" | "stepIdx" | "code">;

const RAW_LESSONS: RawLesson[][] = [
  // Chapter 1: Start from zero (absolute beginner intuition)
  [
    {
      id: "l-1-1",
      title: ["Memory vs learning", "रटना बनाम सीखना", "Ratna vs seekhna"],
      sub: ["3 warm-up checks", "3 आसान सवाल", "3 warm-up checks"],
      mode: 0,
      questionIds: [64, 0, 1],
    },
    {
      id: "l-1-2",
      title: ["Counting mistakes fairly", "गलतियों की सही गिनती", "Mistakes ki sahi ginti"],
      sub: ["Precision, recall & probability", "प्रेसिज़न, रिकॉल व प्रायिकता", "Precision, recall aur calibration"],
      mode: 0,
      questionIds: [67, 4, 6],
    },
    {
      id: "l-1-3",
      title: ["Splitting data honestly", "डेटा का सही बँटवारा", "Data ka fair split"],
      sub: ["Your first leakage traps", "पहली डेटा लीकेज जाँच", "Pehle leakage traps"],
      mode: 0,
      questionIds: [2, 12, 73],
    },
    {
      id: "l-1-4",
      title: ["First broken pipeline", "पहली टूटी पाइपलाइन", "Pehli broken pipeline"],
      sub: ["Spot the leak in 4 steps", "4 चरणों में लीकेज पकड़ें", "4 steps mein leak pakdo"],
      mode: 1,
      pipelineIndices: [0],
    },
  ],
  // Chapter 2: How models learn (Core mechanics)
  [
    {
      id: "l-2-1",
      title: ["Measuring error", "गलती मापना", "Error ko naapna"],
      sub: ["MSE, cross-entropy & loss", "MSE, क्रॉस-एंट्रॉपी व लॉस", "MSE, cross-entropy aur loss"],
      mode: 0,
      questionIds: [70, 8, 82],
    },
    {
      id: "l-2-2",
      title: ["Arrows & similarity", "वेक्टर और समानता", "Vectors aur similarity"],
      sub: ["Dot products & cosine", "डॉट प्रोडक्ट व कोसाइन", "Dot product aur cosine"],
      mode: 0,
      questionIds: [76, 85, 28],
    },
    {
      id: "l-2-3",
      title: ["Inside a neuron", "न्यूरॉन के अंदर", "Neuron ke andar"],
      sub: ["ReLU, activations & trees", "ReLU, एक्टिवेशन व ट्री", "ReLU, activations aur trees"],
      mode: 0,
      questionIds: [79, 20, 16],
    },
    {
      id: "l-2-4",
      title: ["First PyTorch loop", "पहला PyTorch लूप", "Pehla PyTorch loop"],
      sub: ["Zeroing gradients", "ग्रेडिएंट रीसेट करना", "Gradients reset karna"],
      mode: 0,
      questionIds: [24],
    },
    {
      id: "l-2-5",
      title: ["Debug training loops", "ट्रेनिंग लूप डीबग करें", "Training loop debug karo"],
      sub: ["2 classic code bugs", "2 आम कोड गलतियाँ", "2 classic code bugs"],
      mode: 1,
      pipelineIndices: [1, 3],
    },
  ],
  // Chapter 3: Applied foundations
  [
    {
      id: "l-3-1",
      title: ["Eval biases & splits", "मूल्यांकन के पूर्वाग्रह", "Eval biases aur splits"],
      sub: ["Hyperparams, judges & F1", "हाइपरपैरामीटर, जज व F1", "Hyperparams, judges aur F1"],
      mode: 0,
      questionIds: [65, 5, 68],
    },
    {
      id: "l-3-2",
      title: ["Stable optimization", "स्थिर ऑप्टिमाइज़ेशन", "Stable optimization"],
      sub: ["AdamW, warmup & softmax", "AdamW, वॉर्मअप व सॉफ्टमैक्स", "AdamW, warmup aur softmax"],
      mode: 0,
      questionIds: [9, 10, 71],
    },
    {
      id: "l-3-3",
      title: ["Generalization habits", "जनरलाइज़ेशन की आदतें", "Generalization habits"],
      sub: ["Batch size, smoothing & drift", "बैच साइज़ व लेबल स्मूथिंग", "Batch size aur smoothing"],
      mode: 0,
      questionIds: [13, 14, 74],
    },
    {
      id: "l-3-4",
      title: ["Trees & vector scale", "ट्री और वेक्टर स्केल", "Trees aur vector scale"],
      sub: ["kNN, collinear & pruning", "kNN, प्रूनिंग व स्केल", "kNN, pruning aur scale"],
      mode: 0,
      questionIds: [17, 18, 77],
    },
    {
      id: "l-3-5",
      title: ["Modern network blocks", "आधुनिक नेटवर्क ब्लॉक", "Modern network blocks"],
      sub: ["RMSNorm, residuals & FLOPs", "RMSNorm, रेजिडुअल व FLOPs", "RMSNorm, residuals aur FLOPs"],
      mode: 0,
      questionIds: [21, 22, 80],
    },
    {
      id: "l-3-6",
      title: ["Silent PyTorch bugs", "छिपी PyTorch गलतियाँ", "Silent PyTorch bugs"],
      sub: ["Loss, NaNs & shapes", "लॉस, NaN और शेप", "Loss, NaNs aur shapes"],
      mode: 0,
      questionIds: [25, 26, 83],
    },
    {
      id: "l-3-7",
      title: ["Embeddings in practice", "व्यावहारिक एम्बेडिंग", "Embeddings in practice"],
      sub: ["Contrastive, context & search", "कॉन्ट्रास्टिव व सर्च", "Contrastive aur search"],
      mode: 0,
      questionIds: [29, 30, 86],
    },
    {
      id: "l-3-8",
      title: ["Pipeline lab I", "पाइपलाइन लैब I", "Pipeline lab I"],
      sub: ["Eval mode, broadcast & shift", "Eval मोड व ब्रॉडकास्ट", "Eval mode aur broadcast"],
      mode: 1,
      pipelineIndices: [4, 6, 7],
    },
  ],
  // Chapter 4: Inside transformers
  [
    {
      id: "l-4-1",
      title: ["Why attention grows fast", "अटेंशन क्यों बढ़ता है", "Attention kaise badhta hai"],
      sub: ["Scaling & N² pairs", "स्केलिंग व N² जोड़े", "Scaling aur N² pairs"],
      mode: 0,
      questionIds: [88, 32, 91, 36],
    },
    {
      id: "l-4-2",
      title: ["Decoding & retrieval", "डिकोडिंग और रिट्रीवल", "Decoding aur retrieval"],
      sub: ["Temperature & RAG ceiling", "टेम्परेचर व RAG सीमा", "Temperature aur RAG limit"],
      mode: 0,
      questionIds: [44, 97, 40, 94],
    },
    {
      id: "l-4-3",
      title: ["Adapters & memory", "एडॉप्टर और मेमोरी", "Adapters aur memory"],
      sub: ["How LoRA saves VRAM", "LoRA VRAM कैसे बचाता है", "LoRA VRAM kaise bachata hai"],
      mode: 0,
      questionIds: [48, 100],
    },
  ],
  // Chapter 5: LLM engineering
  [
    {
      id: "l-5-1",
      title: ["Attention in practice", "व्यावहारिक अटेंशन", "Attention in practice"],
      sub: ["Masks, GQA & matrix shapes", "मास्क, GQA व शेप", "Masks, GQA aur shapes"],
      mode: 0,
      questionIds: [33, 34, 89],
    },
    {
      id: "l-5-2",
      title: ["Big model efficiency", "बड़े मॉडल की दक्षता", "Big model efficiency"],
      sub: ["MoE, Chinchilla & INT4", "MoE, चिंचिला व INT4", "MoE, Chinchilla aur INT4"],
      mode: 0,
      questionIds: [37, 38, 92],
    },
    {
      id: "l-5-3",
      title: ["Post-training & RL", "पोस्ट-ट्रेनिंग और RL", "Post-training aur RL"],
      sub: ["GRPO, reward hacking & DPO", "GRPO, रिवॉर्ड हैकिंग व DPO", "GRPO, reward hacking aur DPO"],
      mode: 0,
      questionIds: [41, 42, 95],
    },
    {
      id: "l-5-4",
      title: ["Fast inference & RAG", "तेज़ इन्फरेंस और RAG", "Fast inference aur RAG"],
      sub: ["Speculative decode & top-p", "स्पेक्युलेटिव डिकोड व top-p", "Speculative decode aur top-p"],
      mode: 0,
      questionIds: [45, 46, 98],
    },
    {
      id: "l-5-5",
      title: ["Fine-tuning trade-offs", "फाइन-ट्यूनिंग संतुलन", "Fine-tuning trade-offs"],
      sub: ["QLoRA, forgetting & rank", "QLoRA, भूलना व रैंक", "QLoRA, forgetting aur rank"],
      mode: 0,
      questionIds: [49, 50, 101],
    },
    {
      id: "l-5-6",
      title: ["Pipeline lab II", "पाइपलाइन लैब II", "Pipeline lab II"],
      sub: ["Causal masks, DPO & shift", "मास्क, DPO व शिफ्ट", "Masks, DPO aur shift"],
      mode: 1,
      pipelineIndices: [2, 5, 8],
    },
    {
      id: "l-5-7",
      title: ["Pipeline lab III", "पाइपलाइन लैब III", "Pipeline lab III"],
      sub: ["Grad accum, sales & LoRA", "ग्रेडिएंट व LoRA बग", "Grad accum aur LoRA bugs"],
      mode: 1,
      pipelineIndices: [9, 10, 11],
    },
  ],
  // Chapter 6: Vision, agents & safety
  [
    {
      id: "l-6-1",
      title: ["Vision & diffusion basics", "विज़न व डिफ्यूज़न मूल बातें", "Vision aur diffusion basics"],
      sub: ["Patches, denoising & CFG", "पैच, डिनॉइज़िंग व CFG", "Patches, denoising aur CFG"],
      mode: 0,
      questionIds: [52, 103, 53, 54, 104],
    },
    {
      id: "l-6-2",
      title: ["Reasoning & reliability", "तर्क और विश्वसनीयता", "Reasoning aur reliability"],
      sub: ["Search, voting & CoT honesty", "सर्च, वोटिंग व CoT", "Search, voting aur CoT"],
      mode: 0,
      questionIds: [56, 106, 57, 58, 107],
    },
    {
      id: "l-6-3",
      title: ["Safety & production", "सुरक्षा और प्रोडक्शन", "Safety aur production"],
      sub: ["Injection, batching & drift", "इंजेक्शन, बैचिंग व ड्रिफ्ट", "Injection, batching aur drift"],
      mode: 0,
      questionIds: [60, 109, 61, 62, 110],
    },
  ],
  // Chapter 7: Deep mastery (all Frontier items)
  [
    {
      id: "l-7-1",
      title: ["Hidden leakage & evals", "छिपी लीकेज और जाँच", "Hidden leakage aur evals"],
      sub: ["Groups, time series & ECE", "ग्रुप, टाइम सीरीज़ व ECE", "Groups, time series aur ECE"],
      mode: 0,
      questionIds: [3, 66, 7, 69],
    },
    {
      id: "l-7-2",
      title: ["Optimization frontiers", "ऑप्टिमाइज़ेशन गहराई", "Optimization frontiers"],
      sub: ["Noise, symmetry & decay", "नॉइज़, सिमेट्री व डीके", "Noise, symmetry aur decay"],
      mode: 0,
      questionIds: [11, 72, 15, 75],
    },
    {
      id: "l-7-3",
      title: ["Architecture math", "आर्किटेक्चर गणित", "Architecture math"],
      sub: ["PCA, sigmoids & lookahead", "PCA, सिग्मॉइड व लुकअहेड", "PCA, sigmoids aur lookahead"],
      mode: 0,
      questionIds: [19, 78, 23, 81, 27, 84],
    },
    {
      id: "l-7-4",
      title: ["Embeddings & KV math", "एम्बेडिंग व KV गणित", "Embeddings aur KV math"],
      sub: ["HNSW, weight tying & RoPE", "HNSW, टाइंग व RoPE", "HNSW, weight tying aur RoPE"],
      mode: 0,
      questionIds: [31, 87, 35, 90],
    },
    {
      id: "l-7-5",
      title: ["Scale & serving bottlenecks", "स्केल और सर्विंग अवरोध", "Scale aur serving limits"],
      sub: ["INT4, MQA, prefill & DPO", "INT4, MQA व प्रीफिल", "INT4, MQA, prefill aur DPO"],
      mode: 0,
      questionIds: [39, 93, 43, 96, 47, 99],
    },
    {
      id: "l-7-6",
      title: ["Adapters & latent spaces", "एडॉप्टर व लेटेंट स्पेस", "Adapters aur latent spaces"],
      sub: ["RAG vs FT, latent & conv", "RAG, लेटेंट व कन्वोल्यूशन", "RAG, latent aur conv"],
      mode: 0,
      questionIds: [51, 102, 55, 105],
    },
    {
      id: "l-7-7",
      title: ["Agents & live serving", "एजेंट व लाइव सर्विंग", "Agents aur live serving"],
      sub: ["Loops, verifiers & latency", "लूप, वेरीफायर व लेटेंसी", "Loops, verifiers aur latency"],
      mode: 0,
      questionIds: [59, 108, 63, 111],
    },
  ],
];

export const curriculum: Chapter[] = RAW_CHAPTERS.map((ch, chapterIdx) => ({
  ...ch,
  lessons: (RAW_LESSONS[chapterIdx] || []).map((l, stepIdx) => ({
    ...l,
    chapterIdx,
    stepIdx,
    code: `${chapterIdx + 1}.${stepIdx + 1}`,
  })),
}));

export const allLessons: Lesson[] = curriculum.flatMap((c) => c.lessons);

export function lessonQuestions(lesson: Lesson): Q[] {
  if (lesson.mode === 1 && lesson.pipelineIndices?.length) {
    return lesson.pipelineIndices.map((idx) =>
      broken(idx, curriculum[lesson.chapterIdx]?.level ?? 0),
    );
  }
  const byId = new Map(bank.map((q) => [q.id, q]));
  return (lesson.questionIds || [])
    .map((id) => byId.get(id))
    .filter((q): q is Q => !!q);
}

export interface LessonProgress {
  lesson: Lesson;
  answered: number;
  passed: number;
  total: number;
  done: boolean;
  unlocked: boolean;
  isCurrent: boolean;
}

export function pathState(history: any[]) {
  const bestOkByQ = new Map<number, boolean>();
  const seenByQ = new Map<number, boolean>();
  let totalXp = 0;
  let todayXp = 0;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const dayMs = startOfDay.getTime();

  for (const x of history) {
    const sc = Number(x?.score) || 0;
    const bonus = Number(x?.bonusXp) || 0;
    totalXp += sc + bonus;
    if ((Number(x?.time) || 0) >= dayMs) todayXp += sc + bonus;
    const qid = x?.q?.id;
    if (typeof qid === "number") {
      seenByQ.set(qid, true);
      if (x?.ok) bestOkByQ.set(qid, true);
    }
  }

  const statuses: LessonProgress[] = [];
  let prevDone = true;
  let currentIdx = -1;

  for (let i = 0; i < allLessons.length; i++) {
    const lesson = allLessons[i];
    const qs = lessonQuestions(lesson);
    const total = qs.length;
    let answered = 0;
    let passed = 0;
    for (const q of qs) {
      if (seenByQ.has(q.id)) answered++;
      if (bestOkByQ.has(q.id)) passed++;
    }
    // Beginner-friendly completion: passing >= half (or attempting all items in a 1-item lesson & passing it)
    const done = total > 0 && passed >= Math.ceil(total * 0.5) && answered >= total;
    const unlocked = i === 0 || prevDone;
    if (currentIdx === -1 && !done && unlocked) currentIdx = i;
    statuses.push({
      lesson,
      answered,
      passed,
      total,
      done,
      unlocked,
      isCurrent: false,
    });
    prevDone = done;
  }

  if (currentIdx === -1) {
    currentIdx = statuses.findIndex((s) => !s.done);
  }
  if (currentIdx >= 0 && statuses[currentIdx]) {
    statuses[currentIdx].isCurrent = true;
    statuses[currentIdx].unlocked = true;
  }

  const completedCount = statuses.filter((s) => s.done).length;
  const totalLessons = statuses.length;
  const xp = xpProgress(totalXp);

  return {
    statuses,
    current: currentIdx >= 0 ? statuses[currentIdx] : statuses.at(-1) || null,
    completedCount,
    totalLessons,
    overallPct: totalLessons ? completedCount / totalLessons : 0,
    totalXp,
    todayXp,
    dailyPct: Math.max(0, Math.min(1, todayXp / DAILY_XP_GOAL)),
    xp,
  };
}
