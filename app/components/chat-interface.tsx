"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { ArrowRight, ArrowUp, Clock3, ImagePlus, Leaf, MessageSquare, Plus, Trash2, X } from "lucide-react";
import { formatMaterialPrice, materialPriceLabel } from "@/lib/material-display";
import { prepareChatImage } from "@/lib/prepare-chat-image";

type Estimate = { requested: string; status: string; name?: string; tradeName?: string | null; condition?: string; minPrice?: number; maxPrice?: number; unit?: string; currency?: string; pricingStatus?: string; quantity?: number | null; quantityUnit?: string; totalMin?: number; totalMax?: number; sourceUrl?: string; sourceDate?: string; message: string };
type Message = { role: "user" | "assistant"; content: string; intent?: string; estimates?: Estimate[]; imageAttached?: boolean; imagePreview?: string };
type Conversation = { id: string; title: string; messages: Message[]; updatedAt: number };
type ChatAttachment = { dataUrl: string; fileName: string };

const STORAGE_KEY = "scrapmate.chat-history.v1";
const EMPTY_MESSAGES: Message[] = [];
const suggestions = [
  ["Cardboard prices", "I have 100 kg of cardboard boxes. How much can I get?"],
  ["Scrap examples", "scrap ke examples do"],
  ["Calculate value", "I have 2 tonnes of clean iron scrap. Estimate its value."],
  ["How to sell?", "How do I list my scrap on a B2B marketplace?"],
];
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const makeTitle = (text: string) => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? `${clean.slice(0, 41).trimEnd()}…` : clean || "New chat";
};

