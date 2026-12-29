/**
 * Dataset-only FAQ and Quick answer copy for bike and rack pages.
 * Null values stay unpublished; nothing is guessed.
 */

import {
  bikeLabel,
  evaluateRack,
  formatLbs,
  rackLabel,
  rackLimits,
} from "./fitment.mjs";

export const UNPUBLISHED_VERIFY = "Not published, verify with the manufacturer.";

const DEFAULT_OPTS = { hitchSizeIn: 2, removeBattery: true };

function unpublished(value) {
  return value == null;
}

function lbsOrUnpublished(value) {
  return unpublished(value) ? UNPUBLISHED_VERIFY : `${formatLbs(value)} lbs`;
}

function hitchList(rack) {
  const sizes = rack.hitch_sizes_in || [];
  if (!sizes.length) return UNPUBLISHED_VERIFY;
  return sizes.map((s) => `${s}"`).join(" and ");
}

function racksThatCarryBike(bike, racks, hitchSizeIn, { removeBattery = false } = {}) {
  if (bike.weight_with_battery_lbs == null && !(removeBattery && bike.weight_without_battery_lbs != null)) {
    return { known: false, racks: [] };
  }
  const weight =
    removeBattery && bike.weight_without_battery_lbs != null
      ? bike.weight_without_battery_lbs
      : bike.weight_with_battery_lbs;
  if (weight == null) return { known: false, racks: [] };

  const matches = racks.filter((rack) => {
    if (!(rack.hitch_sizes_in || []).some((s) => Number(s) === Number(hitchSizeIn))) return false;
    const limits = rackLimits(rack, hitchSizeIn);
    if (limits.perBike == null) return false;
    return weight <= limits.perBike;
  });
  return { known: true, racks: matches, weight };
}

function racksThatCarryTwo(bike, racks, hitchSizeIn) {
  if (bike.weight_with_battery_lbs == null) return { known: false, racks: [] };
  const weight = bike.weight_with_battery_lbs;
  const combined = +(weight * 2).toFixed(2);
  const matches = racks.filter((rack) => {
    if (!(rack.hitch_sizes_in || []).some((s) => Number(s) === Number(hitchSizeIn))) return false;
    const limits = rackLimits(rack, hitchSizeIn);
    if (limits.perBike == null || limits.total == null) return false;
    return weight <= limits.perBike && combined <= limits.total;
  });
  return { known: true, racks: matches, weight, combined };
}

function featuredRackForBike(bike, racks) {
  const ranked = [...racks].sort((a, b) => {
    const aLim = a.max_weight_per_bike_lbs_2in ?? -1;
    const bLim = b.max_weight_per_bike_lbs_2in ?? -1;
    return bLim - aLim;
  });
  return ranked[0] || null;
}

function featuredBikeForRack(rack, bikes) {
  const withWeight = bikes.filter((b) => b.weight_with_battery_lbs != null);
  if (!withWeight.length) return bikes[0] || null;
  const limit = rack.max_weight_per_bike_lbs_2in;
  if (limit == null) return withWeight[0];
  const under = withWeight
    .filter((b) => b.weight_with_battery_lbs <= limit)
    .sort((a, b) => b.weight_with_battery_lbs - a.weight_with_battery_lbs);
  return under[0] || withWeight.sort((a, b) => a.weight_with_battery_lbs - b.weight_with_battery_lbs)[0];
}

function fitAnswer(bike, rack) {
  const result = evaluateRack([bike], rack, { ...DEFAULT_OPTS, bikeCount: 1 });
  const name = bikeLabel(bike);
  const rackName = rackLabel(rack);
  if (bike.weight_with_battery_lbs == null) {
    return `${name} curb weight is ${UNPUBLISHED_VERIFY} Fit on the ${rackName} cannot be confirmed from weight alone. Other published checks may still flag tire, wheelbase, hitch, fender, or frame issues.`;
  }
  if (result.status === "direct") {
    return `Yes. Under the default 2" hitch and battery-removal settings, the ${name} is a direct fit on the ${rackName} using only published dataset values.`;
  }
  if (result.status === "caveat") {
    const reasons = result.caveats.slice(0, 3).join(" ");
    return `The ${name} fits the ${rackName} with a caveat under the default 2" hitch and battery-removal settings. ${reasons}`.trim();
  }
  const reasons = result.fails.slice(0, 3).join(" ");
  return `No. Under the default 2" hitch and battery-removal settings, the ${name} does not fit the ${rackName}. ${reasons}`.trim();
}

