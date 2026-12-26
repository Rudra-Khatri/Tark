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
export function broken(i: number, d: number): Q {
  let x = 3 + i,
    a = 2 + d,
    b = i + 2,
    n = x * a + b;
  let fix = [
    a + "x + " + b + " = " + n,
    a + "x = " + n + " − " + b,
    a + "x = " + (n - b),
    "x = " + x,
  ];
  let bad = d === 0 ? 3 : d === 1 ? 2 : 1,
    steps = [...fix];
  if (bad === 1) steps[1] = a + "x = " + n + " + " + b;
  if (bad < 3) steps[2] = a + "x = " + (bad === 1 ? n + b : n - b + a);
  steps[3] = "x = " + (bad === 1 ? n + b + "/" + a : x + 1);
  return {
    ...bank[12],
    fault: "step " + (bad + 1),
    objective: "Preserve equality when solving " + fix[0],
    alternatives: [fix[bad]],
    id: 1000 + i * 3 + d,
    d,
    ask: fix[0],
    steps,
    fix,
    bad,
    wrong: steps[bad],
    right: fix[bad],
    why: [
      "Divide both sides by " + a + ".",
      "Subtract " + b + " carefully from " + n + ".",
      "Subtract the same constant on both sides to preserve equality.",
    ][d],
    hint: [
      "Check the division",
      "Check the subtraction",
      "Check the inverse operation",
    ][d],
  };
}
export function roots(q: Q, s: string) {
  if (q.id > 1) return false;
  let n = q.id ? 7 : 5;
  s = s
    .toLowerCase()
    .replace(/five|पाँच|पांच|५|paanch/g, "5")
    .replace(/seven|सात|७/g, "7")
    .replace(/minus|negative|ऋण|माइनस|−/g, "-")
    .replace(/plus or minus|\+\/?-/g, "±")
    .replace(/\s/g, "");
  return (
    new RegExp("[-±]" + n + "(?![0-9.])").test(s) &&
    /squar|square|वर्ग|गुणा|स्क्वायर|multiply|×|\*|²|\^2/.test(s) &&
    s.includes(String(n * n)) &&
    !/isnot|cannot|doesnot|गलतहै|only/.test(s)
  );
}
export const mean = (a: number[]) =>
  a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
export async function api(path: string, data?: any) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: {
            "X-Tark": "1",
            ...(!(data instanceof FormData) && {
              "Content-Type": "application/json",
            }),
          },
          body: data instanceof FormData ? data : JSON.stringify(data),
          signal: AbortSignal.timeout(90000),
        }
      : {},
  );
  if (!r.ok)
    throw Error(
      r.status === 429
        ? "Limit reached. Try again later."
        : "Service unavailable. Continue with text or offline practice.",
    );
  return r.json();
}
