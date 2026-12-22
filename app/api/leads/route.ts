import { NextResponse } from "next/server";
import { leadRequestSchema } from "@/lib/lead-schema";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 10_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid form request." }, { status: 400 });
  }

  const parsed = leadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({
      error: parsed.error.issues[0]?.message ?? "Please check the form and try again.",
    }, { status: 400 });
  }

  try {
    await prisma.lead.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        city: parsed.data.city,
        material: parsed.data.material,
        quantity: parsed.data.quantity,
        unit: parsed.data.unit,
        consent: parsed.data.consent,
      },
      select: { id: true },
    });

    return NextResponse.json({
      message: "Your request was recorded for this demo. No buyer or pickup is confirmed yet.",
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not save your request. Please try again later." }, { status: 503 });
  }
}
