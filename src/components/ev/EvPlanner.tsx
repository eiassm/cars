"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Gift, ChevronLeft, ChevronRight, Footprints, Globe, LocateFixed, MapPin, MessageCircle, Minus, Moon, Pause, Play, PlugZap, Plus, RotateCcw, RotateCw, Search, Sun, X, Zap } from "lucide-react";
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

/** mode "public": the visitor 3D tour (no booth sizes, register link). mode "dealer": the full plan for the dealer kit. */
export function EvPlanner({ lang, t, mode = "public" }: { lang: Locale; t: Dictionary; mode?: "public" | "dealer" }) {
  const dealer = mode === "dealer";
  const e = t.ev, v = t.venue;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const grabRef = useRef<(() => void) | null>(null);
  const { sceneRef, status, sel, setSel } = useVenueScene3(canvasRef, lang, grabRef);
  const [view, setView] = useState<ViewKey>("perspective");
  const [night, setNight] = useState(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ labels: true, lines: true, surroundings: true });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [menuOpen, setMenuOpen] = useState(true);
  const [tour, setTour] = useState<number | null>(null);
  /** The tour plays itself on a first visit until the visitor takes over. */
  const [auto, setAuto] = useState(false);
  const steps = e.journey.steps;
  const goStep = (i: number | null) => {
    setTour(i);
    if (i === null) {
      setAuto(false);
      return;
    }
    const id = steps[i].id;
    setSel(id);
    sceneRef.current?.select(id);
  };
  const endTour = () => {
    goStep(null);
    setSel(null);
    sceneRef.current?.setView("perspective");
    setView("perspective");
  };
  const STEP_MS = 6500;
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

  // First visit: once the opening fly-in lands, the visitor journey plays by itself.
  useEffect(() => {
    if (status !== "ready") return;
    const q = new URLSearchParams(window.location.search);
    if (["zone", "tour", "still", "render", "stage"].some((k) => q.has(k))) return;
    let seen = false;
    try {
      seen = window.localStorage.getItem("pcw-tour-seen") === "1";
      window.localStorage.setItem("pcw-tour-seen", "1");
    } catch {}
    if (seen) return;
    const t = setTimeout(() => {
      setAuto(true);
      setTour(0);
      setSel(steps[0].id);
      sceneRef.current?.select(steps[0].id);
    }, 3900);
    return () => clearTimeout(t);
  }, [status, sceneRef, setSel, steps]);

  // Auto tour: next step every STEP_MS; after the last, back to the overview.
  useEffect(() => {
    if (!auto || tour === null) return;
    const t = setTimeout(() => {
      if (tour < steps.length - 1) {
        setTour(tour + 1);
        setSel(steps[tour + 1].id);
        sceneRef.current?.select(steps[tour + 1].id);
      } else {
        setAuto(false);
        setTour(null);
        setSel(null);
        sceneRef.current?.setView("perspective");
        setView("perspective");
      }
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [auto, tour, steps, sceneRef, setSel]);

  // Grabbing the camera hands control to the visitor.
  useEffect(() => {
    grabRef.current = () => setAuto(false);
  }, []);

  // Keyboard: arrows step the tour while it is open, otherwise they turn, tilt and zoom the camera.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const el = ev.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const rtl = lang === "ar";
      const sc = sceneRef.current;
      if (!sc) return;
      if (tour !== null && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
        const fwd = (ev.key === "ArrowRight") !== rtl;
        const i = Math.min(steps.length - 1, Math.max(0, tour + (fwd ? 1 : -1)));
        setAuto(false);
        if (i !== tour) {
          setTour(i);
          setSel(steps[i].id);
          sc.select(steps[i].id);
        }
        ev.preventDefault();
        return;
      }
      const map: Record<string, () => void> = {
        ArrowLeft: () => sc.orbit(-20),
        ArrowRight: () => sc.orbit(20),
        ArrowUp: () => sc.orbit(0, -8),
        ArrowDown: () => sc.orbit(0, 8),
        "+": () => sc.zoomBy(0.8),
        "=": () => sc.zoomBy(0.8),
        "-": () => sc.zoomBy(1.25),
      };
      const fn = map[ev.key];
      if (fn) {
        setAuto(false);
        fn();
        ev.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lang, sceneRef, setSel, steps, tour]);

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
    ...(dealer ? [{ value: String(ZONES.filter((z) => z.group === "booth").length), label: e.stats.booths }] : []),
    { value: String(SEATS.length), label: e.stats.seats },
    ...(dealer ? [{ value: `≈ ${YARD_AREA.toLocaleString("en-US")} m²`, label: e.stats.area }] : []),
  ];
  // The public tour shows where things are, not booth sizes (those live in the dealer kit).
  const sub = (zz: (typeof ZONES)[number]) => (dealer ? zz.sub[lang] : zz.sub[lang].split(" · ").filter((part) => !/×|م²|m²/.test(part)).join(" · "));
  const note = (zz: (typeof ZONES)[number]) => (dealer ? zz.note[lang] : zz.group === "booth" ? e.boothPublic : zz.group === "bank" ? e.bankPublic : zz.note[lang]);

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
          <Link href={`/${other}/${dealer ? "dealer-kit/3d" : "ev"}`} className="ev-pill" hrefLang={other} lang={other} aria-label={t.switchLang}>
            <Globe size={15} aria-hidden="true" />{t.switchLangShort}
          </Link>
        </div>
      </header>

      <div className="ev__legend" aria-hidden="true">
        <span><i className="ev-dot ev-dot--teal" />{e.legendChargers}</span>
        <span><i className="ev-dot ev-dot--lime" />{e.legendPath}</span>
        {(dealer ? (["premium", "standard", "small"] as const) : (["premium", "standard"] as const)).map((k) => (
          <span key={k}><i className="ev-dot" style={{ background: KIND_COLOR[k] }} />{dealer ? KIND_LABEL[k][lang] : KIND_LABEL[k][lang].split(" · ")[0]}</span>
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

      <div className="ev-cam" role="group" aria-label={v.views.perspective}>
        <button type="button" aria-label={e.cam.zoomIn} title={e.cam.zoomIn} onClick={() => { setAuto(false); sceneRef.current?.zoomBy(0.75); }}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={e.cam.zoomOut} title={e.cam.zoomOut} onClick={() => { setAuto(false); sceneRef.current?.zoomBy(1.33); }}><Minus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={e.cam.left} title={e.cam.left} onClick={() => { setAuto(false); sceneRef.current?.orbit(-30); }}><RotateCcw size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={e.cam.right} title={e.cam.right} onClick={() => { setAuto(false); sceneRef.current?.orbit(30); }}><RotateCw size={18} aria-hidden="true" /></button>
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
          {auto && <div className="ev-tour__bar" key={tour} style={{ animationDuration: `${STEP_MS}ms` }} aria-hidden="true" />}
          <h2>{steps[tour].title}</h2>
          <p>{steps[tour].text}</p>
          <div className="ev-tour__nav">
            <button type="button" className="ev-tour__prev" disabled={tour === 0} onClick={() => { setAuto(false); goStep(tour - 1); }}>
              {lang === "ar" ? <ChevronRight size={16} aria-hidden="true" /> : <ChevronLeft size={16} aria-hidden="true" />}{e.journey.prev}
            </button>
            <button type="button" className="ev-tour__pp" aria-label={auto ? e.journey.pause : e.journey.play} title={auto ? e.journey.pause : e.journey.play} onClick={() => setAuto(!auto)}>
              {auto ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            </button>
            {tour < steps.length - 1 ? (
              <button type="button" className="ev-tour__next" onClick={() => { setAuto(false); goStep(tour + 1); }}>
                {e.journey.next}{lang === "ar" ? <ChevronLeft size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
              </button>
            ) : (
              <button type="button" className="ev-tour__next" onClick={endTour}>{e.journey.done}</button>
            )}
          </div>
          {auto && <button type="button" className="ev-tour__skip" onClick={endTour}>{e.journey.skip}</button>}
        </section>
      )}

      {!menuOpen && z && tour === null && (
        <div className="ev-mini" aria-live="polite">
          <span className="ev-tag" dir="ltr" style={{ background: EV_SWATCH(z) }}>{z.tag}</span>
          <div className="ev-mini__text">
            <strong>{z.name[lang]}</strong>
            <small>{sub(z)}</small>
          </div>
          <button type="button" className="ev-icon" aria-label={v.clear} onClick={() => setSel(null)}><X size={16} aria-hidden="true" /></button>
          {dealer && (z.group === "booth" || z.group === "bank") && (
            <Link className="ev-contact ev-mini__cta" href={`/${lang}/dealer-kit${z.group === "bank" ? "/banks" : ""}?booth=${z.tag}#enquiry`}>
              <MessageCircle size={15} aria-hidden="true" />{z.group === "bank" ? e.contactBank : e.contactBooth}
            </Link>
          )}
          {!dealer && (
            <Link className="ev-contact ev-mini__cta" href={`/${lang}/register`}>
              <Gift size={15} aria-hidden="true" />{e.register}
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
            <span className="ev-sel__sub">{sub(z)}</span>
            {dealer && (
              <div className="ev-sel__pills">
                <span dir="ltr">{z.w} × {z.d} m</span>
                <span dir="ltr">{area(z.w, z.d)}</span>
                {z.kind && <span style={{ color: KIND_COLOR[z.kind] }}>{z.kind === "premium" ? "★ " : ""}{KIND_LABEL[z.kind][lang].split(" · ")[0]}</span>}
                {z.group === "booth" && <span className="ev-sel__charge"><Zap size={12} aria-hidden="true" />AC × 2</span>}
              </div>
            )}
            <p>{note(z)}</p>
            {z.group === "booth" && <p className="ev-sel__ev"><PlugZap size={14} aria-hidden="true" />{e.boothChargers}</p>}
            <div className="ev-sel__actions">
              <button type="button" className="ev-fly" onClick={() => sceneRef.current?.select(z.id)}><LocateFixed size={15} aria-hidden="true" />{e.flyTo}</button>
              {dealer && (z.group === "booth" || z.group === "bank") && (
                <Link className="ev-contact" href={`/${lang}/dealer-kit${z.group === "bank" ? "/banks" : ""}?booth=${z.tag}#enquiry`}>
                  <MessageCircle size={15} aria-hidden="true" />{z.group === "bank" ? e.contactBank : e.contactBooth}
                </Link>
              )}
              {!dealer && (
                <Link className="ev-contact" href={`/${lang}/register`}>
                  <Gift size={15} aria-hidden="true" />{e.register}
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
                  <small>{sub(zz)}</small>
                </span>
                {dealer && <span className="ev-list__area" dir="ltr">{area(zz.w, zz.d)}</span>}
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
