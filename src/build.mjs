import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AMAZON_TAG,
  SITE_ORIGIN,
  amazonUrl,
  bikeLabel,
  rackLabel,
  evaluateRack,
  evaluateAllBikes,
  matrixStatus,
  formatLbs,
  formatIn,
  isDiscontinuedNote,
} from "./fitment.mjs";
import { bikeFaqs, bikeQuickAnswer, faqPageJsonLd, faqSectionHtml, rackFaqs } from "./faq.mjs";
import {
  DISCLOSURE,
  SAFETY_DISCLAIMER,
  TRADEMARK_NOTICE,
  brandMarkSvg,
  buyerBikeNotes,
  buyerFenderNote,
  buyerRackNotes,
  fitmentSpecBar,
  reasonItems,
  reasonListHtml,
  stripSubjectPrefix,
} from "./copy.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const data = JSON.parse(readFileSync(join(root, "data/fitment-data.json"), "utf8"));
const DEFAULT_OPTS = { hitchSizeIn: 2, removeBattery: true };

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function write(rel, contents) {
  const path = join(dist, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function nav(current) {
  const items = [
    ["/", "Fit checker"],
    ["/bikes/", "eBikes"],
    ["/racks/", "Racks"],
    ["/tools/hitch-weight-calculator/", "Weight calc"],
    ["/methodology/", "Methodology"],
    ["/about/", "About"],
  ];
  return items
    .map(([href, label]) => {
      const currentAttr = current === href ? ' aria-current="page"' : "";
      return `<a href="${href}"${currentAttr}>${label}</a>`;
    })
    .join("");
}

const GA_MEASUREMENT_ID = "G-7X8VXDCEK2";

const GA4_HEAD = `<!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${GA_MEASUREMENT_ID}');
  </script>`;

const AFFILIATE_CLICK_SCRIPT = `<script>
(function () {
  var retailerHosts = ["amazon.com", "amzn.to", "rei.com", "backcountry.com"];
  function hostMatches(hostname) {
    var host = String(hostname || "").toLowerCase();
    for (var i = 0; i < retailerHosts.length; i++) {
      var domain = retailerHosts[i];
      if (host === domain || host.slice(-(domain.length + 1)) === "." + domain) return true;
    }
    return false;
  }
  function isAffiliateLink(anchor, url) {
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.hostname === window.location.hostname) return false;
    var rel = (anchor.getAttribute("rel") || "").toLowerCase();
    if ((" " + rel + " ").indexOf(" sponsored ") !== -1) return true;
    if (anchor.hasAttribute("data-affiliate")) return true;
    if (hostMatches(url.hostname)) return true;
    if (anchor.classList.contains("btn") && anchor.classList.contains("primary")) return true;
    var text = String(anchor.textContent || "").trim().toLowerCase();
    if (/\\b(buy|check price|view at)\\b/.test(text)) return true;
    return false;
  }
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;
    var anchor = target.closest("a[href]");
    if (!anchor) return;
    var href = anchor.href;
    var url;
    try {
      url = new URL(href, window.location.href);
    } catch (err) {
      return;
    }
    if (!isAffiliateLink(anchor, url)) return;
    if (typeof window.gtag === "function") {
      window.gtag("event", "affiliate_click", {
        retailer: url.hostname,
        link_url: href,
        link_text: String(anchor.textContent || "").trim(),
        page_path: window.location.pathname
      });
    }
  });
})();
</script>`;

function layout({ title, description, canonical, current, body, jsonLd = [], extraHead = "" }) {
  const ld = jsonLd
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${GA4_HEAD}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="eBikeRackFit">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/styles.css">
  ${extraHead}
  ${ld}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/">${brandMarkSvg()}<span>eBikeRackFit</span></a>
      <nav class="nav" aria-label="Primary">${nav(current)}</nav>
    </div>
  </header>
  <main id="main" class="wrap">
    ${body}
  </main>
  <footer class="site-footer">
    <div class="wrap">
      <p><strong>eBikeRackFit</strong> matches published eBike specs to published hitch-rack limits.</p>
      <p>${esc(SAFETY_DISCLAIMER)}</p>
      <p>${DISCLOSURE}</p>
      <p>${esc(TRADEMARK_NOTICE)}</p>
      <p><a href="/methodology/">How fitment is calculated</a> · <a href="/about/">About</a> · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/data/fitment.json">Raw dataset</a></p>
    </div>
  </footer>
  ${AFFILIATE_CLICK_SCRIPT}
</body>
</html>
`;
}

function specValue(value, suffix = "") {
  if (value == null) return "Not published";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return `${value}${suffix}`;
}

function archiveNote(notes) {
  return isDiscontinuedNote(notes)
    ? `<p class="archive-note">Discontinued model (specs from official archive)</p>`
    : "";
}

function rackCtas(rack) {
  const bits = [];
  const amazon = amazonUrl(rack.amazon_asin);
  if (amazon) {
    bits.push(
      `<a class="btn primary" href="${esc(amazon)}" rel="nofollow sponsored noopener" target="_blank">Check Price on Amazon</a>`
    );
  }
  if (rack.rei_url) {
    bits.push(`<a class="btn secondary" href="${esc(rack.rei_url)}" rel="noopener" target="_blank">View at REI</a>`);
  }
  bits.push(
    `<a class="btn secondary" href="${esc(rack.official_url)}" rel="noopener" target="_blank">Official Specs / Manufacturer</a>`
  );
  const msrp =
    rack.msrp_usd != null
      ? `<p class="fine">MSRP reference: $${esc(rack.msrp_usd)} (approximate tier only; not a live Amazon price)</p>`
      : "";
  return `${msrp}<div class="cta-row">${bits.join("")}</div>`;
}

function bikeSpecCard(bike) {
  const weight =
    bike.weight_with_battery_lbs == null
      ? "Verify curb weight (manufacturer does not publish)"
      : `${formatLbs(bike.weight_with_battery_lbs)} lbs`;
  return `
    <section class="panel spec-card">
      <h2>Verified specs</h2>
      ${archiveNote(bike.notes)}
      <dl class="spec-grid">
        <div class="spec-item"><dt>Weight with battery</dt><dd>${esc(weight)}</dd></div>
        <div class="spec-item"><dt>Weight without battery</dt><dd>${esc(specValue(bike.weight_without_battery_lbs, " lbs"))}</dd></div>
        <div class="spec-item"><dt>Battery weight</dt><dd>${esc(specValue(bike.battery_weight_lbs, " lbs"))}</dd></div>
        <div class="spec-item"><dt>Tire width</dt><dd>${esc(specValue(bike.tire_width_in, '"'))}</dd></div>
        <div class="spec-item"><dt>Wheel diameter</dt><dd>${esc(specValue(bike.wheel_diameter_in, '"'))}</dd></div>
        <div class="spec-item"><dt>Wheelbase</dt><dd>${bike.wheelbase_in == null ? "Verify wheelbase (not published)" : `${esc(formatIn(bike.wheelbase_in))}"`}</dd></div>
        <div class="spec-item"><dt>Frame style</dt><dd>${esc(bike.frame_style)}</dd></div>
        <div class="spec-item"><dt>Stock fenders</dt><dd>${bike.has_stock_fenders ? "Yes" : "No"}</dd></div>
        <div class="spec-item"><dt>Category</dt><dd>${esc(bike.category)}</dd></div>
      </dl>
      <p class="fine">Source: <a href="${esc(bike.source_url)}" rel="noopener" target="_blank">${esc(bike.source_url)}</a></p>
      <p class="fine">${esc(buyerBikeNotes(bike))}</p>
    </section>
  `;
}

function rackSpecCard(rack) {
  const hitch = (rack.hitch_sizes_in || []).map((s) => `${s}"`).join(" and ");
  return `
    <section class="panel spec-card">
      <h2>Verified rack specs</h2>
      ${archiveNote(rack.notes)}
      <dl class="spec-grid">
        <div class="spec-item"><dt>Hitch sizes</dt><dd>${esc(hitch)}</dd></div>
        <div class="spec-item"><dt>Per bike, 2"</dt><dd>${esc(specValue(rack.max_weight_per_bike_lbs_2in, " lbs"))}</dd></div>
        <div class="spec-item"><dt>Per bike, 1.25"</dt><dd>${esc(specValue(rack.max_weight_per_bike_lbs_1_25in, " lbs"))}</dd></div>
        <div class="spec-item"><dt>Total, 2"</dt><dd>${esc(specValue(rack.max_total_weight_lbs_2in, " lbs"))}</dd></div>
        <div class="spec-item"><dt>Total, 1.25"</dt><dd>${esc(specValue(rack.max_total_weight_lbs_1_25in, " lbs"))}</dd></div>
        <div class="spec-item"><dt>Max tire width</dt><dd>${rack.max_tire_width_in == null ? "Verify tire width (not published)" : `${esc(formatIn(rack.max_tire_width_in))}"`}</dd></div>
        <div class="spec-item"><dt>Max tire with kit</dt><dd>${esc(specValue(rack.max_tire_width_with_kit_in, '"'))}</dd></div>
        <div class="spec-item"><dt>Max wheelbase</dt><dd>${rack.max_wheelbase_in == null ? "Verify wheelbase (not published)" : `${esc(formatIn(rack.max_wheelbase_in))}"`}</dd></div>
        <div class="spec-item"><dt>Wheel diameter</dt><dd>${
          rack.wheel_diameter_min_in == null && rack.wheel_diameter_max_in == null
            ? "Not published"
            : `${esc(specValue(rack.wheel_diameter_min_in))}–${esc(specValue(rack.wheel_diameter_max_in))}"`
        }</dd></div>
        <div class="spec-item"><dt>Clamp type</dt><dd>${esc(rack.clamp_type)}</dd></div>
        <div class="spec-item"><dt>Fenders</dt><dd>${esc(rack.fender_compatible)}</dd></div>
        <div class="spec-item"><dt>Step-through</dt><dd>${esc(rack.step_through_compatible)}</dd></div>
        <div class="spec-item"><dt>Ramp included</dt><dd>${rack.includes_ramp ? "Yes" : "No"}</dd></div>
        <div class="spec-item"><dt>RV approved</dt><dd>${esc(specValue(rack.rv_approved))}</dd></div>
      </dl>
      <p class="fine">${esc(buyerFenderNote(rack))}</p>
      ${
        (rack.adapters || []).length
          ? `<p class="fine"><strong>Adapters:</strong> ${rack.adapters
              .map((a) => `${esc(a.name)} (${esc(a.purpose)})`)
              .join("; ")}</p>`
          : ""
      }
      <p class="fine">Source: <a href="${esc(rack.official_url)}" rel="noopener" target="_blank">${esc(rack.official_url)}</a></p>
      <p class="fine">${esc(buyerRackNotes(rack))}</p>
      ${rackCtas(rack)}
    </section>
  `;
}

function resultReasonHtml(result, bike) {
  return reasonListHtml(reasonItems(result, bike), esc);
}

function affiliateBanner() {
  return `<aside class="affiliate-banner"><strong>Affiliate disclosure.</strong> ${DISCLOSURE} Amazon buttons appear only when a verified product listing is on file. MSRP figures, when shown, are reference prices, not live checkout prices.</aside>`;
}

function statusBadge(result) {
  const label = matrixStatus(result);
  const cls = result.status === "direct" ? "direct" : result.status === "caveat" ? "caveat" : "fail";
  return `<span class="badge ${cls}">${label}</span>`;
}

function homepage() {
  const bikeLinks = data.ebikes
    .map((b) => `<li><a href="/bikes/${b.id}/">${esc(bikeLabel(b))}</a></li>`)
    .join("");
  const rackLinks = data.racks
    .map((r) => `<li><a href="/racks/${r.id}/">${esc(rackLabel(r))}</a></li>`)
    .join("");
  const body = `
    <section class="hero">
      <p class="kicker">Verified hitch-rack fitment</p>
      <h1>Will this eBike fit this hitch rack?</h1>
      <p class="lede">Pick your exact eBike, hitch size, and whether you will pull the battery. Results use only published weights, tire widths, wheelbases, and rack limits — unpublished numbers stay marked Verify.</p>
      ${fitmentSpecBar()}
    </section>
    <section class="panel" aria-labelledby="checker-heading">
      <h2 id="checker-heading">Fitment checker</h2>
      <div class="mode-tabs" role="group" aria-label="Spec source">
        <button type="button" class="tab" data-mode="catalog" aria-pressed="true">Catalog bikes</button>
        <button type="button" class="tab" data-mode="custom" aria-pressed="false">Custom eBike specs</button>
      </div>
      <div id="catalog-mode">
        <div class="count-tabs" role="group" aria-label="Bike count" style="margin-top:12px">
          <button type="button" class="tab" data-count="1" aria-pressed="true">1 Bike</button>
          <button type="button" class="tab" data-count="2" aria-pressed="false">2 Bikes</button>
        </div>
        <div class="cta-row">
          <button type="button" class="preset" id="preset-aventure-level">Aventon Aventure.2 + Level.2</button>
          <button type="button" class="preset" id="preset-xp3">2× Lectric XP 3.0</button>
        </div>
        <div class="form-grid" style="margin-top:12px">
          <label class="field">Search catalog
            <input id="bike-search" type="search" placeholder="Aventon, Lectric, Rad…" autocomplete="off">
          </label>
          <label class="field">Bike 1
            <select id="bike-1"></select>
          </label>
          <label class="field" id="bike-2-wrap" hidden>Bike 2
            <select id="bike-2"></select>
          </label>
        </div>
      </div>
      <form id="custom-mode" hidden onsubmit="return false">
        <div class="form-grid" style="margin-top:12px">
          <label class="field">Bike name
            <input id="custom-name" type="text" placeholder="My eBike">
          </label>
          <label class="field">Weight with battery (lbs)
            <input id="custom-weight" type="number" min="0" step="0.1" inputmode="decimal">
          </label>
          <label class="field">Weight without battery (lbs, optional)
            <input id="custom-weight-without" type="number" min="0" step="0.1" inputmode="decimal">
          </label>
          <label class="field">Tire width (inches)
            <input id="custom-tire" type="number" min="0" step="0.1" inputmode="decimal">
          </label>
          <label class="field">Wheelbase (inches, optional)
            <input id="custom-wheelbase" type="number" min="0" step="0.1" inputmode="decimal">
          </label>
          <label class="field">Wheel diameter (inches, optional)
            <input id="custom-wheel" type="number" min="0" step="0.1" inputmode="decimal">
          </label>
          <label class="field">Frame style
            <select id="custom-frame">
              <option value="step-over">Step-over</option>
              <option value="step-through">Step-through</option>
              <option value="folding">Folding</option>
              <option value="cargo-compact">Cargo / compact</option>
              <option value="moped-style">Moped-style</option>
            </select>
          </label>
          <label class="toggle-row"><input id="custom-fenders" type="checkbox"> Has stock fenders</label>
        </div>
      </form>
      <fieldset class="panel" style="margin:16px 0 0; padding:12px">
        <legend>Vehicle hitch receiver</legend>
        <label class="toggle-row"><input type="radio" name="hitch" id="hitch-2" data-hitch value="2" checked> 2" receiver</label>
        <label class="toggle-row"><input type="radio" name="hitch" id="hitch-125" data-hitch value="1.25"> 1.25" receiver</label>
      </fieldset>
      <label class="toggle-row"><input id="remove-battery" type="checkbox" checked> Willing to remove battery for transport?</label>
      <label class="toggle-row"><input id="fenders-1" type="checkbox"> Bike 1 has stock fenders</label>
      <label class="toggle-row" id="fenders-2-wrap" hidden><input id="fenders-2" type="checkbox"> Bike 2 has stock fenders</label>
      <p class="fine">Tongue weight is set by the vehicle, not the rack. Confirm the hitch class and tongue-weight rating in the owner’s manual before loading.</p>
      <p><a href="/tools/hitch-weight-calculator/">Check the weight</a> with the hitch weight calculator.</p>
    </section>
    <section>
      <div class="results-head">
        <h2>Ranked rack matches</h2>
        <p class="muted" id="bike-summary"></p>
      </div>
      ${affiliateBanner()}
      <div class="pills" role="group" aria-label="Result filters">
        <button type="button" class="pill" data-filter="ramp" aria-pressed="false">Ramp Included</button>
        <button type="button" class="pill" data-filter="fenderFriendly" aria-pressed="false">Fender-Friendly</button>
        <button type="button" class="pill" data-filter="rvApproved" aria-pressed="false">RV-Approved</button>
        <button type="button" class="pill" data-filter="hitch125" aria-pressed="false">Fits 1.25" Hitch</button>
      </div>
      <div id="results" aria-live="polite"></div>
    </section>
    <section class="panel">
      <h2>Browse verified pages</h2>
      <div class="grid-2">
        <div>
          <h3>40 eBikes</h3>
          <ul>${bikeLinks}</ul>
        </div>
        <div>
          <h3>15 hitch racks</h3>
          <ul>${rackLinks}</ul>
        </div>
      </div>
    </section>
    <script type="module" src="/assets/checker.mjs"></script>
  `;
  return layout({
    title: "eBike Hitch Rack Fitment Checker | eBikeRackFit",
    description:
      "Check whether your eBike or two eBikes fit a hitch rack with your receiver size, including battery-removed weight, fenders, fat tires, and unpublished-spec warnings.",
    canonical: `${SITE_ORIGIN}/`,
    current: "/",
    body,
  });
}

function bikesIndex() {
  const items = data.ebikes
    .map(
      (b) => `<li><a href="/bikes/${b.id}/"><span>${esc(bikeLabel(b))}</span><span class="muted">${
        b.weight_with_battery_lbs == null ? "Verify curb weight" : `${formatLbs(b.weight_with_battery_lbs)} lbs`
      }</span></a></li>`
    )
    .join("");
  return layout({
    title: "eBike Fitment Directory | eBikeRackFit",
    description: "Verified hitch-rack fitment pages for 40 US eBikes, including weight, tire width, wheelbase, fenders, and battery-removal math.",
    canonical: `${SITE_ORIGIN}/bikes/`,
    current: "/bikes/",
    body: `<section class="hero"><p class="kicker">Directory</p><h1>eBike fitment pages</h1><p class="lede">Each page uses the official published specs stored in the verified dataset.</p></section><ul class="dir-list">${items}</ul>`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "eBikes", item: `${SITE_ORIGIN}/bikes/` },
        ],
      },
    ],
  });
}

function racksIndex() {
  const items = data.racks
    .map(
      (r) =>
        `<li><a href="/racks/${r.id}/"><span>${esc(rackLabel(r))}</span><span class="muted">${esc(
          specValue(r.max_weight_per_bike_lbs_2in, " lb/bike")
        )}</span></a></li>`
    )
    .join("");
  return layout({
    title: "Hitch Rack Compatibility Directory | eBikeRackFit",
    description: "Compatibility matrices for 15 hitch racks against 40 verified eBike models.",
    canonical: `${SITE_ORIGIN}/racks/`,
    current: "/racks/",
    body: `<section class="hero"><p class="kicker">Directory</p><h1>Hitch rack pages</h1><p class="lede">Open a rack to see which of the 40 catalog eBikes fit, fit with a caveat, or do not fit.</p></section><ul class="dir-list">${items}</ul>`,
  });
}

function bikePage(bike) {
  const results = data.racks.map((rack) => ({
    rack,
    result: evaluateRack([bike], rack, { ...DEFAULT_OPTS, bikeCount: 1 }),
  }));
  const direct = results.filter((r) => r.result.status === "direct");
  const battery = results.filter((r) => r.result.bikeResults[0]?.weight.kind === "battery");
  const rows = results
    .map(
      ({ rack, result }) => `<tr>
        <td><a href="/racks/${rack.id}/">${esc(rackLabel(rack))}</a></td>
        <td>${statusBadge(result)}</td>
        <td>${resultReasonHtml(result, bike)}</td>
      </tr>`
    )
    .join("");
  const picks = direct
    .slice(0, 5)
    .map(
      ({ rack }) => `<article class="card"><h3>${esc(rackLabel(rack))}</h3>${rackCtas(rack)}</article>`
    )
    .join("");
  const batteryBlock = battery.length
    ? `<section class="panel"><h2>Battery-removal math</h2><ul>${battery
        .map(
          ({ rack, result }) =>
            `<li><a href="/racks/${rack.id}/">${esc(rackLabel(rack))}</a>: ${esc(
              stripSubjectPrefix(result.bikeResults[0].weight.message, bike)
            )}</li>`
        )
        .join("")}</ul></section>`
    : bike.weight_without_battery_lbs == null
      ? `<section class="panel"><h2>Battery-removal math</h2><p>Without-battery weight is not published for this model, so a rack that is overweight with the battery installed cannot be rescued by a calculated battery-off figure.</p></section>`
      : `<section class="panel"><h2>Battery-removal math</h2><p>${esc(bikeLabel(bike))} is ${formatLbs(
          bike.weight_with_battery_lbs
        )} lbs with battery and ${formatLbs(bike.weight_without_battery_lbs)} lbs without battery.</p></section>`;

  const faqs = bikeFaqs(bike, data.racks);

  const body = `
    <section class="hero">
      <p class="kicker">eBike fitment</p>
      <h1>Best Hitch Racks for the ${esc(bikeLabel(bike))} (Verified Fitment Matrix)</h1>
      <p class="quick-answer">${esc(bikeQuickAnswer(bike, data.racks))}</p>
      <p class="lede">Default matrix: 2" hitch, battery removal allowed, stock fenders as published. Change the controls to recompute.</p>
      <p><a href="/tools/hitch-weight-calculator/?bike=${esc(bike.id)}">Check the weight</a></p>
      ${archiveNote(bike.notes)}
    </section>
    ${bikeSpecCard(bike)}
    ${batteryBlock}
    <section class="panel">
      <h2>Fender and frame notes</h2>
      <p>${
        bike.has_stock_fenders
          ? "This model ships with stock fenders. Conditional or wheel-hook racks show a fender warning."
          : "Stock fenders are not included on this model."
      } Frame style is ${esc(bike.frame_style)}. Step-through, folding, cargo, and moped-style frames are checked against each rack’s step-through rule.</p>
    </section>
    <section class="panel" id="page-fitment">
      <h2>Fitment table for all 15 racks</h2>
      <div class="form-grid">
        <fieldset>
          <legend>Hitch size</legend>
          <label class="toggle-row"><input type="radio" name="page-hitch" value="2" checked> 2"</label>
          <label class="toggle-row"><input type="radio" name="page-hitch" value="1.25"> 1.25"</label>
        </fieldset>
        <div>
          <label class="toggle-row"><input id="page-remove-battery" type="checkbox" checked> Willing to remove battery</label>
          <label class="toggle-row"><input id="page-fenders" type="checkbox" ${bike.has_stock_fenders ? "checked" : ""}> Has stock fenders</label>
        </div>
      </div>
      <div class="table-wrap">
        <table class="matrix">
          <thead><tr><th>Rack</th><th>Status</th><th>Why</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
    <section class="panel">
      <h2>Direct-fit picks</h2>
      ${affiliateBanner()}
      ${picks || `<p>No rack is a direct fit under the default 2" / battery-removal settings. Check caveat rows for adapters, battery removal, or Verify flags.</p>`}
      <p><a href="/?bike=${esc(bike.id)}">Open this bike in the interactive checker</a></p>
    </section>
    ${faqSectionHtml(faqs, esc)}
    <script type="module" src="/assets/page.mjs"></script>
  `;

  return layout({
    title: `Best Hitch Racks for the ${bikeLabel(bike)} | eBikeRackFit`,
    description: `Verified hitch-rack fitment matrix for the ${bikeLabel(bike)}, including weight, tire width, wheelbase, fenders, and battery-removal cases.`,
    canonical: `${SITE_ORIGIN}/bikes/${bike.id}/`,
    current: "/bikes/",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "eBikes", item: `${SITE_ORIGIN}/bikes/` },
          { "@type": "ListItem", position: 3, name: bikeLabel(bike), item: `${SITE_ORIGIN}/bikes/${bike.id}/` },
        ],
      },
      faqPageJsonLd(faqs),
    ],
    body,
  }).replace("<body>", `<body data-bike-id="${esc(bike.id)}">`);
}

function rackPage(rack) {
  const rowsData = evaluateAllBikes(data.ebikes, rack, { ...DEFAULT_OPTS, bikeCount: 1 });
  const rows = rowsData
    .map(
      ({ bike, result }) => `<tr>
        <td><a href="/bikes/${bike.id}/">${esc(bikeLabel(bike))}</a></td>
        <td>${bike.weight_with_battery_lbs == null ? "Verify curb weight" : `${formatLbs(bike.weight_with_battery_lbs)} lbs`}</td>
        <td>${statusBadge(result)}</td>
        <td>${resultReasonHtml(result, bike)}</td>
      </tr>`
    )
    .join("");
  const faqs = rackFaqs(rack, data.ebikes);
  const body = `
    <section class="hero">
      <p class="kicker">Rack compatibility</p>
      <h1>Which eBikes Fit the ${esc(rackLabel(rack))}? (40-Model Compatibility Matrix)</h1>
      <p class="lede">Default matrix: 2" hitch, battery removal allowed, stock fenders as published for each bike.</p>
      <p><a href="/tools/hitch-weight-calculator/?rack=${esc(rack.id)}">Check the weight</a></p>
      ${archiveNote(rack.notes)}
    </section>
    ${rackSpecCard(rack)}
    ${affiliateBanner()}
    <section class="panel" id="page-fitment">
      <h2>40-model compatibility matrix</h2>
      <div class="form-grid">
        <label class="field">Filter bikes
          <input id="bike-query" type="search" placeholder="Search brand or model">
        </label>
        <label class="field">Status
          <select id="bike-filter">
            <option value="all">All</option>
            <option value="fit">Fit</option>
            <option value="conditional">Conditional</option>
            <option value="no-fit">No Fit</option>
          </select>
        </label>
        <fieldset>
          <legend>Hitch size</legend>
          <label class="toggle-row"><input type="radio" name="page-hitch" value="2" checked> 2"</label>
          <label class="toggle-row"><input type="radio" name="page-hitch" value="1.25"> 1.25"</label>
        </fieldset>
        <label class="toggle-row"><input id="page-remove-battery" type="checkbox" checked> Willing to remove battery</label>
      </div>
      <div class="table-wrap">
        <table class="matrix">
          <thead><tr><th>eBike</th><th>Weight</th><th>Status</th><th>Why</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
    ${faqSectionHtml(faqs, esc)}
    <script type="module" src="/assets/page.mjs"></script>
  `;
  return layout({
    title: `Which eBikes Fit the ${rackLabel(rack)}? | eBikeRackFit`,
    description: `Verified 40-model compatibility matrix for the ${rackLabel(rack)}, including adapters, hitch size, fenders, and unpublished-spec warnings.`,
    canonical: `${SITE_ORIGIN}/racks/${rack.id}/`,
    current: "/racks/",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Racks", item: `${SITE_ORIGIN}/racks/` },
          { "@type": "ListItem", position: 3, name: rackLabel(rack), item: `${SITE_ORIGIN}/racks/${rack.id}/` },
        ],
      },
      faqPageJsonLd(faqs),
    ],
    body,
  }).replace("<body>", `<body data-rack-id="${esc(rack.id)}">`);
}

function calculatorPage() {
  const embedSnippet = `<iframe src="${SITE_ORIGIN}/tools/hitch-weight-calculator/?embed=1" title="eBike hitch weight calculator from eBikeRackFit" width="100%" height="920" style="border:1px solid #d5ddd7;border-radius:12px" loading="lazy"></iframe>
<p>Hitch weight calculator by <a href="${SITE_ORIGIN}/tools/hitch-weight-calculator/">eBikeRackFit</a></p>`;
  const body = `
    <section class="hero">
      <p class="kicker">Hitch weight calculator</p>
      <h1>Will this eBike load stay within the rack and hitch ratings?</h1>
      <p class="lede">Pick one or two catalog eBikes, a hitch rack, and your receiver size. The calculator totals published bike weights plus rack weight, then checks per-bike limits, rack capacity, and an optional vehicle tongue-weight rating.</p>
    </section>
    <section class="panel" aria-labelledby="calc-form-heading">
      <h2 id="calc-form-heading">Load inputs</h2>
      <div class="count-tabs" role="group" aria-label="Bike count">
        <button type="button" class="tab" data-count="1" aria-pressed="true">1 Bike</button>
        <button type="button" class="tab" data-count="2" aria-pressed="false">2 Bikes</button>
      </div>
      <div class="form-grid" style="margin-top:12px">
        <label class="field" for="bike-1">Bike 1
          <select id="bike-1"></select>
        </label>
        <label class="field" id="bike-2-wrap" for="bike-2" hidden>Bike 2
          <select id="bike-2"></select>
        </label>
        <label class="field" for="weight-1">Bike 1 weight (lb)
          <input id="weight-1" type="number" min="0" step="0.1" inputmode="decimal" autocomplete="off">
          <span class="fine" id="weight-1-kg">kg shown when a weight is known</span>
          <span class="fine" id="weight-1-note">Pick a bike to pre-fill weight</span>
        </label>
        <label class="field" id="weight-2-wrap" for="weight-2" hidden>Bike 2 weight (lb)
          <input id="weight-2" type="number" min="0" step="0.1" inputmode="decimal" autocomplete="off">
          <span class="fine" id="weight-2-kg">kg shown when a weight is known</span>
          <span class="fine" id="weight-2-note">Pick a bike to pre-fill weight</span>
        </label>
        <label class="field" for="rack-select">Hitch rack
          <select id="rack-select"></select>
        </label>
        <label class="field" for="rack-weight">Rack weight (lb)
          <input id="rack-weight" type="number" min="0" step="0.1" inputmode="decimal" autocomplete="off">
          <span class="fine" id="rack-weight-kg">kg shown when a weight is known</span>
          <span class="fine" id="rack-weight-note">Pick a rack to pre-fill weight and capacity</span>
        </label>
      </div>
      <p class="fine" id="rack-limits"></p>
      <fieldset class="panel tight">
        <legend>Vehicle hitch receiver</legend>
        <label class="toggle-row"><input type="radio" name="hitch" id="hitch-2" data-hitch value="2" checked> 2" receiver</label>
        <label class="toggle-row"><input type="radio" name="hitch" id="hitch-125" data-hitch value="1.25"> 1.25" receiver</label>
      </fieldset>
      <label class="field" for="tongue-weight">Vehicle tongue-weight rating (lb, optional)
        <input id="tongue-weight" type="number" min="0" step="1" inputmode="decimal" autocomplete="off" placeholder="From the owner's manual or hitch sticker">
      </label>
      <label class="toggle-row"><input id="remove-battery" type="checkbox"> Remove batteries and subtract each published battery weight</label>
      <p class="fine">Manual weight overrides stay in pounds. Kilograms are shown for reference. Unpublished dataset values stay marked for manufacturer verification.</p>
    </section>
    <section class="panel" aria-labelledby="calc-result-heading">
      <h2 id="calc-result-heading">Result</h2>
      <div id="calc-live" class="sr-only" aria-live="polite"></div>
      <div id="calc-results" aria-live="polite">
        <div class="empty">Select an eBike and a hitch rack to calculate the load.</div>
      </div>
      <noscript><p class="note">This calculator needs JavaScript to total the selected bikes and rack. The published weights and limits are also listed on each bike and rack page.</p></noscript>
    </section>
    <section class="panel" aria-labelledby="embed-heading">
      <h2 id="embed-heading">Embed this calculator</h2>
      <p>Copy this snippet to embed the calculator. Please keep the credit link to ebikerackfit.com.</p>
      <label class="field" for="embed-snippet">Embed code
        <textarea id="embed-snippet" readonly rows="5">${esc(embedSnippet)}</textarea>
      </label>
      <div class="cta-row">
        <button type="button" class="btn secondary" id="copy-embed">Copy embed code</button>
      </div>
    </section>
    <script type="module" src="/assets/calculator.mjs"></script>
  `;
  return layout({
    title: "eBike Hitch Weight Calculator | eBikeRackFit",
    description:
      "Add catalog eBike weights, rack weight, hitch size, and an optional vehicle tongue-weight rating. See pass, close-to-limit, or over-limit results from published specs.",
    canonical: `${SITE_ORIGIN}/tools/hitch-weight-calculator/`,
    current: "/tools/hitch-weight-calculator/",
    body,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "eBike Hitch Weight Calculator",
        url: `${SITE_ORIGIN}/tools/hitch-weight-calculator/`,
        applicationCategory: "UtilityApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
  });
}

function methodologyPage() {
  return layout({
    title: "Fitment Methodology | eBikeRackFit",
    description: "How eBikeRackFit compares published eBike specs to hitch-rack limits, including battery removal, null values, and tongue weight.",
    canonical: `${SITE_ORIGIN}/methodology/`,
    current: "/methodology/",
    body: `
      <section class="hero">
        <p class="kicker">Methodology</p>
        <h1>How fitment math works</h1>
        <p class="lede">Every pass, caveat, and fail is computed from the verified dataset. No weight, wheelbase, tire width, hitch limit, ASIN, or URL is estimated.</p>
      </section>
      <section class="panel">
        <h2>Checks</h2>
        <ol>
          <li>Hitch size must be listed on the rack. A 2"-only rack fails a 1.25" receiver.</li>
          <li>Per-bike weight uses the hitch-specific tray limit. If that limit is unpublished, the result is Verify, never Direct Fit.</li>
          <li>If the bike is over the tray limit with the battery and at or under it without the battery, the result is Fits (Battery Removed) when battery removal is allowed.</li>
          <li>Two-bike checks add the loaded weights and compare them with the rack’s total capacity, including cases where the total is lower than twice the tray rating.</li>
          <li>Tire width uses the standard max first, then the optional fat-tire kit max. A required kit is Fits with Adapter and names the kit.</li>
          <li>Wheelbase and tire limits that are null on either side produce a Verify wheelbase / tire width caution.</li>
          <li>Open frames — step-through, folding, cargo, and moped-style — follow the rack’s step-through rule. Adapter-required and adapter-recommended results name the adapter when the dataset lists one.</li>
          <li>If the bike has stock fenders and the rack is not marked fender-compatible yes, the result carries a fender warning and cannot be Direct Fit.</li>
        </ol>
      </section>
      <section class="panel">
        <h2>Null values</h2>
        <p>If a manufacturer did not publish a value, or published sources conflicted, the field stays empty. Missing curb weight is shown as “Verify curb weight (manufacturer does not publish).” Missing wheelbase or tire limits never become a silent pass.</p>
      </section>
      <section class="panel">
        <h2>Tongue weight</h2>
        <p>Rack capacity is not the same as vehicle tongue-weight rating. After the bikes fit the rack, confirm the receiver class and tongue-weight limit in the vehicle manual. This site does not store vehicle ratings.</p>
      </section>
      <section class="panel">
        <h2>Safety and fitment disclaimer</h2>
        <p>${esc(SAFETY_DISCLAIMER)}</p>
      </section>
      <section class="panel">
        <h2>Data verification</h2>
        <p>The v1 dataset was compiled on ${esc(data.meta.generated)} from official manufacturer pages. Discontinued models keep the official manufacturer URL, and the page notes when those specs were read from an archived snapshot. Amazon buy buttons appear only when a matching product listing was confirmed. REI links are shown when a matching product URL was found.</p>
        <p><a href="/data/fitment.json">Inspect /data/fitment.json</a></p>
      </section>
    `,
  });
}

function privacyPage() {
  return layout({
    title: "Privacy Policy | eBikeRackFit",
    description:
      "Privacy policy for eBikeRackFit: no user accounts, Google Analytics 4 for aggregate page views and outbound retailer clicks, hosting logs, and outbound affiliate cookies.",
    canonical: `${SITE_ORIGIN}/privacy/`,
    current: "",
    body: `
      <section class="hero">
        <p class="kicker">Legal</p>
        <h1>Privacy Policy</h1>
        <p class="lede">eBikeRackFit is a static informational site. This page describes what happens when you use it.</p>
      </section>
      <section class="panel">
        <h2>No accounts and no personal data by default</h2>
        <p>eBikeRackFit does not offer user accounts, newsletters, or comment forms. The fitment checker runs in your browser. Bike choices, hitch size, and battery or fender toggles stay on your device and are not sent to eBikeRackFit as a profile.</p>
      </section>
      <section class="panel">
        <h2>Hosting and server logs</h2>
        <p>The site is served as static files. The hosting provider may keep standard access logs such as IP address, browser user agent, requested URL, and time of request. Those logs are used to operate and secure the site.</p>
      </section>
      <section class="panel">
        <h2>Google Analytics 4</h2>
        <p>eBikeRackFit uses Google Analytics 4 to measure aggregate page views and outbound retailer link clicks. This site does not use ad networks or retargeting pixels. Google Analytics may process information such as pages visited, device and browser type, approximate location derived from IP address, and the retailer links you click, including the destination URL and link text. You can block this measurement with browser privacy controls or Google's Analytics Opt-out Browser Add-on at <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener" target="_blank">https://tools.google.com/dlpage/gaoptout</a>.</p>
      </section>
      <section class="panel">
        <h2>Outbound links and affiliate cookies</h2>
        <p>Amazon product links are tagged as an Amazon Associate. If you follow an Amazon link, Amazon may set cookies under the Amazon Associates program. Other outbound links, including REI and manufacturer pages, leave this site. Those retailers, and any affiliate network they use, which may include Amazon Associates or AvantLink, may set cookies according to their own policies. eBikeRackFit currently tags Amazon product links only. REI and manufacturer links on this site are not tagged with an AvantLink tracking code.</p>
        <p>${DISCLOSURE}</p>
      </section>
      <section class="panel">
        <h2>Fitment information</h2>
        <p>${esc(SAFETY_DISCLAIMER)}</p>
      </section>
      <section class="panel">
        <h2>Corrections</h2>
        <p>To request a spec correction, use the note on the <a href="/about/">About</a> page. Include the bike or rack id, the field name, the official source URL, and the quoted spec line. Do not send personal information beyond what is needed to identify the published spec.</p>
      </section>
    `,
  });
}

function termsPage() {
  return layout({
    title: "Terms of Use | eBikeRackFit",
    description:
      "Terms of use for eBikeRackFit, including the informational fitment disclaimer, affiliate links, and trademark notice.",
    canonical: `${SITE_ORIGIN}/terms/`,
    current: "",
    body: `
      <section class="hero">
        <p class="kicker">Legal</p>
        <h1>Terms of Use</h1>
        <p class="lede">By using eBikeRackFit you agree to these terms. If you do not agree, do not use the site.</p>
      </section>
      <section class="panel">
        <h2>Informational use only</h2>
        <p>${esc(SAFETY_DISCLAIMER)}</p>
        <p>Fitment results compare published manufacturer specs stored in the site dataset. They are not a guarantee that a bike will load, clear, or remain legal on your vehicle. You are responsible for confirming hitch class, tongue weight, rear clearance, and the current bike and rack manuals before you drive.</p>
      </section>
      <section class="panel">
        <h2>No warranty</h2>
        <p>The site is provided as-is. Specs can change after a page is published. Unpublished values are shown as Verify and are not treated as a pass. eBikeRackFit is not liable for loading decisions, vehicle damage, injury, or purchase decisions made from these pages.</p>
      </section>
      <section class="panel">
        <h2>Affiliate links</h2>
        <p>${DISCLOSURE} Amazon buttons appear only when a verified product listing is on file. MSRP figures, when shown, are reference prices, not live checkout prices.</p>
      </section>
      <section class="panel">
        <h2>Trademarks</h2>
        <p>${esc(TRADEMARK_NOTICE)}</p>
      </section>
      <section class="panel">
        <h2>Corrections</h2>
        <p>If a published manufacturer spec differs from a value on this site, follow the correction note on the <a href="/about/">About</a> page. See also the <a href="/privacy/">Privacy Policy</a>.</p>
      </section>
    `,
  });
}

function aboutPage() {
  return layout({
    title: "About eBikeRackFit",
    description: "About eBikeRackFit, FTC affiliate disclosure, and how to request a spec correction.",
    canonical: `${SITE_ORIGIN}/about/`,
    current: "/about/",
    body: `
      <section class="hero">
        <p class="kicker">About</p>
        <h1>About eBikeRackFit</h1>
        <p class="lede">eBikeRackFit is a static lookup tool for US eBike owners comparing a specific bike, or two bikes, with a hitch rack and receiver size.</p>
      </section>
      <section class="panel">
        <h2>Affiliate disclosure</h2>
        <p>${DISCLOSURE} Amazon links use the tag <code>${esc(AMAZON_TAG)}</code> and appear only when the dataset has a verified ASIN. MSRP figures, when present, are reference tiers, not live checkout prices.</p>
      </section>
      <section class="panel">
        <h2>Safety and fitment disclaimer</h2>
        <p>${esc(SAFETY_DISCLAIMER)}</p>
      </section>
      <section class="panel">
        <h2>Trademarks</h2>
        <p>${esc(TRADEMARK_NOTICE)}</p>
      </section>
      <section class="panel">
        <h2>Corrections</h2>
        <p>If a published manufacturer spec differs from a value on this site, send the bike or rack id, the field name, the official source URL, and the quoted spec line. Corrections are applied only when the official source publishes the replacement number. Unpublished values stay unpublished. See <a href="/privacy/">Privacy</a> and <a href="/terms/">Terms</a>.</p>
      </section>
    `,
  });
}

function llmsTxt() {
  return `# eBikeRackFit

> Verified eBike-to-hitch-rack fitment lookup for US owners.

eBikeRackFit answers whether one or two specific eBikes fit a hitch rack with a 2" or 1.25" receiver, including battery-removed weight, fat-tire kits, step-through adapters, fender warnings, and unpublished-spec Verify flags.

## Dataset
- Raw structured data: ${SITE_ORIGIN}/data/fitment.json
- 40 eBikes and 15 hitch racks
- Null means the official source did not publish the value
- Amazon links use tag ${AMAZON_TAG} only when amazon_asin is present

## Key pages
- Checker: ${SITE_ORIGIN}/
- Hitch weight calculator: ${SITE_ORIGIN}/tools/hitch-weight-calculator/
- eBikes: ${SITE_ORIGIN}/bikes/
- Racks: ${SITE_ORIGIN}/racks/
- Methodology: ${SITE_ORIGIN}/methodology/
- About: ${SITE_ORIGIN}/about/
- Privacy: ${SITE_ORIGIN}/privacy/
- Terms: ${SITE_ORIGIN}/terms/

## Citation
Cite the bike or rack page and the official source_url / official_url stored on that record. Do not treat null fields as confirmed measurements.
`;
}

function robotsTxt() {
  return `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Googlebot
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Bytespider
Allow: /

User-agent: CCBot
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
}

function sitemapXml(urls) {
  const body = urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

function build() {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(join(dist, "assets"), { recursive: true });
  mkdirSync(join(dist, "data"), { recursive: true });

  write("index.html", homepage());
  write("bikes/index.html", bikesIndex());
  write("racks/index.html", racksIndex());
  write("tools/hitch-weight-calculator/index.html", calculatorPage());
  write("methodology/index.html", methodologyPage());
  write("about/index.html", aboutPage());
  write("privacy/index.html", privacyPage());
  write("terms/index.html", termsPage());

  const urls = [
    `${SITE_ORIGIN}/`,
    `${SITE_ORIGIN}/bikes/`,
    `${SITE_ORIGIN}/racks/`,
    `${SITE_ORIGIN}/tools/hitch-weight-calculator/`,
    `${SITE_ORIGIN}/methodology/`,
    `${SITE_ORIGIN}/about/`,
    `${SITE_ORIGIN}/privacy/`,
    `${SITE_ORIGIN}/terms/`,
    `${SITE_ORIGIN}/data/fitment.json`,
    `${SITE_ORIGIN}/llms.txt`,
  ];

  for (const bike of data.ebikes) {
    write(`bikes/${bike.id}/index.html`, bikePage(bike));
    urls.push(`${SITE_ORIGIN}/bikes/${bike.id}/`);
  }
  for (const rack of data.racks) {
    write(`racks/${rack.id}/index.html`, rackPage(rack));
    urls.push(`${SITE_ORIGIN}/racks/${rack.id}/`);
  }

  write("sitemap.xml", sitemapXml(urls));
  write("robots.txt", robotsTxt());
  write("llms.txt", llmsTxt());
  write("CNAME", "ebikerackfit.com\n");
  write(".nojekyll", "");
  writeFileSync(join(dist, "data/fitment.json"), readFileSync(join(root, "data/fitment-data.json")));
  cpSync(join(root, "src/styles.css"), join(dist, "assets/styles.css"));
  cpSync(join(root, "src/favicon.svg"), join(dist, "favicon.svg"));
  cpSync(join(root, "src/fitment.mjs"), join(dist, "assets/fitment.mjs"));
  cpSync(join(root, "src/copy.mjs"), join(dist, "assets/copy.mjs"));
  cpSync(join(root, "src/checker.mjs"), join(dist, "assets/checker.mjs"));
  cpSync(join(root, "src/page.mjs"), join(dist, "assets/page.mjs"));
  cpSync(join(root, "src/hitch-weight.mjs"), join(dist, "assets/hitch-weight.mjs"));
  cpSync(join(root, "src/calculator.mjs"), join(dist, "assets/calculator.mjs"));

  const publicDir = join(root, "public");
  rmSync(publicDir, { recursive: true, force: true });
  cpSync(dist, publicDir, { recursive: true });

  const htmlCount = urls.filter((u) => u.endsWith("/")).length;
  console.log(`Built ${htmlCount} HTML pages and ${urls.length} sitemap URLs into dist/ and public/`);
}

build();
