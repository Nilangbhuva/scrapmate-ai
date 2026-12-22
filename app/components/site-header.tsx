import Link from "next/link";
import { Recycle } from "lucide-react";

export function SiteHeader({ active }: { active?: "chat" | "materials" | "sell" | "admin" } = {}) {
  return <header className="site-header"><Link href="/" className="brand"><span className="brand-mark"><Recycle size={18} /></span>scrapmate<span className="brand-ai">AI</span></Link><nav className="main-nav" aria-label="Main navigation"><Link className={!active ? "nav-active" : ""} href="/">Home</Link><Link className={active === "materials" ? "nav-active" : ""} href="/materials">Materials</Link><Link className={active === "chat" ? "nav-active" : ""} href="/chat">AI assistant</Link><Link className={active === "sell" ? "nav-active" : ""} href="/sell">Sell scrap</Link><Link className={active === "admin" ? "nav-active" : ""} href="/admin">Admin</Link></nav><Link href="/chat" className="header-cta">Ask ScrapMate <span>↗</span></Link></header>;
}
