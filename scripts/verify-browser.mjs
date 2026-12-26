import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = "http://127.0.0.1:4173";
const artifacts = "/opt/cursor/artifacts";
mkdirSync(artifacts, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-gpu"],
});

async function withPage(viewport, fn) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await fn(page, errors);
  await context.close();
}

await withPage({ width: 1280, height: 900 }, async (page, errors) => {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  assert(await page.locator("svg.brand-mark").count() === 1, "header should use the custom SVG brand mark");
  assert((await page.locator("svg.brand-mark text").textContent()) === "eR", "header mark should be the eR monogram");
  assert(await page.locator(".fit-diagram").count() === 0, "hero should not include the old bike diagram");
  const specItems = await page.locator(".spec-bar li").allInnerTexts();
  assert(specItems.length === 4, `hero spec bar should have 4 items, got ${specItems.length}`);
  assert(specItems[0].includes("Weight & Battery"), specItems.join(" | "));
  assert(specItems[1].includes("Tire Width"), specItems.join(" | "));
  assert(specItems[2].includes("Wheelbase"), specItems.join(" | "));
  assert(specItems[3].includes("Hitch Size") && specItems[3].includes('1.25" / 2"'), specItems.join(" | "));
  assert(await page.locator(".spec-bar .spec-icon").count() === 4, "spec bar should use four outline icons");
  const homeDisclosure = await page.locator(".affiliate-banner").count();
  assert(homeDisclosure === 1, `homepage should show one affiliate banner, got ${homeDisclosure}`);
  await page.screenshot({ path: `${artifacts}/homepage_spec_bar_desktop.png`, fullPage: false });
  await page.selectOption("#bike-1", "aventon-level-2");
  await page.waitForSelector("[data-status]");
  assert(await page.locator("#bike-2-wrap").isHidden(), "Bike 2 should stay hidden in 1-bike mode");
  const summary = await page.locator("#bike-summary").innerText();
  assert(summary.includes("Aventon Level.2"), `expected Level.2 summary, got ${summary}`);
  const cards = await page.locator("[data-status]").count();
  assert(cards >= 10, `expected ranked cards, got ${cards}`);
  const cardDisclosures = await page.locator("#results .disclosure").count();
  assert(cardDisclosures === 0, `rack cards should not repeat the affiliate line, got ${cardDisclosures}`);
  await page.locator(".affiliate-banner").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/homepage_affiliate_banner_desktop.png`, fullPage: false });
  await page.locator("#results").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/homepage_level2_results_desktop.png`, fullPage: false });

  await page.click("#preset-aventure-level");
  await page.waitForSelector("[data-status]");
  const two = await page.locator("#bike-summary").innerText();
  assert(two.includes("Aventure.2") && two.includes("Level.2"), `2-bike preset failed: ${two}`);
  const bar = await page.locator(".weight-label").first().innerText();
  assert(/lbs total capacity|verify/i.test(bar), `missing combined weight bar: ${bar}`);

  await page.check("#hitch-125");
  await page.waitForTimeout(150);
  const hitchText = await page.locator("#bike-summary").innerText();
  assert(hitchText.includes('1.25" hitch'), `hitch toggle failed: ${hitchText}`);

  await page.uncheck("#remove-battery");
  await page.waitForTimeout(150);
  const batteryOff = await page.locator("#bike-summary").innerText();
  assert(batteryOff.includes("battery removal off"), `battery toggle failed: ${batteryOff}`);

  await page.click("#preset-xp3");
  await page.waitForSelector("text=Verify wheelbase");
  await page.locator("#results").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/homepage_two_xp3_results_desktop.png`, fullPage: false });

  await page.goto(base + "/bikes/aventon-aventure-2-step-through/", { waitUntil: "networkidle" });
  await page.waitForSelector("table.matrix tbody tr");
  const rows = await page.locator("table.matrix tbody tr").count();
  assert(rows === 15, `bike page should list 15 racks, got ${rows}`);
  const h1 = await page.locator("h1").innerText();
  assert(h1.includes("Aventure.2 (Step-Through)"), h1);
  const tableText = await page.locator("table.matrix").innerText();
  const nameHits = tableText.split("Aventon Aventure.2 (Step-Through)").length - 1;
  assert(nameHits === 0, `bike-page reasons should not repeat the bike name, found ${nameHits}`);
  assert(await page.locator("table.matrix .reason-list").count() > 0, "bike-page reasons should render as lists");
  const specText = await page.locator(".spec-card").innerText();
  assert(!/Verify before claiming|Wayback|ASIN null|left null/i.test(specText), "spec card leaked researcher notes");
  await page.locator("#page-fitment").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/bike_aventure2_fitment_table.png`, fullPage: false });

  await page.goto(base + "/racks/kuat-nv-2-0/", { waitUntil: "networkidle" });
  const nvText = await page.locator("main").innerText();
  assert(!nvText.includes("Verify before claiming fender compatibility"), "NV 2.0 page leaked researcher fender note");
  assert(nvText.includes("Manufacturer does not specify fender clearance"), "NV 2.0 page should show buyer-facing fender guidance");

  await page.goto(base + "/privacy/", { waitUntil: "networkidle" });
  const privacy = await page.locator("main").innerText();
  assert(/no user accounts|does not offer user accounts/i.test(privacy), "privacy page missing account statement");
  assert(/Amazon Associates/.test(privacy), "privacy page missing Amazon Associates");
  await page.screenshot({ path: `${artifacts}/privacy_page_desktop.png`, fullPage: false });

  await page.goto(base + "/terms/", { waitUntil: "networkidle" });
  assert(/informational/i.test(await page.locator("main").innerText()), "terms page missing informational disclaimer");

  await page.goto(base + "/racks/kuat-nv-2-0/", { waitUntil: "networkidle" });
  await page.waitForSelector("table.matrix tbody tr");
  const bikeRows = await page.locator("table.matrix tbody tr").count();
  assert(bikeRows === 40, `rack page should list 40 bikes, got ${bikeRows}`);
  await page.selectOption("#bike-filter", "no-fit");
  await page.waitForTimeout(150);
  const filtered = await page.locator("table.matrix tbody tr").count();
  assert(filtered > 0 && filtered < 40, `rack filter failed: ${filtered}`);
  await page.locator("#page-fitment").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/rack_kuat_nv2_matrix.png`, fullPage: false });

  assert(errors.length === 0, `desktop console errors: ${errors.join(" | ")}`);
});

await withPage({ width: 390, height: 844 }, async (page, errors) => {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const navBox = await page.locator(".nav").boundingBox();
  const aboutBox = await page.locator('.nav a[href="/about/"]').boundingBox();
  const fitBox = await page.locator('.nav a[href="/"]').boundingBox();
  assert(navBox && aboutBox && fitBox, "mobile nav links should be measurable");
  assert(Math.abs(aboutBox.y - fitBox.y) < 8, `About should stay on the same nav row, y ${aboutBox.y} vs ${fitBox.y}`);
  assert(await page.locator(".fit-diagram").count() === 0, "mobile hero should not include the old bike diagram");
  assert(await page.locator(".spec-bar li").count() === 4, "mobile hero should show the 4-item spec bar");
  await page.screenshot({ path: `${artifacts}/homepage_spec_bar_mobile.png`, fullPage: false });
  await page.selectOption("#bike-1", "specialized-turbo-vado");
  await page.waitForSelector("text=Verify curb weight");
  await page.locator("#results").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifacts}/homepage_vado_verify_mobile.png`, fullPage: false });

  await page.goto(base + "/privacy/", { waitUntil: "networkidle" });
  assert(/Privacy Policy/.test(await page.locator("h1").innerText()), "mobile privacy page failed to load");
  await page.screenshot({ path: `${artifacts}/privacy_page_mobile.png`, fullPage: false });

  await page.goto(base + "/bikes/specialized-turbo-vado/", { waitUntil: "networkidle" });
  const weight = await page.locator(".spec-card").innerText();
  assert(weight.includes("Verify curb weight"), "Vado page should flag unpublished weight");

  await page.goto(base + "/racks/hollywood-sport-rider-se-ebike/", { waitUntil: "networkidle" });
  await page.fill("#bike-query", "Aventure.2 (Step-Through)");
  await page.waitForTimeout(150);
  const text = await page.locator("table.matrix").innerText();
  assert(/Bike Adapter|Fits with Adapter|Conditional/i.test(text), "step-through adapter not shown");

  assert(errors.length === 0, `mobile console errors: ${errors.join(" | ")}`);
});

await browser.close();
console.log("Browser verification passed.");
