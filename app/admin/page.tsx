import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { AdminDashboard } from "@/app/components/admin-dashboard";
import { SiteHeader } from "@/app/components/site-header";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAdminAuthConfig } from "@/lib/admin-auth-core";
import { getRecentAdminRequests } from "@/lib/admin-data";

export const metadata: Metadata = { title: "Demo lead inbox — ScrapMate AI" };

async function AdminGate() {
  await io();
  const configured = Boolean(getAdminAuthConfig());
  const authenticated = configured && await isAdminAuthenticated();
  const demoPassword = process.env.NODE_ENV === "development" ? "password@ai47" : undefined;
  if (!configured || !authenticated) return <><SiteHeader active="admin" /><AdminDashboard configured={configured} authenticated={false} demoPassword={demoPassword} /></>;
  let initialRequests: Awaited<ReturnType<typeof getRecentAdminRequests>> = [];
  let initialError = "";
  try {
    initialRequests = await getRecentAdminRequests();
  } catch {
    initialError = "Demo requests are temporarily unavailable.";
  }
  return <AdminDashboard configured authenticated initialRequests={initialRequests} initialError={initialError} />;
}

export default function AdminPage() {
  return <main className="admin-root">
    <Suspense fallback={<><SiteHeader active="admin" /><div className="admin-loading-wrap"><section className="admin-loading-card" role="status" aria-live="polite">
      <span className="admin-loading-mark"><span className="admin-loading-spinner" aria-hidden="true" /></span>
      <div><div className="eyebrow">PRIVATE DEMO INBOX</div><h1>Loading admin inbox</h1><p>Checking your session and preparing the request list.</p></div>
    </section></div></>}>
      <AdminGate />
    </Suspense>
  </main>;
}
