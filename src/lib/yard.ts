// The real yard: Sports Village parking yard, Ramallah. Everything here comes from floor plan v17
// (approved 12 Dec 2026), drawn on the 1:250 site plan.
//
// Frame: metres, x runs west → east, z runs north → south, origin at the yard's north-west corner.
// In three.js this maps straight across (x = x, z = z, y up). A rotation `rot` (degrees) turns an item
// about y; at rot = 0 an item's front (its open side) faces +z, i.e. south.

import type { Bilingual, Zone } from "./expo";

export type BoothKind = NonNullable<Zone["kind"]>;

/** Yard outline, clockwise from the north-west corner. Edge GATE_EDGE is the 10 m opening in the east wall. */
export const YARD: [number, number][] = [
  [0, 0], [58.2, 0], [58.2, 16.5], [51.7, 32.5], [51.2, 34.5], [53.2, 38.7], [52.2, 48.6], [48.4, 50.6],
  [45.6, 51.0], [45.6, 56.8], [33.4, 56.8], [33.4, 63.9], [18.2, 63.9], [18.2, 56.4], [9.2, 56.4],
  [9.2, 50.9], [5.4, 49], [4.6, 46.2], [0.8, 4.2],
];
/** YARD[5] → YARD[6] is the entrance opening (no wall). */
export const GATE_EDGE = 5;
export const GATE: [[number, number], [number, number]] = [[53.2, 38.7], [52.2, 48.6]];
/** South driveway (behind the stage) is closed by a cypress hedge along this line. */
export const CYPRESS: [[number, number], [number, number]] = [[18.2, 63.9], [33.4, 63.9]];

/** Planted strips and corners inside the yard. */
export const GREEN: [number, number][][] = [
  [[0, 0], [37.2, 0], [37.2, 3.3], [0, 3.3]],
  [[51.2, 34.5], [53.2, 38.7], [54.6, 37.8], [53.2, 34.4]],
  [[4.6, 46.2], [5.4, 49], [9.2, 50.9], [9.2, 56.4], [6.4, 55.2], [3.4, 50.5]],
  [[45.6, 51.0], [48.4, 50.6], [52.2, 48.6], [51.4, 52], [48.2, 55.6], [45.6, 56.8]],
];

/** U-shaped road around the yard: centreline (4 m half-width, pavement to 6.5 m). */
export const ROAD: [number, number][] = [
  [-11, -70], [-10.5, -30], [-10, -8], [-9.4, 10], [-8.2, 30], [-5.8, 45], [-0.5, 57.5], [8, 69.5], [20, 77],
  [33, 77.5], [44, 72], [56.7, 54.7], [61.0, 41.4], [65.4, 28.0], [71.4, 13.2], [77.8, -2.5], [84, -70],
];
export const ROAD_HALF = 4;
export const PAVEMENT_HALF = 6.5;

export const SLOT = 3; // one car slot
export const STAND_HEIGHT = 3.5;

export type BoothDef = { id: string; code: string; kind: BoothKind; x: number; z: number; w: 12 | 9; d: 5; rot: number; where: Bilingual; why: Bilingual };

const S = 0, N = 180; // front faces south / north

