import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminView } from "@/components/pub/AdminView";
import { hasLocale } from "@/lib/i18n";
import { getPub } from "@/lib/pub";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: getPub(lang).staff.adminTitle, robots: { index: false, follow: false } };
}

/** Staff only (STAFF_PIN). Not linked from the site. */
export default async function Page({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const p = getPub(lang);
  return (
    <main id="main" className="section container staff">
      <h1>{p.staff.adminTitle}</h1>
      <AdminView p={p} />
    </main>
  );
}
