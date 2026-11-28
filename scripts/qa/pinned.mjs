// Visual QA: capture the pinned "How it works" sequence at each step.
import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(process.env.QA_URL ?? "http://localhost:3000/", { waitUntil: "networkidle" });
await page.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
const trackTop = await page.evaluate(() => {
  const el = document.querySelector("[data-surface] ~ .sticky")?.parentElement
    ?? [...document.querySelectorAll("main > div")].find((d) => d.style.height === "500vh");
  return el.getBoundingClientRect().top + scrollY;
});
for (let i = 0; i < 4; i++) {
  await page.evaluate((y) => window.scrollTo(0, y), trackTop + i * 900 + 450);
  await page.waitForTimeout(900);
  const label = await page.$eval("[aria-current=step] p", (p) => p.textContent);
  const header = await page.$eval("header", (h) => getComputedStyle(h).backgroundColor);
  await page.screenshot({ path: `.qa/pinned-${i + 1}.png` });
  console.log(`step ${i + 1}: ${label} | header ${header}`);
}
await browser.close();
