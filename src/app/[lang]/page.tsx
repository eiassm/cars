import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarPlus, Gift, Rotate3d } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import { BrandWall } from "@/components/pub/BrandWall";
import { DrawRules } from "@/components/pub/DrawRules";
import { RegisteredCount } from "@/components/pub/RegisteredCount";
import { RegisterForm } from "@/components/pub/RegisterForm";
import { Rings } from "@/components/site/ExpoMark";
import { PracticalGrid } from "@/components/site/Practical";
import { SectionHead } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { EXPERIENCE_IMAGES, getPub } from "@/lib/pub";
import { getSite } from "@/lib/site-i18n";
import { registrationOpen } from "@/lib/store";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  const s = getSite(lang);
  const h = p.home;
  const Forward = lang === "ar" ? ArrowLeft : ArrowRight;
  const base = `/${lang}`;
  const open = registrationOpen();

  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="home" />
      <main id="main">
        <section className="hero">
          <Rings className="hero__rings" />
          <div className="container hero__body">
            <span className="chip">{h.hero.kicker}</span>
            <h1>{h.hero.title}</h1>
            <p className="hero__line">{h.hero.line}</p>
            <p className="hero__text">{h.hero.body}</p>
            <div className="hero__ctas">
              <Link href={`${base}/register`} className="btn btn-primary"><Gift size={18} aria-hidden="true" />{p.cta.registerLong}</Link>
              <Link href={`${base}/ev`} className="btn btn-ghost"><Rotate3d size={18} aria-hidden="true" />{p.cta.plan3d}</Link>
            </div>
            <Countdown t={t.countdown} />
          </div>
        </section>

        <section className="container reg-count-wrap"><RegisteredCount lang={lang} p={p} /></section>

        <section className="section container" id="experience">
          <SectionHead kicker={h.experience.kicker} title={h.experience.title} body={h.experience.body} />
          <div className="cards">
            {p.experience.items.slice(0, 4).map((c) => (
              <Link key={c.id} href={`${base}/experience#${c.id}`} className="card">
                <span className="card__media"><Image src={EXPERIENCE_IMAGES[c.id]} alt="" fill sizes="(max-width: 700px) 100vw, 300px" /></span>
                <span className="card__body">
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                  <span className="card__more">{p.cta.more}<Forward size={15} aria-hidden="true" /></span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section section--band" id="draw">
          <div className="container split">
            <div>
              <SectionHead kicker={h.draw.kicker} title={h.draw.title} body={h.draw.body} />
              <p className="draw-when"><Gift size={18} aria-hidden="true" />{h.draw.when}</p>
              <p className="lead">{h.draw.prizes}</p>
              <RegisteredCount lang={lang} p={p} variant="milestones" />
            </div>
            <div className="panel">
              <DrawRules lang={lang} />
              <div className="hero__ctas">
                <Link href={`${base}/register`} className="btn btn-primary">{p.cta.registerLong}<Forward size={16} aria-hidden="true" /></Link>
                <Link href={`${base}/terms`} className="btn btn-ghost">{h.draw.terms}</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="section container" id="brands">
          <SectionHead kicker={h.brands.kicker} title={h.brands.title} body={h.brands.body} />
          <BrandWall lang={lang} p={p} compact />
          <div className="center-cta"><Link href={`${base}/brands`} className="btn btn-ghost">{p.cta.allBrands}<Forward size={16} aria-hidden="true" /></Link></div>
        </section>

        <section className="section section--band" id="walk">
          <div className="container">
            <SectionHead kicker={h.walk.kicker} title={h.walk.title} body={h.walk.body} />
            <Link href={`${base}/ev`} className="render-pair" aria-label={p.cta.plan3d}>
              <span className="render-pair__img"><Image src="/images/v17-aerial-day.webp" alt="" fill sizes="(max-width: 700px) 100vw, 600px" /></span>
              <span className="render-pair__img"><Image src="/images/v17-aerial-night.webp" alt="" fill sizes="(max-width: 700px) 100vw, 600px" /></span>
              <span className="render-pair__label"><Rotate3d size={18} aria-hidden="true" />{p.cta.plan3d}<Forward size={16} aria-hidden="true" /></span>
            </Link>
          </div>
        </section>

        <section className="section container" id="programme">
          <SectionHead kicker={h.programme.kicker} title={h.programme.title} body={h.programme.body} />
          <div className="hero__ctas">
            <Link href={`${base}/programme`} className="btn btn-ghost">{p.cta.fullProgramme}<Forward size={16} aria-hidden="true" /></Link>
            <a href="/palcars-2027.ics" download className="btn btn-ghost"><CalendarPlus size={16} aria-hidden="true" />{p.cta.calendar}</a>
          </div>
        </section>

        <section className="section section--band" id="register">
          <div className="container split">
            <SectionHead kicker={h.register.kicker} title={h.register.title} body={h.register.body} />
            <div className="panel"><RegisterForm lang={lang} t={t} p={p} open={open} /></div>
          </div>
        </section>

        <section className="section container" id="visit">
          <SectionHead kicker={h.visit.kicker} title={h.visit.title} />
          <PracticalGrid s={s} />
          <div className="center-cta"><Link href={`${base}/visit`} className="btn btn-ghost">{p.cta.visit}<Forward size={16} aria-hidden="true" /></Link></div>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
