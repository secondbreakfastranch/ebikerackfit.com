import { rackLabel } from "./fitment.mjs";
import {
  computeHitchWeight,
  formatKg,
  formatWeightPair,
  parsePositiveNumber,
  resultAnnouncement,
  UNPUBLISHED,
} from "./hitch-weight.mjs";

const state = {
  data: null,
  bikeCount: 1,
  bike1: "",
  bike2: "",
  rack: "",
  hitch: 2,
  tongue: "",
  removeBattery: false,
  w1: "",
  w2: "",
  rackWeight: "",
  lastEventKey: "",
};

function $(id) {
  return document.getElementById(id);
}

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function bikeById(id) {
  return state.data.ebikes.find((b) => b.id === id) || null;
}

function rackById(id) {
  return state.data.racks.find((r) => r.id === id) || null;
}

function fillBikeSelect(select, selected) {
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

function fillRackSelect(select, selected) {
  select.innerHTML = `<option value="">Select a hitch rack</option>`;
  for (const rack of state.data.racks) {
    const opt = document.createElement("option");
    opt.value = rack.id;
    opt.textContent = rackLabel(rack);
    select.appendChild(opt);
  }
  if (selected) select.value = selected;
}

function kgHint(lbs) {
  const kg = formatKg(lbs);
  return kg ? `${kg}` : "kg shown when a weight is known";
}

function publishedBikeWeight(bike) {
  return bike?.weight_with_battery_lbs ?? null;
}

function publishedRackWeight(rack) {
  if (!rack) return null;
  return rack.weight_lbs ?? rack.rack_weight_lbs ?? null;
}

function syncPrefills({ resetOverrides = false } = {}) {
  const bike1 = bikeById(state.bike1);
  const bike2 = bikeById(state.bike2);
  const rack = rackById(state.rack);

  if (resetOverrides || $("weight-1").dataset.locked !== "1") {
    const w = publishedBikeWeight(bike1);
    $("weight-1").value = w == null ? "" : String(w);
    $("weight-1").dataset.locked = "0";
  }
  if (resetOverrides || $("weight-2").dataset.locked !== "1") {
    const w = publishedBikeWeight(bike2);
    $("weight-2").value = w == null ? "" : String(w);
    $("weight-2").dataset.locked = "0";
  }
  if (resetOverrides || $("rack-weight").dataset.locked !== "1") {
    const w = publishedRackWeight(rack);
    $("rack-weight").value = w == null ? "" : String(w);
    $("rack-weight").dataset.locked = "0";
  }

  $("weight-1-kg").textContent = kgHint(parsePositiveNumber($("weight-1").value));
  $("weight-2-kg").textContent = kgHint(parsePositiveNumber($("weight-2").value));
  $("rack-weight-kg").textContent = kgHint(parsePositiveNumber($("rack-weight").value));

  const bike1Missing = bike1 && publishedBikeWeight(bike1) == null;
  const bike2Missing = bike2 && publishedBikeWeight(bike2) == null;
  $("weight-1-note").textContent = bike1Missing
    ? UNPUBLISHED
    : bike1
      ? `Dataset curb weight: ${bike1.weight_with_battery_lbs} lb`
      : "Pick a bike to pre-fill weight";
  $("weight-2-note").textContent = bike2Missing
    ? UNPUBLISHED
    : bike2
      ? `Dataset curb weight: ${bike2.weight_with_battery_lbs} lb`
      : "Pick a bike to pre-fill weight";

  if (!rack) {
    $("rack-weight-note").textContent = "Pick a rack to pre-fill weight and capacity";
    $("rack-limits").textContent = "";
  } else {
    const published = publishedRackWeight(rack);
    const entered = parsePositiveNumber($("rack-weight").value);
    if (published == null && entered != null) {
      $("rack-weight-note").textContent = `Using entered rack weight: ${entered} lb`;
    } else if (published == null) {
      $("rack-weight-note").textContent = `Rack weight: ${UNPUBLISHED}`;
    } else {
      $("rack-weight-note").textContent = `Dataset rack weight: ${published} lb`;
    }
    const per2 = rack.max_weight_per_bike_lbs_2in;
    const tot2 = rack.max_total_weight_lbs_2in;
    const per125 = rack.max_weight_per_bike_lbs_1_25in;
    const tot125 = rack.max_total_weight_lbs_1_25in;
    $("rack-limits").textContent = `Published capacity — 2": ${
      per2 == null ? UNPUBLISHED : `${per2} lb/bike`
    }, ${tot2 == null ? UNPUBLISHED : `${tot2} lb total`}. 1.25": ${
      per125 == null ? UNPUBLISHED : `${per125} lb/bike`
    }, ${tot125 == null ? UNPUBLISHED : `${tot125} lb total`}.`;
  }
}

function currentCalc() {
  const bikes = [];
  const overrides = [];
  const b1 = bikeById(state.bike1);
  if (b1) {
    bikes.push(b1);
    overrides.push($("weight-1").value);
  }
  if (state.bikeCount === 2) {
    const b2 = bikeById(state.bike2);
    if (b2) {
      bikes.push(b2);
      overrides.push($("weight-2").value);
    }
  }
  return computeHitchWeight({
    bikes,
    rack: rackById(state.rack),
    racks: state.data.racks,
    hitchSizeIn: state.hitch,
    tongueWeightLbs: state.tongue,
    removeBattery: state.removeBattery,
    bikeOverrides: overrides,
    rackWeightOverrideLbs: $("rack-weight").value,
  });
}

function statusClass(status) {
  if (status === "pass") return "direct";
  if (status === "close" || status === "verify") return "caveat";
  if (status === "over") return "fail";
  return "caveat";
}

function statusLabel(status) {
  if (status === "pass") return "Pass";
  if (status === "close") return "Close to limit";
  if (status === "over") return "Over limit";
  if (status === "verify") return "Verify";
  return "Incomplete";
}

function renderResult(calc) {
  const mount = $("calc-results");
  if (calc.result === "incomplete") {
    mount.innerHTML = `<div class="empty">${esc(calc.causes[0]?.message || "Select bikes and a rack.")}</div>`;
    $("calc-live").textContent = resultAnnouncement(calc);
    return;
  }

  const checks = calc.checks
    .map(
      (check) => `<li class="check-row">
        <span class="badge ${statusClass(check.status)}">${esc(statusLabel(check.status))}</span>
        <span>${esc(check.message)}</span>
      </li>`
    )
    .join("");

  const causes = calc.causes.length
    ? `<div class="note"><strong>Inputs to review</strong><ul>${calc.causes
        .map((c) => `<li>${esc(c.message)}</li>`)
        .join("")}</ul></div>`
    : "";

  const suggestions = calc.suggestions
    .map((s) => {
      if (s.racks) {
        return `<p>${esc(s.message)}</p><ul>${s.racks
          .map(
            (r) =>
              `<li><a href="/racks/${esc(r.id)}/">${esc(r.label)}</a> — ${esc(r.perBikeLbs)} lb/bike, ${esc(
                r.totalLbs
              )} lb total</li>`
          )
          .join("")}</ul>`;
      }
      return `<p>${esc(s.message)}</p>`;
    })
    .join("");

  const typical = calc.typicalTongueWeights
    ? `<div class="typical-range">
        <p><strong>Typical tongue-weight ranges</strong> (typical, check your vehicle):</p>
        <ul>${calc.typicalTongueWeights.map((t) => `<li>${esc(t.label)} tongue weight</li>`).join("")}</ul>
      </div>`
    : "";

  const bikeLines = calc.bikes
    .map((b) => {
      const load = b.loadLbs == null ? UNPUBLISHED : formatWeightPair(b.loadLbs);
      return `<li>${esc(b.name)}: ${esc(load)}${b.batteryRemoved ? " after battery removal" : ""}</li>`;
    })
    .join("");

  mount.innerHTML = `
    <div class="result-banner ${statusClass(calc.result)}">
      <span class="badge ${statusClass(calc.result)}">${esc(statusLabel(calc.result))}</span>
      <p class="result-total">${
        calc.totalLoadLbs == null
          ? `Total load: ${esc(UNPUBLISHED)} until bike and rack weights are known`
          : `Total load (bikes + rack): ${esc(formatWeightPair(calc.totalLoadLbs))}`
      }</p>
    </div>
    <ul class="load-breakdown">
      ${bikeLines}
      <li>Rack: ${calc.rackWeightLbs == null ? esc(UNPUBLISHED) : esc(formatWeightPair(calc.rackWeightLbs))}</li>
      <li>Combined bike weight: ${calc.bikesLbs == null ? esc(UNPUBLISHED) : esc(formatWeightPair(calc.bikesLbs))}</li>
    </ul>
    <ul class="check-list">${checks}</ul>
    ${typical}
    ${causes}
    ${suggestions ? `<div class="panel tight"><h3>Lighter options</h3>${suggestions}</div>` : ""}
    <p class="fine">Estimates only; always confirm your vehicle's tongue-weight rating and the rack maker's limits.</p>
  `;
  $("calc-live").textContent = resultAnnouncement(calc);
}

function fireGa(calc) {
  if (calc.result === "incomplete") return;
  const key = JSON.stringify({
    result: calc.result,
    bikes: calc.bikes.map((b) => b.bike?.id),
    rack: calc.rack?.id,
    hitch: calc.hitchSizeIn,
    battery: calc.removeBattery,
    tongue: calc.tongueWeightLbs,
    total: calc.totalLoadLbs,
  });
  if (key === state.lastEventKey) return;
  state.lastEventKey = key;
  if (typeof window.gtag === "function") {
    window.gtag("event", "calculator_use", { tool: "hitch_weight", result: calc.result });
  }
}

function writeQuery() {
  const params = new URLSearchParams();
  if (state.bike1) params.set("bike", state.bike1);
  if (state.bikeCount === 2 && state.bike2) params.set("bike2", state.bike2);
  if (state.rack) params.set("rack", state.rack);
  params.set("hitch", String(state.hitch));
  if (state.tongue) params.set("tongue", state.tongue);
  if (state.removeBattery) params.set("battery", "1");
  if ($("weight-1").dataset.locked === "1" && $("weight-1").value) params.set("w1", $("weight-1").value);
  if (state.bikeCount === 2 && $("weight-2").dataset.locked === "1" && $("weight-2").value) {
    params.set("w2", $("weight-2").value);
  }
  if ($("rack-weight").dataset.locked === "1" && $("rack-weight").value) {
    params.set("rw", $("rack-weight").value);
  }
  if (new URLSearchParams(location.search).get("embed") === "1") params.set("embed", "1");
  const next = `${location.pathname}?${params.toString()}`;
  history.replaceState(null, "", next);
}

function render() {
  $("bike-2-wrap").hidden = state.bikeCount !== 2;
  $("weight-2-wrap").hidden = state.bikeCount !== 2;
  document.querySelectorAll("[data-count]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(Number(btn.dataset.count) === state.bikeCount));
  });
  syncPrefills();
  const calc = currentCalc();
  renderResult(calc);
  fireGa(calc);
  writeQuery();
}

