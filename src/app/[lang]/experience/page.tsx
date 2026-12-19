import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BatteryCharging, Gift, PlugZap, Rotate3d, Route, Zap } from "lucide-react";
import { Quiz } from "@/components/pub/Quiz";
import { PageHero, SectionHead } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { EXPERIENCE_IMAGES, getPub } from "@/lib/pub";

const CHARGE_ICONS = [PlugZap, Zap, BatteryCharging, Route];

export async function generateMetadata({ params }: PageProps<"/[lang]/experience">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getPub(lang);
  return { title: p.experience.title, description: p.experience.hero.body };
}

export default async function Experience({ params }: PageProps<"/[lang]/experience">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  const x = p.experience;
  const base = `/${lang}`;
  const Forward = lang === "ar" ? ArrowLeft : ArrowRight;
  const linkFor = (id: string) => (id === "walk" ? `${base}/ev` : id === "stage" ? `${base}/programme` : id === "brands" ? `${base}/brands` : null);

  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="experience" path="/experience" />
      <main id="main">
        <PageHero kicker={x.hero.kicker} title={x.hero.title} body={x.hero.body}>
          <Link href={`${base}/register`} className="btn btn-primary"><Gift size={18} aria-hidden="true" />{p.cta.registerLong}</Link>
          <Link href={`${base}/ev`} className="btn btn-ghost"><Rotate3d size={18} aria-hidden="true" />{p.cta.plan3d}</Link>
        </PageHero>

        <section className="section container">
          <div className="xp-list">
            {x.items.map((it, i) => {
              const href = linkFor(it.id);
              return (
                <article key={it.id} id={it.id} className={`xp${i % 2 ? " xp--flip" : ""}`}>
                  <div className="xp__img"><Image src={EXPERIENCE_IMAGES[it.id]} alt="" fill sizes="(max-width: 900px) 100vw, 560px" /></div>
                  <div className="xp__body">
                    <span className="kicker" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
                    <h2>{it.title}</h2>
                    <p>{it.body}</p>
                    {href && <Link href={href} className="card__more">{p.cta.more}<Forward size={15} aria-hidden="true" /></Link>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section section--band" id="quiz">
          <div className="container quiz-wrap"><Quiz lang={lang} p={p} /></div>
        </section>

        <section className="section container" id="charging-guide">
          <SectionHead kicker={x.charging.kicker} title={x.charging.title} body={x.charging.body} />
          <div className="benefits benefits--4">
            {x.charging.items.map((it, i) => {
              const Icon = CHARGE_ICONS[i];
              return (
                <div key={it.title} className="benefit">
                  <span className="benefit__icon"><Icon size={20} aria-hidden="true" /></span>
                  <h3>{it.title}</h3>
                  <p>{it.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="section section--band" id="finance-banks">
          <div className="container split">
            <SectionHead kicker={x.finance.kicker} title={x.finance.title} body={x.finance.body} />
            <div className="panel cta-panel">
              <h3>{p.home.draw.title}</h3>
              <p className="lead">{p.home.draw.body}</p>
              <Link href={`${base}/register`} className="btn btn-primary">{p.cta.registerLong}<Forward size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
