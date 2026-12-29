/**
 * Hitch-weight calculator math.
 * Uses only published dataset numbers or values the user typed.
 * Null / missing never becomes a guessed pass.
 */

import { bikeLabel, formatLbs, rackLabel, rackLimits } from "./fitment.mjs";

export const LBS_TO_KG = 0.45359237;
export const NEAR_LIMIT_RATIO = 0.9;
export const UNPUBLISHED = "Not published, verify with the manufacturer";

export const TYPICAL_TONGUE_WEIGHTS = [
  { className: "Class I", tongueLbs: 200, label: "Class I ~200 lb" },
  { className: "Class II", tongueLbs: 350, label: "Class II ~350 lb" },
  { className: "Class III", tongueLbs: 500, label: "Class III ~500+ lb" },
];

export function lbsToKg(lbs) {
  if (lbs == null || !Number.isFinite(Number(lbs))) return null;
  return +(Number(lbs) * LBS_TO_KG).toFixed(1);
}

export function formatKg(lbs) {
  const kg = lbsToKg(lbs);
  return kg == null ? null : `${kg} kg`;
}

export function formatWeightPair(lbs) {
  if (lbs == null || !Number.isFinite(Number(lbs))) return UNPUBLISHED;
  const kg = formatKg(lbs);
  return `${formatLbs(lbs)} lb (${kg})`;
}

