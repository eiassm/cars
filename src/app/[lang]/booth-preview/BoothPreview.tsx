"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildStandardBooth, setBoothNight, type BoothSpec } from "@/components/venue/standardBooth";

// The lower island from floor plan v17: two rows back to back, 9 + 12 + 12 m, west to east.
const NORTH: BoothSpec[] = [
  { code: "P09", width: 9, kind: "small" },
  { code: "P08", width: 12, kind: "standard" },
  { code: "PR04", width: 12, kind: "premium" },
];
const SOUTH: BoothSpec[] = [
  { code: "P11", width: 9, kind: "small" },
  { code: "P10", width: 12, kind: "standard" },
  { code: "PR05", width: 12, kind: "premium" },
];

const VIEWS: Record<string, [number, number, number, number, number, number]> = {
  front: [6, 9, 22, 6, 1, 0],
  corner: [26, 11, 17, 13, 1, 0],
  booth: [21, 3.2, 8.5, 21, 1.6, -2.5],
  hero: [31, 2.6, 14, 19.5, 2.0, 2.6],
  facing: [10.5, 2.3, 15.5, 10.5, 2.0, 2.5],
  aerial: [-8, 11, 20, 10, 1, 0],
  top: [12, 34, 0.1, 12, 0, 0],
};

export function BoothPreview() {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ night: (v: boolean) => void; view: (k: string) => void } | null>(null);
  const [night, setNight] = useState(false);

  useEffect(() => {
    const el = host.current!;
    const q = new URLSearchParams(location.search);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / el.clientHeight, 0.1, 400);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.48;

    // asphalt yard with a white aisle line
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3a3e43, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const island = new THREE.Group();
    const row = (specs: BoothSpec[], z: number, facing: 1 | -1) => {
      let x = 0;
      for (const s of specs) {
        const b = buildStandardBooth({ ...s, style: q.get("style") === "halfroof" ? "halfroof" : "portal", wallSide: facing === -1 ? "right" : "left" });
        b.position.set(x + s.width / 2, 0, z);
        if (facing === -1) {
          b.rotation.y = Math.PI;
        }
        island.add(b);
        x += s.width;
      }
    };
    row(NORTH, -2.5, -1); // north row faces the north aisle
    row(SOUTH, 2.5, 1); // south row faces the south aisle
    island.position.x = -16.5 + 12;
    scene.add(island);

    const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    sun.position.set(-18, 30, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x30343a, 0.6);
    scene.add(hemi);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(el.clientWidth, el.clientHeight), 0.2, 0.4, 1.0);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const setNightMode = (v: boolean) => {
      scene.background = new THREE.Color(v ? 0x0b1220 : 0xbfd8ee);
      scene.fog = new THREE.Fog(v ? 0x0b1220 : 0xbfd8ee, 60, 160);
      sun.intensity = v ? 0.2 : 1.7;
      hemi.intensity = v ? 0.15 : 0.35;
      scene.environmentIntensity = v ? 0.12 : 0.45;
      bloom.strength = v ? 0.45 : 0.08;
      renderer.toneMappingExposure = v ? 1 : 0.9;
      setBoothNight(island, v);
    };
    const setView = (k: string) => {
      const v = VIEWS[k] ?? VIEWS.corner;
      camera.position.set(v[0], v[1], v[2]);
      controls.target.set(v[3], v[4], v[5]);
      controls.update();
    };
    api.current = { night: setNightMode, view: setView };
    setNightMode(q.get("night") === "1");
    setView(q.get("view") ?? "corner");

    let raf = 0;
    const tick = () => {
      controls.update();
      composer.render();
      raf = requestAnimationFrame(tick);
    };
    document.fonts.ready.then(() => tick());
    const onResize = () => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      composer.setSize(el.clientWidth, el.clientHeight);
    };
    addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      <div style={{ position: "absolute", left: 16, top: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
        {Object.keys(VIEWS).map((k) => (
          <button key={k} onClick={() => api.current?.view(k)} style={btn}>
            {k}
          </button>
        ))}
        <button
          onClick={() => {
            setNight(!night);
            api.current?.night(!night);
          }}
          style={btn}
        >
          {night ? "day" : "night"}
        </button>
      </div>
    </div>
  );
}

const btn: React.CSSProperties = { background: "#0e1114", color: "#fff", border: "1px solid #333", borderRadius: 8, padding: "8px 14px", font: "600 14px system-ui" };
