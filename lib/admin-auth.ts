import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, getAdminAuthConfig, verifyAdminSessionToken } from "@/lib/admin-auth-core";

export async function isAdminAuthenticated() {
  const config = getAdminAuthConfig();
  if (!config) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value ?? "";
  return verifyAdminSessionToken(token, config.sessionSecret);
}
