import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { preview } from "vite";
const server =
  process.env.PRODUCTION === "1"
    ? await preview({ preview: { host: "127.0.0.1", port: 0 } })
    : null;
const appUrl = server
  ? server.resolvedUrls.local[0]
  : process.env.APP_URL || "http://127.0.0.1:5173";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(appUrl);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const nav = async (name) => {
    const menu = button("Open navigation");
    if (await menu.isVisible()) await menu.click();
    await page
      .locator(".side")
      .getByRole("button", { name, exact: true })
      .click();
  };
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("python30.v1")));
  await page.getByRole("heading", { name: "Learning dashboard." }).waitFor();
  await page.getByRole("button", { name: /Watch the lecture/ }).click();
  await button("Log time").click();
  await page.getByLabel("Minutes studied today").fill("45");
  await button("Save time").click();
  await page.reload();
  assert.equal((await state()).tasks["1-0"], true);
  assert.equal(Object.values((await state()).minutes)[0], 45);
  await button("Continue learning").click();
  await button("Mark lesson complete").click();
  assert.equal((await state()).revisions.length, 3);
  await page.locator("textarea").fill("Remember input returns text");
  await button("Save note").click();
  await nav("Notebook");
  await button("Edit").click();
  await page.locator("textarea").fill("Remember input returns a string");
  await button("Save changes").click();
  await page.getByLabel("Search notes").fill("string");
  assert.equal(
    await page.locator(".tl-note-body").innerText(),
    "Remember input returns a string",
  );
  await nav("Revision");
  await button("Upcoming · 3").click();
  assert.equal(await button("Review lesson").count(), 3);
  await nav("Coding practice");
  await button("Reveal hint 1 of 3").first().click();
  await page.getByRole("checkbox").first().check();
  await nav("Assessments");
  for (const question of await page.locator("fieldset").all())
    await question.getByRole("radio").first().check();
  await button("Score assessment").click();
  assert.equal((await state()).scores.length, 1);
  await nav("Cheat sheets");
  await button("Save").first().click();
  assert.deepEqual((await state()).bookmarks, [1]);
  await nav("Settings & backup");
  const down = page.waitForEvent("download");
  await button("Download backup").click();
  const file = await (await down).path();
  await page.locator("input[type=file]").setInputFiles(file);
  await button("Replace local progress").click();
  await nav("Dashboard");
  await page.screenshot({ path: "/tmp/python30-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const name of [
    "Dashboard",
    "Curriculum",
    "Video lessons",
    "Coding practice",
    "Revision",
    "Assessments",
    "Notebook",
    "Cheat sheets",
    "Learning tutor",
    "Settings & backup",
  ]) {
    await nav(name);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Overflow on " + name,
    );
  }
  await nav("Dashboard");
  await page.screenshot({ path: "/tmp/python30-mobile.png", fullPage: true });
  assert.deepEqual(errors, []);
  console.log(
    "Passed desktop and mobile navigation, persistence, lesson completion, notes, revision scheduling, backup and restore.",
  );
} finally {
  await browser.close();
  server?.httpServer.close();
}
