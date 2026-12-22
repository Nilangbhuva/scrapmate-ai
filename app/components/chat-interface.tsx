"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { ArrowUp, Leaf, Plus } from "lucide-react";

type Estimate = { requested: string; status: string; name?: string; tradeName?: string | null; condition?: string; minPrice?: number; maxPrice?: number; quantity?: number | null; quantityUnit?: string; totalMin?: number; totalMax?: number; sourceUrl?: string; sourceDate?: string; message: string };
type Message = { role: "user" | "assistant"; content: string; estimates?: Estimate[] };
const suggestions = [
  ["Cardboard prices", "I have 100 kg of cardboard boxes. How much can I get?"],
  ["Plastic prices", "What is the sample price for PET bottles?"],
  ["Calculate value", "I have 2 tonnes of clean iron scrap. Estimate its value."],
  ["How to sell?", "How do I list my scrap on a B2B marketplace?"],
];
const money = (n: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => bottom.current?.scrollIntoView({ behavior: "smooth" }), [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const history: Message[] = [...messages, { role: "user", content }];
    setMessages(history); setDraft(""); setLoading(true); setError("");
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.map(({ role, content: body }) => ({ role, content: body })) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Please try again.");
      setMessages([...history, { role: "assistant", content: data.message, estimates: data.estimates }]);
    } catch (e) {
      setMessages(history.slice(0, -1)); setDraft(content);
      setError(e instanceof Error ? e.message : "Could not reach ScrapMate.");
    } finally { setLoading(false); }
  }
  function submit(e: FormEvent) { e.preventDefault(); void send(draft); }
  return <section className="chat-layout">
    <aside className="chat-sidebar"><Link href="/" className="back-link">← Back home</Link><div className="sidebar-intro"><span className="assistant-avatar"><Leaf size={18} /></span><div><b>ScrapMate assistant</b><small>Material · sample price · next steps</small></div></div><button className="new-chat" onClick={() => { setMessages([]); setError(""); }}><Plus size={17} /> New conversation</button><p className="sidebar-tip">Describe your scrap in everyday words. I’ll ask if I need more detail.</p><div className="sidebar-bottom">Indicative sample prices only. Actual offers vary by grade and location.</div></aside>
    <div className="chat-main"><div className="chat-topline"><span><i className="online-dot" /> Assistant ready</span><span>English · हिन्दी · Hinglish</span></div><div className="chat-scroll">
      {!messages.length ? <div className="welcome-panel"><div className="welcome-icon"><Leaf size={22} /></div><div className="eyebrow">SCRAPMATE AI</div><h1>What scrap do<br />you have?</h1><p>Tell me what it looks like, how much you have, or what you’d like to know.</p><div className="suggestion-grid">{suggestions.map(([title, prompt]) => <button className="suggestion-card" key={title} onClick={() => void send(prompt)}><b>{title}</b><small>{prompt}</small><span>↗</span></button>)}</div></div> : <div className="message-list">{messages.map((m, i) => <article className={"message-row " + m.role} key={i}><span className={"message-avatar " + m.role}>{m.role === "assistant" ? <Leaf size={14} /> : "Y"}</span><div className="message-body"><div className="message-author">{m.role === "assistant" ? "ScrapMate" : "You"}</div>{m.role === "assistant" && m.estimates?.length ? <div className="estimate-list">{m.estimates.map((item, j) => item.status === "priced" ? <div className="estimate-card" key={j}><span className="estimate-label">MATERIAL MATCHED</span><h3>{item.name}{item.tradeName ? " · " + item.tradeName : ""}</h3><p>{item.condition}</p><div className="estimate-price">₹{money(item.minPrice || 0)}–₹{money(item.maxPrice || 0)}<small> / kg</small></div>{item.quantity != null ? <div className="estimate-total"><span>{item.quantity} {item.quantityUnit === "tonne" ? "tonnes" : "kg"}</span><b>₹{money(item.totalMin || 0)}–₹{money(item.totalMax || 0)}</b></div> : null}<small className="estimate-foot">Indicative assignment sample · <a href={item.sourceUrl} target="_blank" rel="noreferrer">Source dated {item.sourceDate}</a></small></div> : <div className="message-copy" key={j}><ReactMarkdown>{item.message}</ReactMarkdown></div>)}</div> : <div className="message-copy"><ReactMarkdown>{m.content}</ReactMarkdown></div>}</div></article>)}{loading ? <div className="message-row assistant"><span className="message-avatar assistant"><Leaf size={14} /></span><div className="typing-indicator">ScrapMate is thinking…</div></div> : null}<div ref={bottom} /></div>}
    </div>{error ? <p className="chat-error" role="alert">{error}</p> : null}<div className="composer-wrap"><form className="chat-composer" onSubmit={submit}><textarea value={draft} maxLength={2000} rows={1} aria-label="Describe your scrap" placeholder="Describe your material..." onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(draft); } }} /><button type="submit" disabled={!draft.trim() || loading} aria-label="Send message"><ArrowUp size={18} /></button></form><div className="composer-help">Enter to send · Shift + Enter for a new line</div></div></div>
  </section>;
}
