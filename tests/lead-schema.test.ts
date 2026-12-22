import assert from "node:assert/strict";
import test from "node:test";
import { leadRequestSchema } from "../lib/lead-schema.ts";

const validRequest = {
  name: "Asha Patel",
  phone: "+91 98765 43210",
  city: "Mumbai",
  material: "Cardboard",
  quantity: 125.5,
  unit: "kg",
  consent: true,
};

test("lead requests accept valid contact and material details", () => {
  const result = leadRequestSchema.safeParse(validRequest);
  assert.equal(result.success, true);
});

test("lead requests require consent and a valid Indian mobile number", () => {
  assert.equal(leadRequestSchema.safeParse({ ...validRequest, consent: false }).success, false);
  assert.equal(leadRequestSchema.safeParse({ ...validRequest, phone: "12345" }).success, false);
});

test("lead requests reject invalid quantities and honeypot submissions", () => {
  assert.equal(leadRequestSchema.safeParse({ ...validRequest, quantity: 0 }).success, false);
  assert.equal(leadRequestSchema.safeParse({ ...validRequest, quantity: 1.2345 }).success, false);
  assert.equal(leadRequestSchema.safeParse({ ...validRequest, website: "automated spam" }).success, false);
});
