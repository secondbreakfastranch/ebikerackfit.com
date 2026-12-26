function labelOf(bike) {
  if (!bike) return "";
  if (bike.brand && bike.model) return `${bike.brand} ${bike.model}`;
  return bike.model || bike.brand || "Custom eBike";
}

export const DISCLOSURE =
  "As an Amazon Associate, eBikeRackFit earns from qualifying purchases.";

export const SAFETY_DISCLAIMER =
  "Fitment results are informational and based on published manufacturer specs. Vehicle hitch-class ratings, tongue-weight limits, and rear clearances — including spare tires, swing-out doors, and aftermarket fenders or racks — vary by vehicle. Verify your vehicle hitch rating and the bike and rack manuals before you drive.";

export const TRADEMARK_NOTICE =
  "Aventon, Lectric, Rad Power Bikes, Velotric, Ride1Up, Heybike, Specialized, Trek, Cannondale, Kuat, Thule, Yakima, Hollywood Racks, 1UP USA, Saris, Swagman, and other bike and rack names are trademarks of their respective owners. eBikeRackFit is an independent resource and is not affiliated with or endorsed by those companies.";

const FENDER_COPY = {
  "kuat-nv-2-0":
    "Manufacturer does not specify fender clearance. This rack cradles the tires — check front-wheel hook clearance if you have full-coverage fenders.",
  "kuat-piston-pro-x":
    "Fenders can reduce capacity and change fit. Compatibility depends on fender design and tire size; Kuat lists a Fender Strap Kit for fendered bikes.",
  "kuat-transfer-v2-2-bike":
    "Manufacturer does not specify fender clearance. The arms grab the tires and do not contact the frame — check fender clearance before loading.",
  "thule-easyfold-xt-2":
    "Manufacturer does not specify fender clearance. Check that full-coverage fenders clear the wheel trays and straps.",
  "thule-t2-pro-xtr":
    "Thule lists no frame contact, which helps bikes with fenders. Still confirm strap clearance on your fenders.",
  "thule-epos-2":
    "Arms can attach to the frame or rear wheel. Fender fit is not explicitly stated — check clearance if you have full-coverage fenders.",
  "yakima-onramp-2-bike":
    "Yakima says the adjustable frame attachments carry bikes with fenders.",
  "yakima-holdup-evo":
    "Yakima support says: Do not use if your bike has a front fender.",
  "hollywood-sport-rider-se-ebike":
    "This rack uses locking frame hooks. Fender fit is not stated — check that the hooks clear your fenders.",
  "hollywood-destination-e":
    "This rack uses frame and seat-post clamps. Fender fit is not stated — check clamp clearance around your fenders.",
  "1up-heavy-duty-double":
    "Rack arms hold only the tires, with no frame or fork contact.",
  "1up-super-duty-double":
    "Rack arms hold only the tires, with no frame or fork contact.",
  "saris-door-county":
    "The lobster-claw arm holds the bike by the frame without touching the fenders.",
  "swagman-current":
    "Ratchet hooks contact the frame. Fender fit is not stated — check hook clearance if you have full-coverage fenders.",
  "aventon-hitch-rack-pro":
    "Aventon says the rack accommodates bikes with fenders, fat tires, and longer wheelbases, without direct contact to the frame.",
};

