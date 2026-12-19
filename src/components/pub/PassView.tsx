"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { track } from "@vercel/analytics";
import { CalendarPlus, Check, Copy, Download, Gift, Share2, Users } from "lucide-react";
import { EXPO_FIRST_DATE, EXPO_FIRST_WEEKDAY } from "@/lib/expo";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { PubDictionary } from "@/lib/pub";
import { readPass, savePass } from "./storage";

type Pass = { code: string; first_name: string; visit_day: string; checked_in_at: string | null; referrals: number; entries: number };
type State = { status: "loading" } | { status: "missing" } | { status: "ready"; pass: Pass; qr: string };

const NIGHT = "#03121A", TEAL = "#22E0C8", LIME = "#B6F23A";

export function PassView({ lang, t, p }: { lang: Locale; t: Dictionary; p: PubDictionary }) {
  const params = useSearchParams();
  const fromUrl = (params.get("c") ?? "").toUpperCase();
  const [state, setState] = useState<State>({ status: "loading" });
  const [copied, setCopied] = useState(false);
  const s = p.pass;

  useEffect(() => {
    const code = /^[2-9A-HJ-NP-Z]{8}$/.test(fromUrl) ? fromUrl : readPass();
    let alive = true;
    (async () => {
      if (!code) { if (alive) setState({ status: "missing" }); return; }
      try {
        const res = await fetch(`/api/pass?c=${code}`, { cache: "no-store" });
        const data = (await res.json()) as { ok: boolean; pass?: Pass };
        if (!data.ok || !data.pass) { if (alive) setState({ status: "missing" }); return; }
        const qr = await QRCode.toString(`PCW27:${data.pass.code}`, { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: NIGHT, light: "#FFFFFF" } });
        if (!readPass()) savePass(data.pass.code);
        if (alive) setState({ status: "ready", pass: data.pass, qr });
      } catch {
        if (alive) setState({ status: "missing" });
      }
    })();
    return () => { alive = false; };
  }, [fromUrl]);

  if (state.status === "loading") return <p className="pass-msg" role="status">{s.loading}</p>;
  if (state.status === "missing") {
    return (
      <div className="pass-msg">
        <p>{s.notFound}</p>
        <Link href={`/${lang}/register`} className="btn btn-primary">{p.cta.registerLong}</Link>
      </div>
    );
  }

  const { pass, qr } = state;
  const dayLabel = pass.visit_day === "any" ? s.anyDay : `${t.weekdays[(EXPO_FIRST_WEEKDAY + Number(pass.visit_day)) % 7]} ${EXPO_FIRST_DATE + Number(pass.visit_day)} ${t.month}`;
  const link = `${window.location.origin}/${lang}?ref=${pass.code}`;
  const shareText = `${s.shareText} ${link}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
    track("share", { via: "copy" });
  };
  const share = async () => {
    track("share", { via: "native" });
    try { await navigator.share({ title: t.brand, text: s.shareText, url: link }); } catch { /* cancelled */ }
  };
  const download = async () => {
    track("pass_download");
    const png = await drawCard({ lang, brand: t.brand, hello: `${s.hello} ${pass.first_name}`, code: pass.code, day: `${s.day}: ${dayLabel}`, dates: t.footer.dates, foot: "palcars.ps", entries: `${s.entries}: ${pass.entries}` });
    const a = document.createElement("a");
    a.href = png;
    a.download = `palcars-pass-${pass.code}.png`;
    a.click();
  };

  return (
    <div className="pass">
      <article className="pass-card" aria-label={s.title}>
        <div className="pass-card__head">
          <span className="kicker">{s.title}</span>
          <h2>{s.hello} {pass.first_name}</h2>
        </div>
        <div className="pass-card__qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={`${s.code} ${pass.code}`} />
        <p className="pass-card__code" dir="ltr">{pass.code}</p>
        <p className="pass-card__show">{s.show}</p>
        <dl className="pass-card__facts">
          <div><dt>{s.day}</dt><dd>{dayLabel}</dd></div>
          <div><dt>{s.entries}</dt><dd className="pass-card__entries" dir="ltr">{pass.entries}</dd></div>
          <div><dt>{s.referrals}</dt><dd dir="ltr">{pass.referrals}</dd></div>
          {pass.checked_in_at && <div><dt>{s.checkedIn}</dt><dd><Check size={16} aria-hidden="true" /></dd></div>}
        </dl>
        <p className="pass-card__how">{s.how}</p>
        <p className="pass-card__draw"><Gift size={16} aria-hidden="true" />{s.draw}</p>
      </article>

      <div className="pass-side">
        <section className="panel pass-share">
          <h3><Users size={18} aria-hidden="true" />{s.shareTitle}</h3>
          <p>{s.shareBody}</p>
          <div className="pass-link" dir="ltr"><span>{link.replace(/^https?:\/\//, "")}</span></div>
          <div className="pass-actions">
            <a className="btn btn-primary" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" onClick={() => track("share", { via: "whatsapp" })}>
              <WhatsAppIcon />{s.whatsapp}
            </a>
            <button type="button" className="btn btn-ghost" onClick={copy}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied ? s.copied : s.copy}</button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button type="button" className="btn btn-ghost" onClick={share}><Share2 size={16} aria-hidden="true" />{s.share}</button>
            )}
          </div>
        </section>
        <section className="panel pass-save">
          <div className="pass-actions">
            <button type="button" className="btn btn-ghost" onClick={download}><Download size={16} aria-hidden="true" />{s.download}</button>
            <a className="btn btn-ghost" href="/palcars-2027.ics" download><CalendarPlus size={16} aria-hidden="true" />{s.calendar}</a>
          </div>
          <p className="reg-small">{s.keep}</p>
        </section>
      </div>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.7 14.9L2 22l5.3-1.4A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
    </svg>
  );
}

/** Draws a 1080 × 1350 pass card for WhatsApp status and Instagram stories. */
async function drawCard(o: { lang: Locale; brand: string; hello: string; code: string; day: string; dates: string; foot: string; entries: string }) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily;
  await document.fonts?.ready;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, NIGHT); grad.addColorStop(0.6, "#062A33"); grad.addColorStop(1, "#0B3B2A");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.strokeStyle = TEAL;
  [520, 440, 360, 280].forEach((r, i) => { g.globalAlpha = 0.1 + i * 0.06; g.lineWidth = 3; g.beginPath(); g.arc(W, 0, r, 0, Math.PI * 2); g.stroke(); });
  g.globalAlpha = 1;
  g.direction = o.lang === "ar" ? "rtl" : "ltr";
  g.textAlign = "center";
  g.fillStyle = "#FFFFFF"; g.font = `800 52px ${font}`; g.fillText(o.brand, W / 2, 150);
  g.fillStyle = TEAL; g.font = `700 34px ${font}`; g.fillText(o.dates, W / 2, 205);
  g.fillStyle = "#FFFFFF"; g.font = `800 64px ${font}`; g.fillText(o.hello, W / 2, 320);
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, `PCW27:${o.code}`, { errorCorrectionLevel: "M", margin: 2, width: 560, color: { dark: NIGHT, light: "#FFFFFF" } });
  g.fillStyle = LIME; roundRect(g, W / 2 - 300, 370, 600, 600, 40); g.fill();
  g.drawImage(qrCanvas, W / 2 - 280, 390, 560, 560);
  g.direction = "ltr";
  g.fillStyle = "#FFFFFF"; g.font = `800 72px ${font}`; g.fillText(o.code, W / 2, 1060);
  g.direction = o.lang === "ar" ? "rtl" : "ltr";
  g.fillStyle = "#CFE0E4"; g.font = `600 36px ${font}`; g.fillText(o.day, W / 2, 1130); g.fillText(o.entries, W / 2, 1180);
  g.direction = "ltr";
  g.fillStyle = LIME; g.font = `800 44px ${font}`; g.fillText(o.foot, W / 2, 1280);
  return c.toDataURL("image/png");
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
