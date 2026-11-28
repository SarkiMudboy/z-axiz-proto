// Visual QA for the viewer: screenshot each example at several sizes.
// Usage: node scripts/qa/viewer.mjs [id ...]  (defaults to all three)
import { chromium } from "playwright";

const base = process.env.QA_URL ?? "http://localhost:3000";
const ids = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["example-simple-pendulum", "example-electric-field", "example-two-stroke-engine"];
const sizes = (process.env.QA_SIZES ?? "1440x900,1024x768,390x844").split(",").map((s) => s.split("x").map(Number));

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const id of ids) {
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
    await page.goto(`${base}/visualizations/${id}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(id.includes("engine") ? 2500 : 800);
    const file = `.qa/viewer-${id.replace("example-", "")}-${width}.png`;
    await page.screenshot({ path: file });
    console.log(`${file}${errors.length ? "\n  errors: " + errors.join("\n  ") : ""}`);
    await page.close();
  }
}
await browser.close();