const BIKE_COPY = {
  "aventon-aventure-2-step-over":
    "Specs come from Aventon’s archived Aventure.2 page. Published weight is 77 lbs with the 10.6 lb battery installed. Without-battery weight is 77 − 10.6 = 66.4 lbs. Tires are 26 × 4, fenders are included, and wheelbase is 44.9 in. The current Aventon URL now points to a later Aventure model.",
  "aventon-aventure-2-step-through":
    "Specs come from Aventon’s archived Aventure.2 Step-Through page. Published weight is 77 lbs, battery 10.6 lbs, and without-battery weight 66.4 lbs. Tires are 26 × 4, fenders are included, and wheelbase is 44.9 in.",
  "aventon-level-2":
    "Published Level.2 specs: 27.5 × 2.1 tires, fenders included, 7.6 lb battery, and 54.4 lbs without the battery. The stored wheelbase is the larger published size, 44.2 in. A separate Level step-through model is not in this catalog.",
  "aventon-pace-500-3":
    "Manufacturer sources conflict on curb weight: the spec table lists 52 lbs and the FAQ lists 54 lbs with the 7.5 lb battery installed. This page uses the 52 lb spec-table figure — confirm the weight of your bike before loading. Fenders are listed as compatible, not included. Stored wheelbase is the larger published size, 44.5 in.",
  "aventon-abound":
    "Specs come from Aventon’s archived Abound page. Weight is 82 lbs with the 10.6 lb battery; without-battery weight is 71.4 lbs. Tires are 20 × 2.4, fenders are included, the cargo frame is step-through, and wheelbase is 50.2 in.",
  "aventon-soltera-2":
    "Tires are 700c × 38c, stored as 1.5 in wide on a 27.6 in wheel. Fenders are compatible, not included. Battery is 4.14 lbs; without-battery weight is 41.86 lbs. Stored wheelbase is the larger published size, 41.4 in. A Soltera 2 Step-Through model is not in this catalog.",
  "aventon-sinch-2":
    "Folding step-through with 20 × 4 tires and included fenders. Weight is 68 lbs with the 7.6 lb battery; without-battery weight is 60.4 lbs. Wheelbase is 44.5 in.",
  "aventon-ramblas":
    "Published weight is 54 lbs for size large, without pedals. Battery is 8.44 lbs; without-battery weight is 45.56 lbs. M/L/XL tires are 29 × 2.4. Fenders are compatible, not included. Stored wheelbase is the largest published size, 49.4 in.",
  "lectric-xp-3-0":
    "Lectric published 64 lbs with the 7 lb battery installed, so without-battery weight is 57 lbs. Tires are 20 × 3 and steel fenders are included. Wheelbase is not published. The current Lectric URL now shows a later XP model.",
  "lectric-xp-3-0-step-thru":
    "Same published weight as the standard XP 3.0: 64 lbs with the 7 lb battery, 57 lbs without. Tires are 20 × 3 and steel fenders are included. Wheelbase is not published.",
  "lectric-xp-lite-2":
    "Lectric published 41 lbs with the 7 lb battery removed, so with-battery weight is 48 lbs. Tires are 20 × 2.5. Fenders are not listed in the box contents. Wheelbase is not published.",
  "lectric-xpeak":
    "Published weight is 67 lbs, with Lectric listing 59 lbs plus an 8 lb battery. Tires are 26 × 4. Fenders were offered only as a preorder or special add-on. Wheelbase is not published.",
  "lectric-xpedition":
    "Published weight with one battery installed is 68 lbs; Lectric lists 61 lbs plus a 7 lb battery. Tires are 20 × 3 and steel fenders are included. Wheelbase is not published.",
  "lectric-one":
    "Lectric published 48 lbs without the battery and a 7 lb battery, so with-battery weight is 55 lbs. Tires are 20 × 2.5. Fenders were a special offer, not standard. The low-step frame is treated as step-through. Wheelbase is not published.",
  "rad-radrover-6-plus":
    "High-Step published weight is 73.4 lbs, or 65.7 lbs with the battery removed. The Step-Thru version is listed separately by Rad at 72.5 / 64.8 lbs and is not this catalog row. Tires are 26 × 4 and fenders are full coverage.",
  "rad-radrunner-2":
    "Published weight is 65 lbs; battery weight is 7.7 lbs and without-battery weight is 57.3 lbs. Tires are 20 × 3.3. Fenders are sold separately. The frame is step-through.",
  "rad-radrunner-plus":
    "These figures are for the archived RadRunner Plus: 77 lbs, 69.3 lbs with the battery removed, 20 × 3.3 tires, and full-coverage fenders. The later 2025 RadRunner Plus is a different model and is not used here.",
  "rad-radwagon-4":
    "Rad published 76.7 lbs and did not say whether that figure includes the battery, so it is treated as the as-sold weight. Without-battery weight is not published. Tires are 22 × 3, fenders are full coverage, and wheelbase is 53.76 in.",
  "rad-radcity-5-plus":
    "High-Step published weight is 65 lbs, or 57.4 lbs with the battery removed. The Step-Thru version is listed by Rad at 64 / 56.4 lbs and is not this catalog row. Tires are 27.5 × 2.0, fenders are full coverage, and wheelbase is 44 in.",
  "rad-radexpand-5":
    "Published weight is 62.5 lbs; without-battery weight is 54.8 lbs. Tires are 20 × 4.0 and fenders are full coverage.",
  "velotric-discover-2":
    "Published weight is 63 lbs; Velotric did not say whether that includes the battery. Tires are 27.5 × 2.4 and fenders are full coverage. Wheelbase is not published. The catalog row is the step-through version.",
  "velotric-nomad-1-plus":
    "High-step published weight is 71 lbs; the step-thru version is listed at 70 lbs and is not this catalog row. Tires are 26 × 4.0 and fenders are full coverage. Wheelbase is not published. Velotric marks this model no longer available.",
  "velotric-fold-1":
    "Published weight is 63 lbs. One comparison note says that figure may exclude fenders, kickstand, and pedals, so confirm curb weight before loading. Tires are 20 × 3.0 and fenders are full coverage. Wheelbase is not published.",
  "velotric-packer-1":
    "Published weight is 75 lbs. The bike uses mixed wheels: 26 × 2.4 front and 20 × 3.0 rear. Fitment uses the wider 3.0 in rear tire. Fenders are full coverage. Wheelbase is not published.",
  "ride1up-700-series":
    "Published weight is 62 lbs for both XR and ST geometry. Tires are 27.5 × 2.4, fenders are included, and wheelbase is 44 in. This catalog row is the step-over version.",
  "ride1up-turris":
    "Published weight is 54 lbs. Tires are 27.5 × 2.4, alloy fenders are included, and wheelbase is 43 in.",
  "ride1up-lmtd-v2":
    "Published weight is 55 lbs. Tires are 27.5 × 2.4, stock fenders are included, and wheelbase is 43 in.",
  "ride1up-cafe-cruiser":
    "Published weight is 65 lbs. Tires are 26 × 3 and hardened alloy fenders are included. Stored wheelbase is the larger published size, 49 in.",
  "ride1up-portola":
    "These figures are for the original Portola: 59 lbs, 20 × 3 tires, included fenders, and 44.3 in wheelbase. Portola 02 is a later model and is not used here.",
  "ride1up-revv-1":
    "Published weight is 93 lbs. Tires are 20 × 4.0, fenders are included, and wheelbase is 49 in. Other Revv 1 variants are not separate catalog rows.",
  "heybike-mars-2-0":
    "Published weight is 75 lbs. Tires are 20 × 4.0. Heybike lists a kickstand, rear rack, and a fender as included. Wheelbase is not published.",
  "heybike-ranger-s":
    "Published weight is 72 lbs. Tires are 20 × 4.0. Rear rack and fenders are included. The frame is a step-through folder. Wheelbase is not published.",
  "heybike-horizon":
    "Published weight is 79.4 lbs. Tires are 24 × 4.0. The bike is full-suspension, folding, and low-step. A fender is included. Wheelbase is not published.",
  "heybike-brawn":
    "Published weight is 78.3 lbs. Tires are 26 × 4.0. The frame has fender mounts, but fenders are not listed in the box. Wheelbase is 45.9 in.",
  "specialized-turbo-como":
    "Published weight is 64.26 lbs for size MD. Tires are 27.5 × 2.3 and DRYTECH fenders are equipped. The frame is a low step-through. Stored wheelbase is the largest published size, 48.9 in.",
  "specialized-turbo-vado":
    "Specialized does not publish curb weight for this 2020 Turbo Vado 4.0 page. Tires are 700 × 47c, stored as 1.85 in wide. DRYTECH fenders are listed. Stored wheelbase is the largest published size, 46.2 in.",
  "specialized-globe-haul-st":
    "Published weight is 77.16 lbs. Tires are 20 × 3.5 and cargo fenders are listed. Wheelbase is 42.9 in.",
  "trek-verve-plus-3":
    "Published weight is 53.33 lbs for size M. Tires are 700 × 50 mm, stored as 1.97 in. SKS fenders are listed. Stored wheelbase is the largest published size, 45.87 in. The Lowstep version is not a separate catalog row.",
  "trek-fx-plus-2":
    "Published weight is 40.13 lbs for size M. Tires are 700 × 40 mm, stored as 1.57 in. SKS fenders are listed. Stored wheelbase is the largest published size, 44.21 in. Trek’s geometry table lists a 27.5 in wheel while the tire spec is 700 × 40 mm.",
  "cannondale-adventure-neo":
    "Cannondale does not publish bike weight or wheelbase for the Adventure Neo 4. Tires are 27.5 × 2.20. The frame is step-through. Fenders are not listed in the specs, though the fork has fender mounts.",
};

