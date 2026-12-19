"use client";

import { useState, type FormEvent } from "react";
import { CircleCheck, Info } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { PubDictionary } from "@/lib/pub";

export function AccreditForm({ lang, p, open }: { lang: Locale; p: PubDictionary; open: boolean }) {
  const a = p.media.accredit;
  const [v, setV] = useState({ name: "", outlet: "", role: "", phone: "", email: "", links: "", website: "" });
  const [err, setErr] = useState<"form" | "server" | null>(null);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { setV((x) => ({ ...x, [k]: e.target.value })); setErr(null); };

  if (!open) return <p className="reg-small">{a.closed}</p>;
  if (done) {
    return (
      <div className="done" role="status">
        <span className="done__icon"><CircleCheck size={24} aria-hidden="true" /></span>
        <h3>{a.doneTitle}</h3>
        <p>{a.doneBody}</p>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (v.name.trim().length < 3 || v.outlet.trim().length < 2 || !v.role || v.phone.replace(/\D/g, "").length < 9) return setErr("form");
    setSending(true);
    try {
      const res = await fetch("/api/accreditation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, lang }) });
      if (res.ok) { setDone(true); return; }
      setErr("server");
    } catch { setErr("server"); }
    setSending(false);
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label className="field field--wide">{a.name}<input value={v.name} onChange={set("name")} autoComplete="name" /></label>
      <label className="field">{a.outlet}<input value={v.outlet} onChange={set("outlet")} autoComplete="organization" /></label>
      <label className="field">{a.role}
        <select value={v.role} onChange={set("role")}>
          <option value="" disabled>—</option>
          {(Object.keys(a.roles) as (keyof typeof a.roles)[]).map((k) => <option key={k} value={k}>{a.roles[k]}</option>)}
        </select>
      </label>
      <label className="field">{a.phone}<input type="tel" dir="ltr" inputMode="tel" value={v.phone} onChange={set("phone")} autoComplete="tel" style={{ textAlign: lang === "ar" ? "right" : "left" }} /></label>
      <label className="field">{a.email}<input type="email" dir="ltr" value={v.email} onChange={set("email")} autoComplete="email" style={{ textAlign: lang === "ar" ? "right" : "left" }} /></label>
      <label className="field field--wide">{a.links}<textarea rows={3} dir="ltr" value={v.links} onChange={set("links")} /></label>
      <input type="text" value={v.website} onChange={set("website")} className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {err && <p className="form__error" role="alert"><Info size={16} aria-hidden="true" />{err === "form" ? a.err : a.errServer}</p>}
      <button type="submit" className="btn btn-primary" disabled={sending}>{a.submit}</button>
    </form>
  );
}
