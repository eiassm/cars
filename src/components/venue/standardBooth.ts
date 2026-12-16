// One standard booth design for every dealer booth in the plan.
// Width follows the car slots (1 slot = 3 m): 12 m = 4 slots, 9 m = 3 slots. Depth is always 5 m.
// Slot 1 is reception (totem + counter), the middle slots are car bays, the last slot is the lounge.
// Kinds differ only by the accent colour from the floor plan: standard lime, 9 × 5 sky blue, premium gold.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type BoothKind = "standard" | "small" | "premium" | "media" | "sponsor";

// Brand palette (Palestine Cars Week identity): Night #03121A, Ocean #062A33, Forest #0B3B2A, Teal #22E0C8, Lime #B6F23A.
export const BRAND = { night: "#03121A", ocean: "#062A33", forest: "#0B3B2A", teal: "#22E0C8", lime: "#B6F23A" };

/** Accent per kind: Lime marks premium (the brand's hero colour), Teal every other dealer booth. */
export const BOOTH_ACCENT: Record<BoothKind, string> = {
  standard: BRAND.teal,
  small: BRAND.teal,
  premium: BRAND.lime,
  media: BRAND.teal,
  sponsor: "#ff6f61", // placeholder until the sponsor's own colours arrive
};

export const BOOTH = {
  slot: 3,
  depth: 5,
  height: 3.5, // top of the fascia
  floor: 0.12,
  wall: 3.0, // top of the back wall above the floor
};

export interface BoothSpec {
  code: string; // e.g. "P04", "PR02"
  width: 12 | 9;
  kind: BoothKind;
  brand?: { en: string; ar: string }; // exhibitor name once confirmed
  /** "portal": chamfered frame with LED outlines and a half roof over the back (Dec 2026 proposal). Default: half roof only. */
  style?: "halfroof" | "portal";
  /** portal: which end carries the solid side wall, seen from the aisle. Default "right". */
  wallSide?: "left" | "right";
  /** 12 m booths only: 3 car bays instead of 2 (the lounge slot becomes a bay). */
  cars?: 2 | 3;
}