/** The 18 dealer booths, west → east within each row. Centres in metres. */
export const BOOTHS: BoothDef[] = [
  // north row: four 12 × 5 m booths facing the north aisle
  b("p03", "standard", 7, 6.1, 12, S, ["الصف الشمالي", "North row"], ["على الممر الشمالي الذي يمر به كل زائر بعد أكشاك البنوك.", "On the north aisle, which every visitor walks after the bank kiosks."]),
  b("p02", "standard", 19, 6.1, 12, S, ["الصف الشمالي", "North row"], ["في منتصف الممر الشمالي، مقابل الجزيرة العليا.", "Mid-way along the north aisle, facing the upper island."]),
  b("p01", "standard", 31, 6.1, 12, S, ["الصف الشمالي", "North row"], ["في منتصف الممر الشمالي، مقابل الجزيرة العليا.", "Mid-way along the north aisle, facing the upper island."]),
  b("pr01", "premium", 43, 6.1, 12, S, ["الصف الشمالي، الطرف الشرقي", "North row, east end"], ["الطرف الشرقي للصف، عند التقاء الممر الشمالي بالممر الشرقي، ومقابل جناح الإعلام.", "East end of the row, where the north aisle meets the east aisle, opposite the media booth."]),
  // upper island: three 12 × 5 m booths per side
  b("p05", "standard", 15.5, 15.7, 12, N, ["الجزيرة العليا، الواجهة الشمالية", "Upper island, north side"], ["يواجه الممر الشمالي، أول جناح بعد أكشاك البنوك.", "Faces the north aisle, the first booth after the bank kiosks."]),
  b("p04", "standard", 27.5, 15.7, 12, N, ["الجزيرة العليا، الواجهة الشمالية", "Upper island, north side"], ["يواجه الممر الشمالي في وسط المعرض.", "Faces the north aisle at the centre of the expo."]),
  b("pr02", "premium", 39.5, 15.7, 12, N, ["الجزيرة العليا، الطرف الشرقي", "Upper island, east end"], ["زاوية مفتوحة على الممرين الشمالي والشرقي، يراها الزائر من المدخل.", "A corner open to the north and east aisles, seen from the entrance."]),
  b("p07", "standard", 15.5, 20.7, 12, S, ["الجزيرة العليا، الواجهة الجنوبية", "Upper island, south side"], ["يواجه الممر الأوسط بين الجزيرتين.", "Faces the middle aisle between the two islands."]),
  b("p06", "standard", 27.5, 20.7, 12, S, ["الجزيرة العليا، الواجهة الجنوبية", "Upper island, south side"], ["يواجه الممر الأوسط في قلب المعرض.", "Faces the middle aisle at the heart of the expo."]),
  b("pr03", "premium", 39.5, 20.7, 12, S, ["الجزيرة العليا، الطرف الشرقي", "Upper island, east end"], ["زاوية على الممر الشرقي، في خط النظر من المدخل ومن جناح الراعي.", "A corner on the east aisle, in the line of sight from the entrance and the sponsor booth."]),
  // lower island: 9 + 12 + 12 m per side
  b("p09", "small", 15, 30.7, 9, N, ["الجزيرة السفلى، الطرف الغربي", "Lower island, west end"], ["جناح 9 × 5 م على الممر الأوسط، بجانب أكشاك البنوك.", "A 9 × 5 m booth on the middle aisle, next to the bank kiosks."]),
  b("p08", "standard", 25.5, 30.7, 12, N, ["الجزيرة السفلى، الواجهة الشمالية", "Lower island, north side"], ["يواجه الممر الأوسط في قلب المعرض.", "Faces the middle aisle at the heart of the expo."]),
  b("pr04", "premium", 37.5, 30.7, 12, N, ["الجزيرة السفلى، الطرف الشرقي", "Lower island, east end"], ["زاوية على الممر الشرقي، أقرب جزيرة إلى المدخل.", "A corner on the east aisle, the island closest to the entrance."]),
  b("p11", "small", 15, 35.7, 9, S, ["الجزيرة السفلى، الطرف الغربي", "Lower island, west end"], ["جناح 9 × 5 م على الممر الجنوبي، بين المسرح والبنوك.", "A 9 × 5 m booth on the south aisle, between the stage and the banks."]),
  b("p10", "standard", 25.5, 35.7, 12, S, ["الجزيرة السفلى، الواجهة الجنوبية", "Lower island, south side"], ["يواجه الممر الجنوبي العريض أمام جمهور المسرح.", "Faces the wide south aisle in front of the stage audience."]),
  b("pr05", "premium", 37.5, 35.7, 12, S, ["الجزيرة السفلى، الطرف الشرقي", "Lower island, east end"], ["أول جناح يراه الزائر عند الدخول، على الممر الجنوبي المؤدي إلى المسرح.", "The first booth visitors see as they come in, on the south aisle to the stage."]),
  // south bays beside the stage
  b("p12", "small", 13.7, 53.65, 9, N, ["الخليج الجنوبي الغربي", "South-west bay"], ["بجانب جمهور المسرح، على مسار الزائر نحو أكشاك البنوك.", "Beside the stage audience, on the visitor route towards the bank kiosks."]),
  b("pr06", "premium", 39.5, 54.0, 12, N, ["الخليج الجنوبي الشرقي", "South-east bay"], ["بجانب المسرح ومقابل المدخل: يمر به كل زائر ويظهر في كل عرض.", "Beside the stage and across from the entrance: every visitor passes it, and it shows in every stage event."]),
];

