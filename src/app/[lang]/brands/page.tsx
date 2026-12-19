import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gift, Mail, Phone } from "lucide-react";
import { BrandWall } from "@/components/pub/BrandWall";
import { PageHero } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub, ORGANISER } from "@/lib/pub";

export async function generateMetadata({ params }: PageProps<"/[lang]/brands">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getPub(lang);
  return { title: p.brands.title, description: p.brands.hero.body };
}

export default async function Brands({ params }: PageProps<"/[lang]/brands">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  const b = p.brands;
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="brands" path="/brands" />
      <main id="main">
        <PageHero kicker={b.hero.kicker} title={b.hero.title} body={b.hero.body}>
          <Link href={`/${lang}/register`} className="btn btn-primary"><Gift size={18} aria-hidden="true" />{p.cta.registerLong}</Link>
        </PageHero>
        <section className="section container"><BrandWall lang={lang} p={p} /></section>
        <section className="section section--band">
          <div className="container exhibit-box">
            <div>
              <h2>{b.exhibit.title}</h2>
              <p className="lead">{b.exhibit.body}</p>
            </div>
            <div className="hero__ctas">
              <a href={`mailto:${ORGANISER.email}`} className="btn btn-ghost"><Mail size={16} aria-hidden="true" /><span dir="ltr">{ORGANISER.email}</span></a>
              <a href={`tel:${ORGANISER.phone}`} className="btn btn-ghost"><Phone size={16} aria-hidden="true" /><span dir="ltr">{ORGANISER.phoneLabel}</span></a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