export function bikeQuickAnswer(bike, racks) {
  const name = bikeLabel(bike);
  if (bike.weight_with_battery_lbs == null) {
    return `Quick answer: Curb weight for the ${name} is ${UNPUBLISHED_VERIFY} Hitch-rack capacity cannot be confirmed from this dataset.`;
  }
  const carry = racksThatCarryBike(bike, racks, 2);
  const without =
    bike.weight_without_battery_lbs == null
      ? `without-battery weight is ${UNPUBLISHED_VERIFY}`
      : `${formatLbs(bike.weight_without_battery_lbs)} lbs without the battery`;
  const rackBit = carry.known
    ? `${carry.racks.length} of ${racks.length} catalog racks list a 2" per-bike limit at or above ${formatLbs(bike.weight_with_battery_lbs)} lbs`
    : "rack capacity cannot be matched until curb weight is published";
  return `Quick answer: The ${name} is ${formatLbs(bike.weight_with_battery_lbs)} lbs with the battery and ${without}. ${rackBit}.`;
}

export function bikeFaqs(bike, racks) {
  const name = bikeLabel(bike);
  const featured = featuredRackForBike(bike, racks);
  const faqs = [];

  faqs.push({
    q: `How much does the ${name} weigh with and without its battery?`,
    a:
      bike.weight_with_battery_lbs == null && bike.weight_without_battery_lbs == null
        ? `Curb weight with and without the battery is ${UNPUBLISHED_VERIFY}`
        : `Published weight is ${lbsOrUnpublished(bike.weight_with_battery_lbs)} with the battery and ${lbsOrUnpublished(
            bike.weight_without_battery_lbs
          )} without the battery. Battery weight is ${lbsOrUnpublished(bike.battery_weight_lbs)}.`,
  });

  const carry125 = racksThatCarryBike(bike, racks, 1.25);
  const carry2 = racksThatCarryBike(bike, racks, 2);
  let hitchAnswer;
  if (bike.weight_with_battery_lbs == null) {
    hitchAnswer = `The ${name} curb weight is ${UNPUBLISHED_VERIFY} Hitch size depends on the vehicle and the rack, and this dataset cannot confirm a weight-based hitch recommendation without that number.`;
  } else if (carry125.racks.length) {
    hitchAnswer = `Hitch size is set by the vehicle and the rack, not by the bike alone. With the published ${formatLbs(
      bike.weight_with_battery_lbs
    )} lb curb weight, ${carry125.racks.length} catalog rack${
      carry125.racks.length === 1 ? "" : "s"
    } list a 1.25" per-bike limit at or above that weight, and ${carry2.racks.length} list a 2" limit at or above that weight. Confirm the receiver size on the vehicle and the rack.`;
  } else if (carry2.racks.length) {
    hitchAnswer = `Hitch size is set by the vehicle and the rack, not by the bike alone. No catalog rack lists a 1.25" per-bike limit at or above the published ${formatLbs(
      bike.weight_with_battery_lbs
    )} lb curb weight. ${carry2.racks.length} catalog rack${
      carry2.racks.length === 1 ? "" : "s"
    } list a 2" limit at or above that weight. Confirm the receiver size on the vehicle and the rack.`;
  } else {
    hitchAnswer = `Hitch size is set by the vehicle and the rack, not by the bike alone. No catalog rack lists a published per-bike limit at or above the ${name}'s ${formatLbs(
      bike.weight_with_battery_lbs
    )} lb curb weight. Confirm the receiver size and the rack manual.`;
  }
  faqs.push({
    q: `What hitch size do I need for the ${name}?`,
    a: hitchAnswer,
  });

  const two2 = racksThatCarryTwo(bike, racks, 2);
  let twoAnswer;
  if (!two2.known) {
    twoAnswer = `Curb weight for the ${name} is ${UNPUBLISHED_VERIFY} Two-bike capacity cannot be confirmed from this dataset.`;
  } else if (two2.racks.length) {
    twoAnswer = `Yes, on some racks. Two ${name} bikes weigh ${formatLbs(two2.combined)} lbs with batteries. ${
      two2.racks.length
    } catalog rack${two2.racks.length === 1 ? "" : "s"} list a 2" per-bike limit and total capacity that cover that load: ${two2.racks
      .slice(0, 4)
      .map(rackLabel)
      .join(", ")}${two2.racks.length > 4 ? ", and others" : ""}.`;
  } else {
    twoAnswer = `No catalog rack lists both a 2" per-bike limit and a total capacity that cover two ${name} bikes at the published ${formatLbs(
      two2.weight
    )} lb curb weight each (${formatLbs(two2.combined)} lbs combined).`;
  }
  faqs.push({
    q: `Can I carry two ${name} bikes on one rack?`,
    a: twoAnswer,
  });

  if (featured) {
    faqs.push({
      q: `Will the ${name} fit on the ${rackLabel(featured)}?`,
      a: fitAnswer(bike, featured),
    });
  }

  if (bike.battery_weight_lbs != null || bike.weight_without_battery_lbs != null) {
    faqs.push({
      q: `Does removing the battery change the ${name}'s rack weight?`,
      a:
        bike.weight_without_battery_lbs != null
          ? `Yes. Published weight drops from ${lbsOrUnpublished(bike.weight_with_battery_lbs)} with the battery to ${formatLbs(
              bike.weight_without_battery_lbs
            )} lbs without the battery.`
          : bike.battery_weight_lbs != null && bike.weight_with_battery_lbs != null
            ? `The dataset lists a ${formatLbs(bike.battery_weight_lbs)} lb battery. Without-battery curb weight is ${UNPUBLISHED_VERIFY}`
            : `Battery weight is ${UNPUBLISHED_VERIFY}`,
    });
  } else {
    faqs.push({
      q: `Does removing the battery change the ${name}'s rack weight?`,
      a: `Battery weight and without-battery weight are ${UNPUBLISHED_VERIFY}`,
    });
  }

  return faqs.slice(0, 5);
}

