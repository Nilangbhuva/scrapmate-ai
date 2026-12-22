import assert from "node:assert/strict";
import test from "node:test";
import { calculateSampleTotal } from "../lib/chat-pricing.ts";
import { isGeneralInformationQuestion } from "../lib/chat-intent.ts";
import { formatMaterialPrice, materialPriceLabel } from "../lib/material-display.ts";

test("general recycling questions stay out of the price lookup", () => {
  assert.equal(isGeneralInformationQuestion("Give me examples of scrap"), true);
  assert.equal(isGeneralInformationQuestion("scrap ke examples do"), true);
  assert.equal(isGeneralInformationQuestion("scrap kis type ke hote hai"), true);
  assert.equal(isGeneralInformationQuestion("scrap ke kitne types hote hain?"), true);
  assert.equal(isGeneralInformationQuestion("स्क्रैप के उदाहरण बताओ"), true);
  assert.equal(isGeneralInformationQuestion("स्क्रैप की कीमत क्या है?"), false);
  assert.equal(isGeneralInformationQuestion("How much is cardboard scrap worth?"), false);
  assert.equal(isGeneralInformationQuestion("What types of scrap are worth the most?"), false);
});

test("material sample prices display ranges and single-value indices differently", () => {
  assert.equal(formatMaterialPrice(10, 13), "₹10–₹13");
  assert.equal(formatMaterialPrice(45.27, 45.27, "INR", "sourced_index"), "₹45.27");
  assert.equal(formatMaterialPrice(10, 13, "INR", "review_required"), "Price unavailable");
  assert.equal(formatMaterialPrice(null, null), "Price unavailable");
  assert.equal(materialPriceLabel("sourced_index"), "Indicative index");
  assert.equal(materialPriceLabel("sourced_range"), "Indicative sample price");
});

test("sample totals convert kilograms and metric tonnes correctly", () => {
  assert.deepEqual(calculateSampleTotal(10, 13, 100, "kg"), { totalMin: 1000, totalMax: 1300 });
  assert.deepEqual(calculateSampleTotal(18, 25, 2, "tonne"), { totalMin: 36000, totalMax: 50000 });
  assert.deepEqual(calculateSampleTotal(10, 13, null, "unknown"), { totalMin: undefined, totalMax: undefined });
  assert.equal(calculateSampleTotal(10, 13, 100, "unknown"), null);
});
