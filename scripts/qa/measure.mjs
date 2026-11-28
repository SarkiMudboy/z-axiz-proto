// Visual QA helper: print the bounding boxes of elements.
// Usage: node scripts/qa/measure.mjs <width> <selector> [selector ...]
import { chromium } from "playwright";
const [width = "1440", ...selectors] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
await page.goto(process.env.QA_URL ?? "http://localhost:3000/", { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
for (const sel of selectors) {
  const boxes = await page.$$eval(sel, (els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y + scrollY)} ${Math.round(r.width)}x${Math.round(r.height * 10) / 10}`;
    }),
  );
  console.log(`${sel}: ${boxes.slice(0, 8).join(" | ")}`);
}
await browser.close();
