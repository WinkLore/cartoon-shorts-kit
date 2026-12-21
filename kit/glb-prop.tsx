// KIT · GLB PROP: renders a real .glb model fetched with kit/fetch_model.ts (rule 44) as a world prop.
//   npm run fetch-model -- get "pine tree" --name pine_tree        # -> assets/models/pine_tree.glb
//   <GlbProp name="pine_tree" height={6} position={[4, 0, -2]} yaw={0.6} sun={[-0.55, 0.62, 0.55]} mode="golden" />   // r3f, inside <ThreeCanvas>
//   const obj = await loadGlbProp("pine_tree", { height: 6 });      // plain three: scene.add(obj), then glbRim(obj, sun, "golden")
// What it does, so no scene has to:
//  - NORMALISES: the model is scaled so its bounding box matches `height` (or `width` / `length` / `size` = largest side; default
//    `height` 1 m), centred on x/z and its LOWEST point is put on y = 0 (the group origin is the ground contact: nothing floats or sinks;
//    `sink` pushes it down a few cm into the ground for wheels / roots). Skinned and rotated nodes are measured after their transforms.
//  - SHADOWS: every mesh casts and receives (the shadow map of kit/light.ts); materials are cloned, so the cached file is never mutated.
//  - INK: the inkpass comic outline of kit/ink.ts (`inkOutline`), same colour and width logic as the rest of the set.
//  - GOLDEN RIM: a thin sun-facing fresnel edge in LIT.rimColor (kit/lit-character.tsx), x0.5 by day, x1 at golden hour; `sun` is the sun
//    direction in WORLD space (towards the sun), as for the characters. Switch off with rim={false}.
// Files live in assets/models/ and are served by Remotion from public/models (a symlink to assets/models), so `name` is all you need.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { continueRender, delayRender, staticFile } from "remotion";
import { inkOutline } from "./ink";
import { LIT, type LightMode } from "./lit-character";

export interface GlbPropOpts {
  /** target size in metres of the bounding box: give ONE of height / width (x) / length (z) / size (largest side). Default height 1. */
  height?: number; width?: number; length?: number; size?: number;
  /** push the model this many metres into the ground (wheels, roots) */
  sink?: number;
  /** comic outline (kit/ink.ts). Default true; `inkWidth` is in metres like inkOutline's `width` */
  ink?: boolean; inkWidth?: number; inkMax?: number;
  /** golden rim light. Default true */
  rim?: boolean;
  /** override the file URL (default: models/<name>.glb from public/) */
  url?: string;
}
export interface GlbPropProps extends GlbPropOpts {
  name: string;
  position?: [number, number, number]; rotation?: [number, number, number]; yaw?: number; scale?: number;
  /** direction TOWARDS the sun, world space, and the time of day (rim ×0.5 day, ×1 golden) */
  sun?: [number, number, number] | THREE.Vector3; mode?: LightMode; rimScale?: number;
  /** fires once the model is loaded and normalised (e.g. to read its size) */
  onLoad?: (o: THREE.Object3D, size: THREE.Vector3) => void;
}

// ---------------------------------------------------------------------------------------------------------------- loading
export const modelUrl = (name: string) => staticFile(`models/${name.replace(/\.glb$/i, "")}.glb`);
const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Object3D>>();
const load = (url: string) => { if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then((g) => g.scene)); return cache.get(url)!; };

/** scale + centre + ground a freshly cloned model. Returns the wrapper (origin = ground contact) and the final size in metres. */
export function normalizeModel(model: THREE.Object3D, o: GlbPropOpts = {}) {
  model.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(model, true), size = box.getSize(new THREE.Vector3());
  if (!isFinite(size.x + size.y + size.z) || size.lengthSq() === 0) throw new Error("glb has an empty bounding box");
  const target = o.size !== undefined ? o.size / Math.max(size.x, size.y, size.z) : o.width !== undefined ? o.width / size.x : o.length !== undefined ? o.length / size.z : (o.height ?? 1) / size.y;
  const inner = new THREE.Group(); inner.name = "glb-normalised"; inner.add(model);
  inner.scale.setScalar(target);
  const c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -box.min.y, -c.z);               // inside `inner`: centred on x/z, lowest point on y = 0 (scaled with it)
  const g = new THREE.Group(); g.add(inner); inner.position.y = -(o.sink ?? 0);
  return { group: g, size: size.multiplyScalar(target) };
}

/** every mesh casts and receives; materials are cloned (the cache stays pristine); alpha-blended glass is left out of the shadow pass */
const prepare = (root: THREE.Object3D) => {
  const mats: THREE.Material[] = [];
  root.traverse((ob) => {
    const m = ob as THREE.Mesh; if (!m.isMesh) return;
    const cl = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => { const c = x.clone(); mats.push(c); const s = c as THREE.MeshStandardMaterial;
      if (s.isMeshStandardMaterial) { if (s.map) s.map.colorSpace = THREE.SRGBColorSpace; s.envMapIntensity = s.envMapIntensity ?? 1; }
      return c; });
    m.material = Array.isArray(m.material) ? cl : cl[0];
    m.castShadow = !cl.every((c) => c.transparent); m.receiveShadow = true; m.frustumCulled = true;
  });
  return mats;
};

