import {
  evaluateRack,
  evaluateAllBikes,
  bikeLabel,
  rackLabel,
  matrixStatus,
  formatLbs,
} from "./fitment.mjs";
import { reasonItems, reasonListHtml } from "./copy.mjs";

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function currentOptions(root) {
  const hitch = root.querySelector("[name='page-hitch']:checked")?.value || "2";
  const removeBattery = root.querySelector("#page-remove-battery")?.checked !== false;
  const fenderBox = root.querySelector("#page-fenders");
  return {
    hitchSizeIn: Number(hitch),
    removeBattery,
    hasStockFenders: fenderBox ? fenderBox.checked : undefined,
  };
}

function statusBadge(result) {
  const label = matrixStatus(result);
  const cls = result.status === "direct" ? "direct" : result.status === "caveat" ? "caveat" : "fail";
  return `<span class="badge ${cls}">${label}</span>`;
}

function reasons(result, bike) {
  return reasonListHtml(reasonItems(result, bike), esc);
}

async function loadData() {
  const res = await fetch("/data/fitment.json");
  return res.json();
}

function renderBikePage(data, bikeId) {
  const bike = data.ebikes.find((b) => b.id === bikeId);
  const root = document.getElementById("page-fitment");
  if (!bike || !root) return;
  const opts = currentOptions(root);
  const fenders = { [bike.id]: root.querySelector("#page-fenders")?.checked ?? bike.has_stock_fenders };
  const rows = data.racks
    .map((rack) => {
      const result = evaluateRack([bike], rack, { ...opts, fenders, bikeCount: 1 });
      return { rack, result };
    })
    .sort((a, b) => {
      const order = { direct: 0, caveat: 1, fail: 2 };
      return order[a.result.status] - order[b.result.status];
    });

  const body = root.querySelector("tbody");
  body.innerHTML = rows
    .map(
      ({ rack, result }) => `
      <tr>
        <td><a href="/racks/${esc(rack.id)}/">${esc(rackLabel(rack))}</a></td>
        <td>${statusBadge(result)}</td>
        <td>${reasons(result, bike)}</td>
      </tr>`
    )
    .join("");
}

function renderRackPage(data, rackId) {
  const rack = data.racks.find((r) => r.id === rackId);
  const root = document.getElementById("page-fitment");
  if (!rack || !root) return;
  const opts = currentOptions(root);
  const filter = root.querySelector("#bike-filter")?.value || "all";
  const q = (root.querySelector("#bike-query")?.value || "").trim().toLowerCase();
  const rows = evaluateAllBikes(data.ebikes, rack, { ...opts, bikeCount: 1 }).filter(({ bike, result }) => {
    if (filter === "fit" && result.status !== "direct") return false;
    if (filter === "conditional" && result.status !== "caveat") return false;
    if (filter === "no-fit" && result.status !== "fail") return false;
    if (q && !`${bike.brand} ${bike.model}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const body = root.querySelector("tbody");
  body.innerHTML = rows
    .map(
      ({ bike, result }) => `
      <tr>
        <td><a href="/bikes/${esc(bike.id)}/">${esc(bikeLabel(bike))}</a></td>
        <td>${bike.weight_with_battery_lbs == null ? "Verify curb weight" : `${esc(formatLbs(bike.weight_with_battery_lbs))} lbs`}</td>
        <td>${statusBadge(result)}</td>
        <td>${reasons(result, bike)}</td>
      </tr>`
    )
    .join("");
}

async function init() {
  const bikeId = document.body.dataset.bikeId;
  const rackId = document.body.dataset.rackId;
  if (!bikeId && !rackId) return;
  const data = await loadData();
  const root = document.getElementById("page-fitment");
  const rerender = () => {
    if (bikeId) renderBikePage(data, bikeId);
    if (rackId) renderRackPage(data, rackId);
  };
  root?.addEventListener("change", rerender);
  root?.addEventListener("input", rerender);
  rerender();
}

init();
