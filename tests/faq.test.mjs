import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bikeFaqs,
  bikeQuickAnswer,
  faqPageJsonLd,
  faqSectionHtml,
  rackFaqs,
  visibleFaqQuestions,
} from "../src/faq.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/fitment-data.json"), "utf8"));

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function assertClean(text, label) {
  assert.equal(/\bundefined\b/i.test(text), false, `${label} contains undefined`);
  assert.equal(/\bnull\b/i.test(text), false, `${label} contains null`);
}

describe("FAQ and schema generation", () => {
  it("builds 3-5 dataset-only questions for every bike and rack", () => {
    for (const bike of data.ebikes) {
      const faqs = bikeFaqs(bike, data.racks);
      assert.ok(faqs.length >= 3 && faqs.length <= 5, `${bike.id} FAQ count ${faqs.length}`);
      const html = faqSectionHtml(faqs, esc);
      const schema = faqPageJsonLd(faqs);
      const parsed = JSON.parse(JSON.stringify(schema));
      assert.equal(parsed["@type"], "FAQPage");
      const visible = visibleFaqQuestions(html);
      assert.deepEqual(
        visible,
        parsed.mainEntity.map((q) => q.name)
      );
      assertClean(html + JSON.stringify(schema) + bikeQuickAnswer(bike, data.racks), bike.id);
      for (const faq of faqs) {
        assert.ok(html.includes(`<h3>${esc(faq.q)}</h3>`));
        assert.ok(html.includes(`<p>${esc(faq.a)}</p>`));
        assert.equal(faq.q.includes("undefined") || faq.a.includes("undefined"), false);
      }
    }

    for (const rack of data.racks) {
      const faqs = rackFaqs(rack, data.ebikes);
      assert.ok(faqs.length >= 3 && faqs.length <= 5, `${rack.id} FAQ count ${faqs.length}`);
      const html = faqSectionHtml(faqs, esc);
      const schema = faqPageJsonLd(faqs);
      const parsed = JSON.parse(JSON.stringify(schema));
      const visible = visibleFaqQuestions(html);
      assert.deepEqual(
        visible,
        parsed.mainEntity.map((q) => q.name)
      );
      assertClean(html + JSON.stringify(schema), rack.id);
    }
  });

  it("says unpublished bike weights are not published", () => {
    const vado = data.ebikes.find((b) => b.id === "specialized-turbo-vado");
    const faqs = bikeFaqs(vado, data.racks);
    const blob = faqs.map((f) => `${f.q} ${f.a}`).join(" ");
    assert.match(blob, /Not published, verify with the manufacturer/);
    assert.match(bikeQuickAnswer(vado, data.racks), /Not published, verify with the manufacturer/);
  });

  it("says unpublished 1.25 inch rack ratings are not published", () => {
    const rack = data.racks.find((r) => r.id === "thule-t2-pro-xtr");
    const faqs = rackFaqs(rack, data.ebikes);
    const perBike = faqs.find((f) => /per-bike weight limit/i.test(f.q));
    assert.match(perBike.a, /1\.25" rating: Not published, verify with the manufacturer/);
  });
});