function applyQuery() {
  const params = new URLSearchParams(location.search);
  if (params.get("embed") === "1") document.body.classList.add("embed");
  if (params.get("bike") && bikeById(params.get("bike"))) {
    state.bike1 = params.get("bike");
    $("bike-1").value = state.bike1;
  }
  if (params.get("bike2") && bikeById(params.get("bike2"))) {
    state.bikeCount = 2;
    state.bike2 = params.get("bike2");
    $("bike-2").value = state.bike2;
  }
  if (params.get("rack") && rackById(params.get("rack"))) {
    state.rack = params.get("rack");
    $("rack-select").value = state.rack;
  }
  if (params.get("hitch") === "1.25") {
    state.hitch = 1.25;
    $("hitch-125").checked = true;
  }
  if (params.get("tongue")) {
    state.tongue = params.get("tongue");
    $("tongue-weight").value = state.tongue;
  }
  if (params.get("battery") === "1") {
    state.removeBattery = true;
    $("remove-battery").checked = true;
  }
  syncPrefills({ resetOverrides: true });
  if (params.get("w1")) {
    $("weight-1").value = params.get("w1");
    $("weight-1").dataset.locked = "1";
  }
  if (params.get("w2")) {
    $("weight-2").value = params.get("w2");
    $("weight-2").dataset.locked = "1";
  }
  if (params.get("rw")) {
    $("rack-weight").value = params.get("rw");
    $("rack-weight").dataset.locked = "1";
  }
  syncPrefills();
}

