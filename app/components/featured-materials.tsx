import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatMaterialPrice, materialPriceLabel } from "@/lib/material-display";

const featured = [
  { name: "Cardboard", icon: "\u25a4", tone: "paper" },
  { name: "PET bottles", icon: "\u25c9", tone: "plastic" },
  { name: "Copper scrap", icon: "\u2301", tone: "metal" },
  { name: "Aluminium scrap", icon: "\u25c7", tone: "metal" },
];

export async function FeaturedMaterials() {
  await connection();
  let materials: Array<{ name: string; tradeName: string | null; unit: string; minPrice: { toString(): string } | null; maxPrice: { toString(): string } | null; currency: string; pricingStatus: string; icon: string; tone: string }> = [];
  let unavailable = false;
  try {
    const records = await prisma.material.findMany({
      where: { name: { in: featured.map((item) => item.name) } },
      select: { name: true, tradeName: true, unit: true, minPrice: true, maxPrice: true, currency: true, pricingStatus: true },
    });
    const byName = new Map(records.map((item) => [item.name, item]));
    materials = featured.flatMap((feature) => {
      const record = byName.get(feature.name);
      return record ? [{ ...feature, ...record }] : [];
    });
  } catch {
    unavailable = true;
  }

  if (!materials.length) return <p className="price-footnote">{unavailable ? "Sample materials are temporarily unavailable." : "No featured materials are available yet."}</p>;
  return <div className="material-preview-grid">{materials.map((item) => <Link href="/materials" className={`preview-card ${item.tone}`} key={item.name}>
      <div className="preview-symbol">{item.icon}</div>
      <div className="preview-content"><span>{item.tradeName}</span><h3>{item.name}</h3><small>{materialPriceLabel(item.pricingStatus)} / {item.unit}</small></div>
      <strong>{formatMaterialPrice(item.minPrice === null ? null : Number(item.minPrice), item.maxPrice === null ? null : Number(item.maxPrice), item.currency.trim(), item.pricingStatus)}</strong>
      <span className="preview-arrow"><ArrowRight size={16} /></span>
  </Link>)}</div>;
}
