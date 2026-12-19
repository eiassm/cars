"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Rotate3d, X } from "lucide-react";
import type { Zone } from "@/lib/expo";
import type { Locale } from "@/lib/i18n";
import type { SiteDictionary } from "@/lib/site-i18n";
import { BOOTHS, TIER_COLOR, type SiteTier } from "@/lib/site";
import {
  BANK_COLOR, BOOTHS as YARD_BOOTHS, GATE, KIOSKS, MEDIA, MEDIA_COLOR, ROUTE, RUNWAY, SEATS_AREA, SPONSOR, SPONSOR_COLOR, SPURS, STAGE, YARD,
  YARD_ZONES,
} from "@/lib/yard";

export type MapFilter = "all" | SiteTier | "bank" | "svc";

const STAGE_COLOR = "#7C8CFF";

/** Where each zone sits on the yard: centre, size and rotation (degrees, as in the 3D plan). */
type Place = { x: number; z: number; w: number; d: number; rot: number; kind: "booth" | "bank" | "svc" | "stage" };
const PLACES: Record<string, Place> = Object.fromEntries([
  ...YARD_BOOTHS.map((b) => [b.id, { x: b.x, z: b.z, w: b.w, d: b.d, rot: b.rot, kind: "booth" as const }]),
  ...KIOSKS.map((k) => [k.id, { x: k.x, z: k.z, w: k.along, d: k.deep, rot: k.rot, kind: "bank" as const }]),
  [MEDIA.id, { ...MEDIA, kind: "svc" as const }],
  [SPONSOR.id, { ...SPONSOR, kind: "svc" as const }],
  [STAGE.id, { ...STAGE, kind: "stage" as const }],
]);

const colorOf = (z: Zone) =>
  z.kind ? TIER_COLOR[z.kind] : z.group === "bank" ? BANK_COLOR : z.id === "sponsor" ? SPONSOR_COLOR : z.id === "media" ? MEDIA_COLOR : STAGE_COLOR;

const matches = (z: Zone, f: MapFilter) =>
  f === "all" ? true : f === "bank" ? z.group === "bank" : f === "svc" ? z.group === "svc" || z.group === "prog" : z.kind === f;

/** Booths and kiosks are open to exhibitors; the rest just describe themselves. */
const sellable = (z: Zone) => z.group === "booth" || z.group === "bank";

const pts = (p: [number, number][]) => p.map((q) => q.join(",")).join(" ");

