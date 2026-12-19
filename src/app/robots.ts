import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/ar/dealer-kit", "/en/dealer-kit", "/ar/scan", "/en/scan", "/ar/admin", "/en/admin", "/ar/pass", "/en/pass", "/api/", "/ar/booth-preview", "/en/booth-preview"] },
    sitemap: "https://www.palcars.ps/sitemap.xml",
  };
}
