"use client";

import { useEffect, useState } from "react";
import { Gift, Users } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { COUNT_PUBLIC_FROM, DRAW_MILESTONES, type PubDictionary } from "@/lib/pub";

/** Live count of registered visitors and the next gift draw milestone. */
export function RegisteredCount({ lang, p, variant = "strip" }: { lang: Locale; p: PubDictionary; variant?: "strip" | "milestones" }) {
  const [data, setData] = useState<{ open: boolean; count: number } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/stats").then((r) => r.json()).then((d) => { if (alive) setData(d); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const fmt = (n: number) => n.toLocaleString("en-US");
  void lang;
  const count = data?.count ?? 0;

  if (variant === "milestones") {
    return (
      <ol className="milestones">
        {DRAW_MILESTONES.map((m) => {
          const pct = Math.min(100, Math.round((count / m) * 100));
          return (
            <li key={m} className={count >= m ? "is-done" : ""}>
              <span className="milestones__n">{fmt(m)} <small>{p.home.draw.milestone}</small></span>
              <span className="milestones__bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
              <span className="milestones__prize"><Gift size={14} aria-hidden="true" />{p.home.draw.unlock}</span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <div className="reg-count" aria-live="polite">
      <Users size={18} aria-hidden="true" />
      {data === null ? <span className="reg-count__label">&nbsp;</span>
        : data.open && count >= COUNT_PUBLIC_FROM ? <><strong>{fmt(count)}</strong><span className="reg-count__label">{p.home.count.label}</span></>
        : data.open ? <span className="reg-count__label">{p.home.count.open}</span>
        : <span className="reg-count__label">{p.home.count.soon}</span>}
      <span className="reg-count__draw"><Gift size={15} aria-hidden="true" />{p.home.count.draw}</span>
    </div>
  );
}
