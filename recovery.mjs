import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/state", async (r) => {
    if (r.request().method() === "POST") return r.continue();
    const response = await r.fetch();
    await r.fulfill({
      response,
      json: { ...(await response.json()), configured: true },
    });
  });
  for (const name of ["ai", "listen", "speak"])
    await p.route("**/api/" + name, (r) =>
      r.fulfill({ status: 503, body: "{}" }),
    );
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia() {
          return Promise.reject(new Error("Denied"));
        },
      },
    });
  });
  const btn = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:8246");
  await btn("Switch theme");
  await btn("Start learning");
  await btn("Exam prep");
  await btn("Save & continue");
  await btn("Play today’s five");
  assert.equal(await p.locator("progress").getAttribute("max"), "5");
  await btn("Speak answer");
  await p.waitForSelector("text=Microphone unavailable");
  const answer = "I think it needs another step";
  await p.locator("textarea").fill(answer);
  await btn("Doubt");
  await btn("Very confident");
  await btn("Submit answer");
  await p.waitForSelector("text=Save review");
  assert.equal(await p.locator("textarea").inputValue(), answer);
  await btn("Retry");
  assert.equal(await p.locator("textarea").inputValue(), answer);
  await btn("Submit answer");
  await btn("Save review");
  await btn("Challenge this evaluation");
  await btn("Save review");
  await btn("Menu");
  await btn("Notebook");
  assert.equal(await p.locator("section").count(), 1);
  await p.waitForSelector("text=Priority");
  await btn("Settings");
  await p.getByText("Reduce motion", { exact: true }).click();
  await p.getByText("Offline practice", { exact: true }).first().click();
  await btn("Save & continue");
  await p.getByText("Broken Solution", { exact: true }).click();
  await btn("Expert");
  await btn("Start session");
  for (let i = 0; i < 3; i++) await btn("Hint " + i + "/3");
  assert.equal(await p.locator("aside").count(), 3);
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "Passed onboarding, preferences, daily, mic denial, 503 fallback, answer preservation, dispute, priority revision, hints and mobile navigation",
  );
} finally {
  await b.close();
}
