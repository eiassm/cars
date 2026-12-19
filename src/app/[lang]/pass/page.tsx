import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PassView } from "@/components/pub/PassView";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";

export async function generateMetadata({ params }: PageProps<"/[lang]/pass">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: getPub(lang).pass.title, robots: { index: false, follow: false } };
}

export default async function PassPage({ params }: PageProps<"/[lang]/pass">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = getPub(lang);
  return (
    <>
      <SiteHeader lang={lang} t={t} p={p} page="other" path="/pass" />
      <main id="main" className="section container">
        <Suspense fallback={<p className="pass-msg">{p.pass.loading}</p>}>
          <PassView lang={lang} t={t} p={p} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} p={p} />
    </>
  );
}
