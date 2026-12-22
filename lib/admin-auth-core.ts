import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "scrapmate_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

export function getAdminAuthConfig() {
  const password = process.env.ADMIN_DASHBOARD_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  if (!password || !sessionSecret) return null;
  return { password, sessionSecret };
}

export function verifyAdminPassword(candidate: string, expected: string) {
  const candidateHash = createHash("sha256").update(candidate).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(candidateHash, expectedHash) && candidate.length === expected.length;
}

function signExpiry(expiry: string, secret: string) {
  return createHmac("sha256", secret).update(`scrapmate-admin:${expiry}`).digest("base64url");
}

export function createAdminSessionToken(secret: string, now = Date.now()) {
  const expiry = String(now + ADMIN_SESSION_TTL_SECONDS * 1000);
  return `${expiry}.${signExpiry(expiry, secret)}`;
}

export function verifyAdminSessionToken(token: string, secret: string, now = Date.now()) {
  const separator = token.indexOf(".");
  if (separator < 1) return false;
  const expiry = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  if (!/^\d+$/.test(expiry) || Number(expiry) <= now || !suppliedSignature) return false;

  const expectedSignature = signExpiry(expiry, secret);
  const suppliedBytes = Buffer.from(suppliedSignature, "base64url");
  const expectedBytes = Buffer.from(expectedSignature, "base64url");
  return suppliedBytes.length === expectedBytes.length && timingSafeEqual(suppliedBytes, expectedBytes);
}