// ---------------------------------------------------------------------------------------------------------------- golden rim
type RimData = { rim: { value: number }; sun: { value: THREE.Vector3 } };
const patchRim = (m: THREE.Material, d: RimData) => {
  const s = m as THREE.MeshStandardMaterial; if (!s.isMeshStandardMaterial || s.transparent) return;
  s.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = d.rim; sh.uniforms.uSunW = d.sun; sh.uniforms.uRimCol = { value: new THREE.Vector3(...LIT.rimColor) };
    sh.fragmentShader = "uniform float uRim; uniform vec3 uSunW, uRimCol;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { vec3 sunV = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz); vec3 nV = normalize(normal);
        float fres = smoothstep(${(1 - LIT.rimWidth * 2.2).toFixed(2)}, 1.0, 1.0 - clamp(dot(nV, normalize(vViewPosition)), 0.0, 1.0));
        float facing = smoothstep(0.1, 0.6, dot(normalize(nV.xy + 1e-4), sunV.xy));
        totalEmissiveRadiance += uRimCol * fres * facing * uRim; }`);
  };
  s.customProgramCacheKey = () => "glbrim"; s.needsUpdate = true;
};
const dataKey = "glbRim";
/** sets the sun direction and the rim strength of a model built by loadGlbProp (rim ×0.5 by day, ×1 at golden hour) */
export function glbRim(obj: THREE.Object3D, sun: [number, number, number] | THREE.Vector3, mode: LightMode = "day", rimScale = 1) {
  const d = obj.userData[dataKey] as RimData | undefined; if (!d) return;
  const [x, y, z] = Array.isArray(sun) ? sun : [sun.x, sun.y, sun.z]; d.sun.value.set(x, y, z).normalize(); d.rim.value = LIT.rimStrength[mode] * rimScale;
}

// ---------------------------------------------------------------------------------------------------------------- plain three API
/** loads, clones, normalises, shadows, rims and inks a model. Add the result to the scene. `obj.userData.size` is its size in metres. */
export async function loadGlbProp(name: string, o: GlbPropOpts = {}): Promise<THREE.Group> {
  const src = await load(o.url ?? modelUrl(name));
  const model = cloneSkinned(src);
  const mats = prepare(model);
  const { group, size } = normalizeModel(model, o);
  group.name = `glb:${name}`; group.userData.size = size;
  if (o.rim !== false) { const d: RimData = { rim: { value: 0 }, sun: { value: new THREE.Vector3(0.6, 0.7, 0.4) } }; d.rim.value = LIT.rimStrength.day; group.userData[dataKey] = d; mats.forEach((m) => patchRim(m, d)); }
  if (o.ink !== false) inkOutline(group, { width: o.inkWidth ?? Math.max(0.004, Math.max(size.x, size.y, size.z) * 0.012), max: o.inkMax });
  return group;
}
/** frees the cloned materials and outline meshes (geometry belongs to the cache) */
export function disposeGlbProp(obj: THREE.Object3D) {
  obj.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); });
}

// ---------------------------------------------------------------------------------------------------------------- r3f component
/** Remotion-safe: the frame waits (delayRender) until the file is loaded, so a render never captures an empty set. */
export function GlbProp({ name, position, rotation, yaw = 0, scale = 1, sun, mode = "day", rimScale = 1, onLoad, ...o }: GlbPropProps) {
  const [obj, setObj] = useState<THREE.Group | null>(null);
  const key = JSON.stringify([name, o]);
  useLayoutEffect(() => {
    const h = delayRender(`glb ${name}`); let dead = false, made: THREE.Group | null = null;
    loadGlbProp(name, o).then((g) => { if (dead) { disposeGlbProp(g); return; } made = g; setObj(g); onLoad?.(g, g.userData.size); continueRender(h); },
      (e) => { console.error(`GlbProp "${name}": ${e?.message ?? e} (run: npm run fetch-model -- get "<keywords>" --name ${name})`); continueRender(h); });
    return () => { dead = true; if (made) disposeGlbProp(made); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const s = useMemo(() => (sun ? (Array.isArray(sun) ? sun.join() : `${sun.x},${sun.y},${sun.z}`) : ""), [sun]);
  useEffect(() => { if (obj && sun) glbRim(obj, sun, mode, rimScale); }, [obj, s, mode, rimScale]); // eslint-disable-line react-hooks/exhaustive-deps
  // createElement, not JSX: r3f intrinsic elements do not type-check under @types/react 19 (the other kit files avoid them too)
  const E = React.createElement as (t: string, p: object, ...c: unknown[]) => React.ReactElement;
  return obj ? E("group", { position, rotation }, E("group", { "rotation-y": yaw, scale }, E("primitive", { object: obj }))) : null;
}
