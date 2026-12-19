// Brands at the expo. Add each one here once Done Media confirms it and has permission to publish the logo.
// logo: a file in /public/brands (SVG preferred), shown on a white tile.
export type Brand = { name: string; logo: string; url?: string; note?: { ar: string; en: string } };

export const BRANDS: { dealers: Brand[]; banks: Brand[]; partners: (Brand & { role: 0 | 1 | 2 })[] } = {
  dealers: [],
  banks: [],
  partners: [],
};
