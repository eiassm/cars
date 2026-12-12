"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Footprints, Globe, LocateFixed, MapPin, MessageCircle, Moon, PlugZap, Search, Sun, X, Zap } from "lucide-react";
import { type Zone, type ZoneGroup } from "@/lib/expo";
import { BANK_COLOR, CHARGERS, KIND_COLOR, KIND_LABEL, SEATS, YARD_AREA, YARD_ZONES } from "@/lib/yard";
import type { Dictionary, Locale } from "@/lib/i18n";
import { useVenueScene3 } from "@/components/venue/useVenueScene3";
import type { LayerKey, ViewKey } from "@/components/venue/scene3";
import { EvMark } from "./EvMark";

const VIEW_KEYS: ViewKey[] = ["perspective", "top", "gate", "seats"];
const LAYER_KEYS: LayerKey[] = ["labels", "lines", "surroundings"];
type Filter = "all" | ZoneGroup;
const FILTERS: Filter[] = ["all", "booth", "bank", "prog", "svc"];

const ZONES = YARD_ZONES;
const ZONE_MAP: Record<string, Zone> = Object.fromEntries(ZONES.map((z) => [z.id, z]));

const EV_SWATCH = (z: Zone) => z.swatch;

export function EvPlanner({ lang, t }: { lang: Locale; t: Dictionary }) {
  const e = t.ev, v = t.venue;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { sceneRef, status, sel, setSel } = useVenueScene3(canvasRef, lang);
  const [view, setView] = useState<ViewKey>("perspective");
  const [night, setNight] = useState(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ labels: true, lines: true, surroundings: true });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [menuOpen, setMenuOpen] = useState(true);
  const [tour, setTour] = useState<number | null>(null);
  const steps = e.journey.steps;
  const goStep = (i: number | null) => {
    setTour(i);
    if (i === null) return;
    const id = steps[i].id;
    setSel(id);
    sceneRef.current?.select(id);
  };
  // phones: start with the 3D in view; the menu opens from its button
  useEffect(() => {
    if (window.innerWidth >= 700) return;
    const t = setTimeout(() => setMenuOpen(false), 0);
    return () => clearTimeout(t);
  }, []);

  // Deep links from the website: ?zone=p3 opens a zone, ?tour=1 starts the journey, ?night=1 switches to evening.
  useEffect(() => {
    if (status !== "ready") return;
    const q = new URLSearchParams(window.location.search);
    const id = setTimeout(() => {
      if (q.get("night") === "1") setNight(true);
      const zone = q.get("zone");
      if (q.get("tour") === "1") {
        setTour(0);
        setSel(steps[0].id);
        sceneRef.current?.select(steps[0].id);
      } else if (zone && ZONE_MAP[zone]) {
        setSel(zone);
        sceneRef.current?.select(zone);
      }
    }, 0);
    return () => clearTimeout(id);
  }, [status, sceneRef, setSel, steps]);

  // Push UI state into the scene once it is ready, and whenever it changes.
  useEffect(() => { sceneRef.current?.setNight(night); }, [sceneRef, night, status]);
  useEffect(() => { LAYER_KEYS.forEach((k) => sceneRef.current?.setLayer(k, layers[k])); }, [sceneRef, layers, status]);

  const other: Locale = lang === "ar" ? "en" : "ar";
  const z = sel ? ZONE_MAP[sel] : null;
  const area = (w: number, d: number) => `${Math.round(w * d)} m²`;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const order: ZoneGroup[] = ["booth", "bank", "prog", "svc"];
    return [...ZONES].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group))
      .filter((zz) => (filter === "all" || zz.group === filter))
      .filter((zz) => !q || [zz.name.ar, zz.name.en, zz.tag, zz.exhibitor?.brands ?? "", zz.exhibitor?.city.ar ?? "", zz.exhibitor?.city.en ?? ""].some((s) => s.toLowerCase().includes(q)));
  }, [query, filter]);

  const goView = (k: ViewKey) => { setView(k); sceneRef.current?.setView(k); };
  const toggleNight = (n: boolean) => setNight(n);
  const toggleLayer = (k: LayerKey) => setLayers((s) => ({ ...s, [k]: !s[k] }));
  const pick = (id: string) => { setSel(id); if (sel === id) sceneRef.current?.select(id); };

  const stats = [
    { value: String(CHARGERS), label: e.stats.chargers, icon: <PlugZap size={16} aria-hidden="true" /> },
    { value: String(ZONES.filter((z) => z.group === "booth").length), label: e.stats.booths },
    { value: String(SEATS.length), label: e.stats.seats },
    { value: `≈ ${YARD_AREA.toLocaleString("en-US")} m²`, label: e.stats.area },
  ];

  return (
    <div className={`ev${menuOpen ? " ev--menu" : ""}`}>
      <canvas ref={canvasRef} className="ev__canvas" role="img" aria-label={v.canvasLabel} />

      <header className="ev__bar">
        <Link href={`/${lang}`} className="ev__brand" aria-label={t.brand}>
          <EvMark className="ev__mark" />
          <div className="ev__titles">
            <h1>{e.title}</h1>
            <span className="ev__edition">{t.brand} · {e.edition}</span>
          </div>
        </Link>
        <div className="ev__controls">
          <div className="ev-seg" role="group" aria-label={v.views.perspective}>
            {VIEW_KEYS.map((k) => (
              <button key={k} type="button" aria-pressed={view === k} onClick={() => goView(k)}>{v.views[k]}</button>
            ))}
          </div>
          <div className="ev-seg" role="group" aria-label={`${v.day} / ${v.night}`}>
            <button type="button" aria-pressed={!night} aria-label={v.day} onClick={() => toggleNight(false)}><Sun size={16} aria-hidden="true" /></button>
            <button type="button" aria-pressed={night} aria-label={v.night} onClick={() => toggleNight(true)}><Moon size={16} aria-hidden="true" /></button>
          </div>
          <Link href={`/${other}/ev`} className="ev-pill" hrefLang={other} lang={other} aria-label={t.switchLang}>
            <Globe size={15} aria-hidden="true" />{t.switchLangShort}
          </Link>
        </div>
      </header>

      <div className="ev__legend" aria-hidden="true">
        <span><i className="ev-dot ev-dot--teal" />{e.legendChargers}</span>
        <span><i className="ev-dot ev-dot--lime" />{e.legendPath}</span>
        {(["premium", "standard", "small"] as const).map((k) => (
          <span key={k}><i className="ev-dot" style={{ background: KIND_COLOR[k] }} />{KIND_LABEL[k][lang]}</span>
        ))}
        <span><i className="ev-dot" style={{ background: BANK_COLOR }} />{e.legendBanks}</span>
      </div>

      <div className="ev__layers">
        {LAYER_KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={layers[k]} onClick={() => toggleLayer(k)}>{v.layers[k]}</button>
        ))}
        <button type="button" className="ev-journey-btn" aria-pressed={tour !== null} onClick={() => goStep(tour === null ? 0 : null)}>
          <Footprints size={15} aria-hidden="true" />{e.journey.start}
        </button>
        {tour === null && <span className="ev__hint">{e.hint}</span>}
      </div>

      {tour !== null && (
        <section className="ev-tour" aria-live="polite" aria-label={e.journey.start}>
          <div className="ev-tour__head">
            <span className="ev-tour__count" dir="ltr">{tour + 1} / {steps.length}</span>
            <div className="ev-tour__dots" aria-hidden="true">
              {steps.map((s, i) => <button key={s.id} type="button" tabIndex={-1} className={i === tour ? "is-on" : i < tour ? "is-done" : ""} onClick={() => goStep(i)} />)}
            </div>
            <button type="button" className="ev-icon" aria-label={e.journey.close} onClick={() => goStep(null)}><X size={16} aria-hidden="true" /></button>
          </div>
          <h2>{steps[tour].title}</h2>
          <p>{steps[tour].text}</p>
          <div className="ev-tour__nav">
            <button type="button" className="ev-tour__prev" disabled={tour === 0} onClick={() => goStep(tour - 1)}>
              {lang === "ar" ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronLeft size={16} aria-hidden="true" />}{e.journey.prev}
            </button>
            {tour < steps.length - 1 ? (
              <button type="button" className="ev-tour__next" onClick={() => goStep(tour + 1)}>
                {e.journey.next}{lang === "ar" ? <ChevronLeft size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
              </button>
            ) : (
              <button type="button" className="ev-tour__next" onClick={() => { goStep(null); setSel(null); goView("perspective"); }}>{e.journey.done}</button>
            )}
          </div>
        </section>
      )}

      {!menuOpen && z && (
        <div className="ev-mini" aria-live="polite">
          <span className="ev-tag" dir="ltr" style={{ background: EV_SWATCH(z) }}>{z.tag}</span>
          <div className="ev-mini__text">
            <strong>{z.name[lang]}</strong>
            <small>{z.sub[lang]}</small>
          </div>
          <button type="button" className="ev-icon" aria-label={v.clear} onClick={() => setSel(null)}><X size={16} aria-hidden="true" /></button>
          {(z.group === "booth" || z.group === "bank") && (
            <Link className="ev-contact ev-mini__cta" href={`/${lang}/${z.group === "bank" ? "banks" : "booths"}?booth=${z.tag}#enquiry`}>
              <MessageCircle size={15} aria-hidden="true" />{z.group === "bank" ? e.contactBank : e.contactBooth}
            </Link>
          )}
        </div>
      )}

      {!menuOpen && (
        <button type="button" className="ev__open" onClick={() => setMenuOpen(true)} aria-expanded={false} aria-controls="ev-menu">
          <Search size={16} aria-hidden="true" />{e.menu}
        </button>
      )}

      <aside id="ev-menu" className="ev__menu" hidden={!menuOpen} aria-label={e.menu}>
        <div className="ev__menu-head">
          <div className="ev__place"><MapPin size={14} aria-hidden="true" />{e.place}</div>
          <button type="button" className="ev-icon" onClick={() => setMenuOpen(false)} aria-label={e.hideMenu}><ChevronDown size={18} aria-hidden="true" /></button>
        </div>

        <div className="ev-stats">
          {stats.map((s) => (
            <div key={s.label} className="ev-stat">
              <span className="ev-stat__value" dir="ltr">{s.icon}{s.value}</span>
              <span className="ev-stat__label">{s.label}</span>
            </div>
          ))}
        </div>

        {z && (
          <div className="ev-sel" aria-live="polite">
            <div className="ev-sel__top">
              <span className="ev-tag" dir="ltr" style={{ background: EV_SWATCH(z) }}>{z.tag}</span>
              <button type="button" className="ev-icon" aria-label={v.clear} onClick={() => setSel(null)}><X size={16} aria-hidden="true" /></button>
            </div>
            <h2>{z.name[lang]}</h2>
            <span className="ev-sel__sub">{z.sub[lang]}</span>
            <div className="ev-sel__pills">
              <span dir="ltr">{z.w} × {z.d} m</span>
              <span dir="ltr">{area(z.w, z.d)}</span>
              {z.kind && <span style={{ color: KIND_COLOR[z.kind] }}>{z.kind === "premium" ? "★ " : ""}{KIND_LABEL[z.kind][lang].split(" · ")[0]}</span>}
              {z.group === "booth" && <span className="ev-sel__charge"><Zap size={12} aria-hidden="true" />AC × 2</span>}
            </div>
            <p>{z.note[lang]}</p>
            {z.group === "booth" && <p className="ev-sel__ev"><PlugZap size={14} aria-hidden="true" />{e.boothChargers}</p>}
            <div className="ev-sel__actions">
              <button type="button" className="ev-fly" onClick={() => sceneRef.current?.select(z.id)}><LocateFixed size={15} aria-hidden="true" />{e.flyTo}</button>
              {(z.group === "booth" || z.group === "bank") && (
                <Link className="ev-contact" href={`/${lang}/${z.group === "bank" ? "banks" : "booths"}?booth=${z.tag}#enquiry`}>
                  <MessageCircle size={15} aria-hidden="true" />{z.group === "bank" ? e.contactBank : e.contactBooth}
                </Link>
              )}
            </div>
          </div>
        )}

        <label className="ev-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">{e.searchLabel}</span>
          <input type="search" value={query} placeholder={e.search} onChange={(ev) => setQuery(ev.target.value)} />
        </label>

        <div className="ev-filters" role="group" aria-label={e.searchLabel}>
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{e.filters[f]}</button>
          ))}
        </div>

        <ul className="ev-list">
          {list.map((zz, i) => (
            <li key={zz.id}>
              {filter === "all" && !query && (i === 0 || list[i - 1].group !== zz.group) && <span className="ev-list__head">{e.filters[zz.group]}</span>}
              <button type="button" aria-pressed={sel === zz.id} onClick={() => pick(zz.id)}>
                <span className="ev-tag" dir="ltr" style={{ background: EV_SWATCH(zz) }}>{zz.tag}</span>
                <span className="ev-list__name">
                  <strong>{zz.name[lang]}</strong>
                  <small>{zz.sub[lang]}</small>
                </span>
                <span className="ev-list__area" dir="ltr">{area(zz.w, zz.d)}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="ev-list__empty">{e.noResults}</li>}
        </ul>

        <p className="ev__note">{e.note}</p>
        <p className="ev__credit">{v.credit}</p>
      </aside>

      {status !== "ready" && (
        <div className="ev__loading" role="status">
          {status === "failed" ? v.noWebgl : (<><span className="ev-battery"><span /></span>{e.loading}</>)}
        </div>
      )}
    </div>
  );
}
