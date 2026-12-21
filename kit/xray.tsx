// KIT · XRAY: X-ray shell, blueprint material and cross-section cap for explanation beats (RULES §6 rule 42, SHADER_AND_LOOK_PATTERNS §6).
// Zero baked-in text (rule 41): grid and glow are shader maths; labels and dimension lines are world objects a short adds itself.
//   const shell = xrayShell({ color: "#7fd8ff" });              // translucent shell, fresnel pow(1-N.V, 2.5) glow, depthWrite off
//   const bp = blueprintMaterial();                              // flat #cfe8ff, unlit, toneMapped false
//   const grid = blueprintGround({ size: 60 });                  // #0b3a6e plane with an anti-aliased 1 m grid (+0.1 m fine grid at 25 %)
//   const prop = xrayProp(geometry, { mode: "blueprint" });      // mesh + depth-ink style edges (EdgesGeometry) in one group
//   const cut = crossSection(root, { normal: [1,0,0], offset: 0 }) // clip plane + flat cap colour; needs gl.localClippingEnabled
import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export const BLUEPRINT = { ground: "#0b3a6e", prop: "#cfe8ff", edge: "#e8f4ff", glow: "#7fd8ff", cap: "#ffb347" } as const;

export interface XrayOpts { color?: string; glow?: string; opacity?: number; power?: number; glowStrength?: number; clip?: THREE.Plane[] }

/** Translucent shell: opacity 0.18, depthWrite off, fresnel glow added to the emissive (HDR x3 rule: no extra bloom needed). Inner parts draw normally through it. */
export function xrayShell(o: XrayOpts = {}): THREE.MeshStandardMaterial {
  const glow = new THREE.Color(o.glow ?? BLUEPRINT.glow), power = o.power ?? 2.5, k = o.glowStrength ?? 1.2;
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? "#9fdcff", roughness: 0.2, metalness: 0, transparent: true, opacity: o.opacity ?? 0.18, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: o.clip ?? null });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = { value: glow }; sh.uniforms.uPow = { value: power }; sh.uniforms.uK = { value: k };
    sh.fragmentShader = "uniform vec3 uGlow; uniform float uPow, uK;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       float xr = pow(clamp(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), uPow);
       totalEmissiveRadiance += uGlow * xr * uK * 3.0;
       diffuseColor.a = clamp(diffuseColor.a + xr * 0.5, 0.0, 1.0);`);
  };
  m.customProgramCacheKey = () => `xray|${power}|${k}|${glow.getHexString()}`;
  return m;
}

/** Flat blueprint prop colour: unlit, no tone map (rule 42). */
export const blueprintMaterial = (color: string = BLUEPRINT.prop, clip?: THREE.Plane[]) => new THREE.MeshBasicMaterial({ color, toneMapped: false, clippingPlanes: clip ?? null });

/** Blueprint ground: #0b3a6e with a 1 m grid and a 0.1 m fine grid at 25 % alpha, anti-aliased with fwidth. The plane lies in XZ (y up). */
export function blueprintGround(o: { size?: number; cell?: number; color?: string; line?: string } = {}): THREE.Mesh {
  const size = o.size ?? 80, cell = o.cell ?? 1;
  const mat = new THREE.ShaderMaterial({
    toneMapped: false, extensions: { derivatives: true } as any,
    uniforms: { uBg: { value: new THREE.Color(o.color ?? BLUEPRINT.ground) }, uLine: { value: new THREE.Color(o.line ?? BLUEPRINT.edge) }, uCell: { value: cell } },
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vP; uniform vec3 uBg, uLine; uniform float uCell;
      float grid(vec2 p, float w){ vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - clamp(min(g.x, g.y) / w, 0.0, 1.0); }
      void main(){ float a = max(grid(vP / uCell, 1.1), 0.25 * grid(vP / (uCell * 0.1), 0.9)); gl_FragColor = vec4(mix(uBg, uLine, a * 0.85), 1.0); }`,
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); g.rotation.x = -Math.PI / 2; g.name = "blueprintGround"; g.receiveShadow = false; return g;
}

