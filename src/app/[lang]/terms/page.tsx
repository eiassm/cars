import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: getPub(lang).terms.title };
}

export default async function Page({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  const d = p.terms;
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="other" path="/terms" />
      <main id="main" className="section container legal">
        <h1>{d.title}</h1>
        <p className="reg-small">{d.updated}</p>
        {d.sections.map(([h, body]) => (
          <section key={h}>
            <h2>{h}</h2>
            <p>{body}</p>
          </section>
        ))}
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