function readConversationHistory(): Conversation[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is Conversation =>
      item && typeof item.id === "string" && typeof item.title === "string" &&
      Array.isArray(item.messages) && typeof item.updatedAt === "number" &&
      item.messages.every((message: Message) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string"),
    ).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [imagePreparing, setImagePreparing] = useState(false);
  const [imageError, setImageError] = useState("");
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const activeConversation = useMemo(() => conversations.find((item) => item.id === activeId) ?? null, [activeId, conversations]);
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES;
  const isPending = activeId !== null && pendingIds.includes(activeId);
  const activeError = activeId ? errors[activeId] : "";

  useEffect(() => {
    const saved = readConversationHistory();
    setConversations(saved);
    setActiveId(saved[0]?.id ?? null);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations, (key, value) => key === "imagePreview" ? undefined : value));
    } catch {
      // Keep the current conversation usable if browser storage is unavailable.
    }
  }, [conversations, loaded]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeId, messages, isPending]);

  function startConversation() {
    const blank = conversations.find((item) => item.messages.length === 0);
    if (blank) {
      setActiveId(blank.id);
    } else {
      const id = makeId();
      setConversations((current) => [{ id, title: "New chat", messages: [], updatedAt: Date.now() }, ...current]);
      setActiveId(id);
    }
    setDraft("");
    setAttachment(null);
    setImageError("");
    setHistoryOpen(false);
  }

  function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setImageError("");
    setImagePreparing(true);
    void prepareChatImage(file)
      .then((dataUrl) => setAttachment({ dataUrl, fileName: file.name }))
      .catch((error: unknown) => setImageError(error instanceof Error ? error.message : "The photo could not be prepared."))
      .finally(() => setImagePreparing(false));
  }

  async function requestReply(conversationId: string, history: Message[], imageDataUrl?: string) {
    setPendingIds((current) => current.includes(conversationId) ? current : [...current, conversationId]);
    setErrors((current) => { const next = { ...current }; delete next[conversationId]; return next; });
    try {
      const requestMessages = history.slice(-16).map(({ role, content }) => ({ role, content }));
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: requestMessages, ...(imageDataUrl ? { imageDataUrl } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Please try again.");
      const reply: Message = { role: "assistant", content: data.message, intent: data.intent, estimates: data.estimates };
      setConversations((current) => current.map((item) => item.id === conversationId
        ? { ...item, messages: [...history, reply], updatedAt: Date.now() }
        : item));
    } catch (error) {
      setErrors((current) => ({ ...current, [conversationId]: error instanceof Error ? error.message : "Could not reach ScrapMate." }));
    } finally {
      setPendingIds((current) => current.filter((id) => id !== conversationId));
    }
  }

  async function send(text: string) {
    const content = text.trim();
    const currentAttachment = attachment;
    if ((!content && !currentAttachment) || isPending || imagePreparing) return;
    const conversationId = activeId ?? makeId();
    const current = conversations.find((item) => item.id === conversationId);
    const messageContent = content || "What material is shown in this photo?";
    const userMessage: Message = {
      role: "user",
      content: messageContent,
      ...(currentAttachment ? { imageAttached: true, imagePreview: currentAttachment.dataUrl } : {}),
    };
    const history: Message[] = [...(current?.messages ?? []), userMessage];
    const title = current && current.messages.length > 0 ? current.title : makeTitle(messageContent);
    setActiveId(conversationId);
    setDraft("");
    setAttachment(null);
    setImageError("");
    setHistoryOpen(false);
    setConversations((items) => [
      { id: conversationId, title, messages: history, updatedAt: Date.now() },
      ...items.filter((item) => item.id !== conversationId),
    ]);
    await requestReply(conversationId, history, currentAttachment?.dataUrl);
  }

  function removeConversation(conversationId: string) {
    if (!window.confirm("Delete this conversation from this browser?")) return;
    const remaining = conversations.filter((item) => item.id !== conversationId);
    setConversations(remaining);
    setErrors((current) => { const next = { ...current }; delete next[conversationId]; return next; });
    if (activeId === conversationId) setActiveId(remaining[0]?.id ?? null);
  }

  function retryLastMessage() {
    if (!activeConversation || isPending) return;
    const lastMessage = activeConversation.messages.at(-1);
    if (lastMessage?.role === "user") {
      if (lastMessage.imageAttached && !lastMessage.imagePreview) {
        setErrors((current) => ({ ...current, [activeConversation.id]: "Please attach that photo again and send a new message." }));
        return;
      }
      void requestReply(activeConversation.id, activeConversation.messages, lastMessage.imagePreview);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  return <section className="chat-layout">
    <aside className={`chat-sidebar${historyOpen ? " history-open" : ""}`}>
      <div className="sidebar-actions">
        <button className="new-chat" onClick={startConversation}><Plus size={17} /> New chat</button>
        <button className="history-toggle" onClick={() => setHistoryOpen((open) => !open)} aria-expanded={historyOpen} aria-controls="conversation-history">
          <Clock3 size={16} /> {historyOpen ? "Hide chats" : "Chats"}
        </button>
      </div>
      <div id="conversation-history" className={`conversation-history${historyOpen ? " is-open" : ""}`}>
        <div className="history-heading">Recent</div>
        {conversations.length ? <div className="conversation-list">
          {conversations.map((conversation) => <div className={`conversation-item${conversation.id === activeId ? " active" : ""}`} key={conversation.id}>
              <button className="conversation-select" onClick={() => { setActiveId(conversation.id); setDraft(""); setAttachment(null); setImageError(""); setHistoryOpen(false); }} aria-current={conversation.id === activeId ? "page" : undefined}>
              <MessageSquare size={15} />
              <span className="conversation-title" title={conversation.title}>{conversation.title}</span>
            </button>
            <button className="delete-conversation" onClick={() => removeConversation(conversation.id)} aria-label={`Delete ${conversation.title}`} title="Delete conversation"><Trash2 size={14} /></button>
          </div>)}
        </div> : <p className="history-empty">Your chats will appear here.</p>}
      </div>
    </aside>

    <div className="chat-main">
      <div className="chat-topline"><span><i className="online-dot" /> Assistant ready</span><span>English · हिन्दी · Hinglish</span></div>
      <div className="chat-scroll">
        {!messages.length ? <div className="welcome-panel">
          <div className="welcome-icon"><Leaf size={22} /></div>
          <div className="eyebrow">SCRAPMATE AI</div>
          <h1>What scrap do<br />you have?</h1>
          <p>Ask about scrap types, sample prices, or how to prepare a listing. You can also attach a photo for material identification.</p>
          <div className="suggestion-grid">{suggestions.map(([title, prompt]) => <button className="suggestion-card" key={title} onClick={() => void send(prompt)}>
            <b>{title}</b><small>{prompt}</small><span>↗</span>
          </button>)}</div>
        </div> : <div className="message-list">{messages.map((message, index) => <article className={`message-row ${message.role}`} key={`${activeId}-${index}`}>
          <span className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Leaf size={14} /> : "Y"}</span>
          <div className="message-body">
            <div className="message-author">{message.role === "assistant" ? "ScrapMate" : "You"}</div>
            {message.imageAttached ? message.imagePreview ? <Image src={message.imagePreview} alt="Photo sent for scrap identification" width={640} height={480} unoptimized className="message-photo" /> : <div className="message-photo-unavailable"><ImagePlus size={16} /> Photo preview isn’t saved. Reattach it to analyze it again.</div> : null}
            {message.role === "assistant" && message.estimates?.length ? <div className="estimate-list">{message.estimates.map((item, estimateIndex) => item.status === "priced" ? <div className="estimate-card" key={estimateIndex}>
              <span className="estimate-label">MATERIAL MATCHED</span>
              <h3>{item.name}{item.tradeName ? ` · ${item.tradeName}` : ""}</h3>
              <p>{item.condition}</p>
              <div className="estimate-price">{formatMaterialPrice(item.minPrice ?? null, item.maxPrice ?? null, item.currency ?? "INR", item.pricingStatus)}<small> / {item.unit ?? "kg"}</small></div>
              {item.quantity != null ? <div className="estimate-total"><span>{item.quantity} {item.quantityUnit === "tonne" ? (item.quantity === 1 ? "tonne" : "tonnes") : "kg"}</span><b>{formatMaterialPrice(item.totalMin ?? null, item.totalMax ?? null, item.currency ?? "INR", item.pricingStatus)}</b></div> : null}
              <small className="estimate-foot">{materialPriceLabel(item.pricingStatus ?? "")} · <a href={item.sourceUrl} target="_blank" rel="noreferrer">Source dated {item.sourceDate}</a></small>
            </div> : <div className="message-copy" key={estimateIndex}><ReactMarkdown>{item.message}</ReactMarkdown></div>)}</div> : <div className="message-copy"><ReactMarkdown>{message.content}</ReactMarkdown></div>}
            {message.role === "assistant" && (message.intent === "selling_guidance" || message.estimates?.some((item) => item.status === "priced")) ? <Link className="sell-followup-link" href={message.estimates?.find((item) => item.status === "priced")?.name ? `/sell?material=${encodeURIComponent(message.estimates.find((item) => item.status === "priced")?.name ?? "")}` : "/sell"}>Request a buyer follow-up <ArrowRight size={16} /></Link> : null}
          </div>
        </article>)}
          {isPending ? <div className="message-row assistant"><span className="message-avatar assistant"><Leaf size={14} /></span><div className="typing-indicator">ScrapMate is thinking…</div></div> : null}
          <div ref={bottom} />
        </div>}
      </div>
      {activeError ? <div className="chat-error" role="alert"><span>{activeError}</span><button onClick={retryLastMessage} disabled={isPending}>Try again</button></div> : null}
      <div className="composer-wrap">
        {attachment ? <div className="chat-attachment-preview">
          <Image src={attachment.dataUrl} alt="Selected scrap photo" width={72} height={72} unoptimized />
          <div><b>Photo ready</b><span title={attachment.fileName}>{attachment.fileName}</span></div>
          <button type="button" onClick={() => { setAttachment(null); setImageError(""); }} aria-label="Remove photo"><X size={18} /></button>
        </div> : null}
        {imageError ? <p className="chat-image-error" role="alert">{imageError}</p> : null}
        <form className="chat-composer" onSubmit={submit}>
          <input ref={imageInput} className="chat-image-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} tabIndex={-1} aria-label="Choose a scrap photo" />
          <button className="chat-attach-button" type="button" disabled={imagePreparing || isPending} onClick={() => imageInput.current?.click()} aria-label="Attach a photo" title="Attach a photo"><ImagePlus size={19} /></button>
          <textarea value={draft} maxLength={2000} rows={1} aria-label="Describe your scrap" placeholder={imagePreparing ? "Preparing photo…" : "Ask ScrapMate anything about scrap…"} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(draft); } }} />
          <button type="submit" disabled={(!draft.trim() && !attachment) || isPending || imagePreparing} aria-label="Send message"><ArrowUp size={18} /></button>
        </form>
        <div className="composer-help">Enter to send · Shift + Enter for a new line · Photos go to Groq and aren’t saved in chat history</div>
      </div>
    </div>
  </section>;
}
