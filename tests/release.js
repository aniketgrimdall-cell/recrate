// CI-only acceptance test on the GitHub-hosted Ubuntu runner.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("screenshots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto("http://127.0.0.1:4192/");
  await page.waitForSelector("#drill:enabled");
  const capture = (name) =>
    page.screenshot({
      path: "screenshots/" + name + ".png",
      animations: "disabled",
    });
  await capture("01-dispatch");
  await page.click("#drill");
  await page.getByText("14 → 24 crates covered").waitFor();
  await capture("02-drill");
  await page.click("#apply");
  await page.getByText("10 recovered by replanning").waitFor();
  await capture("03-recovery");
  await page.click("#approve");
  await page.click("#confirm");
  await page.getByText("APPROVED", { exact: true }).waitFor();
  const download = page.waitForEvent("download");
  await page.click("#approve");
  const path = await (await download).path();
  await page.locator("#verify").click();
  await page.locator("#file").setInputFiles(path);
  await page.getByText("Replay matched").waitFor();
  await page.click("#close");
  await page.click("#reset");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("04-phone");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    "Page overflows mobile viewport",
  );
  await page.goto("http://127.0.0.1:4193/partner.html");
  await page.click("#connect");
  await page.getByText("14 → 24 crates · 3 read-only tools").waitFor();
  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
