import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { EvPlanner } from "@/components/ev/EvPlanner";
import { getDictionary, hasLocale } from "@/lib/i18n";
import "@/components/ev/ev.css";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-grotesk", display: "swap" });

export const viewport: Viewport = { themeColor: "#050a10" };

export async function generateMetadata({ params }: PageProps<"/[lang]/dealer-kit/3d">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const e = getDictionary(lang).ev;
  return { title: `${e.title} · Dealer kit`, description: e.place, robots: { index: false, follow: false } };
}

/** Full 3D plan with booth sizes, for the dealer kit. */
export default async function EvPage({ params }: PageProps<"/[lang]/dealer-kit/3d">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <main className={grotesk.variable}>
      <EvPlanner lang={lang} t={getDictionary(lang)} mode="dealer" />
    </main>
  );
}
