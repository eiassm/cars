"use client";

import { useEffect, useState } from "react";
import type { PubDictionary } from "@/lib/pub";
import { forgetPin, StaffGate } from "./StaffGate";

type KN = { k: string; n: number; first_name?: string };
type Stats = {
  total: number; today: number; checked_in: number; referred: number; consent_reminders: number; consent_exhibitors: number; accreditations: number;
  by_day: { d: string; n: number }[]; by_city: KN[]; by_buying: KN[]; by_source: KN[]; by_visit_day: KN[]; by_interest: KN[]; top_referrers: KN[];
};

export function AdminView({ p }: { p: PubDictionary }) {
  return <StaffGate p={p}>{(pin) => <AdminInner pin={pin} />}</StaffGate>;
}

function AdminInner({ pin }: { pin: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => {
    fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) })
      .then((r) => { if (r.status === 401) forgetPin(); return r.json(); })
      .then((d) => setStats(d.stats ?? null))
      .catch(() => {});
  }, [pin]);
  if (!stats) return <p className="reg-small">…</p>;
  const kpis: [string, number][] = [
    ["Registered", stats.total], ["Today", stats.today], ["Checked in", stats.checked_in], ["Via referral", stats.referred],
    ["Reminder opt-in", stats.consent_reminders], ["Exhibitor opt-in", stats.consent_exhibitors], ["Media requests", stats.accreditations],
  ];
  const max = Math.max(1, ...stats.by_day.map((d) => d.n));
  const table = (title: string, rows: KN[]) => (
    <section className="panel admin-table">
      <h3>{title}</h3>
      <table className="booth-list"><tbody>{rows.map((r) => <tr key={r.k}><th>{r.first_name ? `${r.first_name} · ${r.k}` : r.k}</th><td dir="ltr">{r.n}</td></tr>)}</tbody></table>
    </section>
  );
  return (
    <div className="admin" dir="ltr">
      <dl className="admin-kpis">{kpis.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v.toLocaleString("en-US")}</dd></div>)}</dl>
      <section className="panel">
        <h3>Registrations per day</h3>
        <div className="admin-bars">{stats.by_day.map((d) => <div key={d.d} title={`${d.d}: ${d.n}`}><i style={{ height: `${(d.n / max) * 100}%` }} /><span>{d.d.slice(5)}</span></div>)}</div>
      </section>
      <div className="admin-grid">
        {table("Channel", stats.by_source)}
        {table("City", stats.by_city)}
        {table("Buying plans", stats.by_buying)}
        {table("Interests", stats.by_interest)}
        {table("Visit day (0 = Wed 2 June)", stats.by_visit_day)}
        {table("Top referrers", stats.top_referrers)}
      </div>
    </div>
  );
}
