// 3D venue on the real yard (floor plan v17). Same public API as the v2 scene so the /ev page can swap it in.
// World frame = plan frame: x west → east, z north → south, metres, y up. Origin at the yard's NW corner.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import type { Locale } from "@/lib/i18n";
import {
  BANK_COLOR, BOOTHS, CYPRESS, RUNWAY, GATE, GATE_EDGE, GREEN, KIOSKS, MEDIA, PAVEMENT_HALF, ROAD, ROAD_HALF, ROUTE, SEATS, SPONSOR, SPURS, STAGE, YARD, YARD_ZONES,
  THREE_CAR,
} from "@/lib/yard";
import { buildStandardBooth, setBoothNight } from "./standardBooth";

export type ViewKey = "perspective" | "top" | "gate" | "seats";
export type LayerKey = "labels" | "lines" | "surroundings";

export type Venue3Options = {
  locale: Locale;
  fonts: { arabic: string; latin: string };
  onSelect: (zoneId: string | null) => void;
  onReady: () => void;
  /** Skip the opening fly-in (deep links, screenshots). */
  noIntro?: boolean;
  /** The visitor grabbed the camera (drag, pinch, wheel). */
  onInteract?: () => void;
};

const DEG = Math.PI / 180;
const LIME = 0xb6f23a;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const CENTRE = new THREE.Vector3(29, 0, 32);

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}
function tex(c: HTMLCanvasElement, srgb = true, repeat?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Speckled surface texture (asphalt, soil, stone). */
function noiseTex(base: string, dots: string[], n: number, repeat: [number, number], seed = 7) {
  const { c, g } = canvas(512, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = dots[Math.floor(r() * dots.length)];
    g.globalAlpha = 0.25 + r() * 0.5;
    const s = 1 + r() * 2.5;
    g.fillRect(r() * 512, r() * 512, s, s);
  }
  g.globalAlpha = 1;
  return tex(c, true, repeat);
}

export class VenueScene3 {
  private renderer: THREE.WebGLRenderer;
  private labels: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 0.5, 900);
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private world = new THREE.Group();
  private booths = new THREE.Group();
  private surround = new THREE.Group();
  private routeGroup = new THREE.Group();
  private pinGroup = new THREE.Group();
  private alive = true;
  private raf = 0;
  private ro: ResizeObserver;
  private clock = new THREE.Clock();
  private night = false;
  private tween: { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number } | null = null;
  private pick: THREE.Object3D[] = [];
  private pins = new Map<string, HTMLElement>();
  private flow: THREE.MeshStandardMaterial[] = [];
  private nightOnly: THREE.Light[] = [];
  private glowMats: { m: THREE.MeshStandardMaterial; day: number; night: number }[] = [];
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private bgDay: THREE.Texture;
  private bgNight: THREE.Texture;
  private sel: { group: THREE.Group; mat: THREE.MeshBasicMaterial } | null = null;
  private places = new Map<string, { x: number; z: number; w: number; d: number; rot: number; h: number; kind: string }>();
  private disposers: (() => void)[] = [];
  private mobile: boolean;
  /** ?render=1: still-image mode for marketing renders (no menu offset, camera hook on window). */
  private render = false;

  constructor(private cv: HTMLCanvasElement, private opts: Venue3Options) {
    this.mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
    this.render = new URLSearchParams(window.location.search).has("render");
    if (this.render) {
      (window as unknown as { __pcw: unknown }).__pcw = {
        camera: (p: number[], t: number[], fov = 40) => {
          this.tween = null;
          this.controls.maxPolarAngle = Math.PI * 0.499; // allow eye-level stills
          this.camera.fov = fov;
          this.camera.updateProjectionMatrix();
          this.camera.position.set(p[0], p[1], p[2]);
          this.controls.target.set(t[0], t[1], t[2]);
          this.controls.update();
        },
        night: (n: boolean) => this.setNight(n),
        labels: (on: boolean) => this.setLayer("labels", on),
        /** Video capture: stop the live loop, then draw one exact frame and return it as a JPEG data URL. */
        pause: () => (this.paused = true),
        frame: (o: { pos: number[]; target: number[]; fov?: number; night?: boolean; time?: number; w?: number; h?: number }) => {
          this.paused = true;
          if (o.w && o.h && (this.renderer.domElement.width !== o.w || this.renderer.domElement.height !== o.h)) {
            this.renderer.setPixelRatio(1);
            this.renderer.setSize(o.w, o.h, false);
            this.composer.setPixelRatio(1);
            this.composer.setSize(o.w, o.h);
            this.camera.aspect = o.w / o.h;
          }
          if (typeof o.night === "boolean" && o.night !== this.night) this.setNight(o.night);
          this.camera.fov = o.fov ?? 40;
          this.camera.position.set(o.pos[0], o.pos[1], o.pos[2]);
          this.camera.lookAt(o.target[0], o.target[1], o.target[2]);
          this.camera.updateProjectionMatrix();
          this.virtualTime = o.time ?? 0;
          this.draw(1 / 30, this.virtualTime);
          return this.renderer.domElement.toDataURL("image/jpeg", 0.95);
        },
      };
    }
    const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: "high-performance", stencil: false, preserveDrawingBuffer: false });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 2));
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFShadowMap;
    R.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer = R;

    const host = cv.parentElement as HTMLElement;
    this.labels = new CSS2DRenderer();
    Object.assign(this.labels.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
    this.labels.domElement.className = "venue-pins";
    host.appendChild(this.labels.domElement);

    const pmrem = new THREE.PMREMGenerator(R);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.bgDay = this.gradient(["#9cc3e6", "#c6dcee", "#e9eef0"]);
    this.bgNight = this.gradient(["#050a14", "#0a1424", "#15202e"]);

    this.scene.add(this.world);
    this.world.add(this.booths, this.surround, this.routeGroup, this.pinGroup);

    this.buildLights();
    this.buildGround();
    this.buildRoad();
    this.buildYard();
    this.buildEdges();
    this.buildGreen();
    this.buildSurroundings();
    this.buildBooths();
    this.buildKiosks();
    this.buildStage();
    this.buildSeats();
    this.buildRunway();
    this.buildGate();
    this.buildRoute();
    this.buildYardLights();
    this.buildSelection();

    this.controls = new OrbitControls(this.camera, cv);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 220;
    this.controls.maxPolarAngle = 1.45;
    this.controls.screenSpacePanning = false;
    this.controls.addEventListener("start", () => {
      this.tween = null;
      this.opts.onInteract?.();
    });

    const end = this.viewPose("perspective");
    if (opts.noIntro) {
      this.camera.position.copy(end.pos);
      this.controls.target.copy(end.target);
    } else {
      // opening shot: down the east road, then up over the entrance into the overview
      this.camera.position.set(92, 9, 6);
      this.controls.target.set(62, 2, 40);
    }

    this.composer = new EffectComposer(R, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.7, 0.45, 0.95);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new SMAAPass());

    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(host);
    this.fit();
    this.bindPicking();
    this.applyTime();

    const fontsReady = document.fonts?.load
      ? Promise.all([document.fonts.load(`800 40px ${opts.fonts.arabic}`), document.fonts.load(`700 30px ${opts.fonts.latin}`)]).catch(() => undefined)
      : Promise.resolve();
    fontsReady.then(() => {
      if (!this.alive) return;
      this.buildSigns();
      this.buildPins();
      this.applyTime();
      opts.onReady();
      if (!opts.noIntro && !this.tween) this.flyTo(end.pos, end.target, 3.6);
    });

    const loop = () => {
      if (!this.alive) return;
      this.raf = requestAnimationFrame(loop);
      this.tick();
    };
    loop();
  }

  // ------------------------------------------------------------------ public API
  setNight(n: boolean) {
    this.night = n;
    this.applyTime();
  }

  setLayer(key: LayerKey, on: boolean) {
    if (key === "labels") this.labels.domElement.style.display = on ? "" : "none";
    if (key === "surroundings") this.surround.visible = on;
    if (key === "lines") this.routeGroup.visible = on;
  }

  /** Turn the camera around its target: azimuth (left/right) and tilt (up/down), in degrees. */
  orbit(dAz: number, dTilt = 0) {
    const t = this.controls.target, p = this.camera.position.clone().sub(t);
    const sph = new THREE.Spherical().setFromVector3(p);
    sph.theta += dAz * DEG;
    sph.phi = Math.min(this.controls.maxPolarAngle, Math.max(0.15, sph.phi + dTilt * DEG));
    this.flyTo(new THREE.Vector3().setFromSpherical(sph).add(t), t.clone(), 0.45);
  }

  /** Move the camera towards (f < 1) or away from (f > 1) its target. */
  zoomBy(f: number) {
    const t = this.controls.target, p = this.camera.position.clone().sub(t);
    const d = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, p.length() * f));
    this.flyTo(p.setLength(d).add(t), t.clone(), 0.35);
  }

  setView(key: ViewKey) {
    const v = this.viewPose(key);
    this.flyTo(v.pos, v.target, 1.4);
  }

  select(id: string | null) {
    this.pins.forEach((el, k) => el.classList.toggle("is-active", k === id));
    const p = id ? this.places.get(id) : null;
    if (!p) {
      if (this.sel) this.sel.group.visible = false;
      return;
    }
    this.placeSelection(p);
    // three-quarter view of the open side
    const a = p.rot * DEG;
    // the gate is seen from outside, everything else from its open front
    const front = p.kind === "gate" ? [-Math.sin(a), -Math.cos(a)] : [Math.sin(a), Math.cos(a)];
    const turn = 0.5;
    const fx = front[0] * Math.cos(turn) - front[1] * Math.sin(turn);
    const fz = front[0] * Math.sin(turn) + front[1] * Math.cos(turn);
    let dist = p.kind === "bank" ? 13 : p.kind === "stage" ? 24 : p.kind === "gate" ? 26 : Math.max(14, p.w * 1.55);
    const host = this.cv.parentElement as HTMLElement;
    if (host.clientWidth < host.clientHeight) dist *= 1.45;
    const ty = p.kind === "stage" ? 2.5 : 1.2;
    const target = new THREE.Vector3(p.x, ty, p.z);
    const pos = new THREE.Vector3(p.x + fx * dist * 0.85, ty + dist * 0.5, p.z + fz * dist * 0.85);
    this.flyTo(pos, target, 1.3);
  }

  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.disposers.forEach((d) => d());
    this.controls.dispose();
    this.labels.domElement.remove();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      ms.forEach((x) => {
        Object.values(x).forEach((v) => v instanceof THREE.Texture && v.dispose());
        x.dispose();
      });
    });
    this.composer.dispose();
    this.renderer.dispose();
  }

  // ------------------------------------------------------------------ helpers
  private gradient(stops: string[]) {
    const { c, g } = canvas(4, 512);
    const gr = g.createLinearGradient(0, 0, 0, 512);
    stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s));
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 512);
    return tex(c);
  }

  private add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, zone?: string, shadow = true) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (zone) {
      mesh.userData.zone = zone;
      this.pick.push(mesh);
    }
    return mesh;
  }

  private glow(color: THREE.ColorRepresentation, day: number, night: number) {
    const m = new THREE.MeshStandardMaterial({ color: 0x0a0d10, emissive: color, emissiveIntensity: day, roughness: 0.4 });
    this.glowMats.push({ m, day, night });
    return m;
  }

  private placed(x: number, z: number, rot: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot * DEG;
    this.world.add(g);
    return g;
  }

  /** A flat ribbon along a polyline: half-width each side, uv.x along the length in metres. */
  private ribbon(pts: THREE.Vector3[], half: number, y: number) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let along = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
      const nx = -tz / l, nz = tx / l;
      if (i) along += pts[i].distanceTo(pts[i - 1]);
      pos.push(pts[i].x + nx * half, y, pts[i].z + nz * half, pts[i].x - nx * half, y, pts[i].z - nz * half);
      uv.push(along, 0, along, 1);
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // make sure the ribbon faces up
    if (g.attributes.normal.getY(0) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      g.setIndex(idx);
      g.computeVertexNormals();
    }
    return { geo: g, length: along };
  }

  private roadCurve() {
    return new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  }

  private fontFor(s: string) {
    return /[؀-ۿ]/.test(s) ? `${this.opts.fonts.arabic}, sans-serif` : `${this.opts.fonts.latin}, sans-serif`;
  }

  private fitText(g: CanvasRenderingContext2D, text: string, weight: number, size: number, maxW: number) {
    let px = size;
    g.font = `${weight} ${px}px ${this.fontFor(text)}`;
    while (px > 12 && g.measureText(text).width > maxW) {
      px -= 2;
      g.font = `${weight} ${px}px ${this.fontFor(text)}`;
    }
  }

  private signTexture(main: string, sub: string, w = 1024, h = 256, bg = "#0d1217", accent = "#B6F23A") {
    const { c, g } = canvas(w, h);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, h - 10, w, 10);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffff";
    this.fitText(g, main, 800, Math.round(h * 0.38), w - 80);
    g.fillText(main, w / 2, sub ? h * 0.4 : h / 2);
    if (sub) {
      g.fillStyle = accent;
      this.fitText(g, sub, 700, Math.round(h * 0.2), w - 120);
      g.fillText(sub, w / 2, h * 0.75);
    }
    return tex(c);
  }

  // ------------------------------------------------------------------ lights & ground
  private buildLights() {
    this.hemi = new THREE.HemisphereLight(0xdcebff, 0x5d5a52, 0.45);
    this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.4);
    sun.position.set(-40, 70, 55);
    sun.target.position.set(29, 0, 32);
    sun.castShadow = true;
    const s = this.mobile ? 2048 : 4096;
    sun.shadow.mapSize.set(s, s);
    if (this.render) {
      sun.shadow.mapSize.set(4096, 4096);
      sun.shadow.normalBias = 0.05;
      sun.shadow.bias = -0.0005;
    }
    Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 10, far: 220 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);
    this.sun = sun;
  }

  private buildGround() {
    const soil = noiseTex("#b9a989", ["#a49372", "#c9bb9c", "#8f8166", "#9aa070"], 9000, [40, 40], 11);
    const g = this.add(this.world, new THREE.PlaneGeometry(900, 900), mat(0xffffff, { map: soil, roughness: 1 }), 29, -0.06, 32, undefined, false);
    g.rotation.x = -Math.PI / 2;
  }

  private buildRoad() {
    const curve = this.roadCurve();
    const pts = curve.getSpacedPoints(400);
    const pave = noiseTex("#cfc9bb", ["#bdb6a6", "#ddd8cc", "#a9a395"], 6000, [1, 1], 5);
    pave.repeat.set(0.25, 1);
    const asphalt = noiseTex("#4f5459", ["#3f4347", "#62676c", "#2f3236", "#707479"], 14000, [1, 1], 3);
    asphalt.repeat.set(0.12, 1);
    const p = this.ribbon(pts, PAVEMENT_HALF, 0.1);
    this.add(this.world, p.geo, mat(0xffffff, { map: pave, roughness: 0.95 }), 0, 0, 0, undefined, false);
    const r = this.ribbon(pts, ROAD_HALF, 0.12);
    this.add(this.world, r.geo, mat(0xffffff, { map: asphalt, roughness: 0.9 }), 0, 0, 0, undefined, false);
    // dashed centre line
    const { c, g } = canvas(64, 8);
    g.fillStyle = "#f4f1e6";
    g.fillRect(0, 0, 36, 8);
    const dash = tex(c);
    dash.wrapS = THREE.RepeatWrapping;
    dash.repeat.set(1 / 6, 1);
    const d = this.ribbon(pts, 0.08, 0.13);
    this.add(this.world, d.geo, new THREE.MeshStandardMaterial({ map: dash, transparent: true, alphaTest: 0.5, roughness: 0.6 }), 0, 0, 0, undefined, false);
    // kerb strips on both edges of the carriageway
    for (const s of [-1, 1]) {
      const kp = pts.map((q, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
        return new THREE.Vector3(q.x - (tz / l) * ROAD_HALF * s, 0, q.z + (tx / l) * ROAD_HALF * s);
      });
      this.add(this.world, this.ribbon(kp, 0.15, 0.16).geo, mat(0xe8e4da, { roughness: 0.8 }), 0, 0, 0, undefined, false);
    }
    // street lamps on the outer pavement, every ~24 m
    const pole = mat(0x2d3136, { roughness: 0.5, metalness: 0.6 });
    const head = this.glow(0xffe2b0, 0.15, 3);
    const lampGeo = new THREE.CylinderGeometry(0.07, 0.1, 7, 8);
    const armGeo = new THREE.BoxGeometry(1.4, 0.08, 0.08);
    const headGeo = new THREE.BoxGeometry(0.6, 0.12, 0.28);
    const L = curve.getLength();
    let k = 0;
    for (let t = 12; t < L - 10; t += 24, k++) {
      const q = curve.getPointAt(t / L), tg = curve.getTangentAt(t / L);
      let nx = -tg.z, nz = tg.x;
      const out = new THREE.Vector3(q.x + nx, 0, q.z + nz).distanceTo(CENTRE) > q.distanceTo(CENTRE) ? 1 : -1;
      nx *= out;
      nz *= out;
      const x = q.x + nx * (PAVEMENT_HALF - 0.6), z = q.z + nz * (PAVEMENT_HALF - 0.6);
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(nx, nz) + Math.PI / 2;
      this.add(g, lampGeo, pole, 0, 3.5, 0);
      this.add(g, armGeo, pole, 0.6, 6.95, 0);
      this.add(g, headGeo, head, 1.2, 6.88, 0, undefined, false);
      this.world.add(g);
      if (k % 3 === 0) {
        const l = new THREE.PointLight(0xffd9a0, 30, 22, 1.6);
        l.position.set(x - nx * 1.2, 6.6, z - nz * 1.2);
        l.visible = false;
        this.nightOnly.push(l);
        this.world.add(l);
      }
    }
  }

  private buildYard() {
    const shape = new THREE.Shape(YARD.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
    const asphalt = noiseTex("#44484d", ["#383c40", "#55595e", "#2d3034", "#62666b"], 16000, [1, 1], 9);
    this.add(this.world, geo, mat(0xffffff, { map: asphalt, roughness: 0.92 }), 0, 0.02, 0, undefined, false);
  }

  /** Stone wall with a railing around the yard; open at the gate; cypress hedge behind the stage. */
  private buildEdges() {
    const stone = noiseTex("#cdbf9f", ["#b7a985", "#ddd2b8", "#a59674"], 5000, [1, 1], 21);
    const wallMat = mat(0xffffff, { map: stone, roughness: 0.95 });
    const rail = mat(0x30353a, { roughness: 0.4, metalness: 0.7 });
    const n = YARD.length;
    const [c0, c1] = CYPRESS;
    for (let i = 0; i < n; i++) {
      if (i === GATE_EDGE) continue;
      const a = YARD[i], b = YARD[(i + 1) % n];
      const isCypress = Math.abs(a[1] - c0[1]) < 0.01 && Math.abs(b[1] - c1[1]) < 0.01;
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, yaw = -Math.atan2(dz, dx);
      if (isCypress) {
        const tree = mat(0x2f4a2a, { roughness: 1 });
        const r = rng(4);
        for (let t = 0.6; t < len; t += 1.25) {
          const h = 7 + r() * 2.5;
          this.add(this.world, new THREE.ConeGeometry(0.75, h, 9), tree, a[0] + (dx / len) * t, h / 2, a[1] + 0.9);
        }
        continue;
      }
      const w = this.add(this.world, new THREE.BoxGeometry(len + 0.4, 0.9, 0.4), wallMat, mx, 0.45, mz);
      w.rotation.y = yaw;
      const r = this.add(this.world, new THREE.BoxGeometry(len, 0.05, 0.05), rail, mx, 1.6, mz, undefined, false);
      r.rotation.y = yaw;
      for (let t = 0; t <= len; t += 2.5) this.add(this.world, new THREE.BoxGeometry(0.05, 0.7, 0.05), rail, a[0] + (dx / len) * t, 1.25, a[1] + (dz / len) * t, undefined, false);
    }
  }

  private buildGreen() {
    const grass = noiseTex("#6f9152", ["#5d7f44", "#86a565", "#4e6c3a"], 7000, [1, 1], 13);
    const m = mat(0xffffff, { map: grass, roughness: 1 });
    const shrub = mat(0x4d6e3a, { roughness: 1 });
    const r = rng(17);
    for (const poly of GREEN) {
      const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      g.computeVertexNormals();
      this.add(this.world, g, m, 0, 0, 0, undefined, false);
      // shrubs inside the patch
      const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
      for (let k = 0; k < 40; k++) {
        const x = Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs));
        const z = Math.min(...zs) + r() * (Math.max(...zs) - Math.min(...zs));
        if (!inPoly(x, z, poly) || !inPoly(x + 0.5, z, poly) || !inPoly(x - 0.5, z, poly)) continue;
        const s = 0.35 + r() * 0.45;
        const b = this.add(this.world, new THREE.IcosahedronGeometry(s, 1), shrub, x, 0.18 + s * 0.7, z);
        b.scale.y = 0.8;
      }
    }
  }

  /** Olive terraces and residential towers beyond the road, Sports Village to the north. Kept light. */
  private buildSurroundings() {
    const S = this.surround;
    const curve = this.roadCurve();
    const pts = curve.getSpacedPoints(220);
    const stone = noiseTex("#c9b994", ["#b3a37d", "#dacdaf", "#9f906c"], 5000, [1, 1], 31);
    stone.repeat.set(0.2, 1);
    const terrMat = mat(0xffffff, { map: stone, roughness: 1 });
    const soilMat = mat(0xae9c78, { roughness: 1 });
    const olive = mat(0x6f8358, { roughness: 1 });
    const trunk = mat(0x6a5844, { roughness: 1 });
    const outward = (i: number) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
      let nx = -tz / l, nz = tx / l;
      const q = pts[i];
      if (new THREE.Vector3(q.x + nx, 0, q.z + nz).distanceTo(CENTRE) < q.distanceTo(CENTRE)) {
        nx = -nx;
        nz = -nz;
      }
      return [nx, nz];
    };
    // four terraces stepping up away from the road
    const trees: THREE.Matrix4[] = [];
    const trunks: THREE.Matrix4[] = [];
    const r = rng(23);
    for (let k = 0; k < 4; k++) {
      const off = 9 + k * 7, y = 0.9 + k * 1.4;
      const line = pts.map((q, i) => {
        const [nx, nz] = outward(i);
        return new THREE.Vector3(q.x + nx * off, 0, q.z + nz * off);
      });
      const shelf = pts.map((q, i) => {
        const [nx, nz] = outward(i);
        return new THREE.Vector3(q.x + nx * (off + 3.5), 0, q.z + nz * (off + 3.5));
      });
      // retaining wall face (a vertical ribbon) + the level shelf behind it
      const wall = new THREE.BufferGeometry();
      const pos: number[] = [], idx: number[] = [];
      line.forEach((p, i) => {
        pos.push(p.x, y - 1.4, p.z, p.x, y, p.z);
        if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
      });
      wall.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      wall.setIndex(idx);
      wall.computeVertexNormals();
      const wm = this.add(S, wall, terrMat, 0, 0, 0, undefined, false);
      (wm.material as THREE.Material).side = THREE.DoubleSide;
      this.add(S, this.ribbon(shelf, 3.5, y).geo, soilMat, 0, 0, 0, undefined, false);
      for (let i = 2; i < shelf.length - 2; i += 3) {
        if (r() < 0.35) continue;
        const p = shelf[i];
        if (p.z < -40) continue;
        const s = 0.8 + r() * 0.5;
        trees.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, y + 1.6 * s, p.z), new THREE.Quaternion(), new THREE.Vector3(1.5 * s, 1.1 * s, 1.5 * s)));
        trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, y + 0.6 * s, p.z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
      }
    }
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), olive, trees.length);
    trees.forEach((m, i) => crowns.setMatrixAt(i, m));
    crowns.castShadow = true;
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6), trunk, trunks.length);
    trunks.forEach((m, i) => stems.setMatrixAt(i, m));
    S.add(crowns, stems);

    // residential towers higher up the hill (south and east), lit windows at night
    const { c, g } = canvas(128, 256);
    g.fillStyle = "#e6dfcf";
    g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 256; y += 21) for (let x = 8; x < 128; x += 20) {
      g.fillStyle = "#3d4b57";
      g.fillRect(x, y, 12, 13);
    }
    const day = tex(c, true, [2, 3]);
    const nc = canvas(128, 256);
    nc.g.fillStyle = "#000";
    nc.g.fillRect(0, 0, 128, 256);
    const rr = rng(41);
    for (let y = 8; y < 256; y += 21) for (let x = 8; x < 128; x += 20) {
      if (rr() < 0.45) {
        nc.g.fillStyle = rr() < 0.5 ? "#ffd590" : "#fff1d0";
        nc.g.fillRect(x, y, 12, 13);
      }
    }
    const lit = tex(nc.c, true, [2, 3]);
    const towerMat = new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0, roughness: 0.85 });
    this.glowMats.push({ m: towerMat, day: 0, night: 0.9 });
    const towers: [number, number, number, number, number][] = [
      [-38, 70, 14, 12, 26], [-22, 96, 16, 12, 33], [6, 108, 14, 14, 30], [40, 112, 18, 12, 36], [74, 98, 14, 14, 28],
      [100, 70, 12, 16, 31], [112, 36, 14, 12, 24], [118, 4, 16, 14, 34], [-48, 36, 12, 12, 22],
    ];
    for (const [x, z, w, d, h] of towers) {
      const t = this.add(S, new THREE.BoxGeometry(w, h, d), towerMat, x, h / 2 + 4, z);
      t.lookAt(CENTRE.x, h / 2 + 4, CENTRE.z);
      this.add(S, new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), mat(0xd8d0bf), x, h + 4.25, z).rotation.copy(t.rotation);
    }
    // Sports Village to the north: a pitch and a low clubhouse
    const pitch = canvas(256, 384);
    pitch.g.fillStyle = "#4f8a3f";
    pitch.g.fillRect(0, 0, 256, 384);
    pitch.g.strokeStyle = "#e8f2e0";
    pitch.g.lineWidth = 3;
    pitch.g.strokeRect(12, 12, 232, 360);
    pitch.g.beginPath();
    pitch.g.moveTo(12, 192);
    pitch.g.lineTo(244, 192);
    pitch.g.stroke();
    pitch.g.beginPath();
    pitch.g.arc(128, 192, 34, 0, Math.PI * 2);
    pitch.g.stroke();
    const pm = this.add(S, new THREE.PlaneGeometry(40, 60), mat(0xffffff, { map: tex(pitch.c), roughness: 0.95 }), 33, 0.03, -42, undefined, false);
    pm.rotation.x = -Math.PI / 2;
    pm.rotation.z = Math.PI / 2;
    this.add(S, new THREE.BoxGeometry(26, 5, 8), mat(0xe9e4d8, { roughness: 0.8 }), 29, 2.5, -10);
    this.add(S, new THREE.BoxGeometry(27, 0.4, 9), mat(0x8c8476), 29, 5.2, -10);
  }

  // ------------------------------------------------------------------ booths, kiosks, media, sponsor
  private buildBooths() {
    const place = (id: string, root: THREE.Group, x: number, z: number, rot: number, w: number, d: number, kind: string) => {
      root.position.set(x, 0.02, z);
      root.rotation.y = rot * DEG;
      root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.userData.zone = id;
          this.pick.push(o);
        }
      });
      this.booths.add(root);
      this.places.set(id, { x, z, w, d, rot, h: 5.0, kind });
    };
    // Framed booths (Dec 2026): the solid side wall goes on each booth's west end, so the east ends of the rows,
    // the premium corners, stay open to the east aisle. Local +x points west when the booth faces north.
    const westWall = (rot: number) => (Math.cos(rot * DEG) >= 0 ? "left" : "right") as "left" | "right";
    for (const bd of BOOTHS) place(bd.id, buildStandardBooth({ code: bd.code, width: bd.w, kind: bd.kind, style: "portal", wallSide: westWall(bd.rot), cars: THREE_CAR.has(bd.id) ? 3 : 2 }), bd.x, bd.z, bd.rot, bd.w, bd.d, "booth");
    // media and sponsor meet at the north-east corner: both keep their wall at the north end
    place("media", buildStandardBooth({ code: "MEDIA", width: 12, kind: "media", style: "portal", wallSide: "left" }), MEDIA.x, MEDIA.z, MEDIA.rot, 12, 5, "booth");
    place("sponsor", buildStandardBooth({ code: "SPONSOR", width: 12, kind: "sponsor", style: "portal", wallSide: "left" }), SPONSOR.x, SPONSOR.z, SPONSOR.rot, 12, 5, "booth");
    this.booths.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && typeof m.userData?.day === "number") this.glowMats.push({ m, day: m.userData.day, night: m.userData.night });
    });
  }

  /** Bank kiosk: local x along the wall (`along`), local z out from the wall (front faces +z). */
  private buildKiosks() {
    // Same language as the booths: Night frame, chamfered front beam with the sign, bank-blue LED outline,
    // Ocean back wall with a screen, a short roof over the back half, a light floor.
    const night = mat(0x03121a, { roughness: 0.5 });
    const ocean = mat(0x062a33, { roughness: 0.55 });
    const white = mat(0xf2f4f5, { roughness: 0.45 });
    const floor = mat(0xc4c9ce, { roughness: 0.3 });
    const blue = this.glow(BANK_COLOR, 0.9, 1.6);
    const seat = mat(0x062a33, { roughness: 0.85 });
    const screen = this.glow(0x1d5aa8, 0.5, 1.2);
    const H = 2.95, canT = 0.45, ch = 0.22, f = 0.1;
    for (const k of KIOSKS) {
      const g = this.placed(k.x, k.z, k.rot);
      const w = k.along, d = k.deep, id = k.id;
      const clear = H - canT - f;
      this.add(g, rbox(w, f, d, 0.03), night, 0, f / 2, 0, id);
      this.add(g, new THREE.BoxGeometry(w - 0.06, 0.01, d - 0.06), floor, 0, f + 0.005, 0, id, false);
      this.add(g, new THREE.BoxGeometry(w, 0.035, 0.035), blue, 0, f - 0.02, d / 2 + 0.01, undefined, false);
      this.add(g, rbox(w, clear, 0.16, 0.03), ocean, 0, f + clear / 2, -d / 2 + 0.08, id);
      this.add(g, new THREE.PlaneGeometry(Math.min(2.2, w - 0.8), 1.1), screen, 0, f + 1.55, -d / 2 + 0.17, id, false);
      for (const sx of [-1, 1]) this.add(g, new THREE.BoxGeometry(0.12, clear, 0.12), night, sx * (w / 2 - 0.06), f + clear / 2, d / 2 - 0.06, id);
      // chamfered front beam
      const prof = new THREE.Shape([
        new THREE.Vector2(-w / 2, H - canT), new THREE.Vector2(w / 2, H - canT), new THREE.Vector2(w / 2, H - ch),
        new THREE.Vector2(w / 2 - ch, H), new THREE.Vector2(-w / 2 + ch, H), new THREE.Vector2(-w / 2, H - ch),
      ]);
      const beam = new THREE.ExtrudeGeometry(prof, { depth: 0.5, bevelEnabled: false });
      beam.translate(0, 0, d / 2 - 0.5);
      this.add(g, beam, night, 0, 0, 0, id);
      for (const sx of [-1, 1]) this.add(g, new THREE.BoxGeometry(0.12, 0.25, d - 0.5), night, sx * (w / 2 - 0.06), H - canT + 0.125, -0.25, id);
      this.add(g, new THREE.BoxGeometry(w - 0.24, 0.12, d / 2), night, 0, H - canT + 0.06, -d / 4, id);
      const sign = this.add(g, rbox(w - 2 * ch - 0.1, canT - 0.12, 0.04, 0.01), night, 0, H - canT / 2 - 0.01, d / 2 + 0.02, id, false);
      sign.userData.sign = k.code;
      // LED outline: around the beam's front and down both posts
      const z = d / 2 + 0.03;
      const pts: [number, number][] = [[-w / 2 + 0.02, f], [-w / 2 + 0.02, H - ch], [-w / 2 + ch, H - 0.02], [w / 2 - ch, H - 0.02], [w / 2 - 0.02, H - ch], [w / 2 - 0.02, f]];
      for (let i = 1; i < pts.length; i++) {
        const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
        const m = this.add(g, new THREE.BoxGeometry(Math.hypot(x2 - x1, y2 - y1), 0.035, 0.035), blue, (x1 + x2) / 2, (y1 + y2) / 2, z, undefined, false);
        m.rotation.z = Math.atan2(y2 - y1, x2 - x1);
      }
      // desk and two customer seats
      this.add(g, rbox(1.8, 0.95, 0.6, 0.04), white, 0, f + 0.475, -0.6, id);
      this.add(g, new THREE.BoxGeometry(1.82, 0.04, 0.62), blue, 0, f + 0.97, -0.6, undefined, false);
      for (const sx of [-0.5, 0.5]) this.add(g, rbox(0.5, 0.48, 0.5, 0.08), seat, sx, f + 0.24, 0.5, id);
      this.places.set(id, { x: k.x, z: k.z, w: k.along, d: k.deep, rot: k.rot, h: 3.6, kind: "bank" });
    }
  }

  // ------------------------------------------------------------------ stage, seats, gate
  private ledTexture() {
    const { c, g } = canvas(1024, 384);
    const gr = g.createLinearGradient(0, 0, 1024, 384);
    gr.addColorStop(0, "#0b2a2a");
    gr.addColorStop(0.5, "#123c1c");
    gr.addColorStop(1, "#0b1830");
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 384);
    g.strokeStyle = "rgba(182,242,58,.35)";
    g.lineWidth = 2;
    for (let i = 0; i < 1024; i += 32) {
      g.beginPath();
      g.moveTo(i, 384);
      g.lineTo(512, 120);
      g.stroke();
    }
    return { c, g };
  }

  private buildStage() {
    const g = this.placed(STAGE.x, STAGE.z, STAGE.rot);
    const { w, d } = STAGE;
    const deck = mat(0x15181c, { roughness: 0.6 });
    const truss = mat(0xb8bec4, { roughness: 0.35, metalness: 0.9 });
    this.add(g, rbox(w, 1.1, d, 0.04), deck, 0, 0.55, 0, "stage");
    this.add(g, new THREE.BoxGeometry(w, 0.05, 0.05), this.glow(LIME, 0.6, 2.4), 0, 1.08, d / 2 + 0.02, undefined, false);
    // steps on both sides at the front
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) this.add(g, new THREE.BoxGeometry(1.2, 0.35 * (i + 1), 0.35), deck, sx * (w / 2 + 0.6), 0.175 * (i + 1), d / 2 - 0.5 - i * 0.35, "stage");
    // LED wall at the back
    this.ledCanvas = this.ledTexture();
    this.ledTex = tex(this.ledCanvas.c);
    const led = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: this.ledTex, emissiveIntensity: 0.9, roughness: 0.3 });
    this.glowMats.push({ m: led, day: 0.9, night: 1.6 });
    this.add(g, rbox(w - 1, 4.4, 0.3, 0.03), deck, 0, 1.1 + 2.3, -d / 2 + 0.2, "stage");
    this.add(g, new THREE.PlaneGeometry(w - 1.3, 4.1), led, 0, 1.1 + 2.3, -d / 2 + 0.36, "stage", false);
    // truss frame with spots
    const H = 7.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.add(g, new THREE.BoxGeometry(0.3, H, 0.3), truss, sx * (w / 2 + 0.2), H / 2, sz * (d / 2 + 0.2));
    for (const sz of [-1, 1]) this.add(g, new THREE.BoxGeometry(w + 0.7, 0.3, 0.3), truss, 0, H, sz * (d / 2 + 0.2));
    for (const sx of [-1, 1]) this.add(g, new THREE.BoxGeometry(0.3, 0.3, d + 0.7), truss, sx * (w / 2 + 0.2), H, 0);
    const spotHead = this.glow(0xfff4dd, 0.2, 3);
    for (let i = 0; i < 6; i++) {
      const s = this.add(g, new THREE.CylinderGeometry(0.14, 0.2, 0.4, 12), spotHead, -w / 2 + 1 + i * ((w - 2) / 5), H - 0.35, d / 2 + 0.2, undefined, false);
      s.rotation.x = 0.6;
    }
    const spot = new THREE.SpotLight(0xfff1d6, 260, 30, 0.75, 0.6, 1.5);
    spot.position.set(STAGE.x, H, STAGE.z - d / 2 - 2);
    spot.target.position.set(STAGE.x, 1, STAGE.z);
    spot.visible = false;
    this.nightOnly.push(spot);
    this.world.add(spot, spot.target);
    this.places.set("stage", { x: STAGE.x, z: STAGE.z, w, d, rot: STAGE.rot, h: 9.2, kind: "stage" });
  }
  private ledCanvas: { c: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;
  private ledTex: THREE.CanvasTexture | null = null;

  /** The show car's runway (رمبة): an inclined platform down the middle of the audience, rising to stage level. */
  private buildRunway() {
    const R = RUNWAY, L = R.z1 - R.z0, dh = R.h1 - R.h0, slope = Math.atan2(dh, L);
    const body = mat(0x03121a, { roughness: 0.4, metalness: 0.2 });
    const lime = this.glow(LIME, 0.9, 0.9);
    // side profile (z, y) extruded across the runway's width
    const prof = new THREE.Shape([new THREE.Vector2(R.z0, 0), new THREE.Vector2(R.z1, 0), new THREE.Vector2(R.z1, R.h1), new THREE.Vector2(R.z0, R.h0)]);
    const geo = new THREE.ExtrudeGeometry(prof, { depth: R.w, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2);
    geo.translate(R.x + R.w / 2, 0.02, 0);
    this.add(this.world, geo, body, 0, 0, 0, "stage");
    // glossy deck on the slope
    const top = this.add(this.world, new THREE.PlaneGeometry(R.w - 0.12, Math.hypot(L, dh) - 0.08), mat(0x0d1a20, { roughness: 0.42, metalness: 0.25 }), R.x, 0.025 + (R.h0 + R.h1) / 2, (R.z0 + R.z1) / 2, "stage", false);
    top.rotation.x = -Math.PI / 2 - slope;
    // lime LED along both top edges and across the low end
    for (const sx of [-1, 1]) {
      const e = this.add(this.world, new THREE.BoxGeometry(0.05, 0.05, Math.hypot(L, dh)), lime, R.x + sx * (R.w / 2 - 0.02), 0.03 + (R.h0 + R.h1) / 2, (R.z0 + R.z1) / 2, undefined, false);
      e.rotation.x = -slope;
    }
    this.add(this.world, new THREE.BoxGeometry(R.w, 0.05, 0.05), lime, R.x, R.h0 + 0.02, R.z0 + 0.03, undefined, false);
    // the car's place: a dashed footprint on the slope, read from the side, with two wheel stops
    const { c, g } = canvas(440, 1000);
    g.strokeStyle = "#B6F23A";
    g.lineWidth = 14;
    g.setLineDash([46, 28]);
    g.beginPath();
    g.roundRect(14, 14, 412, 972, 90);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#B6F23A";
    g.save();
    g.translate(220, 500);
    g.rotate(-Math.PI / 2);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 110px ${this.opts.fonts.latin}, sans-serif`;
    g.fillText("SHOW CAR", 0, -70);
    g.font = `700 90px ${this.opts.fonts.arabic}, sans-serif`;
    g.fillText("سيارة العرض", 0, 70);
    g.restore();
    g.beginPath();
    g.moveTo(220, 960);
    g.lineTo(170, 890);
    g.lineTo(270, 890);
    g.closePath();
    g.fill();
    const fpMat = new THREE.MeshStandardMaterial({ map: tex(c), emissive: 0xffffff, emissiveMap: tex(c), emissiveIntensity: 0.5, transparent: true, depthWrite: false });
    this.glowMats.push({ m: fpMat, day: 0.5, night: 0.9 });
    const hAt = (z: number) => R.h0 + (dh * (z - R.z0)) / L;
    const fp = this.add(this.world, new THREE.PlaneGeometry(2.15, 4.9), fpMat, R.x, 0.03 + hAt(R.carZ), R.carZ, undefined, false);
    fp.rotation.x = -Math.PI / 2 - slope;
    for (const sx of [-1, 1]) {
      const z = R.carZ + 2.55;
      const stop = this.add(this.world, rbox(0.5, 0.12, 0.25, 0.04), mat(0xb6f23a, { roughness: 0.5 }), R.x + sx * 0.8, 0.08 + hAt(z), z);
      stop.rotation.x = -slope;
    }
    // at night a spot from the stage truss picks out the car
    const spot = new THREE.SpotLight(0xfff3e0, 160, 22, 0.32, 0.5, 1.4);
    spot.position.set(R.x + 3, 7, R.z1 - 0.5);
    spot.target.position.set(R.x, hAt(R.carZ), R.carZ);
    spot.visible = false;
    this.nightOnly.push(spot);
    this.world.add(spot, spot.target);
  }

  private buildSeats() {
    const seatGeo = rbox(0.46, 0.08, 0.44, 0.03);
    const backGeo = rbox(0.46, 0.42, 0.06, 0.03);
    const legGeo = new THREE.BoxGeometry(0.04, 0.44, 0.4);
    const vip = mat(0x1fb8a8, { roughness: 0.7 });
    const std = mat(0x8e98a2, { roughness: 0.7 });
    const legM = mat(0x2a2e33, { roughness: 0.5, metalness: 0.6 });
    const groups = [SEATS.filter((s) => s[2] < 2), SEATS.filter((s) => s[2] >= 2)];
    groups.forEach((list, gi) => {
      const m = gi === 0 ? vip : std;
      const seat = new THREE.InstancedMesh(seatGeo, m, list.length);
      const back = new THREE.InstancedMesh(backGeo, m, list.length);
      const leg = new THREE.InstancedMesh(legGeo, legM, list.length * 2);
      const M = new THREE.Matrix4();
      list.forEach(([x, z], i) => {
        // the audience faces south, to the stage: backrest on the north side
        seat.setMatrixAt(i, M.makeTranslation(x, 0.46, z));
        back.setMatrixAt(i, M.makeTranslation(x, 0.7, z - 0.2));
        leg.setMatrixAt(i * 2, M.makeTranslation(x - 0.2, 0.22, z));
        leg.setMatrixAt(i * 2 + 1, M.makeTranslation(x + 0.2, 0.22, z));
      });
      for (const im of [seat, back, leg]) {
        im.castShadow = true;
        im.receiveShadow = true;
        this.world.add(im);
      }
    });
  }

  private buildGate() {
    const [[ax, az], [bx, bz]] = GATE;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = -Math.atan2(bz - az, bx - ax);
    const g = new THREE.Group();
    g.position.set(mx, 0, mz);
    g.rotation.y = yaw;
    this.world.add(g);
    const dark = mat(0x0e1216, { roughness: 0.45 });
    const lime = this.glow(LIME, 0.9, 1.5);
    for (const s of [-1, 1]) {
      this.add(g, rbox(0.9, 6.2, 0.9, 0.06), dark, (s * (len + 0.9)) / 2, 3.1, 0, "gate");
      this.add(g, new THREE.BoxGeometry(0.06, 5.6, 0.92), lime, (s * (len + 0.9)) / 2 - s * 0.46, 3.1, 0, undefined, false);
    }
    this.add(g, rbox(len + 1.8, 1.3, 0.7, 0.06), dark, 0, 6.6, 0, "gate");
    this.gateGroup = g;
    // ticket desks just inside (west of the opening) and a line of bollards splitting in / out
    const white = mat(0xf2f4f5, { roughness: 0.45 });
    for (const s of [-1, 1]) {
      this.add(g, rbox(1.8, 1.05, 0.7, 0.05), white, s * 2.6, 0.55, 2.4, "gate");
      this.add(g, new THREE.BoxGeometry(1.82, 0.05, 0.72), lime, s * 2.6, 1.08, 2.4, undefined, false);
    }
    for (let x = -0.3; x <= 0.3; x += 0.6) for (let t = 0; t < 4; t++) this.add(g, new THREE.CylinderGeometry(0.06, 0.06, 1, 8), dark, x, 0.5, 1 + t * 1.6);
    this.places.set("gate", { x: mx, z: mz, w: len, d: 2, rot: yaw / DEG, h: 8.4, kind: "gate" });
  }
  private gateGroup: THREE.Group | null = null;

  /** Visitor route: lime chevrons that pulse in the walking direction. */
  private buildRoute() {
    const { c, g } = canvas(128, 128);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(20, 34);
    g.lineTo(64, 78);
    g.lineTo(108, 34);
    g.lineTo(108, 62);
    g.lineTo(64, 106);
    g.lineTo(20, 62);
    g.closePath();
    g.fill();
    const t = tex(c);
    const geo = new THREE.PlaneGeometry(0.8, 0.8);
    let i = 0;
    for (const path of [ROUTE, ...SPURS]) {
      for (let s = 1; s < path.length; s++) {
        const [x0, z0] = path[s - 1], [x1, z1] = path[s];
        const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
        for (let d = 0.8; d < len; d += 1.8, i++) {
          const m = new THREE.MeshStandardMaterial({ color: 0x0b0e10, emissive: LIME, emissiveMap: t, alphaMap: t, transparent: true, depthWrite: false, emissiveIntensity: 0.6 });
          m.userData.i = i;
          this.flow.push(m);
          const ch = new THREE.Mesh(geo, m);
          ch.rotation.x = -Math.PI / 2;
          ch.rotation.z = Math.atan2(ux, uz) + Math.PI; // texture points "down" the plane = along +z after the tilt
          ch.position.set(x0 + ux * d, 0.05, z0 + uz * d);
          this.routeGroup.add(ch);
        }
      }
    }
  }

  /** Festoon lights over the aisles for the evening. */
  private buildYardLights() {
    const pole = mat(0x2d3136, { roughness: 0.5, metalness: 0.6 });
    const bulb = new THREE.MeshStandardMaterial({ color: 0xf6f1e4, emissive: 0xffd590, emissiveIntensity: 0.05, roughness: 0.3 });
    this.glowMats.push({ m: bulb, day: 0.05, night: 3.2 });
    const posts: [number, number][] = [[8.5, 10.6], [27, 10.6], [47, 10.6], [8.8, 25.7], [27.5, 25.7], [46.5, 25.7], [10.5, 44.2], [27, 44.2], [44, 44.2]];
    for (const [x, z] of posts) {
      this.add(this.world, new THREE.CylinderGeometry(0.06, 0.08, 6, 8), pole, x, 3, z);
      const l = new THREE.PointLight(0xffd8a0, 40, 20, 1.5);
      l.position.set(x, 5.6, z);
      l.visible = false;
      this.nightOnly.push(l);
      this.world.add(l);
    }
    // strings between posts along each aisle
    const bulbGeo = new THREE.SphereGeometry(0.07, 8, 6);
    for (let r = 0; r < 3; r++) {
      for (let p = 0; p < 2; p++) {
        const [x0, z0] = posts[r * 3 + p], [x1, z1] = posts[r * 3 + p + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        const wire: THREE.Vector3[] = [];
        for (let t = 0; t <= len; t += 1.1) {
          const f = t / len, sag = Math.sin(f * Math.PI) * 0.8;
          const p = new THREE.Vector3(x0 + (x1 - x0) * f, 5.9 - sag, z0 + (z1 - z0) * f);
          wire.push(p);
          if (t > 0.3) this.add(this.world, bulbGeo, bulb, p.x, p.y - 0.1, p.z, undefined, false);
        }
        this.add(this.world, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 40, 0.015, 4), pole, 0, 0, 0, undefined, false);
      }
    }
  }

  // ------------------------------------------------------------------ signs, pins, selection
  private buildSigns() {
    const l = this.opts.locale;
    // kiosk fascias
    this.world.traverse((o) => {
      const code = o.userData.sign as string | undefined;
      if (!code) return;
      const t = this.signTexture(`${code}  ·  ${l === "ar" ? "بنك" : "Bank"}`, "", 512, 96, "#0d1217", BANK_COLOR);
      const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.5 });
      this.glowMats.push({ m, day: 0.35, night: 1 });
      const mesh = o as THREE.Mesh;
      const geo = (mesh.geometry as RoundedBoxGeometry).parameters;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(geo.width - 0.06, geo.height - 0.06), m);
      p.position.z = geo.depth / 2 + 0.005;
      mesh.add(p);
    });
    // gate sign, both faces
    if (this.gateGroup) {
      const [main, sub] = l === "ar" ? ["أسبوع فلسطين للسيارات 2027", "2–5 حزيران · السيارات الكهربائية وحلول الشحن"] : ["Palestine Cars Week 2027", "2–5 June · Electric Vehicles & Charging Solutions"];
      const t = this.signTexture(main, sub, 2048, 256);
      const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.45 });
      this.glowMats.push({ m, day: 0.45, night: 1.1 });
      const len = Math.hypot(GATE[1][0] - GATE[0][0], GATE[1][1] - GATE[0][1]) + 1.6;
      for (const s of [1, -1]) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.15), m);
        p.position.set(0, 6.6, s * 0.36);
        if (s < 0) p.rotation.y = Math.PI;
        this.gateGroup.add(p);
      }
    }
    // stage LED: event title
    if (this.ledCanvas && this.ledTex) {
      const { g } = this.ledCanvas;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#ffffff";
      this.fitText(g, "PALESTINE CARS WEEK 2027", 800, 70, 900);
      g.fillText("PALESTINE CARS WEEK 2027", 512, 160);
      g.fillStyle = "#B6F23A";
      this.fitText(g, "أسبوع فلسطين للسيارات", 800, 64, 900);
      g.fillText("أسبوع فلسطين للسيارات", 512, 250);
      this.ledTex.needsUpdate = true;
    }
  }

  private buildPins() {
    const l = this.opts.locale;
    for (const z of YARD_ZONES) {
      const p = this.places.get(z.id);
      if (!p) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.className = `venue-pin venue-pin--${z.group}${z.kind ? ` venue-pin--${z.kind}` : ""}`;
      el.style.setProperty("--pin", z.swatch);
      el.setAttribute("aria-label", z.name[l]);
      const tag = document.createElement("span");
      tag.className = "venue-pin__tag";
      tag.textContent = z.tag;
      const name = document.createElement("span");
      name.className = "venue-pin__name";
      name.textContent = z.name[l];
      el.append(tag, name);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        this.opts.onSelect(z.id);
      });
      const obj = new CSS2DObject(el);
      obj.position.set(p.x, p.h, p.z);
      this.pinGroup.add(obj);
      this.pins.set(z.id, el);
    }
  }

  private buildSelection() {
    const group = new THREE.Group();
    group.visible = false;
    const m = new THREE.MeshBasicMaterial({ color: 0xb6f23a, transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < 4; i++) group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.18), m));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.1, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2;
    group.add(fill);
    this.world.add(group);
    this.sel = { group, mat: m };
  }

  private placeSelection(p: { x: number; z: number; w: number; d: number; rot: number }) {
    if (!this.sel) return;
    const { group } = this.sel;
    group.position.set(p.x, 0.2, p.z);
    group.rotation.y = p.rot * DEG;
    const w = p.w + 0.7, d = p.d + 0.7;
    const [a, b, c, e, fill] = group.children as THREE.Mesh[];
    a.scale.x = w;
    a.position.set(0, 0, -d / 2);
    b.scale.x = w;
    b.position.set(0, 0, d / 2);
    c.scale.x = d;
    c.position.set(-w / 2, 0, 0);
    c.rotation.y = Math.PI / 2;
    e.scale.x = d;
    e.position.set(w / 2, 0, 0);
    e.rotation.y = Math.PI / 2;
    fill.scale.set(w, d, 1);
    group.visible = true;
  }

  // ------------------------------------------------------------------ camera
  private viewPose(k: ViewKey) {
    const p = this.viewPoseRaw(k);
    const host = this.cv.parentElement as HTMLElement;
    const aspect = host.clientWidth / Math.max(1, host.clientHeight);
    const zoom = aspect < 1 ? Math.min(1.75, 0.95 / aspect) : 1;
    if (zoom > 1 && k !== "seats" && k !== "gate") p.pos.sub(p.target).multiplyScalar(zoom).add(p.target);
    return p;
  }

  private viewPoseRaw(k: ViewKey) {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    switch (k) {
      case "top":
        return { target: V(29, 0, 33), pos: V(29, 118, 33.01) };
      case "gate":
        // standing just outside the entrance, looking in
        return { target: V(34, 2.4, 38), pos: V(70, 3.4, 46.5) };
      case "seats":
        // from the back of the audience, looking at the stage
        return { target: V(25.8, 2.6, 60), pos: V(25.8, 4.2, 43.5) };
      default: {
        const host = this.cv.parentElement as HTMLElement;
        // portrait: steeper and from the south so the yard fills the width
        if (host.clientWidth < host.clientHeight) return { target: V(29, 0, 36), pos: V(50, 62, 92) };
        return { target: V(29, 0, 30), pos: V(82, 46, 78) };
      }
    }
  }

  private flyTo(pos: THREE.Vector3, target: THREE.Vector3, dur: number) {
    this.tween = { p0: this.camera.position.clone(), p1: pos, t0: this.controls.target.clone(), t1: target, start: performance.now(), dur: dur * 1000 };
  }

  private bindPicking() {
    const el = this.cv;
    const ray = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
        down = null;
        return;
      }
      down = null;
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
      const hit = ray.intersectObjects(this.pick, false).find((h) => h.object.userData.zone);
      this.opts.onSelect(hit ? (hit.object.userData.zone as string) : null);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    this.disposers.push(() => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
    });
  }

  private fit() {
    const host = this.cv.parentElement as HTMLElement;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    const inset = w > 900 && !this.render ? 400 : 0; // desktop: the menu covers one side
    if (inset) this.camera.setViewOffset(w + inset, h, this.opts.locale === "ar" ? 0 : inset, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ time of day + frame
  private applyTime() {
    const n = this.night;
    this.scene.background = n ? this.bgNight : this.bgDay;
    this.scene.fog = new THREE.Fog(n ? 0x0a1424 : 0xdfe8ee, n ? 120 : 180, n ? 380 : 520);
    this.scene.environmentIntensity = n ? 0.1 : 0.45;
    this.hemi.intensity = n ? 0.12 : 0.45;
    this.sun.intensity = n ? 0.12 : 2.4;
    this.sun.color.set(n ? 0x9db4ff : 0xfff0dc);
    this.renderer.toneMappingExposure = n ? 1.05 : 0.95;
    this.nightOnly.forEach((l) => (l.visible = n));
    this.glowMats.forEach(({ m, day, night }) => (m.emissiveIntensity = n ? night : day));
    setBoothNight(this.booths, n);
    this.bloom.strength = n ? 0.75 : 0.12;
    this.bloom.threshold = n ? 0.85 : 1.0;
  }

  private paused = false;
  private virtualTime = 0;

  private tick() {
    if (this.paused) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.tween) {
      const tw = this.tween;
      const t = Math.min(1, (performance.now() - tw.start) / tw.dur), k = ease(t);
      this.camera.position.lerpVectors(tw.p0, tw.p1, k);
      this.controls.target.lerpVectors(tw.t0, tw.t1, k);
      if (t >= 1) this.tween = null;
    }
    this.controls.update();
    this.draw(dt, performance.now() / 1000);
    this.labels.render(this.scene, this.camera);
  }

  private draw(dt: number, time: number) {
    const base = this.night ? 0.7 : 0.45, peak = this.night ? 3 : 1.3;
    for (const m of this.flow) {
      const ph = (((time * 6 - (m.userData.i as number) * 0.5) % 12) + 12) % 12;
      m.emissiveIntensity = base + peak * Math.max(0, 1 - ph / 2.5);
    }
    if (this.sel?.group.visible) this.sel.mat.opacity = 0.55 + 0.4 * Math.sin(time * 4);
    this.composer.render(dt);
  }
}

function inPoly(x: number, z: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
