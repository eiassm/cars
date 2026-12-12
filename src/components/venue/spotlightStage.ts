// Spotlight stage (proposal): a low drive-on deck with a flush turntable, one car, a lectern,
// a camera for close-ups, the car powering the stage (V2L), and LED content with a QR code.
// The car is an original, unbranded concept EV — not a model of any real car.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SPOT, SPOT_QR } from "@/lib/yard";

const BRAND = { night: "#03121A", ocean: "#062A33", forest: "#0B3B2A", teal: "#22E0C8", lime: "#B6F23A" };
type Glow = { m: THREE.MeshStandardMaterial; day: number; night: number };

const rbox = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.userData.zone = "stage";
  parent.add(mesh);
  return mesh;
}

/** Original concept EV, 4.7 m long, nose along local +x, wheels on y = 0. */
export function buildConceptEV(glows: Glow[]) {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xc9d0d5, metalness: 0.5, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1318, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
  const black = mat(0x111417, { roughness: 0.45 });
  // side profile, extruded across the width
  const P = (pts: number[][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = P([[2.2, 0.26], [2.36, 0.42], [2.38, 0.62], [2.18, 0.8], [1.05, 0.95], [0.25, 1.36], [-0.75, 1.44], [-1.75, 1.22], [-2.28, 0.98], [-2.36, 0.62], [-2.28, 0.32], [-2.1, 0.26]]);
  const bodyGeo = new THREE.ExtrudeGeometry(body, { depth: 1.66, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.07, bevelSegments: 4, curveSegments: 8 });
  bodyGeo.translate(0, 0, -0.83);
  add(car, bodyGeo, paint);
  // glasshouse: a slightly wider band above the beltline reads as the windows
  const gl = P([[0.95, 0.98], [0.28, 1.33], [-0.72, 1.4], [-1.68, 1.2], [-2.05, 1.02], [-1.2, 1.0], [0.2, 1.0]]);
  const glGeo = new THREE.ExtrudeGeometry(gl, { depth: 1.74, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.02, bevelSegments: 2 });
  glGeo.translate(0, 0, -0.87);
  add(car, glGeo, glass, 0, 0.005, 0);
  // signature light bars (front white, rear red) and a lime charge-port glow
  const front = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 });
  const rear = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2a2a, emissiveIntensity: 1.2 });
  const port = new THREE.MeshStandardMaterial({ color: 0x0b1a06, emissive: BRAND.lime, emissiveIntensity: 1.5 });
  glows.push({ m: front, day: 1.0, night: 1.4 }, { m: rear, day: 0.9, night: 1.4 }, { m: port, day: 1.0, night: 1.6 });
  add(car, new THREE.BoxGeometry(0.04, 0.05, 1.62), front, 2.43, 0.68, 0, false);
  add(car, new THREE.BoxGeometry(0.04, 0.05, 1.62), rear, -2.43, 0.84, 0, false);
  add(car, new THREE.BoxGeometry(0.22, 0.12, 0.02), port, -1.7, 0.9, 0.96, false);
  // lower black sill and wheels
  add(car, rbox(3.4, 0.12, 1.94, 0.04), black, 0, 0.3, 0);
  const tyre = mat(0x16181a, { roughness: 0.85 });
  const rim = mat(0xc9ced3, { metalness: 0.9, roughness: 0.25 });
  for (const x of [1.45, -1.42]) for (const s of [1, -1]) {
    const w = new THREE.Group();
    w.position.set(x, 0.36, s * 0.86);
    const t = add(w, new THREE.CylinderGeometry(0.36, 0.36, 0.26, 32), tyre);
    t.rotation.x = Math.PI / 2;
    const r = add(w, new THREE.CylinderGeometry(0.25, 0.25, 0.02, 32), rim, 0, 0, s * 0.135);
    r.rotation.x = Math.PI / 2;
    for (let k = 0; k < 5; k++) {
      const sp = add(w, new THREE.BoxGeometry(0.05, 0.42, 0.02), rim, 0, 0, s * 0.145, false);
      sp.rotation.z = (k * Math.PI * 2) / 5;
    }
    car.add(w);
  }
  return car;
}

