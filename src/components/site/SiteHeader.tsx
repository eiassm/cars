"use client";

import Link from "next/link";
import { useState } from "react";
import { Globe, Menu, Rotate3d, X } from "lucide-react";
import { ExpoLogo } from "./ExpoMark";
import { HeaderCta } from "@/components/pub/HeaderCta";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { PubDictionary } from "@/lib/pub";

export type PageKey = "home" | "experience" | "brands" | "programme" | "visit" | "media" | "other";

/** `path` is this page's path after the language (e.g. "/visit"), used by the language switch. */
export function SiteHeader({ lang, t, p, page, path = "" }: { lang: Locale; t: Dictionary; p: PubDictionary; page: PageKey; path?: string }) {
  const [open, setOpen] = useState(false);
  const other: Locale = lang === "ar" ? "en" : "ar";
  const base = `/${lang}`;
  const links: { key: PageKey; href: string; label: string }[] = [
    { key: "experience", href: `${base}/experience`, label: p.nav.experience },
    { key: "brands", href: `${base}/brands`, label: p.nav.brands },
    { key: "programme", href: `${base}/programme`, label: p.nav.programme },
    { key: "visit", href: `${base}/visit`, label: p.nav.visit },
    { key: "media", href: `${base}/media`, label: p.nav.media },
  ];

  return (
    <header className="site-header">
      <a href="#main" className="skip">{lang === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}</a>
      <div className="container site-header__row">
        <Link href={base} className="site-header__brand" aria-label={t.brand}>
          <ExpoLogo lang={lang} />
        </Link>
        <nav className="site-nav" aria-label={lang === "ar" ? "أقسام الموقع" : "Site sections"}>
          {links.map((l) => (
            <Link key={l.key} href={l.href} aria-current={page === l.key ? "page" : undefined}>{l.label}</Link>
          ))}
          <Link href={`${base}/ev`} className="site-nav__3d"><Rotate3d size={15} aria-hidden="true" />{p.nav.plan3d}</Link>
        </nav>
        <span className="spacer" />
        <Link href={`/${other}${path}`} className="lang-link" hrefLang={other} lang={other} aria-label={t.switchLang}>
          <Globe size={15} aria-hidden="true" />{t.switchLangShort}
        </Link>
        <HeaderCta lang={lang} p={p} className="btn btn-primary btn-sm site-header__cta" />
        <button type="button" className="menu-btn" aria-label={open ? (lang === "ar" ? "إغلاق القائمة" : "Close menu") : (lang === "ar" ? "القائمة" : "Menu")} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)}>
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="mobile-nav" aria-label={lang === "ar" ? "أقسام الموقع" : "Site sections"}>
          {[...links, { key: "other" as PageKey, href: `${base}/ev`, label: p.nav.plan3d }].map((l, i) => (
            <Link key={l.href} href={l.href} className="mobile-nav__item" aria-current={page === l.key ? "page" : undefined} onClick={() => setOpen(false)}>
              {l.label}<span className="mobile-nav__num" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
            </Link>
          ))}
          <HeaderCta lang={lang} p={p} className="btn btn-primary" onClick={() => setOpen(false)} />
        </nav>
      )}
    </header>
  );
}