function bind() {
  document.querySelectorAll("[data-count]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.bikeCount = Number(btn.dataset.count);
      render();
    });
  });
  $("bike-1").addEventListener("change", () => {
    state.bike1 = $("bike-1").value;
    $("weight-1").dataset.locked = "0";
    syncPrefills();
    render();
  });
  $("bike-2").addEventListener("change", () => {
    state.bike2 = $("bike-2").value;
    $("weight-2").dataset.locked = "0";
    syncPrefills();
    render();
  });
  $("rack-select").addEventListener("change", () => {
    state.rack = $("rack-select").value;
    $("rack-weight").dataset.locked = "0";
    syncPrefills();
    render();
  });
  document.querySelectorAll("[data-hitch]").forEach((input) => {
    input.addEventListener("change", () => {
      state.hitch = Number(input.value);
      render();
    });
  });
  $("tongue-weight").addEventListener("input", () => {
    state.tongue = $("tongue-weight").value;
    render();
  });
  $("remove-battery").addEventListener("change", () => {
    state.removeBattery = $("remove-battery").checked;
    render();
  });
  $("weight-1").addEventListener("input", () => {
    $("weight-1").dataset.locked = "1";
    render();
  });
  $("weight-2").addEventListener("input", () => {
    $("weight-2").dataset.locked = "1";
    render();
  });
  $("rack-weight").addEventListener("input", () => {
    $("rack-weight").dataset.locked = "1";
    syncPrefills();
    render();
  });
  $("copy-embed").addEventListener("click", async () => {
    const snippet = $("embed-snippet").value;
    try {
      await navigator.clipboard.writeText(snippet);
      $("copy-embed").textContent = "Copied";
      setTimeout(() => {
        $("copy-embed").textContent = "Copy embed code";
      }, 1600);
    } catch {
      $("embed-snippet").focus();
      $("embed-snippet").select();
    }
  });
}

async function init() {
  const res = await fetch("/data/fitment.json");
  state.data = await res.json();
  fillBikeSelect($("bike-1"));
  fillBikeSelect($("bike-2"));
  fillRackSelect($("rack-select"));
  bind();
  applyQuery();
  render();
}

init().catch((err) => {
  $("calc-results").innerHTML = `<div class="empty">Could not load fitment data. ${esc(err.message)}</div>`;
});
