/**
 * eBikeRackFit fitment engine.
 * Uses only fields present on the verified dataset. Null never counts as a pass.
 */

import { buyerFenderNote } from "./copy.mjs";

export const AMAZON_TAG = "smartdeskdojo-20";
export const SITE_ORIGIN = "https://ebikerackfit.com";

export function formatLbs(n) {
  if (n == null || Number.isNaN(n)) return "—";
  return Number.isInteger(n) ? String(n) : String(n);
}

export function formatIn(n) {
  if (n == null || Number.isNaN(n)) return "—";
  return Number.isInteger(n) ? String(n) : String(n);
}

export function amazonUrl(asin, tag = AMAZON_TAG) {
  if (!asin) return null;
  return `https://www.amazon.com/dp/${asin}?tag=${tag}`;
}

export function bikeLabel(bike) {
  if (!bike) return "";
  if (bike.brand && bike.model) return `${bike.brand} ${bike.model}`;
  return bike.model || bike.brand || "Custom eBike";
}

export function rackLabel(rack) {
  return `${rack.brand} ${rack.model}`;
}

export function isDiscontinuedNote(notes) {
  if (!notes) return false;
  const n = notes.toLowerCase();
  if (n.includes("this is the current")) return false;
  return (
    n.includes("discontinued") ||
    n.includes("no longer available") ||
    n.includes("archived") ||
    n.includes("wayback") ||
    n.includes("live url now") ||
    n.includes("labeled '2020") ||
    n.includes("sale section")
  );
}

export function needsOpenFrameCheck(bike) {
  const style = bike.frame_style;
  return style && style !== "step-over";
}

function hitchKey(hitchSizeIn) {
  return Number(hitchSizeIn) === 1.25 ? "1_25in" : "2in";
}

export function rackLimits(rack, hitchSizeIn) {
  const key = hitchKey(hitchSizeIn);
  return {
    perBike: rack[`max_weight_per_bike_lbs_${key}`],
    total: rack[`max_total_weight_lbs_${key}`],
  };
}

function findAdapter(rack, predicate) {
  return (rack.adapters || []).find(predicate) || null;
}

export function fatTireAdapter(rack) {
  return findAdapter(
    rack,
    (a) =>
      /tire|strap|fat|xxl|spacer/i.test(`${a.name} ${a.purpose}`) &&
      !/fender/i.test(`${a.name} ${a.purpose}`)
  );
}

export function stepThroughAdapter(rack) {
  return findAdapter(rack, (a) => /step-through|step through/i.test(`${a.name} ${a.purpose}`));
}

export function fenderAdapter(rack) {
  return findAdapter(rack, (a) => /fender/i.test(`${a.name} ${a.purpose}`));
}

function bikeHasFenders(bike, options) {
  if (options.fenders && Object.prototype.hasOwnProperty.call(options.fenders, bike.id)) {
    return Boolean(options.fenders[bike.id]);
  }
  if (typeof options.hasStockFenders === "boolean" && options.bikeCount === 1) {
    return options.hasStockFenders;
  }
  return Boolean(bike.has_stock_fenders);
}

