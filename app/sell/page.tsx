import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { LeadForm } from "@/app/components/lead-form";

export const metadata: Metadata = { title: "Request a buyer follow-up — ScrapMate AI" };

export default function SellPage() {
  return <main>
    <SiteHeader active="sell" />
    <section className="sell-page">
      <div className="sell-heading">
        <div className="eyebrow">PREPARE TO SELL</div>
        <h1>Request a buyer follow-up.</h1>
        <p>Share the material, quantity, and your city. This demo records your request; it does not confirm a buyer, price, or pickup.</p>
      </div>
      <Suspense fallback={<div className="lead-form-loading">Loading request form...</div>}>
        <LeadForm />
      </Suspense>
    </section>
  </main>;
}