function b(id: string, kind: BoothKind, x: number, z: number, w: 12 | 9, rot: number, where: [string, string], why: [string, string]): BoothDef {
  return { id, code: id.toUpperCase(), kind, x, z, w, d: 5, rot, where: { ar: where[0], en: where[1] }, why: { ar: why[0], en: why[1] } };
}

/** West wall line the bank kiosks follow: x at a given z. */
export const westX = (z: number) => 0.8 + (3.8 * (z - 4.2)) / 42;
/** Angle of the west wall from north–south, degrees (kiosks lean with it). */
export const WEST_LEAN = (Math.atan2(3.8, 42) * 180) / Math.PI;

/** Nine bank kiosks along the west wall, facing east. B1–B8 are 4 × 4 m; B9 is 4 × 3 m to stay in line at the curve. */
export const KIOSKS = Array.from({ length: 9 }, (_, i) => {
  const along = i < 8 ? 4 : 3;
  const z = i < 8 ? 14.6 + 4 * i : 46.1;
  return { id: `b${i + 1}`, code: `B${i + 1}`, x: westX(z) + 2.3, z, along, deep: 4, rot: 90 + WEST_LEAN };
});

/** Media booth (12 × 5) on the east wall, facing west; joined at the corner to the sponsor booth. */
export const MEDIA = { id: "media", x: 55.45, z: 10.5, w: 12, d: 5, rot: -90 }; // 0.25 m clear of the yard wall
/** Sponsor booth (12 × 5) on the sloped east wall, facing into the yard. */
export const SPONSOR = (() => {
  const L = Math.hypot(6.5, 16);
  const u = [-6.5 / L, 16 / L];
  const n = [-0.926, -0.376];
  const x = 58.2 + u[0] * 8.03 + n[0] * 2.75; // 0.25 m clear of the yard wall
  const z = 16.5 + u[1] * 8.03 + n[1] * 2.75;
  return { id: "sponsor", x, z, w: 12, d: 5, rot: (Math.atan2(n[0], n[1]) * 180) / Math.PI };
})();

/** Stage in the south driveway, facing north, LED wall at the back. */
export const STAGE = { id: "stage", x: 25.8, z: 61.4, w: 12, d: 5, rot: 180 };
/** Audience in front of the stage: 7 rows, centre aisle. [x, z, row] with row 0 nearest the stage. */
export const SEATS: [number, number, number][] = (() => {
  const cx = 25.8, cz = 54.6, w = 13.6, d = 6.6;
  const out: [number, number, number][] = [];
  for (let r = 0; r < 7; r++) {
    const z = cz + d / 2 - 0.45 - r * 0.95;
    for (let x = cx - w / 2 + 0.3; x < cx + w / 2 - 0.2; x += 0.58) if (Math.abs(x - cx) >= 0.8) out.push([x, z, r]);
  }
  return out;
})();
export const SEATS_AREA = { x: 25.8, z: 54.6, w: 13.6, d: 6.6 };

/** One-way visitor loop: in through the gate, past the stage, west to the banks, north aisle, east aisle, out. */
export const ROUTE: [number, number][] = [
  [50.5, 44.6], [44, 44.2], [11.5, 44.2], [9.5, 40.5], [9.5, 27.5], [8.4, 22.5], [8.4, 10.6], [46, 10.6], [48, 13], [48, 24], [45.8, 27.5], [45.8, 38], [50.5, 42.2],
];
export const SPURS: [number, number][][] = [
  [[9, 25.7], [45.8, 25.7]],
  [[25.8, 44.2], [25.8, 50.4]],
];

// Brand: Lime marks premium, Teal every other dealer booth.
export const KIND_COLOR: Record<BoothKind, string> = { premium: "#B6F23A", standard: "#22E0C8", small: "#22E0C8" };
export const BANK_COLOR = "#5AA8FF";
export const MEDIA_COLOR = "#22E0C8";
export const SPONSOR_COLOR = "#FF6F61";