export function FloorMap({
  lang, s, tiers, filters = ["all", "premium", "standard", "small", "bank", "svc"], initial = "all", initialSel = null,
}: {
  lang: Locale;
  s: SiteDictionary["map"];
  tiers: SiteDictionary["tiers"];
  filters?: MapFilter[];
  initial?: MapFilter;
  initialSel?: string | null;
}) {
  const [filter, setFilter] = useState<MapFilter>(initial);
  const [sel, setSel] = useState<string | null>(initialSel);
  const zones = useMemo(() => YARD_ZONES.filter((z) => PLACES[z.id]), []);
  const z = sel ? zones.find((x) => x.id === sel) ?? null : null;
  const booth = z ? BOOTHS.find((b) => b.id === z.id) : undefined;
  const gateMid: [number, number] = [(GATE[0][0] + GATE[1][0]) / 2, (GATE[0][1] + GATE[1][1]) / 2];

  const pick = (id: string) => setSel((cur) => (cur === id ? null : id));

  return (
    <div className="fmap">
      <div className="fmap__chips" role="group" aria-label={s.label}>
        {filters.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f !== "all" && <i style={{ background: f === "bank" ? BANK_COLOR : f === "svc" ? STAGE_COLOR : TIER_COLOR[f] }} />}
            {s.filters[f]}
          </button>
        ))}
      </div>

      <div className="fmap__stage">
        <svg viewBox="-4 -4 72 71" className="fmap__svg" role="group" aria-label={s.label} style={{ direction: "ltr" }}>
          <defs>
            <marker id="fmap-arrow" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse">
              <path d="M0 0 6 3 0 6z" fill="#B6F23A" />
            </marker>
            <pattern id="fmap-grid" width="4" height="4" patternUnits="userSpaceOnUse">
              <path d="M4 0H0V4" fill="none" stroke="rgba(34,224,200,.07)" strokeWidth="0.12" />
            </pattern>
          </defs>

          <polygon points={pts(YARD)} className="fmap__lot" />
          <polygon points={pts(YARD)} fill="url(#fmap-grid)" />
          {/* the entrance is an opening in the east wall */}
          <line x1={GATE[0][0]} y1={GATE[0][1]} x2={GATE[1][0]} y2={GATE[1][1]} stroke="#04161e" strokeWidth="0.6" />

          {/* visitor route */}
          <polyline points={pts(ROUTE)} className="fmap__route" markerEnd="url(#fmap-arrow)" />
          {SPURS.map((r, i) => <polyline key={i} points={pts(r)} className="fmap__route" />)}

          {/* audience and the show-car ramp in front of the stage */}
          <g className={matches({ group: "prog" } as Zone, filter) ? "" : "is-dim"} style={{ pointerEvents: "none" }}>
            <rect x={SEATS_AREA.x - SEATS_AREA.w / 2} y={SEATS_AREA.z - SEATS_AREA.d / 2} width={SEATS_AREA.w} height={SEATS_AREA.d} rx="0.4"
              fill={STAGE_COLOR} fillOpacity="0.08" stroke={STAGE_COLOR} strokeOpacity="0.4" strokeWidth="0.2" strokeDasharray="0.6 0.5" />
            <rect x={RUNWAY.x - RUNWAY.w / 2} y={RUNWAY.z0} width={RUNWAY.w} height={RUNWAY.z1 - RUNWAY.z0} rx="0.3" fill="#B6F23A" fillOpacity="0.22" stroke="#B6F23A" strokeWidth="0.25" />
          </g>

          {zones.map((zone) => {
            const p = PLACES[zone.id];
            const on = matches(zone, filter);
            const active = sel === zone.id;
            const c = colorOf(zone);
            return (
              <g
                key={zone.id}
                className={`fmap__zone${on ? "" : " is-dim"}${active ? " is-active" : ""}`}
                role="button"
                tabIndex={on ? 0 : -1}
                aria-label={zone.name[lang]}
                aria-pressed={active}
                onClick={() => pick(zone.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(zone.id); } }}
              >
                <g transform={`translate(${p.x.toFixed(3)} ${p.z.toFixed(3)}) rotate(${(-p.rot).toFixed(3)})`}>
                  <rect x={-p.w / 2} y={-p.d / 2} width={p.w} height={p.d} rx="0.4" fill={c} fillOpacity={p.kind === "booth" || p.kind === "bank" ? 0.22 : 0.16} stroke={c} strokeWidth={active ? 0.6 : 0.3} />
                  {/* back wall (the open side faces the aisle) */}
                  <line x1={-p.w / 2 + 0.3} y1={-p.d / 2 + 0.25} x2={p.w / 2 - 0.3} y2={-p.d / 2 + 0.25} stroke={c} strokeWidth="0.55" strokeLinecap="round" />
                </g>
                <text x={p.x.toFixed(3)} y={(p.z + 0.1).toFixed(3)} textAnchor="middle" dominantBaseline="middle" className="fmap__tag"
                  style={{ fontSize: p.kind === "bank" ? 1.3 : p.kind === "booth" ? 1.9 : 1.6 }} fill={p.kind === "booth" || p.kind === "bank" ? c : "#dfe9ec"}>
                  {zone.tag}
                </text>
              </g>
            );
          })}

          {/* entrance arrow, from the east road */}
          <g className="fmap__entrance">
            <line x1={gateMid[0] + 9} y1={gateMid[1]} x2={gateMid[0] + 2} y2={gateMid[1]} markerEnd="url(#fmap-arrow)" />
            <text x={gateMid[0] + 6} y={gateMid[1] - 2} textAnchor="middle">{s.entrance}</text>
          </g>

          {/* north is straight up on this plan */}
          <g transform="translate(64 0)" className="fmap__north">
            <circle r="2.6" />
            <path d="M0 -2 1.1 1.2 0 0.5 -1.1 1.2z" />
          </g>
          <text x="64" y="5.2" textAnchor="middle" className="fmap__north-label">{s.north}</text>
        </svg>

        <div className="fmap__legend" aria-hidden="true">
          <span><i className="fmap__legend-route" />{s.route}</span>
        </div>
      </div>

      <div className="fmap__panel" aria-live="polite">
        {z ? (
          <div className="fmap__card" style={{ ["--c" as string]: colorOf(z) }}>
            <div className="fmap__card-head">
              <span className="fmap__card-tag" dir="ltr">{z.tag}</span>
              <h3>{z.name[lang]}</h3>
              <button type="button" className="fmap__close" aria-label={s.close} onClick={() => setSel(null)}><X size={16} aria-hidden="true" /></button>
            </div>
            <dl>
              {z.kind && (<><dt>{s.tier}</dt><dd><b style={{ color: TIER_COLOR[z.kind] }}>{tiers[z.kind].name}</b></dd></>)}
              <dt>{s.size}</dt><dd dir="ltr">{z.w} × {z.d} m</dd>
              <dt>{s.area}</dt><dd dir="ltr">{Math.round(z.w * z.d)} m²</dd>
              {booth && (<><dt>{s.cars}</dt><dd dir="ltr">{booth.cars}</dd></>)}
              {booth && (<><dt>{s.where}</dt><dd>{booth.where[lang]}</dd></>)}
              {sellable(z) && (<><dt>{s.status}</dt><dd className="fmap__free">{s.available}</dd></>)}
            </dl>
            {!sellable(z) && <p>{z.note[lang]}</p>}
            <Link href={`/${lang}/dealer-kit/3d?zone=${z.id}`} className="btn btn-primary btn-sm"><Rotate3d size={16} aria-hidden="true" />{s.open3d}</Link>
          </div>
        ) : (
          <p className="fmap__hint">{s.pick}</p>
        )}
        <p className="fmap__caption">{s.caption}</p>
      </div>
    </div>
  );
}