export function rackFaqs(rack, bikes) {
  const name = rackLabel(rack);
  const featured = featuredBikeForRack(rack, bikes);
  const faqs = [];

  faqs.push({
    q: `Which hitch sizes does the ${name} fit?`,
    a: `Published hitch sizes: ${hitchList(rack)}.`,
  });

  faqs.push({
    q: `What is the per-bike weight limit of the ${name}?`,
    a: `2" rating: ${
      rack.max_weight_per_bike_lbs_2in == null
        ? UNPUBLISHED_VERIFY
        : `${formatLbs(rack.max_weight_per_bike_lbs_2in)} lbs`
    }. 1.25" rating: ${
      rack.max_weight_per_bike_lbs_1_25in == null
        ? UNPUBLISHED_VERIFY
        : `${formatLbs(rack.max_weight_per_bike_lbs_1_25in)} lbs`
    }.`,
  });

  faqs.push({
    q: `What is the total weight capacity of the ${name}?`,
    a: `2" total: ${
      rack.max_total_weight_lbs_2in == null ? UNPUBLISHED_VERIFY : `${formatLbs(rack.max_total_weight_lbs_2in)} lbs`
    }. 1.25" total: ${
      rack.max_total_weight_lbs_1_25in == null
        ? UNPUBLISHED_VERIFY
        : `${formatLbs(rack.max_total_weight_lbs_1_25in)} lbs`
    }.`,
  });

  const twoBike =
    rack.max_weight_per_bike_lbs_2in != null && rack.max_total_weight_lbs_2in != null
      ? rack.max_total_weight_lbs_2in >= rack.max_weight_per_bike_lbs_2in
      : null;
  faqs.push({
    q: `Can I carry two eBikes on the ${name}?`,
    a:
      twoBike == null
        ? `Per-bike or total capacity for a 2" hitch is ${UNPUBLISHED_VERIFY}`
        : `The ${name} is listed as a 2-bike rack. On a 2" hitch the published limits are ${formatLbs(
            rack.max_weight_per_bike_lbs_2in
          )} lbs per bike and ${formatLbs(rack.max_total_weight_lbs_2in)} lbs total. Each bike still has to meet the per-bike limit.`,
  });

  if (featured) {
    faqs.push({
      q: `Will the ${bikeLabel(featured)} fit on the ${name}?`,
      a: fitAnswer(featured, rack),
    });
  }

  return faqs.slice(0, 5);
}

export function faqPageJsonLd(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function faqSectionHtml(faqs, esc) {
  const items = faqs
    .map((f) => `<h3>${esc(f.q)}</h3>\n      <p>${esc(f.a)}</p>`)
    .join("\n      ");
  return `<section class="panel faq-block" aria-labelledby="quick-answers-heading">
      <h2 id="quick-answers-heading">Quick answers</h2>
      ${items}
    </section>`;
}

export function visibleFaqQuestions(html) {
  return [...html.matchAll(/<section class="panel faq-block"[\s\S]*?<\/section>/g)].flatMap((block) =>
    [...block[0].matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map((m) =>
      m[1]
        .replaceAll("&amp;", "&")
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
    )
  );
}
