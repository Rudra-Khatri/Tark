import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { bank, topics, levels, practicePool, trustRound, verdicts } =
    await server.ssrLoadModule("/bank.ts");
  const { broken, pipelineCount } = await server.ssrLoadModule("/engine.ts");
  const { allLessons, lessonQuestions } =
    await server.ssrLoadModule("/curriculum.ts");
  assert.equal(bank.length, 304);
  assert.equal(new Set(bank.map((q) => q.ask.toLowerCase())).size, bank.length);
  for (const [id, q] of bank.entries()) {
    assert.equal(q.id, id);
    assert(topics[q.t] && levels[q.d]);
    for (const value of [q.ask, q.right, q.wrong, q.why, q.hint, q.kind])
      assert(value?.trim(), String(id));
    assert.notEqual(q.right, q.wrong);
  }
  for (const t of topics.keys())
    for (const d of levels.keys()) {
      const pool = practicePool(t, d, []);
      assert(pool.length >= 5, JSON.stringify({ t, d, size: pool.length }));
      assert.equal(pool.filter((q) => q.id >= 112).length, 4);
      const round = trustRound(
        t,
        pool.map((q) => q.id),
      );
      assert.equal(new Set(round.map((q) => q.id)).size, 5);
      assert.equal(new Set(round.map((q) => q.d)).size, 3);
      assert(round.every((q) => q.t === t));
      const flags = verdicts(round.length);
      assert.equal(flags.length, 5);
      assert.equal(flags.filter(Boolean).length, 2);
      const seen = pool.map((q) => q.id);
      assert.equal(practicePool(t, d, [...seen, seen[0]])[0].id, seen[1]);
    }
  const path = allLessons.flatMap(lessonQuestions);
  assert.deepEqual(
    path
      .filter((q) => !q.steps)
      .map((q) => q.id)
      .sort((a, b) => a - b),
    bank.slice(0, 112).map((q) => q.id),
  );
  assert.equal(pipelineCount, 12);
  for (let i = 0; i < pipelineCount; i++) {
    for (const d of levels.keys()) {
      const q = broken(i, d);
      assert.equal(q.id, 1000 + i * 3 + d);
      assert.equal(q.steps[q.bad], q.wrong);
      assert.notEqual(q.right, q.wrong);
      assert(q.fix.length && q.clues.includes(q.hint));
      assert.deepEqual(q.alternatives, [q.right]);
    }
  }
  assert.match(broken(3, 0).right, /logits/);
  assert.match(bank[69].why, /0\.40/);
  for (const [id, value] of [
    [78, 64 * 129],
    [87, 2048 * (128000 - 4096)],
    [101, 16 * 8192 + 8 * 12288],
    [104, 0.3 * 16 + 0.7 * 4],
    [260, 4 * (512 + 128)],
  ]) {
    assert(
      bank[id].right.replaceAll(",", "").includes(String(value)),
      String(id),
    );
  }
  console.log(
    "Verified 304 questions, 48 practice pools, Path IDs and 12 pipeline references.",
  );
} finally {
  await server.close();
}
