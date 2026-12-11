"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { SCENE } from "./palette";

/**
 * "Panorama" — scena WebGL procedurale del brand.
 * Sei crinali di colline a profondità diverse (prospettiva aerea),
 * cipressi sul crinale, sole/luna con alone, stelle di notte e,
 * in primo piano, l'arco del casale in vetro: il simbolo Costanorama
 * reso tridimensionale. Lo scroll porta la camera ATTRAVERSO l'arco.
 */

export interface HeroSceneState {
  /** avanzamento dello scroll dell'hero, 0 → 1 */
  progress: number;
  /** puntatore normalizzato −1 → 1 */
  pointer: { x: number; y: number };
}

const W = 170;
const LAYERS = [
  { z: -46, base: 4.2, amp: 2.4, seed: 1.7 },
  { z: -34, base: 2.6, amp: 2.0, seed: 4.1 },
  { z: -24, base: 1.0, amp: 1.7, seed: 2.3 },
  { z: -15, base: -0.6, amp: 1.4, seed: 7.9 },
  { z: -8, base: -2.0, amp: 1.1, seed: 5.2 },
  { z: -2.5, base: -3.1, amp: 0.8, seed: 3.6 },
];

function ridge(x: number, layer: (typeof LAYERS)[number]) {
  const s = layer.seed;
  return (
    layer.base +
    layer.amp *
      (0.55 * Math.sin(x * 0.055 + s) + 0.3 * Math.sin(x * 0.12 + s * 2.1) + 0.15 * Math.sin(x * 0.31 + s * 3.7) + 0.06 * Math.sin(x * 0.9 + s))
  );
}

function hillGeometry(layer: (typeof LAYERS)[number]) {
  const shape = new THREE.Shape();
  const steps = 220;
  shape.moveTo(-W / 2, -30);
  for (let i = 0; i <= steps; i++) {
    const x = -W / 2 + (W * i) / steps;
    shape.lineTo(x, ridge(x, layer));
  }
  shape.lineTo(W / 2, -30);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 1);
}

/** Profilo "a fiamma" del cipresso toscano, ruotato attorno all'asse. */
function cypressGeometry() {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = 0.32 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.9) * (1 - 0.25 * t);
    pts.push(new THREE.Vector2(Math.max(r, 0.001), t * 2.6));
  }
  return new THREE.LatheGeometry(pts, 10);
}

function archGeometry() {
  const R = 2.25;
  const H = 3.6;
  const t = 0.42;
  const s = new THREE.Shape();
  s.moveTo(-R, -H);
  s.lineTo(-R, 0);
  s.absarc(0, 0, R, Math.PI, 0, true);
  s.lineTo(R, -H);
  s.lineTo(R - t, -H);
  s.lineTo(R - t, 0);
  s.absarc(0, 0, R - t, 0, Math.PI, false);
  s.lineTo(-(R - t), -H);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 6, curveSegments: 64 });
  g.center();
  return g;
}

function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const skyVertex = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const skyFragment = /* glsl */ `uniform vec3 top; uniform vec3 bottom; varying vec2 vUv;
void main(){ float t = smoothstep(0.32, 0.95, vUv.y); gl_FragColor = vec4(mix(bottom, top, t), 1.0);
#include <colorspace_fragment>
}`;