const RACK_COPY = {
  "kuat-nv-2-0":
    "Rated 60 lbs per bike on both 1.25 in and 2 in receivers, 120 lbs total. Standard tire max is 3.5 in; tires from 3.5 to 5 in need the Strap Extender Kit. Max wheelbase is 50 in. Not RV compatible. A loading ramp is optional. Step-through compatibility is based on the tire-cradle design.",
  "kuat-piston-pro-x":
    "Rated 67 lbs per bike on a 2 in hitch and 60 lbs per bike on a 1.25 in hitch. Max tire is 4.8 in for 18–29 in wheels. Max wheelbase is 53 in for 18–29 in wheels and 50 in for 32 in wheels. RV use is limited to a chassis-mounted 2 in hitch at 42 lbs per bike. Tire arms do not contact the frame.",
  "kuat-transfer-v2-2-bike":
    "Rated 60 lbs per bike on a 2 in hitch and 40 lbs per bike on a 1.25 in hitch. Max tire is 5 in. RV use is limited to a chassis-mounted 2 in hitch at 40 lbs per bike. Transfer v2 does not have a ramp accessory. The $398 reference price may be for a 1-bike configuration.",
  "thule-easyfold-xt-2":
    "Rated 65 lbs per bike and 130 lbs total. Standard tire max is 3 in, or 4.7 in with XXL straps. Wheel size is 16–29 in and max wheelbase is 51.2 in. Fits 1.25 in and 2 in receivers; Thule does not split capacity by hitch size. Ramp included. RV travel is listed.",
  "thule-t2-pro-xtr":
    "The published 2 in model is rated 60 lbs per bike and 120 lbs total, with 5 in tires, 20–29 in wheels, and a 50 in wheelbase. Thule says a 1.25 in version exists, but that hitch capacity is not published. RV use is approved at a reduced load.",
  "thule-epos-2":
    "Rated 75 lbs per bike and 140 lbs total. Standard tire max is 3.2 in, or 5 in with XXL straps. Wheels 16–32 in, max wheelbase 53 in. Fits 1.25 in and 2 in; capacity is not split by hitch size. RV approved at reduced load. Step-through bikes can be held by the rear wheel.",
  "yakima-onramp-2-bike":
    "Yakima marks this rack no longer available. It requires a 2 in receiver and is rated 66 lbs per bike. Standard tires up to 3.25 in, or 4.5 in with the FatStrap Kit. Wheelbase up to 50 in. Integrated ramp. RV and off-road ratings drop to 40 lbs per bike.",
  "yakima-holdup-evo":
    "Yakima marks this rack no longer available. Rated 50 lbs per bike and 100 lbs total. Product page tire max is 4.8 in and wheelbase max is 48 in. Not for campers, trailers, or RVs. Wheel-hook design with no frame contact.",
  "hollywood-sport-rider-se-ebike":
    "This is the current Sport Rider SE2 e-bike rack, not the discontinued older SE. Rated 80 lbs per bike and 160 lbs total. Fits 1.25 in and 2 in receivers; a Class 2 hitch is required. Max wheelbase 60 in, max tire 5 in. Not for RVs, trailers, or towed vehicles. Step-through bikes need the Bike Adapter.",
  "hollywood-destination-e":
    "2 in hitch only — do not use a 1.25-to-2 adapter. Rated 70 lbs per bike and 140 lbs total. Max wheelbase 50 in, max tire 4.5 in, wheels 20–32 in. Includes a 46 in ramp. Step-through bikes can use the seat-post grabber. Class B RV use is conditional.",
  "1up-heavy-duty-double":
    "Rated 65 lbs per bike on pavement, off-road, and RV for the 2-bike base. Standard tire max is 3 in, or 5 in with the Fat Tire Spacer Kit. Max wheelbase is 54 in. 2 in hitch. Wheel diameter and ramp availability are not published. The $500 reference price may be the single-bike rack.",
  "1up-super-duty-double":
    "Rated 100 lbs per bike and 200 lbs total for the 2-bike base, including RV use. Standard max wheelbase is 54 in; trays can extend to 58 in. Tire width and wheel diameter are not published on the current official page. The $675 figure is a starting reference price.",
  "saris-door-county":
    "2 in receivers only. Rated 60 lbs per bike. Wheelbase up to 48 in, tires up to 3 in, wheels 20–29 in. Approved for Class A, B, and C motorhomes, not tow-behind trailers. Electric lift assist needs a 7-pin connection. Step-through loading is awkward, so an adapter is recommended. MSRP shown is the regular price.",
  "swagman-current":
    "Swagman marks Current discontinued and points to Current Pro. Rated 60 lbs per bike on 1.25 in and 2 in receivers. Tires up to 5 in. Wheelbase, wheel size, and RV approval are not published. Step-through bikes may need an adapter.",
  "aventon-hitch-rack-pro":
    "Requires a 2 in receiver. Rated 85 lbs per bike and 170 lbs total. Not RV rated. Ramp sold separately. Max tire width, wheelbase, and wheel size are not published as numbers. Aventon says it fits Aventon models including cargo bikes.",
};

