// KIT · LIT CHARACTER: litCharacters card shading (RULES §6 rules 34, 35, 40; §5 rules 28, 30) as a reusable module.
//  - head card shaded as a SPHERE (round normal mix 0.90), torso/limbs as a CYLINDER (mix 0.86), face features a flat normal (mix 0.70, no shadow);
//  - 2048 px face canvas (PAINT_RES.face), drawn once per key through the texture cache;
//  - neck-pivot head: head, face and hair are children of ONE pivot at the neck, so turning/tilting never slides the face off the head;
//  - hair cap whose hairline covers the top 20 % of the forehead (part of the cap geometry, so it holds at every angle);
//  - golden inner rim (~2 px, sun-facing edge, skin and torso only, ×0.5 by day, ×1 at golden hour); never on hair, hats or thin parts.
// Cards cast alpha-tested silhouette shadows (MeshDepthMaterial, RGBA packing), not the quad. No emissive except the rim term. No text anywhere.
//   const c = buildLitCharacter({ face, skin: "#fbf6f1", torso: "#e54826", hair: { color: "#3b2a20" }, sun: [0.8, 0.9, 0.5] });
//   scene.add(c.group); c.setHead({ yaw: 0.3, pitch: -0.1 }); c.update(sunDir, "day");  ...  c.dispose();
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PAINT_RES, drawFace } from "./character/paint";
import type { Face } from "./character/skeleton";
import { cachedTexture, releaseTexture } from "./texture_cache";

export const LIT = {
  faceRes: 2048, rough: { head: 0.86, feature: 0.9, body: 0.82 }, mix: { head: 0.9, body: 0.86, feature: 0.7 },
  rimColor: [0.95, 0.52, 0.16] as [number, number, number], rimStrength: { day: 0.5, golden: 1 }, rimWidth: 0.07, forehead: { mask: 0.2 },
  envMapIntensity: 0.35, sceneTint: 0.55, shadowFloor: 0.86,
};
export type CardKind = "head" | "body" | "feature";
export type LightMode = "day" | "golden";

// a map is always bound: vUv (used by the fake normals) only exists with one
let WHITE: THREE.Texture | null = null;
const whiteMap = () => WHITE ?? (WHITE = (() => { const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })());
export interface LitCardOpts { map?: THREE.Texture | null; color?: string; kind: CardKind; rim?: boolean; transparent?: boolean }

