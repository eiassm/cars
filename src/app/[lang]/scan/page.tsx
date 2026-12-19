import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Scanner } from "@/components/pub/Scanner";
import { hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";

export async function generateMetadata({ params }: PageProps<"/[lang]/scan">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: getPub(lang).staff.scanTitle, robots: { index: false, follow: false } };
}

/** Staff only (STAFF_PIN). Not linked from the site. */
export default async function Page({ params }: PageProps<"/[lang]/scan">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const p = getPub(lang);
  return (
    <main id="main" className="section container staff">
      <h1>{p.staff.scanTitle}</h1>
      <Scanner p={p} />
    </main>
  );
}
