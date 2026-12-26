import {
  evaluateAllRacks,
  bikeLabel,
  rackLabel,
  amazonUrl,
  formatLbs,
  customBikeFromForm,
  rackMatchesFilters,
  isDiscontinuedNote,
} from "./fitment.mjs";
import { stripSubjectPrefix } from "./copy.mjs";

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const state = {
  data: null,
  mode: "catalog",
  bikeCount: 1,
  bike1: "",
  bike2: "",
  hitch: 2,
  removeBattery: true,
  fenders1: false,
  fenders2: false,
  filters: { ramp: false, fenderFriendly: false, rvApproved: false, hitch125: false },
};

function $(id) {
  return document.getElementById(id);
}

function bikeById(id) {
  return state.data.ebikes.find((b) => b.id === id) || null;
}

function fillSelect(select, selected) {
  const brands = [...new Set(state.data.ebikes.map((b) => b.brand))];
  select.innerHTML = `<option value="">Select an eBike</option>`;
  for (const brand of brands) {
    const group = document.createElement("optgroup");
    group.label = brand;
    for (const bike of state.data.ebikes.filter((b) => b.brand === brand)) {
      const opt = document.createElement("option");
      opt.value = bike.id;
      opt.textContent = bike.model;
      group.appendChild(opt);
    }
    select.appendChild(group);
  }
  if (selected) select.value = selected;
}

function applyBikeDefaults() {
  const b1 = bikeById(state.bike1);
  const b2 = bikeById(state.bike2);
  if (b1) {
    state.fenders1 = Boolean(b1.has_stock_fenders);
    $("fenders-1").checked = state.fenders1;
  }
  if (b2) {
    state.fenders2 = Boolean(b2.has_stock_fenders);
    $("fenders-2").checked = state.fenders2;
  }
}

function selectedBikes() {
  if (state.mode === "custom") {
    return [
      customBikeFromForm({
        name: $("custom-name").value,
        weight: $("custom-weight").value,
        weightWithout: $("custom-weight-without").value,
        tireWidth: $("custom-tire").value,
        wheelbase: $("custom-wheelbase").value,
        wheelDiameter: $("custom-wheel").value,
        frameStyle: $("custom-frame").value,
        hasFenders: $("custom-fenders").checked,
      }),
    ];
  }
  const bikes = [];
  const b1 = bikeById(state.bike1);
  if (b1) bikes.push(b1);
  if (state.bikeCount === 2) {
    const b2 = bikeById(state.bike2);
    if (b2) bikes.push(b2);
  }
  return bikes;
}

function ctaHtml(rack) {
  const bits = [];
  const amazon = amazonUrl(rack.amazon_asin, state.data.meta.amazon_tag);
  if (amazon) {
    bits.push(`<a class="btn primary" href="${amazon}" rel="nofollow sponsored noopener" target="_blank">Check Price on Amazon</a>`);
  }
  if (rack.rei_url) {
    bits.push(`<a class="btn secondary" href="${rack.rei_url}" rel="noopener" target="_blank">View at REI</a>`);
  }
  bits.push(`<a class="btn secondary" href="${rack.official_url}" rel="noopener" target="_blank">Official Specs / Manufacturer</a>`);
  bits.push(`<a class="btn secondary" href="/racks/${rack.id}/">Rack fitment page</a>`);
  const msrp =
    rack.msrp_usd != null
      ? `<p class="fine">MSRP reference: $${rack.msrp_usd} (not a live retail price)</p>`
      : "";
  return `${msrp}<div class="cta-row">${bits.join("")}</div>`;
}

function weightBar(result) {
  const bikes = result.bikeResults.length;
  if (result.combinedWeight == null || result.totalLimit == null) {
    return `<p class="weight-label">${bikes > 1 ? "Combined weight" : "Loaded weight"}: verify — a required weight or capacity is unpublished.</p>`;
  }
  const pct = Math.min(100, Math.round((result.combinedWeight / result.totalLimit) * 100));
  const over = result.combinedWeight > result.totalLimit;
  return `
    <div class="weight-bar ${over ? "over" : ""}" aria-hidden="true"><span style="width:${pct}%"></span></div>
    <p class="weight-label">${formatLbs(result.combinedWeight)} / ${formatLbs(result.totalLimit)} lbs total capacity</p>
  `;
}

