// Behavioural QA for the viewer. Prints PASS/FAIL lines.
import { chromium } from "playwright";
const base = process.env.QA_URL ?? "http://localhost:3000";
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

async function open(id, viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
  await page.goto(`${base}/visualizations/${id}`, { waitUntil: "networkidle" });
  // The dev-tools badge sits over the bottom-left of the viewport in dev.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(600);
  return { page, errors };
}

// ---- Pendulum
{
  const { page, errors } = await open("example-simple-pendulum");
  const play = page.locator("button[aria-label=Play], button[aria-label=Pause]").first();
  check("pendulum: play disabled in the held 'At rest' stage", await play.isDisabled());
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.waitForTimeout(300);
  check("pendulum: 'The swing' stage plays", (await page.locator("button[aria-label=Pause]").count()) === 1);
  const stageTitle = await page.locator("#stage-title").first().textContent();
  check("pendulum: stage 3 title", stageTitle === "The swing", stageTitle ?? "");
  const before = await page.locator("output.text-signal-base").first().textContent();
  const slider = page.locator("input[type=range]").first();
  await slider.focus();
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowRight");
  const after = await page.locator("output.text-signal-base").first().textContent();
  check("pendulum: length slider changes the period", before !== after, `${before} → ${after}`);
  // L = 1.75 m → T = 2π√(1.75/9.81) = 2.65 s
  check("pendulum: period is physically correct for L = 1.75 m", after?.includes("2.65") ?? false, after ?? "");
  await page.locator("aside").getByRole("button", { name: "Bob" }).first().click();
  check("pendulum: selecting Bob shows its description", await page.locator("#selected-title").first().textContent() === "Bob");
  await page.keyboard.press("Escape");
  check("pendulum: Escape clears selection", (await page.locator("#selected-title").count()) === 0);
  await page.keyboard.press("l");
  check("pendulum: L toggles labels off", (await page.getByRole("switch", { name: "Show labels" }).getAttribute("aria-checked")) === "false");
  check("pendulum: no console errors", errors.length === 0, errors.join(" | "));
  await page.close();
}

// ---- Electric field
{
  const { page, errors } = await open("example-electric-field");
  check("field: renderer notice shown (asked 3D, shown 2D)", await page.getByText("You asked for 3D").isVisible());
  await page.getByRole("button", { name: "Dismiss", exact: true }).click();
  check("field: renderer notice dismissible", !(await page.getByText("You asked for 3D").isVisible()));
  const partsSingle = await page.locator("aside ul[aria-label=Parts] li").count();
  await page.locator("label:has-text('Dipole')").first().click();
  await page.waitForTimeout(200);
  const partsDipole = await page.locator("aside ul[aria-label=Parts] li").count();
  check("field: dipole shows the negative charge", partsDipole === partsSingle + 1, `${partsSingle} → ${partsDipole}`);
  // Arrow keys belong to the focused radio group; shortcuts apply once focus leaves it.
  check("field: arrow keys stay with the focused radio", await page.evaluate(() => document.activeElement?.getAttribute("type") === "radio"));
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(200);
  check("field: → moves to the next stage", (await page.locator("#stage-title").first().textContent()) === "Add an opposite charge");
  check("field: no console errors", errors.length === 0, errors.join(" | "));
  await page.close();
}

// ---- Engine
{
  const { page, errors } = await open("example-two-stroke-engine");
  await page.waitForTimeout(2000);
  check("engine: WebGL canvas present", (await page.locator("main canvas").count()) === 1);
  const t1 = await page.locator("p.tabular-nums").textContent();
  await page.waitForTimeout(700);
  const t2 = await page.locator("p.tabular-nums").textContent();
  check("engine: autoplays (clock advances)", t1 !== t2, `${t1} → ${t2}`);
  await page.locator("aside").getByRole("button", { name: "Piston" }).first().click();
  check("engine: selecting Piston shows its facts", (await page.locator("dl").first().textContent())?.includes("Up and down") ?? false);
  await page.locator("button[aria-label=Pause]").click();
  await page.getByRole("button", { name: /3 Exhaust/ }).click();
  await page.waitForTimeout(300);
  check("engine: stage track jumps to Exhaust", (await page.locator("#stage-title").first().textContent()) === "Exhaust port opens");
  const time = await page.locator("p.tabular-nums").textContent();
  check("engine: Exhaust starts at 100° ATDC (0:03.1 of 0:04.0)", time?.startsWith("0:03.1") ?? false, time ?? "");
  await page.locator("main").screenshot({ path: ".qa/viewer-engine-selected.png" });
  check("engine: no console errors", errors.length === 0, errors.join(" | "));
  await page.close();
}

// ---- Mobile
{
  const { page, errors } = await open("example-two-stroke-engine", { width: 390, height: 844 });
  await page.waitForTimeout(1500);
  await page.getByRole("tab", { name: "Parts" }).click();
  await page.getByRole("button", { name: "Crankshaft" }).click();
  check("mobile: selecting a part switches to the Part tab", (await page.getByRole("tab", { name: "Part", exact: true }).getAttribute("aria-selected")) === "true");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check("mobile: no horizontal overflow", overflow <= 0, `${overflow}px`);
  check("mobile: no console errors", errors.length === 0, errors.join(" | "));
  await page.close();
}

// ---- States
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/visualizations/does-not-exist`, { waitUntil: "networkidle" });
  // Streamed inside Suspense, so the status is 200; the not-found UI and noindex must render.
  const html = await (await fetch(`${base}/visualizations/does-not-exist`)).text();
  const robots = /<meta name="robots" content="([^"]*)"/.exec(html)?.[1] ?? null;
  const body = await page.locator("body").innerText();
  check("unknown visualization renders not-found", /not found|404|could not be found/i.test(body), body.slice(0, 80).replace(/s+/g, " "));
  check("unknown visualization is noindex", robots?.includes("noindex") ?? false, String(robots));
  await page.close();
}

await browser.close();
console.log(results.join("\n"));
