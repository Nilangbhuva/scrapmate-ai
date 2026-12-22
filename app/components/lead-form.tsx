"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";

type FormValues = { name: string; phone: string; city: string; material: string; quantity: string; unit: "kg" | "tonne"; consent: boolean; website: string };

export function LeadForm() {
  const searchParams = useSearchParams();
  const [values, setValues] = useState<FormValues>(() => ({ name: "", phone: "", city: "", material: searchParams.get("material")?.slice(0, 160) ?? "", quantity: "", unit: "kg", consent: false, website: "" }));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function update(field: keyof FormValues, value: string | boolean) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, quantity: Number(values.quantity) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not save your request.");
      setSuccess(result.message);
      setValues({ name: "", phone: "", city: "", material: "", quantity: "", unit: "kg", consent: false, website: "" });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We could not save your request.");
    } finally {
      setPending(false);
    }
  }

  if (success) return <section className="lead-success" aria-live="polite">
    <div className="eyebrow">REQUEST RECEIVED</div>
    <h2>Thanks for sharing the details.</h2>
    <p>{success}</p>
    <Link href="/chat" className="text-link">Back to ScrapMate <ArrowRight size={16} /></Link>
  </section>;

  return <form className="lead-form" onSubmit={submit}>
    <div className="lead-form-grid">
      <label>Name<input name="name" autoComplete="name" maxLength={120} value={values.name} onChange={(event) => update("name", event.target.value)} required /></label>
      <label>Mobile number<input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit number" maxLength={20} value={values.phone} onChange={(event) => update("phone", event.target.value)} required /></label>
      <label>City<input name="city" autoComplete="address-level2" maxLength={120} value={values.city} onChange={(event) => update("city", event.target.value)} required /></label>
      <label>Material<input name="material" maxLength={160} placeholder="For example, cardboard" value={values.material} onChange={(event) => update("material", event.target.value)} required /></label>
      <label>Quantity<input name="quantity" type="number" inputMode="decimal" min="0.001" step="0.001" value={values.quantity} onChange={(event) => update("quantity", event.target.value)} required /></label>
      <label>Unit<select name="unit" value={values.unit} onChange={(event) => update("unit", event.target.value as "kg" | "tonne")}><option value="kg">Kilograms (kg)</option><option value="tonne">Metric tonnes</option></select></label>
    </div>
    <div className="lead-website-field" aria-hidden="true"><label htmlFor="lead-website">Website</label><input id="lead-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(event) => update("website", event.target.value)} /></div>
    <label className="lead-consent"><input type="checkbox" checked={values.consent} onChange={(event) => update("consent", event.target.checked)} required /><span>I agree to be contacted about this request. My details will be stored in the demo database for this purpose.</span></label>
    {error ? <p className="lead-error" role="alert">{error}</p> : null}
    <button className="button button-dark lead-submit" type="submit" disabled={pending || !values.consent}>{pending ? "Sending request…" : "Send request"}<ArrowRight size={17} /></button>
  </form>;
}
