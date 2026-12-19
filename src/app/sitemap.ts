import type { MetadataRoute } from "next";

const PAGES = ["", "/experience", "/brands", "/programme", "/visit", "/media", "/register", "/ev", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((p) => (["ar", "en"] as const).map((lang) => ({
    url: `https://www.palcars.ps/${lang}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : p === "/register" ? 0.9 : 0.6,
    alternates: { languages: { ar: `https://www.palcars.ps/ar${p}`, en: `https://www.palcars.ps/en${p}` } },
  })));
}
