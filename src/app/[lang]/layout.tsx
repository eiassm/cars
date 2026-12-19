import type { Metadata, Viewport } from "next";
import { Cairo, Montserrat } from "next/font/google";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { Attribution } from "@/components/pub/Attribution";
import { getDictionary, hasLocale, LOCALES } from "@/lib/i18n";
import "../globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-cairo", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-montserrat", display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    title: { default: t.brand, template: `%s · ${t.brand}` },
    description: t.hero.sub,
    metadataBase: new URL("https://www.palcars.ps"),
    alternates: { languages: { ar: "/ar", en: "/en" } },
    openGraph: {
      type: "website",
      siteName: t.brand,
      title: t.brand,
      description: t.hero.sub,
      locale: lang === "ar" ? "ar_PS" : "en_US",
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: t.brand }],
    },
    twitter: { card: "summary_large_image", title: t.brand, description: t.hero.sub, images: ["/og.jpg"] },
  };
}

export const viewport: Viewport = { themeColor: "#03121a", colorScheme: "dark" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <html lang={lang} dir={t.dir} className={`${cairo.variable} ${montserrat.variable}`}>
      <body>
        {children}
        <Attribution />
        <Analytics />
      </body>
    </html>
  );
}