export const KIND_LABEL: Record<BoothKind, Bilingual> = {
  premium: { ar: "مميّز · 12 × 5 م", en: "Premium · 12 × 5 m" },
  standard: { ar: "جناح · 12 × 5 م", en: "Booth · 12 × 5 m" },
  small: { ar: "جناح · 9 × 5 م", en: "Booth · 9 × 5 m" },
};

const KIND_NOTE: Record<BoothKind, Bilingual> = {
  premium: {
    ar: "جناح 12 × 5 م (60 م²)، 4 مواقف × 3 م: سيارتان، مكتب استقبال، ركن جلوس وشاحنان. في طرف الصف، مفتوح على ممرين.",
    en: "12 × 5 m (60 m²), 4 car slots × 3 m: two cars, a reception counter, a lounge and two chargers. At the end of a row, open to two aisles.",
  },
  standard: {
    ar: "جناح 12 × 5 م (60 م²)، 4 مواقف × 3 م: سيارتان، مكتب استقبال، ركن جلوس وشاحنان.",
    en: "12 × 5 m (60 m²), 4 car slots × 3 m: two cars, a reception counter, a lounge and two chargers.",
  },
  small: {
    ar: "جناح 9 × 5 م (45 م²)، 3 مواقف × 3 م: سيارة واحدة، مكتب استقبال، ركن جلوس وشاحنان.",
    en: "9 × 5 m (45 m²), 3 car slots × 3 m: one car, a reception counter, a lounge and two chargers.",
  },
};

export const CHARGERS = BOOTHS.length * 2;
export const BOOTH_AREA = BOOTHS.reduce((a, x) => a + x.w * x.d, 0);
export const YARD_AREA = (() => {
  let a = 0;
  for (let i = 0; i < YARD.length; i++) {
    const [x1, z1] = YARD[i], [x2, z2] = YARD[(i + 1) % YARD.length];
    a += x1 * z2 - x2 * z1;
  }
  return Math.round(Math.abs(a) / 2 / 50) * 50;
})();

/** Zones as the 3D page lists them. */
export const YARD_ZONES: Zone[] = [
  ...BOOTHS.map((x): Zone => ({
    id: x.id, group: "booth", tag: x.code, x: 0, y: 0, w: x.w, d: x.d, kind: x.kind, swatch: KIND_COLOR[x.kind],
    name: { ar: `جناح ${x.code}`, en: `Booth ${x.code}` },
    sub: { ar: `${KIND_LABEL[x.kind].ar} · ${x.where.ar}`, en: `${KIND_LABEL[x.kind].en} · ${x.where.en}` },
    note: { ar: `${x.why.ar} ${KIND_NOTE[x.kind].ar}`, en: `${x.why.en} ${KIND_NOTE[x.kind].en}` },
  })),
  ...KIOSKS.map((k): Zone => ({
    id: k.id, group: "bank", tag: k.code, x: 0, y: 0, w: k.deep, d: k.along, swatch: BANK_COLOR,
    name: { ar: `كشك بنكي ${k.code}`, en: `Bank kiosk ${k.code}` },
    sub: { ar: "تمويل السيارات الكهربائية · الجدار الغربي", en: "EV finance · West wall" },
    note: {
      ar: `كشك ${k.deep} × ${k.along} م على الجدار الغربي، يمر به كل زائر بعد المسرح: مكتب، مقعدان وشاشة لعروض التمويل.`,
      en: `A ${k.deep} × ${k.along} m kiosk on the west wall that every visitor passes after the stage: a desk, two seats and a screen for finance offers.`,
    },
  })),
  {
    id: "media", group: "svc", tag: "MEDIA", x: 0, y: 0, w: 12, d: 5, swatch: MEDIA_COLOR,
    name: { ar: "جناح الإعلام", en: "Media booth" }, sub: { ar: "12 × 5 م · الجدار الشرقي", en: "12 × 5 m · East wall" },
    note: { ar: "استوديو للمقابلات والبث المباشر في الزاوية الشمالية الشرقية، متصل بجناح الراعي.", en: "A studio for interviews and live streams in the north-east corner, joined to the sponsor booth." },
  },
  {
    id: "sponsor", group: "svc", tag: "SPONSOR", x: 0, y: 0, w: 12, d: 5, swatch: SPONSOR_COLOR,
    name: { ar: "جناح الراعي", en: "Sponsor booth" }, sub: { ar: "12 × 5 م · الجدار الشرقي المائل", en: "12 × 5 m · Sloped east wall" },
    note: { ar: "جناح الراعي الرئيسي على الجدار المائل، في وجه الممر الشرقي.", en: "The main sponsor's booth on the sloped east wall, facing down the east aisle." },
  },
  {
    id: "stage", group: "prog", tag: "STAGE", x: 0, y: 0, w: 12, d: 5, swatch: "#7C8CFF",
    name: { ar: "المسرح الرئيسي", en: "Main stage" }, sub: { ar: `12 × 5 م · ${SEATS.length} مقعداً`, en: `12 × 5 m · ${SEATS.length} seats` },
    note: { ar: "في الممر الجنوبي، بواجهته نحو الشمال وشاشة LED في الخلف: إطلاقات السيارات والعروض اليومية.", en: "In the south driveway, facing north with an LED wall behind: car launches and daily shows." },
  },
  {
    id: "gate", group: "prog", tag: "IN", x: 0, y: 0, w: 10, d: 2, swatch: "#B6F23A",
    name: { ar: "المدخل والمخرج", en: "Entrance & exit" }, sub: { ar: "فتحة 10 م في الجدار الشرقي", en: "10 m opening in the east wall" },
    note: { ar: "الدخول من الشارع الشرقي، والتذاكر داخل البوابة. من هنا يبدأ مسار الزائر باتجاه واحد.", en: "In from the east road, tickets just inside. The one-way visitor route starts here." },
  },
];

