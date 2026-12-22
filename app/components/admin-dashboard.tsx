"use client";

import { FormEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Boxes, Clock3, Eye, EyeOff, LogOut, MapPin, Recycle, RefreshCw, Search, ShieldCheck } from "lucide-react";

type LeadRequest = {
  id: string;
  name: string;
  phone: string;
  city: string;
  material: string;
  quantity: number;
  unit: string;
  consent: boolean;
  status: LeadStatus;
  notes: string | null;
  createdAt: string;
};

type LeadStatus = "NEW" | "CONTACTED" | "QUALIFIED" | "CLOSED";
type LeadUpdate = { status?: LeadStatus; notes?: string | null };
const leadStatuses: LeadStatus[] = ["NEW", "CONTACTED", "QUALIFIED", "CLOSED"];
const leadStatusLabels: Record<LeadStatus, string> = { NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified", CLOSED: "Closed" };

function quantityLabel(quantity: number, unit: string) {
  return `${quantity.toLocaleString("en-IN", { maximumFractionDigits: 3 })} ${unit}`;
}

function submittedLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function LeadFollowUpControl({ request, saving, onUpdate }: { request: LeadRequest; saving: boolean; onUpdate: (id: string, update: LeadUpdate) => Promise<boolean> }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(request.notes ?? "");
  const noteDialogRef = useRef<HTMLDialogElement>(null);
  const noteDialogTitleId = useId();

  useEffect(() => {
    const dialog = noteDialogRef.current;
    if (!dialog) return;
    if (noteOpen && !dialog.open) dialog.showModal();
    if (!noteOpen && dialog.open) dialog.close();
  }, [noteOpen]);

  async function saveNote() {
    if (await onUpdate(request.id, { notes: noteDraft.trim() || null })) setNoteOpen(false);
  }

  return <div className="admin-lead-actions">
    <label className="admin-status-control">
      <span className="sr-only">Follow-up status for {request.name}</span>
      <select className="admin-status-select" value={request.status} onChange={(event) => void onUpdate(request.id, { status: event.target.value as LeadStatus })} disabled={saving}>
        {leadStatuses.map((status) => <option value={status} key={status}>{leadStatusLabels[status]}</option>)}
      </select>
    </label>
    <button className="admin-note-toggle" type="button" onClick={() => { setNoteDraft(request.notes ?? ""); setNoteOpen(true); }} disabled={saving}>
      {request.notes ? "Edit internal note" : "Add internal note"}
    </button>
    <dialog ref={noteDialogRef} className="admin-note-dialog" aria-labelledby={noteDialogTitleId} onCancel={() => setNoteOpen(false)} onClose={() => setNoteOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setNoteOpen(false); }}>
      <div className="admin-note-dialog-content">
        <header className="admin-note-dialog-header">
          <div><div className="eyebrow">ADMIN ONLY</div><h2 id={noteDialogTitleId}>Internal follow-up note</h2><p>{request.name} · {request.material}</p></div>
          <button className="admin-note-dialog-close" type="button" onClick={() => setNoteOpen(false)} aria-label="Close note dialog">×</button>
        </header>
        <label className="admin-note-dialog-label">Follow-up note<textarea value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} maxLength={2_000} rows={6} placeholder="Add a call summary or next step…" disabled={saving} /></label>
        <div className="admin-note-dialog-footer"><span>{noteDraft.length}/2,000</span><button type="button" className="admin-note-cancel" onClick={() => { setNoteDraft(request.notes ?? ""); setNoteOpen(false); }} disabled={saving}>Cancel</button><button type="button" className="admin-note-save" onClick={() => void saveNote()} disabled={saving || noteDraft.trim() === (request.notes ?? "")}>{saving ? "Saving…" : "Save note"}</button></div>
      </div>
    </dialog>
  </div>;
}

