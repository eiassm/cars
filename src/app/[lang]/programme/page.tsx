import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarPlus, Gift } from "lucide-react";
import { Programme } from "@/components/Programme";
import { PageHero } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";

export async function generateMetadata({ params }: PageProps<"/[lang]/programme">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getPub(lang);
  return { title: p.programme.title, description: p.programme.hero.body };
}

export default async function ProgrammePage({ params }: PageProps<"/[lang]/programme">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="programme" path="/programme" />
      <main id="main">
        <PageHero kicker={p.programme.hero.kicker} title={p.programme.hero.title} body={p.programme.hero.body}>
          <Link href={`/${lang}/register`} className="btn btn-primary"><Gift size={18} aria-hidden="true" />{p.cta.registerLong}</Link>
          <a href="/palcars-2027.ics" download className="btn btn-ghost"><CalendarPlus size={18} aria-hidden="true" />{p.cta.calendar}</a>
        </PageHero>
        <section className="section container">
          <Programme t={t} />
          <p className="reg-small programme-note">{p.programme.calendarNote}</p>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