const rbox = (w: number, h: number, d: number, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

const std = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

function textCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function fit(g: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, maxW: number) {
  let s = size;
  do {
    g.font = `${weight} ${s}px ${family}`;
    s -= 2;
  } while (g.measureText(text).width > maxW && s > 10);
}

function canvasTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// next/font renames the families, so read them from the CSS variables set in the layout
let LAT = "Montserrat, 'Helvetica Neue', Arial, sans-serif";
let AR = "Cairo, 'Noto Kufi Arabic', Tahoma, sans-serif";
function resolveFonts() {
  if (typeof document === "undefined") return;
  const cs = getComputedStyle(document.body);
  const lat = cs.getPropertyValue("--font-montserrat").trim();
  const ar = cs.getPropertyValue("--font-cairo").trim();
  if (lat) LAT = `${lat}, Arial, sans-serif`;
  if (ar) AR = `${ar}, Tahoma, sans-serif`;
}

/** Fascia band: booth code on the left in the accent colour, brand (or the event) in the middle. */
function fasciaTexture(spec: BoothSpec, accent: string, wpx: number) {
  const { c, g } = textCanvas(wpx, 128);
  g.fillStyle = BRAND.night;
  g.fillRect(0, 0, wpx, 128);
  g.fillStyle = accent;
  g.fillRect(0, 118, wpx, 10);
  // code chip
  const chipW = 230;
  g.fillRect(24, 20, chipW, 88);
  g.fillStyle = BRAND.night;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fit(g, spec.code, 800, 64, LAT, chipW - 24);
  g.fillText(spec.code, 24 + chipW / 2, 66);
  // name
  g.fillStyle = "#ffffff";
  const name = spec.brand ? `${spec.brand.en}   ·   ${spec.brand.ar}` : spec.kind === "media" ? "Media Centre   ·   المركز الإعلامي" : spec.kind === "sponsor" ? "Main Sponsor   ·   الراعي الرئيسي" : "Palestine Cars Week 2027   ·   أسبوع فلسطين للسيارات";
  fit(g, name, 700, 54, `${LAT}, ${AR}`, wpx - chipW - 140);
  g.fillText(name, (chipW + 24 + wpx) / 2, 66);
  if (spec.kind === "premium") {
    g.fillStyle = accent;
    g.font = `800 40px ${LAT}`;
    g.textAlign = "right";
    g.fillText("★", wpx - 28, 64);
  }
  return canvasTex(c);
}

/** Back-wall brand panel: placeholder for the dealer's own artwork. */
function brandPanelTexture(spec: BoothSpec, accent: string, aspect: number) {
  const W = Math.round(384 * aspect);
  const { c, g } = textCanvas(W, 384);
  const grd = g.createLinearGradient(0, 0, W, 384);
  grd.addColorStop(0, BRAND.ocean);
  grd.addColorStop(1, BRAND.night);
  g.fillStyle = grd;
  g.fillRect(0, 0, W, 384);
  g.strokeStyle = accent;
  g.globalAlpha = 0.35;
  g.lineWidth = 3;
  for (let i = -384; i < W; i += 46) {
    g.beginPath();
    g.moveTo(i, 384);
    g.lineTo(i + 384, 0);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = "rgba(3,18,26,.85)";
  g.fillRect(W / 2 - 362, 96, 724, 192);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#ffffff";
  const en = spec.brand?.en ?? (spec.kind === "media" ? "LIVE FROM THE EXPO" : spec.kind === "sponsor" ? "MAIN SPONSOR" : "YOUR BRAND HERE");
  const ar = spec.brand?.ar ?? (spec.kind === "media" ? "بث مباشر من المعرض" : spec.kind === "sponsor" ? "الراعي الرئيسي" : "علامتك التجارية هنا");
  fit(g, en, 800, 68, LAT, 660);
  g.fillText(en, W / 2, 158);
  g.fillStyle = accent;
  fit(g, ar, 700, 52, AR, 660);
  g.fillText(ar, W / 2, 232);
  return canvasTex(c);
}

/** Totem: code at the top, status below, both languages. */
function totemTexture(spec: BoothSpec, accent: string) {
  const { c, g } = textCanvas(256, 1024);
  g.fillStyle = BRAND.night;
  g.fillRect(0, 0, 256, 1024);
  g.fillStyle = accent;
  g.fillRect(0, 0, 256, 220);
  g.fillStyle = BRAND.night;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fit(g, spec.code, 800, 96, LAT, 220);
  g.fillText(spec.code, 128, 112);
  if (!spec.brand && (spec.kind === "standard" || spec.kind === "small" || spec.kind === "premium")) {
    g.fillStyle = accent;
    g.font = `800 34px ${LAT}`;
    g.fillText("EXHIBIT HERE", 128, 330);
    g.font = `700 40px ${AR}`;
    g.fillText("اعرض هنا", 128, 392);
  }
  g.fillStyle = "#ffffff";
  g.font = `700 30px ${LAT}`;
  g.fillText(`${spec.width} × 5 m`, 128, 520);
  g.font = `600 26px ${LAT}`;
  g.fillStyle = "#9aa4ad";
  if (spec.kind !== "media") {
    const cars = spec.width <= 9 ? 1 : spec.cars === 3 ? 3 : 2;
    g.fillText(cars === 1 ? "1 car" : `${cars} cars`, 128, 565);
    g.fillText(cars === 1 ? "1 charger" : `${cars} chargers`, 128, 605);
  }
  g.fillStyle = accent;
  g.fillRect(40, 960, 176, 8);
  return canvasTex(c);
}

/** Car bay floor marking. */
function bayTexture(n: number, accent: string) {
  const { c, g } = textCanvas(480, 900);
  g.strokeStyle = accent;
  g.lineWidth = 10;
  g.setLineDash([34, 22]);
  g.beginPath();
  g.roundRect(12, 12, 456, 876, 36);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = accent;
  g.globalAlpha = 0.9;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `800 84px ${LAT}`;
  g.fillText(`CAR ${n}`, 240, 430);
  g.font = `700 58px ${AR}`;
  g.fillText(`سيارة ${n}`, 240, 525);
  g.beginPath();
  g.moveTo(240, 850);
  g.lineTo(190, 780);
  g.lineTo(290, 780);
  g.closePath();
  g.fill();
  return canvasTex(c);
}

/** Glow material that can be brightened at night via `userData.night`. */
function glow(color: string, day: number, night: number) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0d10, emissive: color, emissiveIntensity: day, roughness: 0.4 });
  m.userData = { day, night };
  return m;
}

