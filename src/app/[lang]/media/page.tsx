import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download, Mail, Phone } from "lucide-react";
import { AccreditForm } from "@/components/pub/AccreditForm";
import { PageHero, SectionHead } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub, ORGANISER } from "@/lib/pub";
import { registrationOpen } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/[lang]/media">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getPub(lang);
  return { title: p.media.title, description: p.media.hero.body };
}

export default async function Media({ params }: PageProps<"/[lang]/media">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  const m = p.media;
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="media" path="/media" />
      <main id="main">
        <PageHero kicker={m.hero.kicker} title={m.hero.title} body={m.hero.body}>
          <a href={m.downloads.items[0].href} download className="btn btn-primary"><Download size={18} aria-hidden="true" />{m.downloads.items[0].title}</a>
          <a href="#accreditation" className="btn btn-ghost">{m.accredit.title}</a>
        </PageHero>

        <section className="section container split">
          <div>
            <SectionHead kicker={m.facts.kicker} title={t.brand} />
            <dl className="facts">
              {m.facts.items.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
            </dl>
          </div>
          <div>
            <SectionHead kicker={m.downloads.kicker} title={m.downloads.title} />
            <ul className="downloads">
              {m.downloads.items.map((d) => (
                <li key={d.href}>
                  <a href={d.href} download>
                    <span className="downloads__icon"><Download size={18} aria-hidden="true" /></span>
                    <span><strong>{d.title}</strong><small>{d.body}</small></span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="panel media-contact">
              <span className="kicker">{m.contact.kicker}</span>
              <p>{m.contact.body}</p>
              <a href={`mailto:${ORGANISER.email}`}><Mail size={15} aria-hidden="true" /> <span dir="ltr">{ORGANISER.email}</span></a>
              <a href={`tel:${ORGANISER.phone}`}><Phone size={15} aria-hidden="true" /> <span dir="ltr">{ORGANISER.phoneLabel}</span></a>
            </div>
          </div>
        </section>

        <section className="section section--band" id="accreditation">
          <div className="container split">
            <SectionHead kicker={m.accredit.kicker} title={m.accredit.title} body={m.accredit.body} />
            <div className="panel"><AccreditForm lang={lang} p={p} open={registrationOpen()} /></div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
