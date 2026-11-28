// Visual QA helper: screenshot one element and print section heights.
// Usage: node scripts/qa/section.mjs <width> <selector> <out.png> [scale]
import { chromium } from "playwright";

// Scroll through the page so lazy-loaded images load, then return to top.
async function loadAll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle");
  // Only visible images: lazy images inside display:none never load.
  await page.evaluate(() =>
    Promise.race([
      Promise.all([...document.images].filter((i) => i.offsetParent).map((i) => i.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 5000)),
    ]),
  );
}

const [width = "1440", selector = "main", out = ".qa/section.png", scale = "1"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: Number(width), height: 900 },
  deviceScaleFactor: Number(scale),
});
await page.goto(process.env.QA_URL ?? "http://localhost:3000/", { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await loadAll(page);
const heights = await page.evaluate(() =>
  [...document.querySelectorAll("header, main > section, main > div[data-surface], footer")].map(
    (el) => `${el.tagName.toLowerCase()}#${el.id || "-"}: ${Math.round(el.getBoundingClientRect().height)}`,
  ),
);
console.log(heights.join("\n"));
await page.locator(selector).first().screenshot({ path: out });
console.log(`saved ${out}`);
await browser.close();
