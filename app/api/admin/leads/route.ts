import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getRecentAdminRequests } from "@/lib/admin-data";

export async function GET() {
  if (!await isAdminAuthenticated()) {
    return NextResponse.json({ error: "Sign in to view demo requests." }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }

  try {
    const requests = await getRecentAdminRequests();
    return NextResponse.json({ requests, limit: 100 }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Demo requests are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