export function AdminDashboard({ configured, authenticated, demoPassword, initialRequests = [], initialError = "" }: { configured: boolean; authenticated: boolean; demoPassword?: string; initialRequests?: LeadRequest[]; initialError?: string }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [signInBusy, setSignInBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(authenticated);
  const [requests, setRequests] = useState<LeadRequest[]>(initialRequests);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | LeadStatus>("ALL");
  const [savingLeadId, setSavingLeadId] = useState("");
  const [error, setError] = useState(initialError);

  const loadRequests = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const response = await fetch("/api/admin/leads", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        setSignedIn(false);
        throw new Error("Your admin session expired. Sign in again to view requests.");
      }
      if (!response.ok) throw new Error(result.error || "Requests could not be loaded.");
      setRequests(result.requests);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Requests could not be loaded.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesStatus = statusFilter === "ALL" || request.status === statusFilter;
      const matchesSearch = !query || [request.name, request.phone, request.city, request.material, request.unit, request.notes ?? ""].some((value) => value.toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [requests, search, statusFilter]);

  const cityCount = new Set(requests.map((request) => request.city.trim().toLowerCase()).filter(Boolean)).size;
  const newRequestCount = requests.filter((request) => request.status === "NEW").length;

  async function updateLead(id: string, update: LeadUpdate) {
    if (savingLeadId) return false;
    setSavingLeadId(id);
    setError("");
    try {
      const response = await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      const result = await response.json();
      if (response.status === 401) {
        setSignedIn(false);
        throw new Error("Your admin session expired. Sign in again to update requests.");
      }
      if (!response.ok) throw new Error(result.error || "The request could not be updated.");
      setRequests((current) => current.map((request) => request.id === id ? result.request as LeadRequest : request));
      return true;
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "The request could not be updated.");
      return false;
    } finally {
      setSavingLeadId("");
    }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signInBusy || !password) return;
    setSignInBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Sign-in failed.");
      window.location.reload();
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Sign-in failed.");
    } finally {
      setSignInBusy(false);
    }
  }

  async function signOut() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      window.location.reload();
    }
  }

  if (!signedIn) return <section className="admin-gate">
    <div className="admin-login-card">
      <div className="admin-login-mark"><ShieldCheck size={23} /></div>
      <div className="eyebrow">PRIVATE DEMO INBOX</div>
      <h1>Admin sign in</h1>
      <p>Sign in to manage seller requests and add private follow-up notes. Sellers do not see admin notes.</p>
      {configured ? <form className="admin-login-form" onSubmit={signIn}>
        {demoPassword ? <div className="admin-demo-password"><div><span>Demo password</span><code>{demoPassword}</code></div><button type="button" onClick={() => { setPassword(demoPassword); setShowPassword(true); }}>Use demo password</button></div> : null}
        <label htmlFor="admin-password">Admin password</label>
        <div className="admin-password-field">
          <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <button type="button" className="admin-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        <button className="button button-dark" type="submit" disabled={signInBusy || !password}>{signInBusy ? "Signing in…" : "Sign in"}</button>
      </form> : <div className="admin-setup-note">
        <b>Admin sign-in needs setup.</b>
        <p>Add non-empty `ADMIN_DASHBOARD_PASSWORD` and `ADMIN_SESSION_SECRET` values to `.env`, then restart the app.</p>
      </div>}
      <div className="admin-security-note"><ShieldCheck size={15} /> Only signed-in admins can read request details.</div>
    </div>
  </section>;

  return <div className="admin-dashboard">
    <header className="site-header admin-topbar">
      <Link href="/" className="brand"><span className="brand-mark"><Recycle size={18} /></span>scrapmate<span className="brand-ai">AI</span></Link>
      <nav className="main-nav" aria-label="Main navigation"><Link href="/">Home</Link><Link href="/materials">Materials</Link><Link href="/chat">AI assistant</Link><Link href="/sell">Sell scrap</Link><Link className="nav-active" href="/admin">Admin</Link></nav>
      <div className="admin-topbar-right"><span className="admin-private-pill"><ShieldCheck size={15} /> Private admin</span><button className="header-cta admin-signout" type="button" onClick={signOut}><LogOut size={15} /> Sign out</button></div>
    </header>

    <main className="admin-content">
      <section className="admin-heading">
        <div>
          <div className="eyebrow">DEMO REQUESTS</div>
          <h1>Lead inbox</h1>
          <p>Track seller follow-ups and keep internal notes. Admin notes stay in this inbox and are not shown to sellers.</p>
        </div>
        <button className="admin-refresh" type="button" onClick={() => void loadRequests()} disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? "is-spinning" : ""} /> Refresh
        </button>
      </section>

      <section className="admin-stats" aria-label="Request overview">
        <article className="admin-stat-card"><div className="admin-stat-icon"><Boxes size={20} /></div><div><span>Requests loaded</span><b>{requests.length}</b></div></article>
        <article className="admin-stat-card"><div className="admin-stat-icon"><Clock3 size={20} /></div><div><span>New requests</span><b>{newRequestCount}</b></div></article>
        <article className="admin-stat-card"><div className="admin-stat-icon"><MapPin size={20} /></div><div><span>Cities</span><b>{cityCount}</b></div></article>
      </section>

      <section className="admin-inbox-card">
        <div className="admin-inbox-heading">
          <div><h2>Recent requests</h2><p>Showing the latest 100 submissions.</p></div>
          <div className="admin-inbox-controls">
            <label className="admin-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search requests" aria-label="Search by name, phone, city, material, or note" /></label>
            <label className="admin-status-filter"><span className="sr-only">Filter requests by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "ALL" | LeadStatus)}><option value="ALL">All statuses</option>{leadStatuses.map((status) => <option value={status} key={status}>{leadStatusLabels[status]}</option>)}</select></label>
          </div>
        </div>
        {error ? <div className="admin-alert" role="alert">{error}{signedIn ? <button type="button" onClick={() => void loadRequests()}>Try again</button> : null}</div> : null}
        {filteredRequests.length ? <div className="admin-request-list" tabIndex={0} aria-label="Recent request results">
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Seller</th><th>Material</th><th>Quantity</th><th>Phone</th><th>Submitted</th><th>Follow-up</th></tr></thead>
            <tbody>{filteredRequests.map((request) => <tr key={request.id}>
              <td><b>{request.name}</b><span>{request.city}</span></td>
              <td><b>{request.material}</b><span>{request.consent ? "Contact consent received" : "No consent recorded"}</span></td>
              <td>{quantityLabel(request.quantity, request.unit)}</td>
              <td className="admin-phone">{request.phone}</td>
              <td className="admin-date"><Clock3 size={15} /> {submittedLabel(request.createdAt)}</td>
              <td><LeadFollowUpControl request={request} saving={Boolean(savingLeadId)} onUpdate={updateLead} /></td>
            </tr>)}</tbody>
          </table></div>
          <div className="admin-request-cards">{filteredRequests.map((request) => <article className="admin-request-card" key={request.id}>
            <div className="admin-request-card-top"><div><b>{request.name}</b><span><MapPin size={14} />{request.city}</span></div><time>{submittedLabel(request.createdAt)}</time></div>
            <div className="admin-request-card-material"><span>Material</span><b>{request.material}</b></div>
            <div className="admin-request-card-bottom"><span>{quantityLabel(request.quantity, request.unit)}</span><b>{request.phone}</b></div>
            <LeadFollowUpControl request={request} saving={Boolean(savingLeadId)} onUpdate={updateLead} />
          </article>)}</div>
        </div> : <div className="admin-empty"><span className="admin-empty-icon"><Search size={21} /></span><h3>{requests.length ? "No requests match these filters" : error ? "Requests unavailable" : "No requests yet"}</h3><p>{requests.length ? "Try another search or status." : error ? "Refresh the inbox to try again." : "New /sell submissions will appear here after they are saved."}</p></div>}
        {requests.length === 100 ? <p className="admin-limit-note">Only the latest 100 requests are loaded in this demo view.</p> : null}
      </section>

      <footer className="admin-footer"><ShieldCheck size={15} /> Contact details and internal notes are visible only after admin sign-in.</footer>
    </main>
  </div>;
}
