import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const dist = new URL("../dist", import.meta.url).pathname;

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, acc);
    else acc.push(path);
  }
  return acc;
}

function existsUrl(urlPath) {
  const clean = urlPath.split("#")[0].split("?")[0];
  if (clean === "/") return statSync(join(dist, "index.html")).isFile();
  const rel = clean.replace(/^\//, "");
  const candidates = [join(dist, rel), join(dist, rel, "index.html")];
  return candidates.some((p) => {
    try {
      return statSync(p).isFile();
    } catch {
      return false;
    }
  });
}

const files = walk(dist);
const html = files.filter((f) => f.endsWith(".html"));
const missing = [];
const hrefRe = /(?:href|src)="([^"]+)"/g;

for (const file of html) {
  const text = readFileSync(file, "utf8");
  let match;
  while ((match = hrefRe.exec(text))) {
    const href = match[1];
    if (!href.startsWith("/")) continue;
    if (!existsUrl(href)) missing.push(`${relative(dist, file)} -> ${href}`);
  }
}

const required = [
  "index.html",
  "bikes/index.html",
  "racks/index.html",
  "tools/hitch-weight-calculator/index.html",
  "assets/calculator.mjs",
  "assets/hitch-weight.mjs",
  "methodology/index.html",
  "about/index.html",
  "privacy/index.html",
  "terms/index.html",
  "assets/copy.mjs",
  "sitemap.xml",
  "robots.txt",
  "llms.txt",
  "data/fitment.json",
  "CNAME",
  ".nojekyll",
];
for (const rel of required) {
  try {
    statSync(join(dist, rel));
  } catch {
    missing.push(`missing ${rel}`);
  }
}

if (html.length < 57) missing.push(`only ${html.length} HTML pages`);

try {
  const cname = readFileSync(join(dist, "CNAME"), "utf8").trim();
  if (cname !== "ebikerackfit.com") missing.push(`CNAME should be ebikerackfit.com, got ${cname}`);
} catch {
  missing.push("missing CNAME");
}

const sitemap = readFileSync(join(dist, "sitemap.xml"), "utf8");
for (const loc of [
  "https://ebikerackfit.com/privacy/",
  "https://ebikerackfit.com/terms/",
  "https://ebikerackfit.com/tools/hitch-weight-calculator/",
]) {
  if (!sitemap.includes(loc)) missing.push(`sitemap missing ${loc}`);
}

if (missing.length) {
  console.error(missing.join("\n"));
  process.exit(1);
}
console.log(`Checked ${html.length} HTML pages; no broken internal links.`);