/** Standard PBR card material with fake round normals from the map UV and the optional golden rim; alphaTest 0.5 + alphaToCoverage + DoubleSide. */
export function litCardMaterial(o: LitCardOpts): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: o.map ?? whiteMap(), color: o.color ?? "#ffffff", roughness: LIT.rough[o.kind], metalness: 0, envMapIntensity: LIT.envMapIntensity, side: THREE.DoubleSide, alphaTest: 0.5, transparent: !!o.transparent });
  (m as any).alphaToCoverage = true;
  const mix = LIT.mix[o.kind], rim = o.rim ?? o.kind !== "feature";
  const normal = o.kind === "head"
    ? `vec2 h = clamp((vUv - 0.5) * 2.15, -0.92, 0.92); vec3 fk = normalize(vec3(h.x * 0.95, h.y * 0.85, sqrt(max(0.08, 1.0 - dot(h, h)))));`
    : o.kind === "body"
      ? `float cx = clamp((vUv.x - 0.5) * 2.0, -0.9, 0.9), cy = clamp((vUv.y - 0.5) * 0.45, -0.25, 0.25); vec3 fk = normalize(vec3(cx * 0.85, cy, sqrt(max(0.16, 1.0 - cx * cx * 0.72))));`
      : `vec2 f = clamp((vUv - 0.5) * 0.6, -0.3, 0.3); vec3 fk = normalize(vec3(f.x, f.y, 0.9));`;
  m.userData.rim = { value: 0 }; m.userData.sun = { value: new THREE.Vector3(0.6, 0.7, 0.4) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = m.userData.rim; sh.uniforms.uSunW = m.userData.sun; sh.uniforms.uRimCol = { value: new THREE.Vector3(...LIT.rimColor) };
    sh.fragmentShader = "uniform float uRim; uniform vec3 uSunW, uRimCol;\n" + sh.fragmentShader
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
        ${normal}
        // the card faces the camera, so the card UV frame is the view frame: fk is already a view-space normal
        normal = normalize(mix(normal, fk * (gl_FrontFacing ? 1.0 : -1.0), ${mix.toFixed(2)}));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        ${rim ? `vec3 sunV = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz);
        float edge = smoothstep(${(1 - LIT.rimWidth * 2.2).toFixed(2)}, 1.0, 1.0 - fk.z) * smoothstep(0.1, 0.6, dot(normalize(fk.xy + 1e-4), sunV.xy));
        totalEmissiveRadiance += uRimCol * edge * uRim * diffuseColor.a;` : ""}`);
  };
  m.customProgramCacheKey = () => `litcard|${o.kind}|${rim}`;
  return m;
}

/** Alpha-tested silhouette shadow caster for a card (so the shadow has the outline, not the quad). Features must not use it (castShadow false). */
export const litDepthMaterial = (map: THREE.Texture) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });

/** 2048 px face canvas texture, drawn once per (face, skin) and cached. Returns the cache key to release. */
export function litFaceTexture(face: Face, skin: string, dx = 0, dy = 0, comp = 1): { tex: THREE.Texture; key: string } {
  const key = `face|${LIT.faceRes}|${skin}|${dx}|${dy}|${comp}|${JSON.stringify(face)}`;
  const prev = PAINT_RES.face; PAINT_RES.face = LIT.faceRes;
  try { return { tex: cachedTexture(key, () => drawFace(face, dx, dy, comp, skin), { anisotropy: 8 }), key }; } finally { PAINT_RES.face = prev; }
}

/** Hair cap latitude: the cap ends at the hairline, which sits `mask` (≤ 0.2) of the forehead height below the natural hairline.
 *  Heights are in head units on a sphere of radius R: brow line `brow`, natural hairline `top`. Returns thetaLength for SphereGeometry (rad from the crown). */
export function hairCapTheta(R: number, brow: number, top: number, mask = LIT.forehead.mask): number {
  const m = Math.min(mask, LIT.forehead.mask), y = top - m * (top - brow);
  return Math.acos(Math.min(1, Math.max(-1, y / R)));
}

export interface LitCharacterOpts {
  face: Face; skin?: string; torso?: string; torsoMap?: THREE.Texture; hair?: { color: string; brow?: number; top?: number } | null;
  headRadius?: number; torsoH?: number; torsoW?: number; neckLen?: number; sun?: [number, number, number];
}
export interface HeadPose { yaw?: number; pitch?: number; roll?: number }

export function buildLitCharacter(o: LitCharacterOpts) {
  const R = o.headRadius ?? 0.5, skin = o.skin ?? "#fbf6f1", trash: { dispose(): void }[] = [], keys: string[] = [], group = new THREE.Group(); group.name = "litCharacter";
  const mats: THREE.MeshStandardMaterial[] = [];
  const add = (m: THREE.MeshStandardMaterial) => { mats.push(m); trash.push(m); return m; };
  // torso: cylinder-shaded card
  const th = o.torsoH ?? 1.1, tw = o.torsoW ?? 0.7;
  const torsoMat = add(litCardMaterial({ kind: "body", map: o.torsoMap ?? null, color: o.torso ?? "#e54826" }));
  const torso = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), torsoMat); torso.position.y = th / 2; torso.castShadow = true; torso.receiveShadow = true;
  if (o.torsoMap) torso.customDepthMaterial = litDepthMaterial(o.torsoMap); trash.push(torso.geometry); group.add(torso);
  // neck pivot: ONE group at the neck; head, face and hair live inside it, so the face never slides off the head when it turns or tilts (rule 28)
  const neck = new THREE.Group(); neck.name = "neckPivot"; neck.position.y = th; group.add(neck);
  const head = new THREE.Group(); head.position.y = (o.neckLen ?? 0.06) + R; neck.add(head);
  const headTex = headMap(skin); trash.push(headTex);
  const headMat = add(litCardMaterial({ kind: "head", map: headTex })), skinCard = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.1, R * 2.1), headMat);
  skinCard.castShadow = true; skinCard.receiveShadow = true; skinCard.customDepthMaterial = litDepthMaterial(headTex); trash.push(skinCard.geometry); head.add(skinCard);
  const ft = litFaceTexture(o.face, skin); keys.push(ft.key);
  const faceMat = add(litCardMaterial({ kind: "feature", map: ft.tex, transparent: true, rim: false })), faceCard = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.1, R * 2.1), faceMat);
  faceCard.position.z = 0.01; faceCard.castShadow = false; faceCard.receiveShadow = true; faceCard.renderOrder = 5; trash.push(faceCard.geometry); head.add(faceCard);
  // hair cap: rim off (never on hair), hairline covers the top 20 % of the forehead
  if (o.hair) {
    const theta = hairCapTheta(R, o.hair.brow ?? R * 0.12, o.hair.top ?? R * 0.78), geo = new THREE.SphereGeometry(R * 1.04, 48, 24, 0, Math.PI * 2, 0, theta);
    const hm = new THREE.MeshStandardMaterial({ color: o.hair.color, roughness: 0.85, metalness: 0, envMapIntensity: LIT.envMapIntensity, side: THREE.DoubleSide }); trash.push(hm, geo);
    const hair = new THREE.Mesh(geo, hm); hair.castShadow = true; hair.name = "hairCap"; head.add(hair);
  }
  const out = {
    group, neck, head, mats,
    /** pose about the neck pivot (rad): yaw turns, pitch nods, roll tilts */
    setHead(p: HeadPose) { neck.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"); },
    /** sun direction in WORLD space (towards the sun) and the rim strength: ×0.5 by day, ×1 at golden hour */
    update(sun: THREE.Vector3 | [number, number, number], mode: LightMode = "day", rimScale = 1) {
      const s = Array.isArray(sun) ? new THREE.Vector3(...sun) : sun; for (const m of mats) { m.userData.sun.value.copy(s).normalize(); m.userData.rim.value = m === faceMat ? 0 : LIT.rimStrength[mode] * rimScale; }
    },
    dispose() { keys.forEach(releaseTexture); trash.forEach((t) => { if ((t as any) !== headTex) t.dispose(); }); headTex.dispose(); },
  };
  out.update(o.sun ?? [0.6, 0.7, 0.4]); out.setHead({}); return out;
}

/** Plain skin disc (white base, alpha circle): the head silhouette the sphere normals shade. No text, no features. */
function headMap(skin: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; g.fillStyle = skin; g.beginPath(); g.arc(256, 256, 244, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** r3f wrapper: builds once per option set (not per frame), hangs the character in the scene and follows the pose / light props. */
export const LitCharacter: React.FC<LitCharacterOpts & { head?: HeadPose; position?: [number, number, number]; sunDir?: [number, number, number]; mode?: LightMode }> = ({ head, position, sunDir, mode, ...o }) => {
  const scene = useThree((s) => s.scene), invalidate = useThree((s) => s.invalidate), key = JSON.stringify([o, !!o.torsoMap]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const c = useMemo(() => buildLitCharacter(o), [key]);
  useLayoutEffect(() => { scene.add(c.group); invalidate(); return () => { scene.remove(c.group); }; }, [scene, c, invalidate]);
  useLayoutEffect(() => { c.setHead(head ?? {}); c.update(sunDir ?? o.sun ?? [0.6, 0.7, 0.4], mode ?? "day"); if (position) c.group.position.set(...position); invalidate(); });
  useEffect(() => () => c.dispose(), [c]);
  return null;
};