/** Depth-ink style outline from EdgesGeometry: silhouette and crease lines in one LineSegments (threshold = crease angle in degrees). */
export function xrayEdges(geo: THREE.BufferGeometry, o: { color?: string; threshold?: number; clip?: THREE.Plane[] } = {}): THREE.LineSegments {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, o.threshold ?? 28), new THREE.LineBasicMaterial({ color: o.color ?? BLUEPRINT.edge, toneMapped: false, clippingPlanes: o.clip ?? null }));
  l.name = "xrayEdges"; return l;
}

/** A prop in blueprint or x-ray mode, with its edges. Dispose with disposeXray. */
export function xrayProp(geo: THREE.BufferGeometry, o: { mode: "blueprint" | "xray"; color?: string; edge?: string; threshold?: number; clip?: THREE.Plane[] }): THREE.Group {
  const g = new THREE.Group(), mat = o.mode === "blueprint" ? blueprintMaterial(o.color, o.clip) : xrayShell({ color: o.color, clip: o.clip });
  const m = new THREE.Mesh(geo, mat); if (o.mode === "xray") m.renderOrder = 2; g.add(m, xrayEdges(geo, { color: o.edge, threshold: o.threshold, clip: o.clip }));
  return g;
}

/** Cross-section: clips every material under `root` with a plane and adds a back-face pass in a flat accent colour that caps the cut. */
export function crossSection(root: THREE.Object3D, o: { normal?: [number, number, number]; offset?: number; cap?: string } = {}) {
  const plane = new THREE.Plane(new THREE.Vector3(...(o.normal ?? [1, 0, 0])).normalize(), o.offset ?? 0), caps: THREE.Mesh[] = [];
  const capMat = new THREE.MeshBasicMaterial({ color: o.cap ?? BLUEPRINT.cap, side: THREE.BackSide, clippingPlanes: [plane], toneMapped: false });
  root.traverse((c) => {
    const m = c as THREE.Mesh; if (!m.isMesh || (m.material as any)?.isShaderMaterial) return;
    for (const mm of ([] as THREE.Material[]).concat(m.material)) mm.clippingPlanes = [plane];
    const cap = new THREE.Mesh(m.geometry, capMat); cap.renderOrder = (m.renderOrder ?? 0) - 1; cap.matrixAutoUpdate = false; m.add(cap); caps.push(cap);
  });
  return { plane, capMat, dispose() { caps.forEach((c) => c.removeFromParent()); capMat.dispose(); } };
}

export function disposeXray(o: THREE.Object3D) {
  o.traverse((c: any) => { c.geometry?.dispose?.(); for (const m of [].concat(c.material ?? [])) (m as THREE.Material).dispose(); });
}

/** r3f wrapper: enables local clipping on the renderer and hangs an x-ray / blueprint prop in the scene. */
export const XrayProp: React.FC<{ geometry: THREE.BufferGeometry; mode: "blueprint" | "xray"; position?: [number, number, number]; section?: { normal?: [number, number, number]; offset?: number; cap?: string } }> = ({ geometry, mode, position, section }) => {
  const scene = useThree((s) => s.scene), gl = useThree((s) => s.gl), invalidate = useThree((s) => s.invalidate);
  const obj = useMemo(() => xrayProp(geometry, { mode }), [geometry, mode]);
  useLayoutEffect(() => {
    gl.localClippingEnabled = true; if (position) obj.position.set(...position);
    const cut = section ? crossSection(obj, section) : null; scene.add(obj); invalidate();
    return () => { cut?.dispose(); scene.remove(obj); };
  }, [scene, gl, obj, invalidate, section?.offset, section?.cap, position?.[0], position?.[1], position?.[2]]);
  return null;
};