export function buyerFenderNote(rack) {
  return FENDER_COPY[rack.id] || "Fender fit is conditional — check clearance before loading.";
}

export function buyerBikeNotes(bike) {
  return BIKE_COPY[bike.id] || "See the official source for the published specs used on this page.";
}

export function buyerRackNotes(rack) {
  return RACK_COPY[rack.id] || "See the official source for the published specs used on this page.";
}

export function stripSubjectPrefix(message, bike) {
  if (!message) return "";
  let text = String(message);
  text = text.replace(/^Bike \d+:\s*/, "");
  if (bike) {
    const label = labelOf(bike);
    if (text.startsWith(`${label}: `)) text = text.slice(label.length + 2);
  }
  return text;
}

export function reasonItems(result, bike) {
  const list = result.status === "fail" ? result.fails : result.caveats;
  if (!list.length) {
    return ["Passes published weight, tire, wheelbase, hitch, fender, and frame checks."];
  }
  return list.map((item) => stripSubjectPrefix(item, bike));
}

export function reasonListHtml(items, esc) {
  return `<ul class="reason-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
}

export function brandMarkSvg() {
  return `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <rect width="40" height="40" rx="9" fill="#0d6b4a"/>
    <text x="20" y="26.2" text-anchor="middle" font-family="Segoe UI, Helvetica Neue, Arial, sans-serif" font-size="15.5" font-weight="750" letter-spacing="-0.08em" fill="#ffffff">eR</text>
  </svg>`;
}

function specIcon(paths) {
  return `<svg class="spec-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">${paths}</svg>`;
}

export function fitmentSpecBar() {
  const items = [
    {
      label: "Weight &amp; Battery",
      icon: specIcon(
        `<path d="M4.2 15.6h11.6"/><path d="M6.2 15.6V8.4h7.6v7.2"/><path d="M10 8.4V5.2"/><path d="M7.6 5.2h4.8"/><circle cx="10" cy="12.1" r="1.15"/>`
      ),
    },
    {
      label: "Tire Width",
      icon: specIcon(
        `<circle cx="10" cy="10" r="6.4"/><circle cx="10" cy="10" r="2.3"/><path d="M10 3.6v1.5M10 14.9v1.5M3.6 10h1.5M14.9 10h1.5"/>`
      ),
    },
    {
      label: "Wheelbase",
      icon: specIcon(
        `<path d="M3.2 13.6h13.6"/><path d="M3.2 13.6V11"/><path d="M16.8 13.6V11"/><path d="M6.4 13.6v-1.5M10 13.6v-2.2M13.6 13.6v-1.5"/>`
      ),
    },
    {
      label: `Hitch Size <span class="spec-size">1.25&quot; / 2&quot;</span>`,
      icon: specIcon(
        `<rect x="3.4" y="8.1" width="6.2" height="5.4" rx="0.8"/><path d="M9.6 10.8h6.8"/><path d="M14.6 8.4v4.8"/><rect x="13.3" y="7.2" width="3.4" height="7.2" rx="0.7"/>`
      ),
    },
  ];
  return `<ul class="spec-bar" aria-label="Fitment measurements checked">
    ${items
      .map(
        (item) => `<li>${item.icon}<strong>${item.label}</strong></li>`
      )
      .join("")}
  </ul>`;
}
