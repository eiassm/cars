import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { ExpoLogo } from "./ExpoMark";
import type { Locale } from "@/lib/i18n";
import { ORGANISER, type PubDictionary } from "@/lib/pub";

export function SiteFooter({ lang, p }: { lang: Locale; p: PubDictionary }) {
  const base = `/${lang}`;
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid site-footer__grid--3">
        <div className="site-footer__brand">
          <ExpoLogo lang={lang} />
          <p>{p.footer.about}</p>
          <span className="site-footer__dates">{p.footer.dates}</span>
        </div>
        <nav aria-label={p.footer.explore} className="site-footer__links">
          <strong>{p.footer.explore}</strong>
          <Link href={`${base}/experience`}>{p.nav.experience}</Link>
          <Link href={`${base}/brands`}>{p.nav.brands}</Link>
          <Link href={`${base}/programme`}>{p.nav.programme}</Link>
          <Link href={`${base}/visit`}>{p.nav.visit}</Link>
          <Link href={`${base}/media`}>{p.nav.media}</Link>
          <Link href={`${base}/ev`}>{p.nav.plan3d}</Link>
        </nav>
        <div className="site-footer__links">
          <strong>{p.footer.legal}</strong>
          <Link href={`${base}/register`}>{p.cta.register}</Link>
          <Link href={`${base}/terms`}>{p.terms.title}</Link>
          <Link href={`${base}/privacy`}>{p.privacy.title}</Link>
          <span className="site-footer__exhibit">{p.footer.exhibit}</span>
          <a href={`mailto:${ORGANISER.email}`}><Mail size={15} aria-hidden="true" />&nbsp;<span dir="ltr">{ORGANISER.email}</span></a>
          <a href={`tel:${ORGANISER.phone}`}><Phone size={15} aria-hidden="true" />&nbsp;<span dir="ltr">{ORGANISER.phoneLabel}</span></a>
        </div>
      </div>
      <div className="container site-footer__base"><small>{p.footer.rights}</small></div>
    </footer>
  );
}
