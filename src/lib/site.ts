// Facts for the public site, taken from the yard model (floor plan v17) so the site and the 3D plan never disagree.
import { EXPO_DAYS } from "./expo";
import { BOOTHS as YARD_BOOTHS, CHARGERS, KIOSKS, SEATS, STAND_HEIGHT, THREE_CAR, YARD_AREA, carsIn, type BoothKind } from "./yard";

type L = { ar: string; en: string };

/** The site calls booth kinds "tiers": premium corners, 12 m booths and 9 m booths. */
export type SiteTier = BoothKind;

export const STATS = {
  days: EXPO_DAYS,
  pavilions: YARD_BOOTHS.length,
  banks: KIOSKS.length,
  chargers: CHARGERS,
  seats: SEATS.length,
  area: YARD_AREA,
};

export type BoothInfo = { id: string; tag: string; tier: SiteTier; w: number; d: number; area: number; cars: number; where: L };

export const BOOTHS: BoothInfo[] = YARD_BOOTHS.map((b) => ({
  id: b.id, tag: b.code, tier: b.kind, w: b.w, d: b.d, area: b.w * b.d, cars: carsIn(b), where: b.where,
}));

export const TIER_ORDER: SiteTier[] = ["premium", "standard", "small"];

/** Site colours per tier: Lime for premium, Teal for 12 m booths, Mist for 9 m booths. */
export const TIER_COLOR: Record<SiteTier, string> = { premium: "#B6F23A", standard: "#22E0C8", small: "#9DC9CF" };

const one = (ar: string, en: string): L => ({ ar, en });

/** Built spec per tier, as modelled in the 3D plan. Every booth is 5 m deep with a 3.5 m frame. */
export const TIER_SPEC: Record<SiteTier, { size: string; area: number; wall: number; cars: string; chargers: L }> = {
  premium: { size: "12 × 5 m", area: 60, wall: STAND_HEIGHT, cars: "2–3", chargers: one("شاحن لكل سيارة (2–3)", "One charger per car (2–3)") },
  standard: { size: "12 × 5 m", area: 60, wall: STAND_HEIGHT, cars: "2", chargers: one("شاحنان", "2 chargers") },
  small: { size: "9 × 5 m", area: 45, wall: STAND_HEIGHT, cars: "1", chargers: one("شاحن واحد", "1 charger") },
};

/** Premium booths laid out for three cars, as tags (PR05, PR06). */
export const THREE_CAR_TAGS = YARD_BOOTHS.filter((b) => THREE_CAR.has(b.id)).map((b) => b.code);
