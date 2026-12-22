"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { formatMaterialPrice, materialPriceLabel } from "@/lib/material-display";

type Material = { id: string; name: string; tradeName: string | null; category: string; condition: string; unit: string; minPrice: number | null; maxPrice: number | null; currency: string; sourceUrl: string; sourceDate: string; pricingStatus: string };
const categories = ["all", "paper", "plastic", "metal", "e-waste", "other"];
const label = (c: string) => c === "all" ? "All materials" : c === "e-waste" ? "E-waste" : c.charAt(0).toUpperCase() + c.slice(1);
function imageTile(m: Material) {
  const name = m.name.toLowerCase();
  if (name === "cardboard") return "tile-0";
  if (m.category === "paper") return "tile-1";
  if (name.includes("pet")) return "tile-2";
  if (name.includes("hdpe")) return "tile-3";
  if (name.includes("ldpe")) return "tile-4";
  if (name.includes("pvc")) return "tile-5";
  if (name.includes("polypropylene")) return "tile-6";
  if (name.includes("eps")) return "tile-15";
  if (m.category === "plastic") return "tile-7";
  if (name.includes("copper")) return "tile-8";
  if (name.includes("brass")) return "tile-9";
  if (name.includes("aluminium")) return "tile-10";
  if (name.includes("cast iron")) return "tile-12";
  if (name.includes("stainless")) return "tile-13";
  if (m.category === "e-waste") return "tile-14";
  return "tile-11";
}

export function MaterialCatalogue() {
  const [items, setItems] = useState<Material[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/materials")
      .then(async (res) => { if (!res.ok) throw new Error("Catalogue is unavailable. Check your database connection."); return res.json(); })
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);
  const filtered = useMemo(() => items.filter((m) => (category === "all" || m.category === category) && (m.name + " " + (m.tradeName || "") + " " + m.condition).toLowerCase().includes(query.toLowerCase())), [items, query, category]);

  return <div className="catalogue-page">
    <div className="catalogue-heading"><div className="eyebrow">MATERIAL EXPLORER</div><h1>Know what it’s<br /><em>worth exploring.</em></h1><p>Browse the sample dataset behind ScrapMate. Each record includes its source and context.</p></div>
    <div className="catalogue-controls"><label className="catalogue-search"><Search size={19} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search materials..." aria-label="Search materials" /></label><div className="category-tabs" aria-label="Filter by category">{categories.map((c) => <button key={c} className={category === c ? "selected" : ""} onClick={() => setCategory(c)}>{label(c)}</button>)}</div></div>
    {error ? <p className="catalogue-error">{error}</p> : !items.length ? <div className="catalogue-empty">Loading materials…</div> : filtered.length ? <div className="catalogue-grid">{filtered.map((m) => <article className="catalogue-card" key={m.id}>
      <div className={"catalogue-image " + imageTile(m)} role="img" aria-label={m.name} />
      <div className="catalogue-card-content"><div className="catalogue-card-top"><span className={"category-pill " + m.category}>{label(m.category)}</span><span className="trade-name">{m.tradeName}</span></div><h2>{m.name}</h2><p className="material-condition">{m.condition}</p><div className="catalogue-price">{formatMaterialPrice(m.minPrice, m.maxPrice, m.currency, m.pricingStatus)}<small>{m.minPrice === null || m.pricingStatus === "review_required" ? "" : " / " + m.unit}</small></div>{m.minPrice !== null && m.pricingStatus !== "review_required" ? <div className="catalogue-price-context">{materialPriceLabel(m.pricingStatus)}</div> : null}<div className="source-line"><a href={m.sourceUrl} target="_blank" rel="noreferrer">Source and date ↗</a><span>{m.sourceDate}</span></div><Link href={"/chat?material=" + encodeURIComponent(m.name)} className="ask-material">Ask about this material <ArrowRight size={16} /></Link></div>
    </article>)}</div> : <div className="catalogue-empty">No materials match that search. Try another name or category.</div>}
    <p className="catalogue-disclaimer">All prices are indicative sample prices for this assignment, not live market quotes. Offers vary by grade, quantity, location, and buyer.</p>
  </div>;
}