/**
 * Build a booth. Origin = booth centre at ground level; the open front faces +z, the back wall is at −z.
 * Returns a group; every mesh carries `userData.booth = spec.code` for picking.
 */
export function buildStandardBooth(spec: BoothSpec): THREE.Group {
  resolveFonts();
  const { width: w } = spec;
  const d = BOOTH.depth;
  const f = BOOTH.floor;
  const accent = BOOTH_ACCENT[spec.kind];
  const prem = spec.kind === "premium";
  const slots = w / BOOTH.slot;
  const slotX = (i: number) => -w / 2 + BOOTH.slot * (i + 0.5); // centre of slot i (0-based)

  const root = new THREE.Group();
  root.name = spec.code;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow = true) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.userData.booth = spec.code;
    root.add(mesh);
    return mesh;
  };

  const white = std(0xf4f5f6, { roughness: 0.45 });
  const graphite = std(BRAND.night, { roughness: 0.5 });
  const ocean = std(BRAND.ocean, { roughness: 0.55 });
  const metal = std(prem ? BRAND.lime : 0x1d3a42, { roughness: 0.35, metalness: prem ? 0.2 : 0.6 });
  const floorMat = std(0xc4c9ce, { roughness: 0.3, metalness: 0.05 });
  const edge = glow(accent, 0.8, 2.6);

  const portal = spec.style === "portal";
  const wallT = 0.2;
  const sideT = 0.45; // portal: solid side wall on the right (+x)
  let signMat: THREE.MeshStandardMaterial | null = null; // half roof: the fascia material, reused on the roof's front band
  if (portal) {
    // ---- portal booth: the framed entry sits at mid-depth; behind it the back wall, right wall and half roof;
    // in front of it an open floor apron (2.5 m) on the aisle, edged with LED
    const H = BOOTH.height + 0.1; // top of the roof
    const canT = 0.5; // roof thickness
    const ch = 0.32; // chamfer on the roof's top corners
    const clear = H - canT - f; // clear height under the roof
    add(rbox(w, f, d, 0.03), graphite, 0, f / 2, 0);
    add(new THREE.BoxGeometry(w - 0.08, 0.01, d - 0.08), floorMat, 0, f + 0.005, 0, false);
    add(rbox(w, clear, wallT, 0.03), ocean, 0, f + clear / 2, -d / 2 + wallT / 2);
    const sx = spec.wallSide === "left" ? -1 : 1; // +1: wall at local +x
    const frameD = d / 2; // the frame covers the back half; z = 0 is the framed entry
    add(rbox(sideT, clear, frameD, 0.03), ocean, sx * (w / 2 - sideT / 2), f + clear / 2, -d / 2 + frameD / 2);
    // frame, not a full roof: a chamfered front beam, slim beams along both sides, and the half roof over the back 2.5 m
    const beamD = 0.6;
    const prof = new THREE.Shape([
      new THREE.Vector2(-w / 2, H - canT), new THREE.Vector2(w / 2, H - canT), new THREE.Vector2(w / 2, H - ch),
      new THREE.Vector2(w / 2 - ch, H), new THREE.Vector2(-w / 2 + ch, H), new THREE.Vector2(-w / 2, H - ch),
    ]);
    const beamGeo = new THREE.ExtrudeGeometry(prof, { depth: beamD, bevelEnabled: false });
    beamGeo.translate(0, 0, -beamD);
    add(beamGeo, graphite, 0, 0, 0);
    const topMat = std(prem ? BRAND.lime : BRAND.ocean, { roughness: 0.55 });
    add(new THREE.BoxGeometry(w - 2 * ch, 0.03, beamD), topMat, 0, H + 0.015, -beamD / 2, false);
    const sideLen = frameD - beamD;
    const sideZ = -d / 2 + sideLen / 2;
    add(new THREE.BoxGeometry(sideT, canT - ch, sideLen), graphite, sx * (w / 2 - sideT / 2), H - canT + (canT - ch) / 2, sideZ);
    add(new THREE.BoxGeometry(0.2, 0.3, sideLen), graphite, -sx * (w / 2 - 0.1), H - canT + 0.15, sideZ);
    const roofT = 0.2;
    add(new THREE.BoxGeometry(w - sideT - 0.2, roofT, sideLen), graphite, -sx * (sideT / 2 - 0.1), H - canT + roofT / 2 + 0.1, sideZ);
    add(new THREE.BoxGeometry(w - sideT - 0.2, 0.03, sideLen), topMat, -sx * (sideT / 2 - 0.1), H - canT + roofT + 0.115, sideZ, false);
    // sign on the roof's front face
    const signH = canT - 0.12;
    const fTex = fasciaTexture(spec, accent, Math.round(((w - 2 * ch - 0.1) / signH) * 128));
    const fMat = new THREE.MeshStandardMaterial({ map: fTex, emissive: 0xffffff, emissiveMap: fTex, emissiveIntensity: 0.35, roughness: 0.5 });
    fMat.userData = { day: 0.35, night: 1 };
    add(new THREE.PlaneGeometry(w - 2 * ch - 0.1, signH), fMat, 0, H - canT + 0.06 + signH / 2, 0.006, false);
    // slim front post at the open (left) corner
    add(new THREE.BoxGeometry(0.08, clear, 0.08), graphite, -sx * (w / 2 - 0.04), f + clear / 2, -0.04);
    // LED outlines: the outer frame line, the inner line under the roof edge, the floor edge
    const ledMat = glow(accent, 0.9, 1.5);
    const led = (x1: number, y1: number, x2: number, y2: number, z: number) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const m = add(new THREE.BoxGeometry(len, 0.045, 0.045), ledMat, (x1 + x2) / 2, (y1 + y2) / 2, z, false);
      m.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    };
    const zf = 0.025;
    const outer: [number, number][] = [[-w / 2 + 0.02, f], [-w / 2 + 0.02, H - ch], [-w / 2 + ch, H - 0.02], [w / 2 - ch, H - 0.02], [w / 2 - 0.02, H - ch], [w / 2 - 0.02, f]];
    for (let i = 1; i < outer.length; i++) led(outer[i - 1][0], outer[i - 1][1], outer[i][0], outer[i][1], zf);
    const yi = H - canT - 0.02;
    const xo = -sx * (w / 2 - 0.16), xw = sx * (w / 2 - sideT - 0.02); // open-side and wall-side inner lines
    led(xo, f, xo, yi, zf);
    led(xo, yi, xw, yi, zf);
    led(xw, yi, xw, f, zf);
    add(new THREE.BoxGeometry(w, 0.04, 0.04), edge, 0, f - 0.03, d / 2 + 0.01, false);
    add(new THREE.BoxGeometry(0.04, 0.04, d), edge, -sx * (w / 2 + 0.01), f - 0.03, 0, false);
    add(new THREE.BoxGeometry(0.04, 0.04, d / 2), edge, sx * (w / 2 + 0.01), f - 0.03, d / 4, false); // open apron, right edge
    // recessed square downlights in two rows, one pair per slot
    const down = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 0.4, roughness: 0.3 });
    down.userData = { day: 0.4, night: 2.4 };
    for (let i = 0; i < slots; i++) for (const [zz, yy] of [[-1.6, H - canT + 0.096], [-0.3, H - canT - 0.004]]) {
      const x = sx > 0 ? Math.min(slotX(i), w / 2 - sideT - 0.5) : Math.max(slotX(i), -w / 2 + sideT + 0.5);
      const sq = add(new THREE.PlaneGeometry(0.42, 0.42), down, x, yy, zz, false);
      sq.rotation.x = Math.PI / 2;
    }
  } else {
  // 1. raised showroom floor with a glowing edge on the three open sides
  add(rbox(w, f, d, 0.03), graphite, 0, f / 2, 0);
  add(new THREE.BoxGeometry(w - 0.08, 0.01, d - 0.08), floorMat, 0, f + 0.005, 0, false);
  add(new THREE.BoxGeometry(w, 0.04, 0.04), edge, 0, f - 0.03, d / 2 + 0.01, false);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.04, d), edge, s * (w / 2 + 0.01), f - 0.03, 0, false);

  // 2. back wall, side return on the left (one divider between neighbours), fascia band
  add(rbox(w, BOOTH.wall, wallT, 0.03), white, 0, f + BOOTH.wall / 2, -d / 2 + wallT / 2);
  add(rbox(0.12, BOOTH.wall, 1.6, 0.03), ocean, -w / 2 + 0.06, f + BOOTH.wall / 2, -d / 2 + 0.8);
  const fasciaH = BOOTH.height - f - BOOTH.wall + 0.02;
  const fasciaY = f + BOOTH.wall + fasciaH / 2 - 0.02;
  add(rbox(w, fasciaH, 0.3, 0.03), graphite, 0, fasciaY, -d / 2 + 0.15);
  const fTex = fasciaTexture(spec, accent, Math.round((w / fasciaH) * 128));
  const fMat = new THREE.MeshStandardMaterial({ map: fTex, emissive: 0xffffff, emissiveMap: fTex, emissiveIntensity: 0.35, roughness: 0.5 });
  fMat.userData = { day: 0.35, night: 1 };
    signMat = fMat;
  add(new THREE.PlaneGeometry(w - 0.04, fasciaH - 0.04), fMat, 0, fasciaY, -d / 2 + 0.305, false);
  // the fascia reads from behind too (perimeter booths face the wall, islands are back-to-back)
  const back = add(new THREE.PlaneGeometry(w - 0.04, fasciaH - 0.04), fMat, 0, fasciaY, -d / 2 - 0.005, false);
  back.rotation.y = Math.PI;
  if (prem) add(new THREE.BoxGeometry(w + 0.04, 0.05, 0.34), metal, 0, BOOTH.height + 0.01, -d / 2 + 0.15, false);

  }

  // 3. brand panel behind the car bays, lit by three spots on arms from the fascia
  const carSlots = Array.from({ length: slots - 2 }, (_, i) => i + 1);
  // three-car layout: the bays share everything from the reception slot to the far end (clear of a side wall)
  const three = spec.cars === 3 && slots === 4 && spec.kind !== "media";
  const wallOnRight = portal && spec.wallSide !== "left";
  const bayA = -w / 2 + BOOTH.slot, bayB = w / 2 - (wallOnRight ? 0.55 : 0.15);
  const bayStep = (bayB - bayA) / 3;
  const bayXs = three ? [0, 1, 2].map((i) => bayA + bayStep * (i + 0.5)) : carSlots.map(slotX);
  const panelW = three ? bayB - bayA - 0.6 : carSlots.length * BOOTH.slot - 0.6;
  const panelX = three ? (bayA + bayB) / 2 : (slotX(carSlots[0]) + slotX(carSlots[carSlots.length - 1])) / 2;
  const panelH = 1.45;
  const pTex = brandPanelTexture(spec, accent, panelW / panelH);
  const pMat = new THREE.MeshStandardMaterial({ map: pTex, emissive: 0xffffff, emissiveMap: pTex, emissiveIntensity: 0.25, roughness: 0.35 });
  pMat.userData = { day: 0.25, night: 0.9 };
  add(new THREE.PlaneGeometry(panelW, panelH), pMat, panelX, f + 1.9, -d / 2 + wallT + 0.005, false);
  if (!portal) {
  // 3b. half roof: covers the back half of the booth (2.5 m from the back wall), top at the fascia line.
  // The sign repeats on its front edge, facing the aisle; downlights and three spots sit underneath.
  const roofD = d / 2;
  const roofT = 0.14;
  const roofY = BOOTH.height - roofT / 2;
  const roofZ = -d / 2 + roofD / 2;
  // roof: Ocean on every booth, Lime on premium so they read from above
  const roofTop = std(prem ? BRAND.lime : BRAND.ocean, { roughness: 0.55 });
  const roofUnder = std(0xf2f3f4, { roughness: 0.5 });
  add(new THREE.BoxGeometry(w, roofT, roofD), roofTop, 0, roofY, roofZ);
  const under = add(new THREE.PlaneGeometry(w - 0.04, roofD - 0.04), roofUnder, 0, roofY - roofT / 2 - 0.004, roofZ, false);
  under.rotation.x = Math.PI / 2;
  // front edge band with the booth sign, plus an accent line along its bottom
  const bandH = 0.42;
  const bandZ = -d / 2 + roofD + 0.03;
  add(rbox(w, bandH, 0.06, 0.02), graphite, 0, BOOTH.height - bandH / 2, bandZ);
  add(new THREE.PlaneGeometry(w - 0.04, bandH - 0.04), signMat ?? graphite, 0, BOOTH.height - bandH / 2, bandZ + 0.032, false);
  add(new THREE.BoxGeometry(w, 0.03, 0.03), edge, 0, BOOTH.height - bandH - 0.01, bandZ + 0.02, false);
  if (prem) add(new THREE.BoxGeometry(w + 0.04, 0.05, roofD + 0.08), metal, 0, BOOTH.height + 0.025, roofZ, false);
  // slim steel tie rods from the wall head to the roof edge, at both ends
  for (const sx of [-1, 1]) {
    const rod = add(new THREE.CylinderGeometry(0.018, 0.018, Math.hypot(roofD, 0.9), 6), metal, sx * (w / 2 - 0.15), BOOTH.height + 0.45, roofZ, false);
    rod.rotation.x = Math.atan2(-roofD, 0.9);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), metal, sx * (w / 2 - 0.15), BOOTH.height + 0.45, -d / 2 + 0.1, false);
  }
  // downlights: a row of glowing discs under the roof, one per slot
  const down = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.2, roughness: 0.3 });
  down.userData = { day: 0.2, night: 2.2 };
  for (let i = 0; i < slots; i++) {
    const disc = add(new THREE.CircleGeometry(0.14, 20), down, slotX(i), roofY - roofT / 2 - 0.008, roofZ + 0.5, false);
    disc.rotation.x = Math.PI / 2;
  }
  // three spots under the roof's front edge, aimed back at the cars and the brand panel
  for (const sx of [-0.33, 0, 0.33]) {
    const x = panelX + sx * panelW;
    const head = add(new THREE.CylinderGeometry(0.07, 0.1, 0.22, 16), graphite, x, roofY - roofT / 2 - 0.14, bandZ - 0.25, false);
    head.rotation.x = 0.7;
  }
  }

  // 4. reception slot: totem at the front corner and a counter
  const tx = -w / 2 + 0.45;
  add(rbox(0.5, 2.8, 0.5, 0.04), graphite, tx, f + 1.4, d / 2 - 0.45);
  const tTex = totemTexture(spec, accent);
  const tMat = new THREE.MeshStandardMaterial({ map: tTex, emissive: 0xffffff, emissiveMap: tTex, emissiveIntensity: 0.4, roughness: 0.5 });
  tMat.userData = { day: 0.4, night: 1.1 };
  for (const [rx, ox, oz] of [
    [0, 0, 0.255],
    [Math.PI / 2, 0.255, 0],
  ] as const) {
    const p = add(new THREE.PlaneGeometry(0.46, 2.6), tMat, tx + ox, f + 1.45, d / 2 - 0.45 + oz, false);
    p.rotation.y = rx;
  }
  const cx = slotX(0) + 0.35;
  add(rbox(1.5, 1.05, 0.55, 0.05), white, cx, f + 0.525, d / 2 - 1.3);
  add(new THREE.BoxGeometry(1.52, 0.05, 0.57), prem ? metal : graphite, cx, f + 1.075, d / 2 - 1.3);
  add(new THREE.BoxGeometry(1.5, 0.04, 0.02), edge, cx, f + 0.75, d / 2 - 1.3 + 0.28, false);
  const stool = std(BRAND.ocean, { roughness: 0.8 });
  add(new THREE.CylinderGeometry(0.2, 0.17, 0.72, 16), stool, cx, f + 0.36, d / 2 - 2.0);
  // brochure stand
  add(rbox(0.4, 1.3, 0.3, 0.03), white, slotX(0) - 0.2, f + 0.65, -d / 2 + 0.6);

  // 5. car bays with a wall charger behind each car
  const chargerBody = std(0xf3f5f6, { roughness: 0.3 });
  const chargerGlow = glow(accent, 1.2, 3);
  const charger = (x: number) => {
    const z = -d / 2 + wallT + 0.11;
    add(rbox(0.45, 0.6, 0.2, 0.05), chargerBody, x, f + 0.85, z);
    add(new THREE.BoxGeometry(0.3, 0.04, 0.02), chargerGlow, x, f + 1.0, z + 0.105, false);
    const coil = add(new THREE.TorusGeometry(0.14, 0.025, 8, 24), graphite, x, f + 0.42, z + 0.05);
    coil.rotation.x = Math.PI / 2;
  };
  if (spec.kind === "media") {
    // studio: interview desk, three chairs, a camera on a tripod
    const mx = panelX;
    add(rbox(3.2, 0.95, 0.8, 0.05), white, mx, f + 0.475, -0.6);
    add(new THREE.BoxGeometry(3.22, 0.04, 0.82), edge, mx, f + 0.2, -0.6, false);
    for (const sx of [-1, 0, 1]) add(rbox(0.55, 0.9, 0.55, 0.06), stool, mx + sx * 1.05, f + 0.45, -1.45);
    const tripod = graphite;
    for (const a of [0, 2.1, 4.2]) {
      const leg = add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), tripod, mx + Math.sin(a) * 0.25, f + 0.7, 1.4 + Math.cos(a) * 0.25, false);
      leg.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2);
    }
    add(rbox(0.3, 0.3, 0.55, 0.04), tripod, mx, f + 1.55, 1.35);
    charger(slotX(0) + 1.2);
    charger(slotX(slots - 1) + 0.6);
  } else bayXs.forEach((bx, k) => {
    const bay = add(new THREE.PlaneGeometry(2.4, 4.5), new THREE.MeshBasicMaterial({ map: bayTexture(k + 1, accent), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }), bx, f + 0.012, 0.18, false);
    bay.rotation.x = -Math.PI / 2;
    bay.receiveShadow = false;
    charger(bx - (three ? bayStep / 2 - 0.02 : 1.2));
  });
  if (carSlots.length < 2 && spec.kind !== "media") charger(slotX(slots - 1) + 0.6); // 9 m booth: second charger in the lounge slot

  if (three) return root; // no lounge: its slot is the third car bay

  // 6. lounge slot: two armchairs, a low table, a plant
  const wallRight = portal && spec.wallSide !== "left";
  const lx = slotX(slots - 1) - (wallRight ? 0.35 : 0);
  const fabric = std(prem ? BRAND.forest : BRAND.ocean, { roughness: 0.95 });
  for (const s of [-1, 1]) {
    add(rbox(0.8, 0.42, 0.8, 0.08), fabric, lx + s * 0.6, f + 0.21, -0.2);
    add(rbox(0.8, 0.45, 0.16, 0.06), fabric, lx + s * 0.6, f + 0.6, -0.55);
  }
  add(new THREE.CylinderGeometry(0.38, 0.38, 0.38, 28), prem ? metal : std(BRAND.teal, { roughness: 0.6 }), lx, f + 0.19, 0.55);
  const pot = std(0xe9e6df, { roughness: 0.8 });
  const leaf = std(0x4f7d3a, { roughness: 0.9 });
  add(new THREE.CylinderGeometry(0.22, 0.17, 0.5, 16), pot, w / 2 - (wallRight ? 0.8 : 0.35), f + 0.25, -d / 2 + 0.55);
  add(new THREE.IcosahedronGeometry(0.5, 1), leaf, w / 2 - (wallRight ? 0.8 : 0.35), f + 1.0, -d / 2 + 0.55).scale.set(0.9, 1.3, 0.9);

  return root;
}

/** Switch every glowing booth material between day and night levels. */
export function setBoothNight(group: THREE.Object3D, night: boolean) {
  group.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && m.userData && typeof m.userData.day === "number") m.emissiveIntensity = night ? m.userData.night : m.userData.day;
  });
}
