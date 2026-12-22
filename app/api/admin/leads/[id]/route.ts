import { z } from "zod";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { ADMIN_LEAD_STATUSES, updateAdminRequest } from "@/lib/admin-data";
import { prisma } from "@/lib/prisma";

const privateHeaders = { "Cache-Control": "private, no-store" };
const updateSchema = z.object({
  status: z.enum(ADMIN_LEAD_STATUSES).optional(),
  notes: z.string().max(2_000).nullable().optional(),
}).strict().refine((value) => value.status !== undefined || value.notes !== undefined);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!await isAdminAuthenticated()) {
    return NextResponse.json({ error: "Sign in to update demo requests." }, { status: 401, headers: privateHeaders });
  }

  const { id } = await context.params;
  if (!/^[1-9]\d{0,18}$/.test(id)) {
    return NextResponse.json({ error: "That request ID is not valid." }, { status: 400, headers: privateHeaders });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 5_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: privateHeaders });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request update is not valid JSON." }, { status: 400, headers: privateHeaders });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a valid status or enter a note up to 2,000 characters." }, { status: 400, headers: privateHeaders });
  }

  const leadId = BigInt(id);
  try {
    const existing = await prisma.lead.findUnique({ where: { id: leadId }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "That request could not be found." }, { status: 404, headers: privateHeaders });
    }

    const updates: { status?: (typeof ADMIN_LEAD_STATUSES)[number]; notes?: string | null } = {};
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes?.trim() || null;

    const updatedRequest = await updateAdminRequest(leadId, updates);
    return NextResponse.json({ request: updatedRequest }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: "This request could not be updated right now." }, { status: 503, headers: privateHeaders });
  }
}
