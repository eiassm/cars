import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarPlus, Footprints, Gift, MapPin } from "lucide-react";
import { PracticalGrid } from "@/components/site/Practical";
import { PageHero, SectionHead } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";
import { getSite } from "@/lib/site-i18n";

const MAPS = "https://www.google.com/maps/search/?api=1&query=%D8%A7%D9%84%D9%82%D8%B1%D9%8A%D8%A9+%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6%D9%8A%D8%A9+%D8%B1%D8%A7%D9%85+%D8%A7%D9%84%D9%84%D9%87";

export async function generateMetadata({ params }: PageProps<"/[lang]/visit">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getPub(lang);
  return { title: p.visit.title, description: p.visit.hero.body };
}

export default async function Visit({ params }: PageProps<"/[lang]/visit">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  const s = getSite(lang);
  const v = p.visit;
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="visit" path="/visit" />
      <main id="main">
        <PageHero kicker={v.hero.kicker} title={v.hero.title} body={v.hero.body}>
          <Link href={`/${lang}/register`} className="btn btn-primary"><Gift size={18} aria-hidden="true" />{p.cta.registerLong}</Link>
          <Link href={`/${lang}/ev?tour=1`} className="btn btn-ghost"><Footprints size={18} aria-hidden="true" />{p.cta.plan3d}</Link>
        </PageHero>
        <section className="section container">
          <PracticalGrid s={s} />
          <div className="center-cta hero__ctas">
            <a href={MAPS} className="btn btn-ghost" target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden="true" />{v.map}</a>
            <a href="/palcars-2027.ics" download className="btn btn-ghost"><CalendarPlus size={16} aria-hidden="true" />{p.cta.calendar}</a>
          </div>
        </section>
        <section className="section section--band" id="faq">
          <div className="container faq-wrap">
            <SectionHead kicker={v.faq.kicker} title={v.faq.title} />
            <div className="faq">
              {v.faq.items.map((it) => (
                <details key={it.q} className="faq__item">
                  <summary>{it.q}</summary>
                  <p>{it.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
