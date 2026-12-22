import assert from "node:assert/strict";
import test from "node:test";
import { calculateSampleTotal } from "../lib/chat-pricing.ts";
import { chatRequestSchema, extractionSchema } from "../lib/chat-schema.ts";
import { photoMatchDisposition } from "../lib/chat-photo.ts";
import { isGeneralInformationQuestion } from "../lib/chat-intent.ts";
import { formatMaterialPrice, materialPriceLabel } from "../lib/material-display.ts";

test("general recycling questions stay out of the price lookup", () => {
  assert.equal(isGeneralInformationQuestion("Give me examples of scrap"), true);
  assert.equal(isGeneralInformationQuestion("scrap ke examples do"), true);
  assert.equal(isGeneralInformationQuestion("scrap kis type ke hote hai"), true);
  assert.equal(isGeneralInformationQuestion("scrap ke kitne types hote hain?"), true);
  assert.equal(isGeneralInformationQuestion("स्क्रैप के उदाहरण बताओ"), true);
  assert.equal(isGeneralInformationQuestion("स्क्रैप की कीमत क्या है?"), false);
  assert.equal(isGeneralInformationQuestion("List the kinds of plastic scrap"), true);
  assert.equal(isGeneralInformationQuestion("What is the rate for 1 kg of aluminium?"), false);
  assert.equal(isGeneralInformationQuestion("How much is 100 kg of cardboard worth?"), false);
  assert.equal(isGeneralInformationQuestion("How much is cardboard scrap worth?"), false);
  assert.equal(isGeneralInformationQuestion("What types of scrap are worth the most?"), false);
});

test("chat requests accept supported photo data URLs and reject unsafe payloads", () => {
  const messages = [{ role: "user" as const, content: "What material is this?" }];
  const photo = `data:image/jpeg;base64,${"A".repeat(32)}`;
  assert.equal(chatRequestSchema.safeParse({ messages, imageDataUrl: photo }).success, true);
  assert.equal(chatRequestSchema.safeParse({ messages, imageDataUrl: "data:image/svg+xml;base64,PHN2Zz4=" }).success, false);
  assert.equal(chatRequestSchema.safeParse({ messages: [{ role: "assistant", content: "Please clarify." }] }).success, false);
  assert.equal(chatRequestSchema.safeParse({ messages, imageDataUrl: `data:image/jpeg;base64,${"A".repeat(3_400_000)}` }).success, false);
});

test("photo matches require confirmation when visual confidence is medium or low", () => {
  assert.equal(photoMatchDisposition("Copper scrap", "high"), "identified");
  assert.equal(photoMatchDisposition("Copper scrap", "medium"), "confirm");
  assert.equal(photoMatchDisposition("Copper scrap", "low"), "uncertain");
  assert.equal(photoMatchDisposition("   ", "high"), "uncertain");
});

test("structured chat extraction requires a confidence value for each material", () => {
  const response = {
    intent: "price",
    language: "en",
    materials: [{ name: "Cardboard", quantity: 100, unit: "kg", condition: "dry and sorted", confidence: "high" }],
  };
  assert.equal(extractionSchema.safeParse(response).success, true);
  assert.equal(extractionSchema.safeParse({ ...response, materials: [{ ...response.materials[0], confidence: "guess" }] }).success, false);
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
