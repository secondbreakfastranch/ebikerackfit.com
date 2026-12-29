import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AMAZON_TAG, amazonUrl } from "../src/fitment.mjs";
import { compareToLimit, computeHitchWeight, resolveBikeLoad } from "../src/hitch-weight.mjs";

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

describe("limit bands", () => {
  it("marks a load under 90% of the limit as pass", () => {
    assert.equal(compareToLimit(50, 60).status, "pass");
  });

  it("marks a load within 10% of the limit as close", () => {
    assert.equal(compareToLimit(54, 60).status, "close");
    assert.equal(compareToLimit(60, 60).status, "close");
  });

  it("marks a load over the limit as over", () => {
    assert.equal(compareToLimit(61, 60).status, "over");
  });

  it("does not guess when a value is missing", () => {
    assert.equal(compareToLimit(null, 60).status, "verify");
    assert.equal(compareToLimit(50, null).status, "verify");
  });
});

describe("calculator math", () => {
  it("passes a light bike on a high-capacity rack when rack weight is entered", () => {
    const calc = computeHitchWeight({
      bikes: [bike("trek-fx-plus-2")],
      rack: rack("1up-super-duty-double"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 40,
      tongueWeightLbs: 350,
    });
    assert.equal(calc.result, "pass");
    assert.equal(calc.bikesLbs, 40.13);
    assert.equal(calc.totalLoadLbs, 80.13);
    assert.equal(calc.checks.find((c) => c.id === "bike-1-per-bike").status, "pass");
    assert.equal(calc.checks.find((c) => c.id === "rack-total").status, "pass");
    assert.equal(calc.checks.find((c) => c.id === "tongue-weight").status, "pass");
  });

  it("flags close-to-limit when the bike is within 10% of the tray rating", () => {
    const calc = computeHitchWeight({
      bikes: [bike("lectric-xp-3-0")],
      rack: rack("thule-easyfold-xt-2"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 20,
    });
    // 64 / 65 = 98.5% of the per-bike limit
    assert.equal(calc.checks.find((c) => c.id === "bike-1-per-bike").status, "close");
    assert.equal(calc.result, "close");
  });

  it("fails when a bike exceeds the per-bike limit and names that input", () => {
    const calc = computeHitchWeight({
      bikes: [bike("ride1up-revv-1")],
      rack: rack("kuat-nv-2-0"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 52,
    });
    assert.equal(calc.result, "over");
    assert.equal(calc.checks.find((c) => c.id === "bike-1-per-bike").status, "over");
    assert.ok(calc.causes.some((c) => c.input === "bike1"));
    assert.ok(calc.suggestions.some((s) => s.kind === "rack" && s.racks.length));
  });

  it("subtracts published battery weight when removal is checked", () => {
    const withBattery = resolveBikeLoad(bike("aventon-level-2"), { removeBattery: false });
    const without = resolveBikeLoad(bike("aventon-level-2"), { removeBattery: true });
    assert.equal(withBattery.loadLbs, 62);
    assert.equal(without.loadLbs, 54.4);
    assert.equal(without.batteryRemoved, true);

    const calc = computeHitchWeight({
      bikes: [bike("aventon-level-2")],
      rack: rack("kuat-nv-2-0"),
      racks: data.racks,
      hitchSizeIn: 2,
      removeBattery: true,
      rackWeightOverrideLbs: 30,
    });
    assert.equal(calc.bikes[0].loadLbs, 54.4);
    assert.equal(calc.checks.find((c) => c.id === "bike-1-per-bike").status, "close");
  });

  it("does not subtract a battery when battery weight is unpublished", () => {
    const load = resolveBikeLoad(bike("trek-fx-plus-2"), { removeBattery: true });
    assert.equal(load.loadLbs, 40.13);
    assert.equal(load.batteryRemoved, false);
    assert.equal(load.batteryMissing, true);
    assert.match(load.note, /Not published, verify with the manufacturer/i);
  });

  it("keeps unpublished curb weight as verify instead of a guessed pass", () => {
    const calc = computeHitchWeight({
      bikes: [bike("specialized-turbo-vado")],
      rack: rack("1up-super-duty-double"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 40,
    });
    assert.equal(calc.result, "verify");
    assert.equal(calc.bikes[0].loadLbs, null);
    assert.match(calc.checks.find((c) => c.id === "bike-1-per-bike").message, /Not published/);
    assert.doesNotMatch(JSON.stringify(calc), /undefined/);
  });

  it("treats unpublished rack weight as verify until the user enters it", () => {
    const missing = computeHitchWeight({
      bikes: [bike("trek-fx-plus-2")],
      rack: rack("kuat-nv-2-0"),
      racks: data.racks,
      hitchSizeIn: 2,
    });
    assert.equal(missing.rack.weightLbs, null);
    assert.equal(missing.totalLoadLbs, null);
    assert.equal(missing.checks.find((c) => c.id === "rack-weight").status, "verify");
    assert.match(missing.checks.find((c) => c.id === "rack-weight").message, /Not published/);

    const entered = computeHitchWeight({
      bikes: [bike("trek-fx-plus-2")],
      rack: rack("kuat-nv-2-0"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 52,
    });
    assert.equal(entered.totalLoadLbs, 92.13);
    assert.equal(entered.checks.some((c) => c.id === "rack-weight"), false);
  });

  it("adds both bikes for a 2-bike load and checks total capacity", () => {
    const one = computeHitchWeight({
      bikes: [bike("specialized-globe-haul-st")],
      rack: rack("thule-epos-2"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 50,
    });
    const two = computeHitchWeight({
      bikes: [bike("specialized-globe-haul-st"), bike("specialized-globe-haul-st")],
      rack: rack("thule-epos-2"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 50,
    });
    assert.equal(one.bikes.length, 1);
    assert.equal(two.bikes.length, 2);
    assert.equal(two.bikesLbs, 154.32);
    assert.equal(two.checks.find((c) => c.id === "rack-total").status, "over");
    assert.equal(two.result, "over");
  });

  it("shows typical tongue-weight ranges only when the vehicle rating is omitted", () => {
    const omitted = computeHitchWeight({
      bikes: [bike("trek-fx-plus-2")],
      rack: rack("kuat-nv-2-0"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 40,
    });
    assert.equal(omitted.tongueWeightLbs, null);
    assert.equal(omitted.typicalTongueWeights.length, 3);
    assert.equal(omitted.checks.some((c) => c.id === "tongue-weight"), false);

    const entered = computeHitchWeight({
      bikes: [bike("trek-fx-plus-2")],
      rack: rack("kuat-nv-2-0"),
      racks: data.racks,
      hitchSizeIn: 2,
      rackWeightOverrideLbs: 40,
      tongueWeightLbs: 70,
    });
    assert.equal(entered.typicalTongueWeights, null);
    assert.equal(entered.checks.find((c) => c.id === "tongue-weight").status, "over");
    assert.ok(entered.causes.some((c) => c.input === "tongue"));
  });

  it("fails a 2-inch-only rack on a 1.25 inch hitch", () => {
    const calc = computeHitchWeight({
      bikes: [bike("trek-fx-plus-2")],
      rack: rack("hollywood-destination-e"),
      racks: data.racks,
      hitchSizeIn: 1.25,
      rackWeightOverrideLbs: 40,
    });
    assert.equal(calc.result, "over");
    assert.ok(calc.causes.some((c) => c.input === "hitch"));
  });
});

describe("amazon tag constant", () => {
  it("builds every Amazon URL from AMAZON_TAG", () => {
    assert.equal(AMAZON_TAG, "ebikerackfit-20");
    assert.equal(amazonUrl("B01MAWC481"), "https://www.amazon.com/dp/B01MAWC481?tag=ebikerackfit-20");
    const fitment = readFileSync(join(root, "src/fitment.mjs"), "utf8");
    const build = readFileSync(join(root, "src/build.mjs"), "utf8");
    const checker = readFileSync(join(root, "src/checker.mjs"), "utf8");
    assert.equal((fitment.match(/ebikerackfit-20/g) || []).length, 1);
    assert.equal(fitment.includes("smartdeskdojo-20"), false);
    assert.equal(build.includes("smartdeskdojo-20"), false);
    assert.equal(checker.includes("smartdeskdojo-20"), false);
    assert.equal(data.meta.amazon_tag, undefined);
  });
});
