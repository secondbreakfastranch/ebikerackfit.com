import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateRack,
  evaluateAllRacks,
  customBikeFromForm,
  isDiscontinuedNote,
} from "../src/fitment.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/fitment-data.json"), "utf8"));

function bike(id) {
  const found = data.ebikes.find((b) => b.id === id);
  assert.ok(found, `missing bike ${id}`);
  return found;
}

function rack(id) {
  const found = data.racks.find((r) => r.id === id);
  assert.ok(found, `missing rack ${id}`);
  return found;
}

const defaults = { hitchSizeIn: 2, removeBattery: true };

describe("dataset integrity", () => {
  it("has 40 eBikes and 15 racks", () => {
    assert.equal(data.ebikes.length, 40);
    assert.equal(data.racks.length, 15);
  });

  it("does not mark the current Hollywood SE2 as discontinued", () => {
    assert.equal(isDiscontinuedNote(rack("hollywood-sport-rider-se-ebike").notes), false);
    assert.equal(isDiscontinuedNote(rack("swagman-current").notes), true);
  });
});

describe("weight pass/fail", () => {
  it("passes a light bike on a 60 lb tray", () => {
    const result = evaluateRack([bike("trek-fx-plus-2")], rack("kuat-nv-2-0"), defaults);
    assert.equal(result.bikeResults[0].weight.kind, "pass");
    assert.ok(result.status === "direct" || result.status === "caveat");
    assert.equal(result.fails.some((f) => /exceeds/i.test(f)), false);
  });

  it("fails a 93 lb bike on a 60 lb tray", () => {
    const result = evaluateRack([bike("ride1up-revv-1")], rack("kuat-nv-2-0"), defaults);
    assert.equal(result.status, "fail");
    assert.match(result.fails.join(" "), /Exceeds 60 lb\/tray limit by 33 lbs/);
  });

  it("fails two bikes when combined weight exceeds total capacity", () => {
    const result = evaluateRack(
      [bike("specialized-globe-haul-st"), bike("specialized-globe-haul-st")],
      rack("thule-epos-2"),
      defaults
    );
    // 77.16 * 2 = 154.32 > 140 total, even though 77.16 > 75 per bike also fails
    assert.equal(result.status, "fail");
    assert.ok(result.fails.some((f) => /total capacity/i.test(f) || /tray limit/i.test(f)));
  });

  it("fails combined total even when each bike is under the per-bike limit", () => {
    const heavyish = {
      ...bike("trek-fx-plus-2"),
      id: "synthetic-a",
      weight_with_battery_lbs: 72,
      weight_without_battery_lbs: 72,
    };
    const other = { ...heavyish, id: "synthetic-b" };
    const result = evaluateRack([heavyish, other], rack("thule-epos-2"), defaults);
    assert.equal(result.status, "fail");
    assert.match(result.fails.join(" "), /Combined weight 144 lbs exceeds 140 lb total capacity/);
  });
});