export function parsePositiveNumber(value) {
  if (value === "" || value == null) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function hitchSupported(rack, hitchSizeIn) {
  const sizes = rack?.hitch_sizes_in || [];
  return sizes.some((s) => Number(s) === Number(hitchSizeIn));
}

export function publishedRackWeight(rack) {
  if (!rack) return null;
  const value = rack.weight_lbs ?? rack.rack_weight_lbs ?? null;
  return value == null ? null : Number(value);
}

/**
 * Compare a load with a published limit.
 * close = at or under the limit and within 10% of it (load >= 90% of limit).
 */
export function compareToLimit(loadLbs, limitLbs) {
  if (loadLbs == null || limitLbs == null) {
    return {
      status: "verify",
      loadLbs: loadLbs ?? null,
      limitLbs: limitLbs ?? null,
      remainingLbs: null,
      ratio: null,
    };
  }
  const load = Number(loadLbs);
  const limit = Number(limitLbs);
  const remaining = +(limit - load).toFixed(2);
  const ratio = limit === 0 ? (load > 0 ? Infinity : 0) : load / limit;
  let status = "pass";
  if (load > limit) status = "over";
  else if (load >= limit * NEAR_LIMIT_RATIO) status = "close";
  return { status, loadLbs: load, limitLbs: limit, remainingLbs: remaining, ratio };
}

export function worstStatus(statuses) {
  const rank = { over: 4, verify: 3, close: 2, pass: 1, incomplete: 0 };
  let worst = "incomplete";
  for (const status of statuses) {
    if ((rank[status] || 0) > (rank[worst] || 0)) worst = status;
  }
  return worst;
}

function bikeBaseWeight(bike, overrideLbs) {
  if (overrideLbs != null) {
    return { lbs: overrideLbs, source: "override", missing: false };
  }
  if (bike?.weight_with_battery_lbs == null) {
    return { lbs: null, source: "unpublished", missing: true };
  }
  return { lbs: Number(bike.weight_with_battery_lbs), source: "dataset", missing: false };
}

export function resolveBikeLoad(bike, { overrideLbs = null, removeBattery = false } = {}) {
  const name = bikeLabel(bike);
  const base = bikeBaseWeight(bike, overrideLbs);
  const batteryLbs = bike?.battery_weight_lbs == null ? null : Number(bike.battery_weight_lbs);
  const withoutLbs =
    bike?.weight_without_battery_lbs == null ? null : Number(bike.weight_without_battery_lbs);

  if (!removeBattery) {
    return {
      bike,
      name,
      loadLbs: base.lbs,
      withBatteryLbs: base.lbs,
      batteryLbs,
      withoutBatteryLbs: withoutLbs,
      batteryRemoved: false,
      batteryMissing: false,
      weightMissing: base.missing,
      source: base.source,
      note: base.missing ? `${name}: ${UNPUBLISHED}` : null,
    };
  }

  if (base.missing) {
    return {
      bike,
      name,
      loadLbs: null,
      withBatteryLbs: null,
      batteryLbs,
      withoutBatteryLbs: withoutLbs,
      batteryRemoved: false,
      batteryMissing: batteryLbs == null,
      weightMissing: true,
      source: base.source,
      note: `${name}: ${UNPUBLISHED}`,
    };
  }

  if (batteryLbs == null) {
    return {
      bike,
      name,
      loadLbs: base.lbs,
      withBatteryLbs: base.lbs,
      batteryLbs: null,
      withoutBatteryLbs: withoutLbs,
      batteryRemoved: false,
      batteryMissing: true,
      weightMissing: false,
      source: base.source,
      note: `${name}: battery weight is ${UNPUBLISHED}, so the battery was not subtracted`,
    };
  }

  const loadLbs = +(base.lbs - batteryLbs).toFixed(2);
  return {
    bike,
    name,
    loadLbs: loadLbs < 0 ? 0 : loadLbs,
    withBatteryLbs: base.lbs,
    batteryLbs,
    withoutBatteryLbs: withoutLbs,
    batteryRemoved: true,
    batteryMissing: false,
    weightMissing: false,
    source: base.source,
    note: `${name}: battery removed, ${formatLbs(batteryLbs)} lb subtracted`,
  };
}

function checkRecord({ id, label, input, loadLbs, limitLbs, missingMessage }) {
  const comparison = compareToLimit(loadLbs, limitLbs);
  const unpublished = comparison.status === "verify";
  return {
    id,
    label,
    input,
    ...comparison,
    message: unpublished
      ? missingMessage || UNPUBLISHED
      : comparison.status === "over"
        ? `${label}: ${formatLbs(loadLbs)} lb exceeds the ${formatLbs(limitLbs)} lb limit by ${formatLbs(+(loadLbs - limitLbs).toFixed(2))} lb`
        : comparison.status === "close"
          ? `${label}: ${formatLbs(loadLbs)} lb is within 10% of the ${formatLbs(limitLbs)} lb limit`
          : `${label}: ${formatLbs(loadLbs)} lb is within the ${formatLbs(limitLbs)} lb limit`,
  };
}

export function suggestHigherLimitRacks(racks, { hitchSizeIn, bikeLoads, excludeRackId, limit = 3 }) {
  const knownLoads = bikeLoads.filter((b) => b.loadLbs != null);
  if (!knownLoads.length || knownLoads.length !== bikeLoads.length) return [];
  const combined = +knownLoads.reduce((sum, b) => sum + b.loadLbs, 0).toFixed(2);
  const heaviest = Math.max(...knownLoads.map((b) => b.loadLbs));

  return (racks || [])
    .filter((rack) => rack.id !== excludeRackId)
    .filter((rack) => hitchSupported(rack, hitchSizeIn))
    .map((rack) => {
      const limits = rackLimits(rack, hitchSizeIn);
      return { rack, limits };
    })
    .filter(({ limits }) => limits.perBike != null && limits.total != null)
    .filter(({ limits }) => heaviest <= limits.perBike && combined <= limits.total)
    .sort((a, b) => {
      if (b.limits.perBike !== a.limits.perBike) return b.limits.perBike - a.limits.perBike;
      return b.limits.total - a.limits.total;
    })
    .slice(0, limit)
    .map(({ rack, limits }) => ({
      id: rack.id,
      label: rackLabel(rack),
      perBikeLbs: limits.perBike,
      totalLbs: limits.total,
    }));
}

/**
 * @param {object} input
 * @param {Array} input.bikes 1 or 2 bike records
 * @param {object} input.rack
 * @param {Array} input.racks full rack catalog for suggestions
 * @param {number} input.hitchSizeIn 1.25 or 2
 * @param {number|null} input.tongueWeightLbs
 * @param {boolean} input.removeBattery
 * @param {Array<number|null>} input.bikeOverrides
 * @param {number|null} input.rackWeightOverrideLbs
 */
export function computeHitchWeight(input = {}) {
  const bikes = (input.bikes || []).filter(Boolean).slice(0, 2);
  const rack = input.rack || null;
  const hitchSizeIn = Number(input.hitchSizeIn) === 1.25 ? 1.25 : 2;
  const removeBattery = Boolean(input.removeBattery);
  const tongueWeightLbs = parsePositiveNumber(input.tongueWeightLbs);
  const overrides = input.bikeOverrides || [];
  const rackWeightOverride = parsePositiveNumber(input.rackWeightOverrideLbs);

  const bikeLoads = bikes.map((bike, index) =>
    resolveBikeLoad(bike, { overrideLbs: parsePositiveNumber(overrides[index]), removeBattery })
  );

  const publishedRackLbs = publishedRackWeight(rack);
  const rackWeightLbs = rackWeightOverride != null ? rackWeightOverride : publishedRackLbs;
  const rackWeightMissing = rack != null && rackWeightLbs == null;
  const rackWeightSource =
    rackWeightOverride != null ? "override" : publishedRackLbs != null ? "dataset" : "unpublished";

  const bikeWeightKnown = bikeLoads.length > 0 && bikeLoads.every((b) => b.loadLbs != null);
  const bikesLbs = bikeWeightKnown
    ? +bikeLoads.reduce((sum, b) => sum + b.loadLbs, 0).toFixed(2)
    : null;
  const totalLoadLbs =
    bikesLbs != null && rackWeightLbs != null ? +(bikesLbs + rackWeightLbs).toFixed(2) : null;

  const checks = [];
  const causes = [];
  const suggestions = [];

  if (!bikes.length) {
    return incompleteResult("Select at least one eBike.");
  }
  if (!rack) {
    return incompleteResult("Select a hitch rack.");
  }

  const hitchOk = hitchSupported(rack, hitchSizeIn);
  if (!hitchOk) {
    const needed = (rack.hitch_sizes_in || []).map((s) => `${s}"`).join(" or ") || UNPUBLISHED;
    checks.push({
      id: "hitch-size",
      label: "Hitch receiver size",
      input: "hitch",
      status: "over",
      loadLbs: null,
      limitLbs: null,
      remainingLbs: null,
      ratio: null,
      message: `${rackLabel(rack)} is listed for ${needed}, not a ${hitchSizeIn}" receiver`,
    });
    causes.push({
      input: "hitch",
      message: `Hitch receiver size: this rack is not listed for a ${hitchSizeIn}" hitch`,
    });
  }

  const limits = rackLimits(rack, hitchSizeIn);

  bikeLoads.forEach((bikeLoad, index) => {
    const check = checkRecord({
      id: `bike-${index + 1}-per-bike`,
      label: `${bikeLoad.name} vs rack per-bike limit`,
      input: `bike${index + 1}`,
      loadLbs: bikeLoad.loadLbs,
      limitLbs: hitchOk ? limits.perBike : null,
      missingMessage:
        bikeLoad.loadLbs == null
          ? `${bikeLoad.name}: bike weight is ${UNPUBLISHED}`
          : `${rackLabel(rack)} per-bike limit for a ${hitchSizeIn}" hitch is ${UNPUBLISHED}`,
    });
    if (!hitchOk && bikeLoad.loadLbs != null && limits.perBike != null) {
      check.status = "verify";
      check.message = `${bikeLoad.name}: per-bike limit is not applied because this rack is not listed for a ${hitchSizeIn}" hitch`;
    }
    checks.push(check);
    if (check.status === "over") {
      causes.push({ input: check.input, message: check.message });
    }
    if (bikeLoad.weightMissing) {
      causes.push({
        input: `bike${index + 1}`,
        message: `${bikeLoad.name}: curb weight is ${UNPUBLISHED}`,
      });
    }
    if (removeBattery && bikeLoad.batteryMissing) {
      causes.push({
        input: "battery",
        message: `${bikeLoad.name}: battery weight is ${UNPUBLISHED}`,
      });
    }
  });

  const totalCheck = checkRecord({
    id: "rack-total",
    label: "Combined bike weight vs rack total capacity",
    input: "rack",
    loadLbs: bikesLbs,
    limitLbs: hitchOk ? limits.total : null,
    missingMessage:
      bikesLbs == null
        ? `Combined bike weight cannot be totaled because a bike weight is ${UNPUBLISHED}`
        : `${rackLabel(rack)} total capacity for a ${hitchSizeIn}" hitch is ${UNPUBLISHED}`,
  });
  checks.push(totalCheck);
  if (totalCheck.status === "over") {
    causes.push({ input: "rack", message: totalCheck.message });
  }

  if (rackWeightMissing) {
    checks.push({
      id: "rack-weight",
      label: "Rack weight",
      input: "rackWeight",
      status: "verify",
      loadLbs: null,
      limitLbs: null,
      remainingLbs: null,
      ratio: null,
      message: `Rack weight is ${UNPUBLISHED}. Enter the rack weight from the manufacturer to include it in tongue load.`,
    });
    causes.push({
      input: "rackWeight",
      message: `Rack weight is ${UNPUBLISHED}`,
    });
  }

  let tongueCheck = null;
  if (tongueWeightLbs != null) {
    tongueCheck = checkRecord({
      id: "tongue-weight",
      label: "Total load vs vehicle tongue-weight rating",
      input: "tongue",
      loadLbs: totalLoadLbs,
      limitLbs: tongueWeightLbs,
      missingMessage:
        totalLoadLbs == null
          ? `Total hitch load cannot be totaled until bike and rack weights are known. ${UNPUBLISHED}`
          : UNPUBLISHED,
    });
    checks.push(tongueCheck);
    if (tongueCheck.status === "over") {
      causes.push({ input: "tongue", message: tongueCheck.message });
    }
  }

  const batteryWouldHelp = bikeLoads.some((bikeLoad) => {
    if (bikeLoad.batteryLbs == null || bikeLoad.withBatteryLbs == null) return false;
    const reduced = +(bikeLoad.withBatteryLbs - bikeLoad.batteryLbs).toFixed(2);
    if (limits.perBike != null && bikeLoad.withBatteryLbs > limits.perBike && reduced <= limits.perBike) {
      return true;
    }
    return false;
  });

  if (!removeBattery && (batteryWouldHelp || checks.some((c) => c.status === "over"))) {
    const canSubtract = bikeLoads.some((b) => b.batteryLbs != null);
    if (canSubtract) {
      suggestions.push({
        kind: "battery",
        message: "Remove the batteries and subtract each published battery weight to lower the load.",
      });
    }
  }

  const rackFails = checks.some(
    (c) =>
      (c.id.startsWith("bike-") || c.id === "rack-total" || c.id === "hitch-size") && c.status === "over"
  );
  if (rackFails) {
    const lighter = suggestHigherLimitRacks(input.racks || [], {
      hitchSizeIn,
      bikeLoads,
      excludeRackId: rack.id,
    });
    if (lighter.length) {
      suggestions.push({
        kind: "rack",
        message: "These catalog racks list higher published limits for this hitch size and load:",
        racks: lighter,
      });
    }
  }

  const statuses = checks.map((c) => c.status);
  let result = worstStatus(statuses);
  if (!bikeLoads.length) result = "incomplete";

  return {
    result,
    hitchSizeIn,
    removeBattery,
    bikes: bikeLoads,
    rack: {
      id: rack.id,
      label: rackLabel(rack),
      hitchSupported: hitchOk,
      perBikeLimitLbs: limits.perBike,
      totalLimitLbs: limits.total,
      weightLbs: rackWeightLbs,
      weightMissing: rackWeightMissing,
      weightSource: rackWeightSource,
    },
    bikesLbs,
    rackWeightLbs,
    totalLoadLbs,
    tongueWeightLbs,
    typicalTongueWeights: tongueWeightLbs == null ? TYPICAL_TONGUE_WEIGHTS : null,
    checks,
    causes,
    suggestions,
    unpublishedLabel: UNPUBLISHED,
  };
}

function incompleteResult(message) {
  return {
    result: "incomplete",
    hitchSizeIn: 2,
    removeBattery: false,
    bikes: [],
    rack: null,
    bikesLbs: null,
    rackWeightLbs: null,
    totalLoadLbs: null,
    tongueWeightLbs: null,
    typicalTongueWeights: TYPICAL_TONGUE_WEIGHTS,
    checks: [],
    causes: [{ input: "selection", message }],
    suggestions: [],
    unpublishedLabel: UNPUBLISHED,
  };
}

export function resultAnnouncement(calc) {
  if (!calc || calc.result === "incomplete") {
    return calc?.causes?.[0]?.message || "Select bikes and a rack to calculate hitch weight.";
  }
  const labels = {
    pass: "Pass",
    close: "Close to limit",
    over: "Over limit",
    verify: "Verify unpublished values",
  };
  const total =
    calc.totalLoadLbs == null
      ? "Total load incomplete"
      : `Total load ${formatWeightPair(calc.totalLoadLbs)}`;
  return `${labels[calc.result] || calc.result}. ${total}.`;
}
