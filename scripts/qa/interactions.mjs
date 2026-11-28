// Behavioural QA for the homepage. Prints PASS/FAIL lines and saves state shots.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const url = process.env.QA_URL ?? "http://localhost:3000/";
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);

const browser = await chromium.launch();

// ---------- Desktop ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // The generation API is not implemented yet, so its 404s are expected.
  page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && !r.url().includes("/api/v1/") && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(url, { waitUntil: "networkidle" });

  // Header surface follows the section underneath.
  const headerBg = () => page.$eval("header", (h) => getComputedStyle(h).backgroundColor);
  const top = await headerBg();
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, document.querySelector("#viewer").getBoundingClientRect().top + scrollY + 100);
  });
  await page.waitForTimeout(800);
  const overDepth = await headerBg();
  check("header switches to depth over §03", top !== overDepth, `${top} → ${overDepth}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);

  // No input → error; Generate stays enabled.
  await page.click("#composer button[type=submit]");
  const err = await page.locator("#composer [role=alert]").first().textContent();
  check("no-input error shown", err?.includes("Add an image or describe a concept"), err ?? "");

  // Example chip fills text mode + renderer, does not submit.
  await page.click("#composer button[aria-pressed]:has-text('Simple pendulum')");
  const concept = await page.inputValue("#composer textarea");
  const renderer = await page.$eval("#composer input[name=renderer]:checked", (i) => i.value);
  const pressed = await page.getAttribute("#composer button:has-text('Simple pendulum')", "aria-pressed");
  check("chip prefills concept", concept === "Show how a simple pendulum swings.", concept);
  check("chip sets renderer 2D", renderer === "2d", renderer);
  check("chip shows selected", pressed === "true");
  check("chip focuses textarea", await page.evaluate(() => document.activeElement?.tagName === "TEXTAREA"));
  await page.locator("#try .rounded-m").screenshot({ path: ".qa/state-text-example.png" });

  // Unsupported file type.
  await page.check("#composer input[name=input-type][value=image]", { force: true });
  await page.setInputFiles("#composer input[type=file]", {
    name: "notes.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4"),
  });
  const typeErr = await page.locator("#composer [role=alert]").first().textContent();
  check("unsupported file rejected", typeErr?.includes("isn't supported") ?? false, typeErr ?? "");
  await page.locator("#try .rounded-m").screenshot({ path: ".qa/state-file-error.png" });

  // Valid PNG → selected state with preview, size and dimensions.
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGNkYGD4z8DAwMDAxMDAAAAWPQEDwHm3TQAAAABJRU5ErkJggg==",
    "base64",
  );
  await page.setInputFiles("#composer input[type=file]", { name: "engine-diagram.png", mimeType: "image/png", buffer: png });
  await page.waitForSelector("text=Ready to generate");
  const meta = await page.locator("#composer .type-label-m").first().textContent();
  check("selected image shows size + dimensions", /KB · 2×2/.test(meta ?? ""), meta ?? "");
  await page.locator("#try .rounded-m").screenshot({ path: ".qa/state-selected.png" });

  // Submit without a backend → start error, input kept.
  await page.click("#composer button[type=submit]");
  await page.waitForSelector("text=We couldn't start this visualization", { timeout: 10000 });
  check("submit failure shows error and keeps input", await page.isVisible("text=engine-diagram.png"));

  // Accordion: open pendulum, stage follows, Try this example prefills composer.
  await page.click("#concepts button[aria-controls]:has-text('Simple pendulum')");
  const expanded = await page.getAttribute("#concepts button:has-text('Simple pendulum')", "aria-expanded");
  check("accordion opens pendulum", expanded === "true");
  const fieldClosed = await page.getAttribute("#concepts button:has-text('Electric field')", "aria-expanded");
  check("accordion is single-open", fieldClosed === "false");
  const stageCaption = await page.locator("#concepts figure figcaption").first().textContent();
  check("stage follows open item", stageCaption?.includes("pendulum") ?? false, stageCaption ?? "");
  await page.locator("#concepts").screenshot({ path: ".qa/state-pendulum.png" });
  await page.click("#concepts [role=region]:not([hidden]) a:has-text('Try this example')");
  await page.waitForTimeout(500);
  check("try-this-example prefills composer", (await page.inputValue("#composer textarea")) === "Show how a simple pendulum swings.");

  // Keyboard focus ring visible on a button.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check("keyboard focus shows outline", outline !== "none", outline);

  check("no console/page errors (desktop)", errors.length === 0, errors.join(" | ").slice(0, 300));
  await page.close();
}

// ---------- Mobile ----------
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.click("header button:has-text('Menu')");
  const open = await page.$eval("#mobile-menu", (d) => d.open);
  check("mobile menu opens", open);
  await page.screenshot({ path: ".qa/state-menu.png" });
  await page.keyboard.press("Escape");
  const closed = await page.$eval("#mobile-menu", (d) => !d.open);
  check("mobile menu closes on Escape", closed);
  check("focus returns to Menu", await page.evaluate(() => document.activeElement?.textContent?.includes("Menu")));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("no horizontal overflow at 390", overflow <= 0, `${overflow}px`);
  await page.close();
}
for (const w of [768, 1024, 1280]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`no horizontal overflow at ${w}`, overflow <= 0, `${overflow}px`);
  await page.close();
}

await browser.close();
console.log(results.join("\n"));
writeFileSync(".qa/interactions.txt", results.join("\n"));
