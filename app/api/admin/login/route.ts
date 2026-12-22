import { z } from "zod";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  getAdminAuthConfig,
  verifyAdminPassword,
} from "@/lib/admin-auth-core";

const loginSchema = z.object({ password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter the admin password and try again." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter the admin password and try again." }, { status: 400 });

  const config = getAdminAuthConfig();
  if (!config) {
    return NextResponse.json({ error: "Admin sign-in is not configured. Add an admin password and session secret to .env, then restart the app." }, { status: 503 });
  }
  if (!verifyAdminPassword(parsed.data.password, config.password)) {
    return NextResponse.json({ error: "That password wasn’t accepted." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(config.sessionSecret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });
  return response;
}
