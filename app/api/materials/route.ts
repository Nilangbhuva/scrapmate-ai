import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const rows = await prisma.material.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: { id: true, name: true, tradeName: true, category: true, condition: true, unit: true, minPrice: true, maxPrice: true, currency: true, sourceUrl: true, sourceDate: true, pricingStatus: true },
    });
    return NextResponse.json(rows.map((item) => ({ ...item, id: item.id.toString(), minPrice: item.minPrice === null ? null : Number(item.minPrice), maxPrice: item.maxPrice === null ? null : Number(item.maxPrice), sourceDate: item.sourceDate.toISOString().slice(0, 10), currency: item.currency.trim() })));
  } catch {
    return NextResponse.json({ error: "Could not load materials." }, { status: 503 });
  }
}