function evaluateBikeWeight(bike, perBikeLimit, removeBattery) {
  const withBatt = bike.weight_with_battery_lbs;
  const withoutBatt = bike.weight_without_battery_lbs;
  const name = bikeLabel(bike);

  if (withBatt == null) {
    return {
      kind: "verify",
      usedWeight: null,
      batteryRemoved: false,
      message: `${name}: Verify curb weight (manufacturer does not publish)`,
    };
  }

  if (perBikeLimit == null) {
    return {
      kind: "verify",
      usedWeight: withBatt,
      batteryRemoved: false,
      message: `${name}: Verify weight capacity (rack limit not published for this hitch)`,
    };
  }

  if (withBatt <= perBikeLimit) {
    return {
      kind: "pass",
      usedWeight: withBatt,
      batteryRemoved: false,
      message: `${name}: ${formatLbs(withBatt)} lbs is within the ${formatLbs(perBikeLimit)} lb/tray limit`,
    };
  }

  const over = +(withBatt - perBikeLimit).toFixed(2);

  if (withoutBatt != null && withoutBatt <= perBikeLimit) {
    if (removeBattery) {
      return {
        kind: "battery",
        usedWeight: withoutBatt,
        batteryRemoved: true,
        message: `${name}: Fits (Battery Removed) — ${formatLbs(withBatt)} lbs with battery → ${formatLbs(withoutBatt)} lbs without battery; fits ${formatLbs(perBikeLimit)} lb/tray limit`,
      };
    }
    return {
      kind: "fail",
      usedWeight: withBatt,
      batteryRemoved: false,
      message: `${name}: Exceeds ${formatLbs(perBikeLimit)} lb/tray limit by ${formatLbs(over)} lbs (${formatLbs(withBatt)} lbs with battery). Removing the battery would bring it to ${formatLbs(withoutBatt)} lbs.`,
    };
  }

  if (withoutBatt != null && withoutBatt > perBikeLimit) {
    const overWithout = +(withoutBatt - perBikeLimit).toFixed(2);
    return {
      kind: "fail",
      usedWeight: withBatt,
      batteryRemoved: false,
      message: `${name}: Exceeds ${formatLbs(perBikeLimit)} lb/tray limit by ${formatLbs(over)} lbs with battery (${formatLbs(withBatt)} lbs) and by ${formatLbs(overWithout)} lbs even with the battery removed (${formatLbs(withoutBatt)} lbs)`,
    };
  }

  return {
    kind: "fail",
    usedWeight: withBatt,
    batteryRemoved: false,
    message: `${name}: Exceeds ${formatLbs(perBikeLimit)} lb/tray limit by ${formatLbs(over)} lbs (${formatLbs(withBatt)} lbs with battery; without-battery weight not published)`,
  };
}

function evaluateTire(bike, rack) {
  const name = bikeLabel(bike);
  const tire = bike.tire_width_in;
  const maxStd = rack.max_tire_width_in;
  const maxKit = rack.max_tire_width_with_kit_in;

  if (tire == null) {
    return {
      kind: "verify",
      message: `${name}: Verify tire width (not published)`,
    };
  }

  if (maxStd == null && maxKit == null) {
    return {
      kind: "verify",
      message: `${name}: Verify tire width (rack max tire width not published)`,
    };
  }

  if (maxStd != null && tire <= maxStd) {
    return {
      kind: "pass",
      message: `${name}: ${formatIn(tire)}" tire is within the ${formatIn(maxStd)}" max`,
    };
  }

  if (maxStd == null && maxKit != null && tire <= maxKit) {
    const adapter = fatTireAdapter(rack);
    const adapterName = adapter ? adapter.name : "fat-tire kit";
    return {
      kind: "adapter",
      adapterName,
      message: `${name}: Fits with Adapter — ${adapterName} (rack standard tire max not published; ${formatIn(tire)}" is within the ${formatIn(maxKit)}" kit max)`,
    };
  }

  if (maxKit != null && tire <= maxKit) {
    const adapter = fatTireAdapter(rack);
    const adapterName = adapter ? adapter.name : "fat-tire kit";
    return {
      kind: "adapter",
      adapterName,
      message: `${name}: Fits with Adapter — Requires ${adapterName} (${formatIn(tire)}" tire exceeds ${formatIn(maxStd)}" standard max; kit max ${formatIn(maxKit)}")`,
    };
  }

  const ceiling = maxKit != null ? maxKit : maxStd;
  return {
    kind: "fail",
    message: `${name}: ${formatIn(tire)}" tire exceeds ${formatIn(ceiling)}" max`,
  };
}