function cardHtml(result, bikes) {
  const rack = result.rack;
  const badges = result.badges
    .map((b) => `<span class="badge ${esc(b.type)}">${esc(b.label)}</span>`)
    .join("");
  const reasons = (result.status === "fail" ? result.fails : result.caveats)
    .map((r) => `<li>${esc(bikes.length === 1 ? stripSubjectPrefix(r, bikes[0]) : r)}</li>`)
    .join("");
  const archive = isDiscontinuedNote(rack.notes)
    ? `<p class="archive-note">Discontinued model (specs from official archive)</p>`
    : "";
  const flags = [
    rack.includes_ramp ? "Ramp included" : null,
    rack.fender_compatible === "yes" ? "Fender-friendly" : null,
    rack.rv_approved === "yes" ? "RV-approved" : rack.rv_approved === "conditional" ? "RV-conditional" : null,
    (rack.hitch_sizes_in || []).includes(1.25) ? 'Fits 1.25" hitch' : '2" hitch only',
  ]
    .filter(Boolean)
    .join(" · ");
  return `
    <article class="card" data-rack="${rack.id}" data-status="${result.status}">
      <div class="card-top">
        <div>
          <h3>${esc(rackLabel(rack))}</h3>
          <p class="meta-line">${esc(flags)}</p>
          ${archive}
        </div>
        <span class="badge ${result.status === "direct" ? "direct" : result.status === "caveat" ? "caveat" : "fail"}">${
          result.status === "direct" ? "Direct Fit" : result.status === "caveat" ? "Caveat" : "Does Not Fit"
        }</span>
      </div>
      <div class="badge-row">${badges}</div>
      ${reasons ? `<ul class="reasons">${reasons}</ul>` : ""}
      ${weightBar(result)}
      ${ctaHtml(rack)}
    </article>
  `;
}

function render() {
  const bikes = selectedBikes();
  const mount = $("results");
  if (!bikes.length || (state.mode === "catalog" && state.bikeCount === 2 && bikes.length < 2)) {
    mount.innerHTML = `<div class="empty">Select ${state.bikeCount === 2 ? "two eBikes" : "an eBike"} to see ranked hitch-rack matches.</div>`;
    $("bike-summary").textContent = "";
    return;
  }

  const fenders = {};
  if (state.mode === "catalog") {
    if (bikes[0]) fenders[bikes[0].id] = $("fenders-1").checked;
    if (bikes[1]) fenders[bikes[1].id] = $("fenders-2").checked;
  }

  const options = {
    hitchSizeIn: Number(state.hitch),
    removeBattery: $("remove-battery").checked,
    fenders,
    bikeCount: bikes.length,
  };

  let results = evaluateAllRacks(bikes, state.data.racks, options);
  results = results.filter((r) => rackMatchesFilters(r.rack, state.filters));

  const direct = results.filter((r) => r.status === "direct");
  const caveat = results.filter((r) => r.status === "caveat");
  const fail = results.filter((r) => r.status === "fail");

  const names = bikes.map(bikeLabel).join(" + ");
  $("bike-summary").textContent = `${names} · ${state.hitch}" hitch · battery removal ${options.removeBattery ? "on" : "off"}`;

  mount.innerHTML = `
    <section class="group" aria-labelledby="direct-heading">
      <h2 id="direct-heading">Direct Fit <span class="muted">(${direct.length})</span></h2>
      <div class="cards">${direct.map((r) => cardHtml(r, bikes)).join("") || `<div class="empty">No direct-fit racks for this combination.</div>`}</div>
    </section>
    <section class="group" aria-labelledby="caveat-heading">
      <h2 id="caveat-heading">Fits with Caveat / Adapter / Battery Removed <span class="muted">(${caveat.length})</span></h2>
      <div class="cards">${caveat.map((r) => cardHtml(r, bikes)).join("") || `<div class="empty">No caveat matches.</div>`}</div>
    </section>
    <section class="group">
      <details class="fail-group">
        <summary>Does Not Fit (${fail.length})</summary>
        <div class="cards" style="margin-top:12px">${fail.map((r) => cardHtml(r, bikes)).join("") || `<div class="empty">Every listed rack can carry this load with the current settings, or needs verification.</div>`}</div>
      </details>
    </section>
  `;
}

