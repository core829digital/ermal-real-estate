"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, type MutableRefObject } from "react";
import * as THREE from "three";

/**
 * "Fotografia viva" dell'hero: la foto del paesaggio resa in WebGL con
 * luce dorata che segue il puntatore, grana pellicola, vignettatura e un
 * viraggio guidato dallo scroll dall'ora dorata all'ora blu (RAL 5024 / ciano).
 * Davanti, granelli di polline in controluce che fluttuano lentamente.
 */
export interface HeroLightState {
  /** 0 → 1 avanzamento dello scroll nell'hero */
  progress: number;
  /** puntatore normalizzato −1…1 */
  pointer: { x: number; y: number };
}

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec4 uParams; // x: tempo · y: zoom · z: viraggio ora blu
uniform vec2 uPointer;
uniform vec2 uFocus;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }

void main() {
  float uTime = uParams.x;
  float uScale = uParams.y;
  float uGrade = uParams.z;
  // "object-fit: cover" attorno al punto focale, con zoom e parallasse
  float rs = uRes.x / uRes.y;
  float ri = uImg.x / uImg.y;
  vec2 k = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  vec2 uv = (vUv - 0.5) * k / uScale + uFocus;
  uv += uPointer * vec2(-0.012, -0.008);
  // respiro dell'aria calda all'orizzonte, quasi impercettibile
  uv.x += sin(uv.y * 38.0 + uTime * 0.9) * 0.0007 * smoothstep(0.35, 0.6, 1.0 - uv.y);
  uv = clamp(uv, 0.001, 0.999);
  vec3 col = texture2D(uTex, uv).rgb;

  // luce dorata che segue il puntatore (fusione "screen")
  vec2 sun = vec2(0.5 + uPointer.x * 0.18, 0.72 + uPointer.y * 0.08);
  float d = distance(vUv * vec2(rs, 1.0), sun * vec2(rs, 1.0));
  vec3 honey = vec3(1.0, 0.72, 0.38);
  float glow = exp(-d * d * 5.5) * (0.42 - uGrade * 0.3);
  col = 1.0 - (1.0 - col) * (1.0 - honey * glow);

  // viraggio: ora dorata → ora blu (ombre verso Valle #2F5A70, luci verso ciano #BBE8ED)
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 blue = mix(vec3(0.184, 0.353, 0.439), vec3(0.733, 0.91, 0.929), smoothstep(0.05, 0.95, l));
  blue *= 0.55 + l * 0.6;
  col = mix(col, blue, uGrade * 0.82);

  // vignettatura morbida e grana pellicola animata
  float v = smoothstep(1.15, 0.35, length((vUv - 0.5) * vec2(rs * 0.9, 1.0)));
  col *= mix(0.72, 1.0, v);
  col += (hash(vUv * uRes + fract(uTime * 7.0)) - 0.5) * 0.045;
  gl_FragColor = vec4(col, 1.0);
}
`;

const pollenVertex = /* glsl */ `
attribute vec4 aSeed;
uniform vec4 uParams; // x: tempo · y: rapporto d'aspetto · z: pixel ratio · w: viraggio
uniform vec2 uPointer;
varying float vAlpha;
varying float vGrade;
void main() {
  float uTime = uParams.x;
  float uAspect = uParams.y;
  float uPx = uParams.z;
  vGrade = uParams.w;
  float depth = aSeed.z;                 // 0 lontano · 1 vicino
  float t = uTime * (0.012 + depth * 0.03) + aSeed.w * 10.0;
  vec2 p = vec2(aSeed.x, fract(aSeed.y + t) * 2.4 - 1.2);
  p.x += sin(t * 6.2831 + aSeed.w * 9.0) * 0.06 + uPointer.x * depth * 0.05;
  p.y += uPointer.y * depth * 0.03;
  gl_Position = vec4(p.x / max(uAspect, 1.0) * 1.0, p.y, 0.0, 1.0);
  gl_PointSize = (1.5 + depth * depth * 9.0) * uPx;
  vAlpha = (0.25 + depth * 0.6) * smoothstep(-1.2, -0.6, p.y) * smoothstep(1.2, 0.4, p.y);
}
`;

const pollenFragment = /* glsl */ `
precision mediump float;
varying float vAlpha;
varying float vGrade;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, r);
  vec3 warm = vec3(1.0, 0.85, 0.6);
  vec3 cool = vec3(0.78, 0.95, 1.0);
  gl_FragColor = vec4(mix(warm, cool, vGrade), a * a * vAlpha * 0.75);
}
`;

const POLLEN = 140;

function Photo({ src, state, baseGrade }: { src: string; state: MutableRefObject<HeroLightState>; baseGrade: number }) {
  const tex = useLoader(THREE.TextureLoader, src);
  const { size, gl } = useThree();

  // la texture resta in sRGB "grezzo" e il frammento la scrive così com'è:
  // nessuna doppia conversione di spazio colore, la foto resta fedele.
  const photo = useMemo(() => {
    const img = tex.image as { width: number; height: number };
    return new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTex: { value: tex },
        uRes: { value: new THREE.Vector2(1, 1) },
        uImg: { value: new THREE.Vector2(img.width, img.height) },
        uParams: { value: new THREE.Vector4(0, 1.16, 0, 0) },
        uPointer: { value: new THREE.Vector2() },
        uFocus: { value: new THREE.Vector2(0.5, 0.46) },
      },
    });
  }, [tex]);

  const pollen = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const seeds = new Float32Array(POLLEN * 4);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < POLLEN; i++) seeds.set([rnd() * 2.2 - 1.1, rnd(), rnd(), rnd()], i * 4);
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(POLLEN * 3), 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: pollenVertex,
      fragmentShader: pollenFragment,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uParams: { value: new THREE.Vector4(0, 1, 1, 0) }, uPointer: { value: new THREE.Vector2() } },
    });
    return { g, m };
  }, []);

  const quad = useMemo(() => new THREE.PlaneGeometry(2, 2), []);

  useEffect(
    () => () => {
      photo.dispose();
      pollen.g.dispose();
      pollen.m.dispose();
      quad.dispose();
    },
    [photo, pollen, quad],
  );

  useFrame((frame, delta) => {
    const k = 1 - Math.pow(0.002, delta);
    const p = state.current.progress;
    const u = photo.uniforms;
    u.uRes!.value.set(size.width, size.height);
    const params = u.uParams!.value as THREE.Vector4;
    const t = frame.clock.elapsedTime;
    // avvicinamento alla soglia: lo zoom scende, poi arriva la sera
    const scale = params.y + (1.16 - Math.min(p, 0.5) * 0.3 - params.y) * k;
    const target = Math.min(1, baseGrade + Math.max(0, p - 0.42) * 1.25);
    const grade = params.z + (target - params.z) * k;
    params.set(t, scale, grade, 0);
    u.uPointer!.value.lerp(state.current.pointer as unknown as THREE.Vector2, k * 0.5);

    const pu = pollen.m.uniforms;
    (pu.uParams!.value as THREE.Vector4).set(t, size.width / size.height, gl.getPixelRatio(), grade);
    pu.uPointer!.value.copy(u.uPointer!.value);
  });

  return (
    <>
      <mesh geometry={quad} material={photo} frustumCulled={false} renderOrder={0} />
      <points geometry={pollen.g} material={pollen.m} frustumCulled={false} renderOrder={1} />
    </>
  );
}

export default function HeroLight({
  src,
  state,
  active,
  dark,
  onReady,
}: {
  src: string;
  state: MutableRefObject<HeroLightState>;
  active: boolean;
  dark: boolean;
  onReady?: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        requestAnimationFrame(() => onReady?.());
      }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden
    >
      <Suspense fallback={null}>
        <Photo src={src} state={state} baseGrade={dark ? 0.55 : 0} />
      </Suspense>
    </Canvas>
  );
}