function evaluateWheelbase(bike, rack) {
  const name = bikeLabel(bike);
  if (bike.wheelbase_in == null || rack.max_wheelbase_in == null) {
    const missing = [];
    if (bike.wheelbase_in == null) missing.push("bike wheelbase");
    if (rack.max_wheelbase_in == null) missing.push("rack max wheelbase");
    return {
      kind: "verify",
      message: `${name}: Verify wheelbase (${missing.join(" and ")} not published)`,
    };
  }
  if (bike.wheelbase_in > rack.max_wheelbase_in) {
    return {
      kind: "fail",
      message: `${name}: ${formatIn(bike.wheelbase_in)}" wheelbase exceeds ${formatIn(rack.max_wheelbase_in)}" max`,
    };
  }
  return {
    kind: "pass",
    message: `${name}: ${formatIn(bike.wheelbase_in)}" wheelbase is within the ${formatIn(rack.max_wheelbase_in)}" max`,
  };
}

function evaluateWheelDiameter(bike, rack) {
  const name = bikeLabel(bike);
  const d = bike.wheel_diameter_in;
  if (d == null) {
    if (rack.wheel_diameter_min_in != null || rack.wheel_diameter_max_in != null) {
      return {
        kind: "verify",
        message: `${name}: Verify wheel diameter (not published)`,
      };
    }
    return { kind: "pass", message: null };
  }
  if (rack.wheel_diameter_min_in != null && d < rack.wheel_diameter_min_in) {
    return {
      kind: "fail",
      message: `${name}: ${formatIn(d)}" wheel is below the rack minimum of ${formatIn(rack.wheel_diameter_min_in)}"`,
    };
  }
  if (rack.wheel_diameter_max_in != null && d > rack.wheel_diameter_max_in) {
    return {
      kind: "fail",
      message: `${name}: ${formatIn(d)}" wheel exceeds the rack maximum of ${formatIn(rack.wheel_diameter_max_in)}"`,
    };
  }
  return { kind: "pass", message: null };
}

function evaluateFrame(bike, rack) {
  const name = bikeLabel(bike);
  if (!needsOpenFrameCheck(bike)) {
    return { kind: "pass", message: null };
  }
  const compat = rack.step_through_compatible;
  if (compat === "yes") {
    return { kind: "pass", message: null };
  }
  const adapter = stepThroughAdapter(rack);
  if (compat === "adapter-required") {
    const adapterName = adapter ? adapter.name : "step-through adapter";
    return {
      kind: "adapter",
      adapterName,
      message: `${name}: Fits with Adapter — Requires ${adapterName} for ${bike.frame_style} frames`,
    };
  }
  if (compat === "adapter-recommended") {
    const adapterName = adapter ? adapter.name : "step-through adapter";
    return {
      kind: "adapter",
      adapterName,
      message: `${name}: Fits with Adapter — ${adapterName} recommended for ${bike.frame_style} frames`,
    };
  }
  return {
    kind: "fail",
    message: `${name}: Rack is not compatible with ${bike.frame_style} frames`,
  };
}

function evaluateFenders(bike, rack, options) {
  const name = bikeLabel(bike);
  if (!bikeHasFenders(bike, options)) {
    return { kind: "pass", message: null };
  }
  const compat = rack.fender_compatible;
  if (compat === "yes") {
    return { kind: "pass", message: null };
  }
  if (compat === "no") {
    return {
      kind: "fail",
      message: `${name}: Stock fenders are not compatible. ${buyerFenderNote(rack)}`.trim(),
    };
  }
  const adapter = fenderAdapter(rack);
  const adapterBit = adapter ? ` Adapter: ${adapter.name}.` : "";
  return {
    kind: "fender",
    adapterName: adapter ? adapter.name : null,
    message: `${name}: Fender warning — ${buyerFenderNote(rack)}${adapterBit}`,
  };
}

function hitchSupported(rack, hitchSizeIn) {
  const sizes = rack.hitch_sizes_in || [];
  return sizes.some((s) => Number(s) === Number(hitchSizeIn));
}

/**
 * Evaluate one rack against 1 or 2 bikes.
 * options: { hitchSizeIn, removeBattery, fenders, hasStockFenders, bikeCount }
 */