function syncUi() {
  $("catalog-mode").hidden = state.mode !== "catalog";
  $("custom-mode").hidden = state.mode !== "custom";
  $("bike-2-wrap").hidden = state.bikeCount !== 2 || state.mode !== "catalog";
  $("fenders-2-wrap").hidden = state.bikeCount !== 2 || state.mode !== "catalog";
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.mode === state.mode));
  });
  document.querySelectorAll("[data-count]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(Number(btn.dataset.count) === state.bikeCount));
  });
}

function bind() {
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      syncUi();
      render();
    });
  });
  document.querySelectorAll("[data-count]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.bikeCount = Number(btn.dataset.count);
      syncUi();
      render();
    });
  });
  $("bike-1").addEventListener("change", () => {
    state.bike1 = $("bike-1").value;
    applyBikeDefaults();
    render();
  });
  $("bike-2").addEventListener("change", () => {
    state.bike2 = $("bike-2").value;
    applyBikeDefaults();
    render();
  });
  $("bike-search").addEventListener("input", () => {
    const q = $("bike-search").value.trim().toLowerCase();
    for (const select of [$("bike-1"), $("bike-2")]) {
      for (const opt of select.querySelectorAll("option")) {
        if (!opt.value) continue;
        const bike = bikeById(opt.value);
        const hay = `${bike.brand} ${bike.model} ${bike.category}`.toLowerCase();
        opt.hidden = Boolean(q) && !hay.includes(q);
      }
    }
  });
  document.querySelectorAll("[data-hitch]").forEach((input) => {
    input.addEventListener("change", () => {
      state.hitch = Number(input.value);
      render();
    });
  });
  $("remove-battery").addEventListener("change", render);
  $("fenders-1").addEventListener("change", render);
  $("fenders-2").addEventListener("change", render);
  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.filter;
      state.filters[key] = !state.filters[key];
      btn.setAttribute("aria-pressed", String(state.filters[key]));
      render();
    });
  });
  $("preset-aventure-level").addEventListener("click", () => {
    state.mode = "catalog";
    state.bikeCount = 2;
    state.bike1 = "aventon-aventure-2-step-over";
    state.bike2 = "aventon-level-2";
    $("bike-1").value = state.bike1;
    $("bike-2").value = state.bike2;
    applyBikeDefaults();
    syncUi();
    render();
  });
  $("preset-xp3").addEventListener("click", () => {
    state.mode = "catalog";
    state.bikeCount = 2;
    state.bike1 = "lectric-xp-3-0";
    state.bike2 = "lectric-xp-3-0";
    $("bike-1").value = state.bike1;
    $("bike-2").value = state.bike2;
    applyBikeDefaults();
    syncUi();
    render();
  });
  $("custom-mode").addEventListener("input", render);
  $("custom-mode").addEventListener("change", render);
}

function applyQuery() {
  const params = new URLSearchParams(location.search);
  if (params.get("bike") && bikeById(params.get("bike"))) {
    state.bike1 = params.get("bike");
    $("bike-1").value = state.bike1;
  }
  if (params.get("bike2") && bikeById(params.get("bike2"))) {
    state.bikeCount = 2;
    state.bike2 = params.get("bike2");
    $("bike-2").value = state.bike2;
  }
  if (params.get("hitch") === "1.25") {
    state.hitch = 1.25;
    $("hitch-125").checked = true;
  }
  if (params.get("battery") === "0") {
    state.removeBattery = false;
    $("remove-battery").checked = false;
  }
  applyBikeDefaults();
}

async function init() {
  const res = await fetch("/data/fitment.json");
  state.data = await res.json();
  fillSelect($("bike-1"));
  fillSelect($("bike-2"));
  bind();
  applyQuery();
  syncUi();
  render();
}

init().catch((err) => {
  $("results").innerHTML = `<div class="empty">Could not load fitment data. ${err.message}</div>`;
});