function Scene({ dark, state }: { dark: boolean; state: MutableRefObject<HeroSceneState> }) {
  const { camera } = useThree();
  const target = dark ? SCENE.night : SCENE.day;

  const hills = useMemo(() => LAYERS.map(hillGeometry), []);
  const cypress = useMemo(() => cypressGeometry(), []);
  const arch = useMemo(() => archGeometry(), []);
  const halo = useMemo(() => haloTexture(), []);

  const hillMats = useMemo(() => SCENE.day.hills.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false })), []);
  const cypressMat = useMemo(() => new THREE.MeshBasicMaterial({ color: SCENE.day.cypress, toneMapped: false }), []);
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { top: { value: new THREE.Color(SCENE.day.skyTop) }, bottom: { value: new THREE.Color(SCENE.day.skyBottom) } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  );
  const sunMat = useMemo(() => new THREE.MeshBasicMaterial({ color: SCENE.day.sun, toneMapped: false }), []);
  const haloMat = useMemo(() => new THREE.SpriteMaterial({ map: halo, color: SCENE.day.halo, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), [halo]);
  const archMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: SCENE.day.arch,
        transmission: 1,
        thickness: 0.9,
        roughness: 0.12,
        ior: 1.35,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        attenuationColor: new THREE.Color("#6093AC"),
        attenuationDistance: 3.2,
        specularIntensity: 1,
        emissive: new THREE.Color(SCENE.day.archGlow),
      }),
    []
  );

  // Cipressi distribuiti su tre crinali, ancorati alla linea del colle.
  const cypressMesh = useRef<THREE.InstancedMesh>(null);
  const cypressData = useMemo(() => {
    const spots: { layer: number; xs: number[]; scale: number }[] = [
      { layer: 2, xs: [-24, -22.6, -21.4, 16, 17.2], scale: 0.85 },
      { layer: 3, xs: [-13.5, -12.4, 9.5, 10.7, 11.8, 30], scale: 0.95 },
      { layer: 4, xs: [-7.4, -6.3, 6.2], scale: 0.9 },
    ];
    const list: { x: number; y: number; z: number; s: number }[] = [];
    for (const sp of spots) {
      const L = LAYERS[sp.layer]!;
      for (const [i, x] of sp.xs.entries()) list.push({ x, y: ridge(x, L) - 0.15, z: L.z + 0.05, s: sp.scale * (0.8 + ((i * 37) % 10) / 25) });
    }
    return list;
  }, []);

  useEffect(() => {
    const m = cypressMesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    cypressData.forEach((d, i) => {
      o.position.set(d.x, d.y, d.z);
      o.scale.setScalar(d.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [cypressData]);

  // Stelle (visibili solo di notte)
  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = 700;
    const pos = new Float32Array(n * 3);
    let seed = 829;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rnd() - 0.5) * 220;
      pos[i * 3 + 1] = 4 + rnd() * 40;
      pos[i * 3 + 2] = -58;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  const starMat = useMemo(() => new THREE.PointsMaterial({ color: "#EAF1F4", size: 0.16, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);

  const archRef = useRef<THREE.Mesh>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const tmp = useMemo(() => new THREE.Color(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const pointer = useRef({ x: 0, y: 0 });

  useFrame((s, delta) => {
    const k = 1 - Math.pow(0.0025, delta); // lerp indipendente dal frame-rate
    // transizione di colore giorno ↔ notte
    hillMats.forEach((m, i) => m.color.lerp(tmp.set(target.hills[i]!), k));
    cypressMat.color.lerp(tmp.set(target.cypress), k);
    sky.uniforms.top!.value.lerp(tmp.set(target.skyTop), k);
    sky.uniforms.bottom!.value.lerp(tmp.set(target.skyBottom), k);
    sunMat.color.lerp(tmp.set(target.sun), k);
    haloMat.color.lerp(tmp.set(target.halo), k);
    archMat.color.lerp(tmp.set(target.arch), k);
    archMat.emissive.lerp(tmp.set(target.archGlow), k);
    starMat.setValues({ opacity: starMat.opacity + (target.stars * 0.9 - starMat.opacity) * k });
    if (hemi.current) hemi.current.intensity += (target.light - hemi.current.intensity) * k;
    if (dir.current) dir.current.intensity += (target.light * 1.6 - dir.current.intensity) * k;

    // camera: parallax del puntatore + carrellata attraverso l'arco
    const p = state.current.progress;
    pointer.current.x += (state.current.pointer.x - pointer.current.x) * k * 0.6;
    pointer.current.y += (state.current.pointer.y - pointer.current.y) * k * 0.6;
    const ease = p * p * (3 - 2 * p);
    camera.position.set(pointer.current.x * 0.9, 1.1 + pointer.current.y * 0.45 + ease * 0.6, 15 - ease * 13.5);
    look.set(pointer.current.x * 0.3, 0.9 + ease * 0.4, -20);
    camera.lookAt(look);

    if (archRef.current) {
      const t = s.clock.elapsedTime;
      archRef.current.rotation.y = Math.sin(t * 0.35) * 0.22 + pointer.current.x * 0.18;
      archRef.current.rotation.x = Math.sin(t * 0.27) * 0.04 - pointer.current.y * 0.06;
      archRef.current.position.y = 1.25 + Math.sin(t * 0.6) * 0.06;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={["#ffffff", "#6093AC", SCENE.day.light]} />
      <directionalLight ref={dir} position={[6, 8, 10]} intensity={SCENE.day.light * 1.6} />

      <mesh position={[0, 12, -60]} material={sky} renderOrder={-2}>
        <planeGeometry args={[320, 110]} />
      </mesh>
      <points geometry={stars} material={starMat} renderOrder={-1} />

      <group position={[5.2, 8.6, -56]}>
        <sprite material={haloMat} scale={[16, 16, 1]} />
        <mesh material={sunMat}>
          <circleGeometry args={[2.1, 64]} />
        </mesh>
      </group>

      {hills.map((g, i) => (
        <mesh key={i} geometry={g} material={hillMats[i]} position={[0, 0, LAYERS[i]!.z]} />
      ))}
      <instancedMesh ref={cypressMesh} args={[cypress, cypressMat, cypressData.length]} />

      <mesh ref={archRef} geometry={arch} material={archMat} position={[0, 1.25, 6]} scale={0.64} />
    </>
  );
}

export default function HeroScene({ dark, state, active }: { dark: boolean; state: MutableRefObject<HeroSceneState>; active: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 34, near: 0.1, far: 200, position: [0, 1.1, 15] }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden
    >
      <Scene dark={dark} state={state} />
    </Canvas>
  );
}