export function evaluateRack(bikes, rack, options = {}) {
  const hitchSizeIn = options.hitchSizeIn == null ? 2 : Number(options.hitchSizeIn);
  const removeBattery = options.removeBattery !== false;
  const bikeList = (bikes || []).filter(Boolean);
  const fails = [];
  const caveats = [];
  const badges = [];
  const passes = [];
  const bikeResults = [];

  if (!bikeList.length) {
    return {
      status: "fail",
      rack,
      fails: ["Select at least one eBike"],
      caveats: [],
      badges: [],
      passes: [],
      bikeResults: [],
      combinedWeight: null,
      totalLimit: null,
      perBikeLimit: null,
    };
  }

  if (!hitchSupported(rack, hitchSizeIn)) {
    const needed = (rack.hitch_sizes_in || []).map((s) => `${s}"`).join(" or ");
    fails.push(`Requires ${needed} hitch`);
  }

  const limits = rackLimits(rack, hitchSizeIn);
  if (hitchSupported(rack, hitchSizeIn) && limits.perBike == null) {
    caveats.push(
      `Verify weight capacity (${hitchSizeIn}" hitch rating not published)`
    );
    badges.push({ type: "verify", label: "Verify weight capacity" });
  }

  let combined = 0;
  let combinedKnown = true;
  let anyBatteryRemoved = false;

  for (const [index, bike] of bikeList.entries()) {
    const weight = evaluateBikeWeight(bike, limits.perBike, removeBattery);
    const tire = evaluateTire(bike, rack);
    const wheelbase = evaluateWheelbase(bike, rack);
    const diameter = evaluateWheelDiameter(bike, rack);
    const frame = evaluateFrame(bike, rack);
    const fenders = evaluateFenders(bike, rack, { ...options, bikeCount: bikeList.length });
    const prefix = bikeList.length > 1 ? `Bike ${index + 1}: ` : "";

    const checks = [weight, tire, wheelbase, diameter, frame, fenders];
    for (const check of checks) {
      if (!check.message) continue;
      const message = `${prefix}${check.message}`;
      if (check.kind === "fail") fails.push(message);
      else if (check.kind === "pass") passes.push(message);
      else caveats.push(message);
    }

    if (weight.kind === "battery") {
      anyBatteryRemoved = true;
      badges.push({ type: "battery", label: "Fits (Battery Removed)" });
    }
    if (weight.kind === "verify") {
      badges.push({ type: "verify", label: "Verify curb weight" });
    }
    if (tire.kind === "adapter") {
      badges.push({ type: "adapter", label: "Fits with Adapter" });
    }
    if (tire.kind === "verify" || wheelbase.kind === "verify") {
      badges.push({ type: "verify", label: "Verify wheelbase / tire width" });
    }
    if (frame.kind === "adapter") {
      badges.push({ type: "adapter", label: "Fits with Adapter" });
    }
    if (fenders.kind === "fender") {
      badges.push({ type: "fender", label: "Fender warning" });
    }

    if (weight.usedWeight == null) combinedKnown = false;
    else combined += weight.usedWeight;

    bikeResults.push({ bike, weight, tire, wheelbase, diameter, frame, fenders });
  }

  combined = +combined.toFixed(2);

  if (bikeList.length > 1) {
    if (!combinedKnown || limits.total == null) {
      caveats.push(
        limits.total == null
          ? `Verify combined weight (rack total capacity not published for this hitch)`
          : `Verify combined weight (one or more bike weights not published)`
      );
      badges.push({ type: "verify", label: "Verify combined weight" });
    } else if (combined > limits.total) {
      const over = +(combined - limits.total).toFixed(2);
      fails.push(
        `Combined weight ${formatLbs(combined)} lbs exceeds ${formatLbs(limits.total)} lb total capacity by ${formatLbs(over)} lbs`
      );
    } else {
      passes.push(
        `Combined weight ${formatLbs(combined)} / ${formatLbs(limits.total)} lbs total capacity`
      );
    }
  } else if (combinedKnown && limits.total != null && combined > limits.total) {
    const over = +(combined - limits.total).toFixed(2);
    fails.push(
      `Weight ${formatLbs(combined)} lbs exceeds ${formatLbs(limits.total)} lb total capacity by ${formatLbs(over)} lbs`
    );
  }

  let status = "direct";
  if (fails.length) status = "fail";
  else if (caveats.length) status = "caveat";

  const uniqueBadges = [];
  const seen = new Set();
  for (const b of badges) {
    if (seen.has(b.label)) continue;
    seen.add(b.label);
    uniqueBadges.push(b);
  }

  if (status === "direct") {
    uniqueBadges.unshift({ type: "direct", label: "Direct Fit" });
  } else if (status === "caveat" && anyBatteryRemoved && !uniqueBadges.some((b) => b.type === "battery")) {
    uniqueBadges.unshift({ type: "battery", label: "Fits (Battery Removed)" });
  }

  return {
    status,
    rack,
    fails,
    caveats,
    badges: uniqueBadges,
    passes,
    bikeResults,
    combinedWeight: combinedKnown ? combined : null,
    totalLimit: limits.total,
    perBikeLimit: limits.perBike,
    hitchSizeIn,
    removeBattery,
  };
}

