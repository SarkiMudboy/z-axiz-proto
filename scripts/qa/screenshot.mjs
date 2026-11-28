// Visual QA helper: full-page screenshots of the local homepage.
// Usage: node scripts/qa/screenshot.mjs <outDir> [width:height ...] [--clip y:h]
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
import { mkdirSync } from "node:fs";

const [outDir = ".qa", ...rest] = process.argv.slice(2);
const sizes = rest.filter((a) => /^\d+:\d+$/.test(a));
const url = process.env.QA_URL ?? "http://localhost:3000/";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
for (const size of sizes.length ? sizes : ["1440:900", "390:844"]) {
  const [width, height] = size.split(":").map(Number);
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await loadAll(page);
  const file = `${outDir}/home-${width}.png`;
  await page.screenshot({ path: file, fullPage: true });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(`${file} (${width}x${h})${errors.length ? "\n  errors: " + errors.join("\n  ") : ""}`);
  await page.close();
}
await browser.close();
