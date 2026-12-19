import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DrawRules } from "@/components/pub/DrawRules";
import { RegisteredCount } from "@/components/pub/RegisteredCount";
import { RegisterForm } from "@/components/pub/RegisterForm";
import { PageHero } from "@/components/site/Sections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";
import { registrationOpen } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/[lang]/register">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getPub(lang);
  return { title: p.home.draw.title, description: p.home.register.body };
}

export default async function Register({ params }: PageProps<"/[lang]/register">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="other" path="/register" />
      <main id="main">
        <PageHero kicker={p.home.draw.kicker} title={p.home.register.title} body={p.home.register.body} />
        <section className="section container split split--register">
          <div className="panel"><RegisterForm lang={lang} t={t} p={p} open={registrationOpen()} /></div>
          <aside className="register-aside">
            <h2>{p.home.draw.title}</h2>
            <p className="lead">{p.home.draw.body}</p>
            <DrawRules lang={lang} />
            <p className="draw-when">{p.home.draw.when}</p>
            <RegisteredCount lang={lang} p={p} />
          </aside>
        </section>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