function ledCanvas(fonts: { latin: string; arabic: string }) {
  const W = 2048, H = 744;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = BRAND.night;
  g.fillRect(0, 0, W, H);
  const grd = g.createRadialGradient(W * 0.42, H * 0.55, 40, W * 0.42, H * 0.55, 900);
  grd.addColorStop(0, "rgba(34,224,200,.22)");
  grd.addColorStop(1, "rgba(3,18,26,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  // "X-ray": wireframe side view of the concept car with its battery pack lit
  const ox = 180, oy = 560, k = 230;
  const X = (x: number) => ox + (2.4 - x) * k, Y = (y: number) => oy - y * k;
  const prof = [[2.2, 0.26], [2.36, 0.42], [2.38, 0.62], [2.18, 0.8], [1.05, 0.95], [0.25, 1.36], [-0.75, 1.44], [-1.75, 1.22], [-2.28, 0.98], [-2.36, 0.62], [-2.28, 0.32], [-2.1, 0.26]];
  g.strokeStyle = BRAND.teal;
  g.lineWidth = 4;
  g.beginPath();
  prof.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
  g.closePath();
  g.stroke();
  for (const x of [1.45, -1.42]) {
    g.beginPath();
    g.arc(X(x), Y(0.36), 0.36 * k, 0, Math.PI * 2);
    g.stroke();
  }
  // battery cells between the axles
  g.fillStyle = "rgba(182,242,58,.85)";
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) g.fillRect(X(1.0 - i * 0.18) - 16, Y(0.5 - j * 0.1) - 8, 32, 16);
  g.fillStyle = BRAND.lime;
  g.fillRect(X(1.35), Y(0.36) - 14, 60, 28);
  g.fillRect(X(-1.28), Y(0.36) - 14, 60, 28);
  const label = (txt: string, x: number, y: number, col = "#ffffff", size = 34, w = 700) => {
    g.fillStyle = col;
    g.font = `${w} ${size}px ${/[؀-ۿ]/.test(txt) ? fonts.arabic : fonts.latin}, sans-serif`;
    g.fillText(txt, x, y);
  };
  g.textBaseline = "middle";
  label("BATTERY PACK", X(0.3) - 120, Y(0.5) + 70, BRAND.lime, 30, 800);
  label("FRONT MOTOR", X(1.45) - 110, Y(0.36) + 70, BRAND.teal, 26, 700);
  label("REAR MOTOR", X(-1.42) - 100, Y(0.36) + 70, BRAND.teal, 26, 700);
  label("SPOTLIGHT", 120, 92, BRAND.lime, 40, 800);
  label("Concept EV", 120, 150, "#ffffff", 64, 800);
  label("سيارة مفهوم كهربائية", 120, 214, "#cfe3e6", 44, 700);
  // right panel: V2L live + QR
  const px = 1440;
  g.fillStyle = "rgba(6,42,51,.9)";
  g.fillRect(px, 60, 540, 624);
  label("POWERED BY THE CAR", px + 40, 120, BRAND.lime, 30, 800);
  label("This stage runs on V2L", px + 40, 170, "#ffffff", 34, 700);
  label("المسرح يعمل بطاقة السيارة", px + 40, 218, "#cfe3e6", 32, 700);
  g.strokeStyle = BRAND.lime;
  g.lineWidth = 6;
  g.beginPath();
  for (let i = 0; i <= 60; i++) {
    const x = px + 40 + i * 7.6, y = 300 - 30 * Math.sin(i / 4) * Math.exp(-i / 90) - i * 0.4;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
  // QR code (real, scannable) on a white tile
  const q = SPOT_QR, n = q.length, cell = 9, qx = px + 40, qy = 370, pad = 18;
  g.fillStyle = "#ffffff";
  g.fillRect(qx, qy, n * cell + pad * 2, n * cell + pad * 2);
  g.fillStyle = "#000000";
  q.forEach((row, r) => [...row].forEach((ch, cIdx) => ch === "1" && g.fillRect(qx + pad + cIdx * cell, qy + pad + r * cell, cell, cell)));
  label("Scan for specs", qx + n * cell + pad * 2 + 28, qy + 70, "#ffffff", 30, 800);
  label("& a test drive", qx + n * cell + pad * 2 + 28, qy + 110, "#ffffff", 30, 800);
  label("امسح للمواصفات", qx + n * cell + pad * 2 + 28, qy + 170, BRAND.teal, 30, 700);
  label("وتجربة القيادة", qx + n * cell + pad * 2 + 28, qy + 214, BRAND.teal, 30, 700);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Builds the Spotlight stage in world coordinates. The audience faces south; the stage front is its north edge.
 * Returns the group, glow materials (day/night levels) and night-only lights.
 */
export function buildSpotlight(fonts: { latin: string; arabic: string }) {
  const glows: Glow[] = [];
  const night: THREE.Light[] = [];
  const G = new THREE.Group();
  const { stage: S, turntable: T, ramp: R } = SPOT;
  const front = S.z - S.d / 2, back = S.z + S.d / 2;
  const deck = mat(BRAND.night, { roughness: 0.45 });
  const lime = new THREE.MeshStandardMaterial({ color: 0x0b1a06, emissive: BRAND.lime, emissiveIntensity: 0.8 });
  const teal = new THREE.MeshStandardMaterial({ color: 0x041a18, emissive: BRAND.teal, emissiveIntensity: 0.8 });
  glows.push({ m: lime, day: 0.8, night: 1.6 }, { m: teal, day: 0.7, night: 1.5 });
  const truss = mat(0xb8bec4, { roughness: 0.35, metalness: 0.9 });

  // deck + lime nose line along the front
  add(G, rbox(S.w, S.h, S.d, 0.03), deck, S.x, S.h / 2, S.z);
  add(G, new THREE.BoxGeometry(S.w, 0.04, 0.04), lime, S.x, S.h - 0.02, front - 0.01, false);
  // removable ramp down the centre aisle (in place for the drive-in)
  const rampGeo = new THREE.BufferGeometry();
  const hw = R.w / 2, z0 = front, z1 = front - R.len;
  rampGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    S.x - hw, S.h, z0, S.x + hw, S.h, z0, S.x - hw, 0.02, z1, S.x + hw, 0.02, z1,
  ], 3));
  rampGeo.setIndex([0, 2, 1, 1, 2, 3]);
  rampGeo.computeVertexNormals();
  const rampM = mat(0x2a3136, { roughness: 0.8, side: THREE.DoubleSide });
  add(G, rampGeo, rampM, 0, 0, 0, false);
  for (const s of [-1, 1]) {
    const edge = add(G, new THREE.BoxGeometry(0.06, 0.03, Math.hypot(R.len, S.h)), lime, S.x + s * hw, S.h / 2 + 0.03, front - R.len / 2, false);
    edge.rotation.x = Math.atan2(S.h, R.len);
  }
  // turntable: glossy disc with a teal LED ring
  add(G, new THREE.CylinderGeometry(T.r, T.r, 0.04, 96), mat(0x0d1a20, { roughness: 0.15, metalness: 0.4 }), T.x, S.h + 0.02, T.z);
  const ring = add(G, new THREE.TorusGeometry(T.r, 0.025, 8, 128), teal, T.x, S.h + 0.04, T.z, false);
  ring.rotation.x = Math.PI / 2;
  // the car's place: a dashed footprint on the turntable (the dealer's own car parks here)
  const carYaw = Math.PI / 2 + 0.55;
  const fp = document.createElement("canvas");
  fp.width = 1000;
  fp.height = 440;
  const fg = fp.getContext("2d")!;
  fg.strokeStyle = BRAND.lime;
  fg.lineWidth = 14;
  fg.setLineDash([46, 28]);
  fg.beginPath();
  fg.roundRect(14, 14, 972, 412, 90);
  fg.stroke();
  fg.setLineDash([]);
  fg.fillStyle = BRAND.lime;
  fg.textAlign = "center";
  fg.textBaseline = "middle";
  fg.font = `800 110px ${fonts.latin}, sans-serif`;
  fg.fillText("CAR", 500, 170);
  fg.font = `700 84px ${fonts.arabic}, sans-serif`;
  fg.fillText("\u0633\u064a\u0627\u0631\u0629", 500, 300);
  fg.beginPath();
  fg.moveTo(960, 220);
  fg.lineTo(890, 170);
  fg.lineTo(890, 270);
  fg.closePath();
  fg.fill();
  const fpTex = new THREE.CanvasTexture(fp);
  fpTex.colorSpace = THREE.SRGBColorSpace;
  fpTex.anisotropy = 8;
  const fpMat = new THREE.MeshStandardMaterial({ map: fpTex, emissive: 0xffffff, emissiveMap: fpTex, emissiveIntensity: 0.5, transparent: true, depthWrite: false });
  glows.push({ m: fpMat, day: 0.5, night: 0.55 });
  const foot = add(G, new THREE.PlaneGeometry(4.9, 2.15), fpMat, T.x, S.h + 0.05, T.z, false);
  foot.rotation.set(-Math.PI / 2, 0, carYaw);
  const car = { rotation: { y: carYaw }, position: new THREE.Vector3(T.x, S.h + 0.04, T.z) };

  // LED wall at the back, raised
  const ledTex = ledCanvas(fonts);
  const led = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 0.95, roughness: 0.3 });
  glows.push({ m: led, day: 0.95, night: 1.1 });
  const ledW = 11, ledH = 4;
  add(G, rbox(ledW + 0.3, ledH + 0.3, 0.3, 0.03), deck, S.x, S.h + 0.5 + ledH / 2, back - 0.35);
  const ledMesh = add(G, new THREE.PlaneGeometry(ledW, ledH), led, S.x, S.h + 0.5 + ledH / 2, back - 0.52, false);
  ledMesh.rotation.y = Math.PI;
  // truss portal with spots
  const H = 7.2, tw = S.w + 0.4;
  for (const sx of [-1, 1]) for (const z of [front + 0.2, back - 0.2]) add(G, new THREE.BoxGeometry(0.3, H, 0.3), truss, S.x + (sx * tw) / 2, H / 2, z);
  for (const z of [front + 0.2, back - 0.2]) add(G, new THREE.BoxGeometry(tw + 0.3, 0.3, 0.3), truss, S.x, H, z);
  for (const sx of [-1, 1]) add(G, new THREE.BoxGeometry(0.3, 0.3, S.d - 0.1), truss, S.x + (sx * tw) / 2, H, S.z);
  const head = mat(0x15181b, { roughness: 0.4 });
  for (let i = 0; i < 6; i++) {
    const h = add(G, new THREE.CylinderGeometry(0.14, 0.2, 0.42, 14), head, S.x - S.w / 2 + 1 + i * ((S.w - 2) / 5), H - 0.38, front + 0.2, false);
    h.rotation.x = -0.6;
  }
  const key = new THREE.SpotLight(0xfff3e0, 70, 26, 0.45, 0.6, 1.4);
  key.position.set(S.x - 2, H - 0.4, front + 0.2);
  key.target.position.set(T.x, 0.8, T.z);
  key.castShadow = true;
  const rim = new THREE.SpotLight(0x9ff7ea, 40, 22, 0.5, 0.7, 1.4);
  rim.position.set(S.x + 3, H - 0.4, back - 0.4);
  rim.target.position.set(T.x, 0.8, T.z);
  for (const l of [key, rim]) {
    l.visible = false;
    night.push(l);
    G.add(l, l.target);
  }
  // lectern, stage left (west), with a lime top and a screen
  const lx = S.x - 4.4, lz = front + 1.3;
  add(G, rbox(0.7, 1.1, 0.5, 0.05), deck, lx, S.h + 0.55, lz);
  add(G, new THREE.BoxGeometry(0.72, 0.04, 0.52), lime, lx, S.h + 1.12, lz, false);
  // presenter: an abstract figure beside the lectern
  const suit = mat(0x1a2329, { roughness: 0.8 });
  const fig = new THREE.Group();
  fig.position.set(lx + 0.9, S.h, lz + 0.2);
  add(fig, new THREE.CapsuleGeometry(0.2, 0.9, 6, 12), suit, 0, 0.75, 0);
  add(fig, new THREE.SphereGeometry(0.13, 16, 12), mat(0xb98d6e, { roughness: 0.7 }), 0, 1.45, 0);
  G.add(fig);
  // V2L: a cable from the car's charge port to a power hub, glowing lime
  const hub = { x: S.x + 4.6, z: front + 1.4 };
  add(G, rbox(0.7, 0.6, 0.5, 0.06), deck, hub.x, S.h + 0.3, hub.z);
  add(G, new THREE.BoxGeometry(0.5, 0.06, 0.02), lime, hub.x, S.h + 0.45, hub.z - 0.26, false);
  const portWorld = new THREE.Vector3(-1.7, 0.06, 1.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.rotation.y).add(car.position);
  add(G, rbox(0.22, 0.1, 0.12, 0.03), deck, portWorld.x, S.h + 0.06, portWorld.z);
  const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(portWorld.x, S.h + 0.03, portWorld.z), new THREE.Vector3((portWorld.x + hub.x) / 2, S.h + 0.03, (portWorld.z + hub.z) / 2 + 0.4), new THREE.Vector3(hub.x, S.h + 0.03, hub.z), new THREE.Vector3(hub.x, S.h + 0.3, hub.z)]);
  add(G, new THREE.TubeGeometry(cable, 64, 0.03, 8), lime, 0, 0, 0, false);
  // a camera on a tripod at the front corner for close-ups on the LED wall
  const cam = new THREE.Group();
  cam.position.set(S.x + 5.2, 0, front - 1.2);
  const leg = mat(0x22272b, { roughness: 0.4, metalness: 0.6 });
  for (const a of [0, 2.1, 4.2]) {
    const l = add(cam, new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), leg, Math.sin(a) * 0.25, 0.7, Math.cos(a) * 0.25, false);
    l.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2);
  }
  add(cam, rbox(0.3, 0.3, 0.55, 0.04), leg, 0, 1.55, 0);
  cam.rotation.y = 0.6;
  G.add(cam);
  return { group: G, glows, night };
}