// ---------------------------------------------------------------- Spotlight stage (proposal, not yet approved)
/** Car-on-stage variant: 12 x 7 m deck at 0.3 m with a flush 5.4 m turntable; seats 2 m north, 3 m centre aisle. */
export const SPOT = {
  stage: { x: 25.8, z: 60.4, w: 12, d: 7, h: 0.3 },
  turntable: { x: 25.8, z: 59.7, r: 2.7 },
  ramp: { x: 25.8, w: 3, len: 3 },
  qrUrl: "https://cars-beta-ten.vercel.app/en/booths",
};
export const SEATS_SPOT: [number, number, number][] = (() => {
  const cx = 25.8, cz = 52.6, w = 13.6, d = 6.6;
  const out: [number, number, number][] = [];
  for (let r = 0; r < 7; r++) {
    const z = cz + d / 2 - 0.45 - r * 0.95;
    for (let x = cx - w / 2 + 0.3; x < cx + w / 2 - 0.2; x += 0.58) if (Math.abs(x - cx) >= 1.5) out.push([x, z, r]);
  }
  return out;
})();
/** QR code for SPOT.qrUrl (29 x 29 modules). */
export const SPOT_QR = [
  "11111110111010001001101111111",
  "10000010110101101010101000001",
  "10111010000101010000101011101",
  "10111010111111100101001011101",
  "10111010000111110101101011101",
  "10000010001000101011001000001",
  "11111110101010101010101111111",
  "00000000101110011111000000000",
  "10110111000000111110001001011",
  "01010101111001001001111010001",
  "10111111110011001000011010110",
  "10111001011101100001111000001",
  "11000011011111110100000101100",
  "01101001001010011101001000111",
  "10001010111011100101001010111",
  "01100101101000001000111010010",
  "00000011111101010010010011010",
  "00101001010110011000100101110",
  "10010011101110010000100110100",
  "00111000100100100110010100100",
  "01000011010000100110111111100",
  "00000000110010101110100011111",
  "11111110100101100111101011010",
  "10000010111111101001100011000",
  "10111010001000011110111110111",
  "10111010110100111001110111001",
  "10111010110010000111010100101",
  "10000010010101010010100101010",
  "11111110110101000011100100010",
];
