import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  await page.goto(process.env.APP_URL || "http://localhost:5173");
  const nav = (name) =>
    page.locator(".side").getByRole("button", { name, exact: true }).click();
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("python30.v1")));
  await nav("Curriculum");
  assert.equal(await page.locator(".study-day").count(), 30);
  await page.locator(".study-day").nth(4).click();
  await nav("Coding practice");
  assert.equal(await page.locator(".study-ex").count(), 5);
  await btn("Reveal hint 1 of 3").first().click();
  await btn("Reveal hint 2 of 3").first().click();
  await btn("Reveal hint 3 of 3").first().click();
  await page.getByLabel("Completed", { exact: true }).first().check();
  assert.equal((await state()).exercises["5-0"], true);
  await nav("Cheat sheets");
  await page.getByPlaceholder("Search topics or syntax").fill("slices");
  await btn("Save").first().click();
  await btn("Show saved").click();
  assert.equal(await page.locator(".study-sheets section").count(), 1);
  await page.locator(".study-sheets summary").click();
  assert.equal(await page.locator("details[open]").count(), 1);
  await nav("Learning tutor");
  await btn("Explain an error").click();
  await page
    .getByLabel("Your question or error")
    .fill("IndexError in my string slice");
  await btn("Get guidance").click();
  assert.match(
    await page.locator(".hint").first().innerText(),
    /index was requested/,
  );
  await btn("Copy prompt").click();
  assert.match(
    await page.evaluate(() => navigator.clipboard.readText()),
    /IndexError in my string slice/,
  );
  await nav("Assessments");
  for (const [mode, size] of [
    ["Daily", 3],
    ["Week 1", 7],
    ["Final", 30],
  ]) {
    await page.getByLabel("Assessment", { exact: true }).selectOption(mode);
    const qs = page.locator("fieldset");
    assert.equal(await qs.count(), size);
    for (let n = 0; n < size; n++)
      await qs.nth(n).getByRole("radio").first().check();
    await btn("Score assessment").click();
    assert.equal((await state()).scores.at(-1).details.length, size);
  }
  await page.reload();
  assert.equal((await state()).scores.length, 3);
  assert.deepEqual((await state()).bookmarks, [5]);
  console.log(
    "Passed curriculum navigation, exercises, hints, bookmarks, tutor clipboard, daily/weekly/final assessments and saved results.",
  );
} finally {
  await browser.close();
}
