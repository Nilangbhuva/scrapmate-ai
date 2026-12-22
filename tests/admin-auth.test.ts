import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "../lib/admin-auth-core.ts";

test("admin passwords are checked exactly", () => {
  assert.equal(verifyAdminPassword("correct horse battery staple", "correct horse battery staple"), true);
  assert.equal(verifyAdminPassword("Correct horse battery staple", "correct horse battery staple"), false);
  assert.equal(verifyAdminPassword("correct horse", "correct horse battery staple"), false);
});

test("signed admin sessions expire and reject tampering or another secret", () => {
  const now = 1_800_000_000_000;
  const token = createAdminSessionToken("a-session-secret-with-32-or-more-characters", now);
  assert.equal(verifyAdminSessionToken(token, "a-session-secret-with-32-or-more-characters", now + 1), true);
  assert.equal(verifyAdminSessionToken(token, "a-different-secret-with-32-characters", now + 1), false);
  assert.equal(verifyAdminSessionToken(`${token}x`, "a-session-secret-with-32-or-more-characters", now + 1), false);
  assert.equal(verifyAdminSessionToken(token, "a-session-secret-with-32-or-more-characters", now + ADMIN_SESSION_TTL_SECONDS * 1000), false);
});
