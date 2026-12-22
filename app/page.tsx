import Link from "next/link";
import { ArrowDownRight, ArrowRight, BadgeCheck, Boxes, CircleHelp, Recycle, ScanSearch, TrendingUp } from "lucide-react";
import { SiteHeader } from "@/app/components/site-header";

const materials = [
  { name: "Cardboard", trade: "OCC", value: "₹10–13", icon: "▤", tone: "paper" },
  { name: "PET bottles", trade: "PET / PETE", value: "₹45.27", icon: "◉", tone: "plastic" },
  { name: "Copper wire", trade: "Bare bright", value: "₹620–660", icon: "⌁", tone: "metal" },
  { name: "Aluminium", trade: "General scrap", value: "₹180–245", icon: "◇", tone: "metal" },
];

export default function Home() {
  return <main>
    <SiteHeader />
    <section className="hero-section">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> A clearer way to sell scrap</div>
        <h1>Turn your scrap<br /><em>into value.</em></h1>
        <p>Know what you have, get a grounded sample estimate, and feel ready for your next buyer conversation.</p>
        <div className="hero-actions"><Link href="/chat" className="button button-dark">Start a conversation <ArrowRight size={17} /></Link><Link href="/materials" className="text-link">Browse materials <ArrowDownRight size={16} /></Link></div>
        <div className="hero-trust"><BadgeCheck size={16} /> Transparent sample prices · No login required</div>
      </div>
      <div className="hero-art" aria-label="Illustration of sorted recyclable materials"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="art-label label-top"><span className="label-mark">↗</span><span><b>Know your grade</b><small>Dry · sorted · ready</small></span></div><div className="material-stack"><div className="stack-card stack-back"><span>REUSE</span><b>OCC</b></div><div className="stack-card stack-mid"><span>RECYCLE</span><b>♻</b></div><div className="stack-card stack-front"><span>VALUE FOUND</span><strong>₹</strong><i>♻</i></div></div><div className="art-label label-bottom"><span className="sparkle">✳</span><span><b>Made for the real world</b><small>Simple, useful, transparent</small></span></div><div className="art-caption">A better first step for recyclable materials.</div></div>
    </section>
    <section className="section process-section"><div className="section-heading"><div><div className="eyebrow">HOW IT WORKS</div><h2>From a pile of scrap<br />to a clearer next step.</h2></div><p>Start with what you know. ScrapMate helps you work out the rest, one useful question at a time.</p></div><div className="process-grid"><article className="process-card"><span className="step-number">01</span><div className="process-icon green-icon"><ScanSearch size={23} /></div><h3>Identify</h3><p>Describe your material in everyday words. We’ll help connect it to the name buyers use.</p></article><article className="process-card"><span className="step-number">02</span><div className="process-icon amber-icon"><TrendingUp size={23} /></div><h3>Estimate</h3><p>See a transparent sample price from a structured dataset, with its source and limits.</p></article><article className="process-card"><span className="step-number">03</span><div className="process-icon blue-icon"><Boxes size={23} /></div><h3>Prepare to sell</h3><p>Get practical guidance on photos, quantity, condition, location, and pickup.</p></article></div></section>
    <section className="section popular-section"><div className="section-heading compact-heading"><div><div className="eyebrow">A FEW COMMON MATERIALS</div><h2>Start with what you have.</h2></div><Link href="/materials" className="text-link">Explore all materials <ArrowRight size={16} /></Link></div><div className="material-preview-grid">{materials.map((item) => <Link href="/materials" className={"preview-card " + item.tone} key={item.name}><div className="preview-symbol">{item.icon}</div><div className="preview-content"><span>{item.trade}</span><h3>{item.name}</h3><small>Indicative sample price / kg</small></div><strong>{item.value}</strong><span className="preview-arrow"><ArrowRight size={16} /></span></Link>)}</div><p className="price-footnote"><CircleHelp size={15} /> Sample figures only. Real offers vary by grade, quantity, location, and buyer.</p></section>
    <section className="cta-band"><div className="cta-mark"><Recycle size={26} /></div><div><div className="eyebrow">YOUR NEXT STEP STARTS HERE</div><h2>Not sure what it’s called?</h2><p>Tell us what you have. We’ll help you figure it out.</p></div><Link href="/chat" className="button button-light">Ask ScrapMate <ArrowRight size={17} /></Link></section>
    <footer className="site-footer"><Link href="/" className="brand"><span className="brand-mark"><Recycle size={18} /></span>scrapmate<span className="brand-ai">AI</span></Link><p>Built to make the value of recycling easier to understand.</p><span>Assignment demo · Sample prices are not live quotes</span></footer>
  </main>;
}