export function rankResults(results) {
  const order = { direct: 0, caveat: 1, fail: 2 };
  return [...results].sort((a, b) => {
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    const aCaveat = a.caveats.length;
    const bCaveat = b.caveats.length;
    if (a.status === "caveat" && aCaveat !== bCaveat) return aCaveat - bCaveat;
    const aRemain =
      a.perBikeLimit != null && a.combinedWeight != null
        ? a.perBikeLimit * (a.bikeResults.length || 1) - a.combinedWeight
        : -999;
    const bRemain =
      b.perBikeLimit != null && b.combinedWeight != null
        ? b.perBikeLimit * (b.bikeResults.length || 1) - b.combinedWeight
        : -999;
    if (bRemain !== aRemain) return bRemain - aRemain;
    if (Boolean(b.rack.includes_ramp) !== Boolean(a.rack.includes_ramp)) {
      return Number(b.rack.includes_ramp) - Number(a.rack.includes_ramp);
    }
    return rackLabel(a.rack).localeCompare(rackLabel(b.rack));
  });
}

export function evaluateAllRacks(bikes, racks, options = {}) {
  return rankResults(racks.map((rack) => evaluateRack(bikes, rack, options)));
}

export function evaluateAllBikes(bikeList, rack, options = {}) {
  return bikeList.map((bike) => {
    const result = evaluateRack([bike], rack, { ...options, bikeCount: 1 });
    return { bike, result };
  });
}

export function matrixStatus(result) {
  if (result.status === "direct") return "Fit";
  if (result.status === "caveat") return "Conditional";
  return "No Fit";
}

export function rackMatchesFilters(rack, filters = {}) {
  if (filters.ramp && !rack.includes_ramp) return false;
  if (filters.fenderFriendly && rack.fender_compatible !== "yes") return false;
  if (filters.rvApproved && rack.rv_approved !== "yes") return false;
  if (filters.hitch125 && !(rack.hitch_sizes_in || []).some((s) => Number(s) === 1.25)) {
    return false;
  }
  return true;
}

export function customBikeFromForm(form) {
  const num = (v) => {
    if (v === "" || v == null) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  return {
    id: "custom-ebike",
    brand: "Custom",
    model: form.name || "Custom eBike",
    category: "custom",
    weight_with_battery_lbs: num(form.weight),
    weight_without_battery_lbs: num(form.weightWithout),
    battery_weight_lbs: null,
    tire_width_in: num(form.tireWidth),
    wheel_diameter_in: num(form.wheelDiameter),
    wheelbase_in: num(form.wheelbase),
    frame_style: form.frameStyle || "step-over",
    has_stock_fenders: Boolean(form.hasFenders),
    source_url: null,
    notes: "User-entered custom specs. Fitment uses only the numbers you typed.",
  };
}