describe("1.25 vs 2 inch hitch derating", () => {
  it("passes Verve+ 3 on Transfer v2 with a 2 inch hitch", () => {
    const result = evaluateRack([bike("trek-verve-plus-3")], rack("kuat-transfer-v2-2-bike"), {
      hitchSizeIn: 2,
      removeBattery: true,
    });
    assert.equal(result.bikeResults[0].weight.kind, "pass");
    assert.equal(result.fails.some((f) => /hitch/i.test(f)), false);
  });

  it("fails Verve+ 3 on Transfer v2 with a 1.25 inch hitch (40 lb derate)", () => {
    const result = evaluateRack([bike("trek-verve-plus-3")], rack("kuat-transfer-v2-2-bike"), {
      hitchSizeIn: 1.25,
      removeBattery: true,
    });
    assert.equal(result.status, "fail");
    assert.match(result.fails.join(" "), /Exceeds 40 lb\/tray limit/);
  });

  it("fails a 2 inch-only rack on a 1.25 inch hitch", () => {
    const result = evaluateRack([bike("trek-fx-plus-2")], rack("hollywood-destination-e"), {
      hitchSizeIn: 1.25,
      removeBattery: true,
    });
    assert.equal(result.status, "fail");
    assert.match(result.fails.join(" "), /Requires 2" hitch/);
  });

  it("does not treat unpublished 1.25 inch capacity as a pass", () => {
    const result = evaluateRack([bike("trek-fx-plus-2")], rack("thule-t2-pro-xtr"), {
      hitchSizeIn: 1.25,
      removeBattery: true,
    });
    assert.notEqual(result.status, "direct");
    assert.match(result.caveats.join(" "), /Verify weight capacity/);
  });
});

describe("battery-removed rescue", () => {
  it("rescues Aventure.2 on Destination E when battery removal is allowed", () => {
    const result = evaluateRack([bike("aventon-aventure-2-step-over")], rack("hollywood-destination-e"), {
      hitchSizeIn: 2,
      removeBattery: true,
    });
    assert.equal(result.status, "caveat");
    assert.equal(result.bikeResults[0].weight.kind, "battery");
    assert.match(
      result.caveats.join(" "),
      /77 lbs with battery → 66.4 lbs without battery; fits 70 lb\/tray limit/
    );
    assert.ok(result.badges.some((b) => b.label === "Fits (Battery Removed)"));
  });

  it("fails the same bike when battery removal is off", () => {
    const result = evaluateRack([bike("aventon-aventure-2-step-over")], rack("hollywood-destination-e"), {
      hitchSizeIn: 2,
      removeBattery: false,
    });
    assert.equal(result.status, "fail");
    assert.match(result.fails.join(" "), /Exceeds 70 lb\/tray limit by 7 lbs/);
  });
});

describe("fat-tire standard vs kit", () => {
  it("requires the NV 2.0 Strap Extender Kit for a 4.0 inch tire", () => {
    const result = evaluateRack([bike("aventon-aventure-2-step-over")], rack("kuat-nv-2-0"), defaults);
    assert.equal(result.bikeResults[0].tire.kind, "adapter");
    assert.match(result.caveats.join(" "), /Strap Extender Kit/);
    assert.ok(result.badges.some((b) => b.label === "Fits with Adapter"));
  });

  it("accepts a 4.0 inch tire on Transfer v2 without a kit", () => {
    const result = evaluateRack([bike("rad-radrover-6-plus")], rack("kuat-transfer-v2-2-bike"), defaults);
    assert.equal(result.bikeResults[0].tire.kind, "pass");
  });

  it("fails a 4.0 inch tire on Door County with no kit max", () => {
    const result = evaluateRack([bike("aventon-aventure-2-step-over")], rack("saris-door-county"), defaults);
    assert.equal(result.status, "fail");
    assert.match(result.fails.join(" "), /4" tire exceeds 3" max/);
  });
});

describe("step-through adapter", () => {
  it("requires the Hollywood Bike Adapter for a step-through frame", () => {
    const result = evaluateRack(
      [bike("aventon-aventure-2-step-through")],
      rack("hollywood-sport-rider-se-ebike"),
      defaults
    );
    assert.equal(result.bikeResults[0].frame.kind, "adapter");
    assert.match(result.caveats.join(" "), /Bike Adapter/);
    assert.ok(result.badges.some((b) => b.label === "Fits with Adapter"));
  });

  it("does not require a step-through adapter for a step-over frame", () => {
    const result = evaluateRack(
      [bike("aventon-aventure-2-step-over")],
      rack("hollywood-sport-rider-se-ebike"),
      defaults
    );
    assert.equal(result.bikeResults[0].frame.kind, "pass");
  });
});

describe("fender warning", () => {
  it("flags HoldUp EVO when the bike has stock fenders", () => {
    const result = evaluateRack([bike("aventon-level-2")], rack("yakima-holdup-evo"), defaults);
    assert.notEqual(result.status, "direct");
    assert.equal(result.bikeResults[0].fenders.kind, "fender");
    assert.match(result.caveats.join(" "), /Do not use if your bike has a front fender/);
  });

  it("does not flag HoldUp EVO when stock fenders are toggled off", () => {
    const result = evaluateRack([bike("aventon-level-2")], rack("yakima-holdup-evo"), {
      ...defaults,
      fenders: { "aventon-level-2": false },
    });
    assert.equal(result.bikeResults[0].fenders.kind, "pass");
  });

  it("never silently passes a conditional fender rack over stock fenders", () => {
    const result = evaluateRack([bike("aventon-level-2")], rack("kuat-nv-2-0"), defaults);
    assert.notEqual(result.status, "direct");
    assert.match(result.caveats.join(" "), /Fender warning/);
    assert.doesNotMatch(result.caveats.join(" "), /Verify before claiming fender compatibility/);
    assert.match(result.caveats.join(" "), /Manufacturer does not specify fender clearance/);
  });
});

describe("null spec verify handling", () => {
  it("never false-passes a bike with unpublished curb weight", () => {
    const results = evaluateAllRacks([bike("specialized-turbo-vado")], data.racks, defaults);
    for (const result of results) {
      assert.notEqual(result.status, "direct");
      if (result.status !== "fail") {
        assert.match(result.caveats.join(" "), /Verify curb weight/);
      } else {
        assert.match(
          [...result.caveats, ...result.fails].join(" "),
          /Verify curb weight|Requires/
        );
      }
    }
  });

  it("never false-passes unpublished bike wheelbase", () => {
    const result = evaluateRack([bike("lectric-xp-3-0")], rack("thule-t2-pro-xtr"), defaults);
    assert.notEqual(result.status, "direct");
    assert.match(result.caveats.join(" "), /Verify wheelbase/);
  });

  it("never false-passes unpublished rack tire width", () => {
    const result = evaluateRack([bike("trek-fx-plus-2")], rack("1up-super-duty-double"), defaults);
    assert.notEqual(result.status, "direct");
    assert.match(result.caveats.join(" "), /Verify tire width/);
  });

  it("never false-passes unpublished rack wheelbase", () => {
    const result = evaluateRack([bike("trek-fx-plus-2")], rack("swagman-current"), defaults);
    assert.notEqual(result.status, "direct");
    assert.match(result.caveats.join(" "), /Verify wheelbase/);
  });
});

describe("custom bike mode", () => {
  it("uses only typed numbers and verifies blanks", () => {
    const custom = customBikeFromForm({
      name: "Garage build",
      weight: "",
      tireWidth: "2.4",
      wheelbase: "",
      frameStyle: "step-over",
      hasFenders: false,
    });
    const result = evaluateRack([custom], rack("thule-t2-pro-xtr"), defaults);
    assert.notEqual(result.status, "direct");
    assert.match(result.caveats.join(" "), /Verify curb weight/);
    assert.match(result.caveats.join(" "), /Verify wheelbase/);
  });
});
