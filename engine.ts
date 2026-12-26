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
        : "Service unavailable. Please try again in a moment.",
    );
  return r.json();
}
