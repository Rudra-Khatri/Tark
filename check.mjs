import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
const live = process.env.LIVE === "1",
  url = process.env.BASE_URL || "http://127.0.0.1:8246";
const args = [
  "--use-fake-ui-for-media-stream",
  "--use-fake-device-for-media-stream",
  "--autoplay-policy=no-user-gesture-required",
];
if (process.env.WAV)
  args.push(
    "--use-file-for-fake-audio-capture=" + resolve(process.env.WAV) + "%noloop",
  );
const b = await chromium.launch({ channel: "chrome", args });
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  p.setDefaultTimeout(14000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 150));
  });
  p.on("response", (r) => {
    if (r.url().includes("/api/") && r.status() !== 200)
      console.log(r.status(), r.url());
  });
  if (!live)
    await p.route("**/api/state", async (r) => {
      if (r.request().method() === "GET") {
        const response = await r.fetch();
        await r.fulfill({
          response,
          json: { ...(await response.json()), configured: false },
        });
      } else await r.continue();
    });
  const btn = (name) =>
      p.getByRole("button", { name, exact: true }).first().click(),
    text = (t) => p.getByText(t, { exact: true }).first().click(),
    fill = (s) => p.locator("textarea").fill(s),
    wait = () =>
      p
        .locator(".toast[role=status]")
        .waitFor({ state: "hidden", timeout: 90000 });
  mkdirSync("screenshots", { recursive: true });
  async function shot(name) {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(700);
    assert(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      name + " overflow",
    );
    await p.screenshot({
      path: "screenshots/" + name + ".png",
      fullPage: true,
    });
  }
  await p.goto(url);
  await p.waitForSelector("h1");
  await shot("landing");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await btn("Try 60-second demo");
  await shot("challenge");
  await p.setViewportSize({ width: 1366, height: 860 });
  if (live) {
    await p.getByText("Listen", { exact: true }).waitFor({ timeout: 25000 });
    if (process.env.WAV) {
      await btn("Speak answer");
      await p.waitForTimeout(7000);
      await p.locator("button:has(.wave)").click();
      await wait();
      await p.waitForTimeout(3500);
      console.log(await p.locator(".toast").allTextContents());
      await p.waitForSelector("text=Record again", { timeout: 35000 });
      assert((await p.locator("textarea").inputValue()).length > 0);
      await shot("transcript");
      console.log("Editable transcript captured");
    }
  }
  async function answer(s, correct = true) {
    await btn("Doubt");
    await fill(s);
    await btn("Very confident");
    await btn("Submit answer");
    await wait();
    if (await p.getByText("Save review").count()) {
      if (correct)
        for (const box of await p.locator("input").all()) await box.check();
      await btn("Save review");
    }
    await p.waitForSelector(".good");
  }
  await answer(
    live && process.env.WAV
      ? await p.locator("textarea").inputValue()
      : "With 1% fraud, always predicting legit gives 99% accuracy and catches zero fraud. Check recall and PR-AUC.",
  );
  if (live) {
    await p.waitForSelector('section small:text("Tark · Sarvam AI")');
    await shot("feedback");
  }
  await btn("Next challenge");
  assert(await p.locator("aside").count());
  await answer("No — 96% accuracy hides 40% missed real cases. Recall is only 60%.");
  await btn("See report");
  await shot("report");
  await btn("Home");
  await shot("dashboard");
  await btn("Memory");
  await p.waitForSelector("article,section");
  await p.reload();
  await btn("Dashboard");
  await btn("Progress");
  await p.waitForSelector(".bars");
  console.log("Demo & persistence passed");
  if (live && process.env.NOTES) {
    await btn("Notes");
    await p.locator("input[type=file]").setInputFiles(process.env.NOTES);
    await wait();
    await btn("Extract topics");
    await wait();
    await p.locator("section button").last().click();
    await wait();
    await p.waitForSelector("textarea");
    await shot("notes-question");
    console.log("Notes extraction and generation passed");
  } else if (!live) {
    for (const name of [
      "Catch the Glitch",
      "Broken Solution",
      "Teach the AI",
      "Trust or Doubt",
    ]) {
      await btn("Home");
      await text(name);
      await btn("Start session");
      const trust = name.startsWith("Trust"),
        teach = name.startsWith("Teach");
      for (let i = 0; i < (trust ? 5 : 3); i++) {
        if (name.startsWith("Broken")) await p.locator(".step").last().click();
        else if (!teach) await btn("Doubt");
        if (!trust) await fill("Test response");
        await btn("Very confident");
        if (teach) {
          await btn("Ask Tark");
          await fill("Second example");
        }
        await btn("Submit answer");
        if (!trust) await btn("Save review");
        await btn(i === (trust ? 4 : 2) ? "See report" : "Next challenge");
      }
      console.log(name, "passed");
    }
    await btn("Notebook");
    await p.getByText("Retry", { exact: true }).first().click();
    await p.waitForSelector("progress");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}

