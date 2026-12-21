// KIT · GROUND: ground planes that never look flat (pebbles, relief, distance fog). One InstancedMesh for all pebbles = 1 draw call.
// Everything is seeded (mulberry32) so a frame is a pure function of its inputs, as Remotion needs. Roughness/metalness always set (rule 36).
//   <Ground radius={40} seed={7} fogColor="#b8d0ec" />          // r3f, inside <ThreeCanvas>
//   const g = buildGround({ radius: 40, pebbles: 4000 });       // plain three: add g.group to the scene, g.dispose() when done
//   groundHeight(x, z, opts)                                    // same relief function: put feet/props ON the ground
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface GroundOpts {
  radius?: number; seed?: number; pebbles?: number; relief?: number; reliefScale?: number; segments?: number; clearRadius?: number;
  color?: string; low?: string; pebbleColors?: string[]; fogColor?: string; fogNear?: number; fogFar?: number; setFog?: boolean; shadows?: boolean;
}
const D = { radius: 40, seed: 1, pebbles: 3000, relief: 0.25, reliefScale: 0.18, segments: 128, clearRadius: 0, color: "#c9b68d", low: "#a8946a", pebbleColors: ["#b9a77f", "#9b8a68", "#d6c7a0", "#8a8f93"], fogColor: "#b8d0ec", fogNear: 25, fogFar: 300 };

export const mulberry32 = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x: number, z: number, s: number) => { const r = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return r - Math.floor(r); };
const smooth = (t: number) => t * t * (3 - 2 * t);
const vnoise = (x: number, z: number, s: number) => { const xi = Math.floor(x), zi = Math.floor(z), fx = smooth(x - xi), fz = smooth(z - zi);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz; };
/** Terrain height (m) at world x, z: 3 octaves of value noise, flat inside `clearRadius` (so a stage stays level). */
export function groundHeight(x: number, z: number, o: GroundOpts = {}): number {
  const k = o.reliefScale ?? D.reliefScale, s = o.seed ?? D.seed, A = o.relief ?? D.relief; let h = 0, a = 1, f = 1, n = 0;
  for (let i = 0; i < 3; i++) { h += (vnoise(x * k * f, z * k * f, s + i) - 0.5) * a; n += a; a *= 0.5; f *= 2.1; }
  const cr = o.clearRadius ?? D.clearRadius, r = Math.hypot(x, z), w = cr > 0 ? smooth(Math.min(1, Math.max(0, (r - cr) / Math.max(1, cr * 0.5)))) : 1;
  return (h / n) * 2 * A * w;
}

export function buildGround(o: GroundOpts = {}) {
  const O = { ...D, ...o }, rnd = mulberry32(O.seed), group = new THREE.Group(); group.name = "ground";
  // relief mesh with vertex colours (low = darker, high = lighter): breaks the flat colour even before light
  const geo = new THREE.PlaneGeometry(O.radius * 2, O.radius * 2, O.segments, O.segments); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c0 = new THREE.Color(O.color), c1 = new THREE.Color(O.low), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = groundHeight(x, z, O); p.setY(i, h);
    const m = Math.min(1, Math.max(0, h / (O.relief * 2 + 1e-6) + 0.5)), mottle = vnoise(x * 0.9, z * 0.9, O.seed + 9) * 0.25; t.copy(c1).lerp(c0, Math.min(1, m * 0.8 + mottle)); col.set([t.r, t.g, t.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, fog: true });
  const terrain = new THREE.Mesh(geo, mat); terrain.receiveShadow = O.shadows !== false; terrain.name = "terrain"; group.add(terrain);
  // pebbles: one InstancedMesh, seeded scatter, denser near the origin, sunk 30 % into the ground (no floating, rule 10)
  const pg = new THREE.IcosahedronGeometry(1, 1), pm = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, fog: true, flatShading: true });
  const mesh = new THREE.InstancedMesh(pg, pm, O.pebbles), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pc = O.pebbleColors.map((c) => new THREE.Color(c));
  for (let i = 0; i < O.pebbles; i++) {
    const r = O.radius * Math.pow(rnd(), 1.6) * 0.95, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.025 + Math.pow(rnd(), 3) * 0.14 * (0.5 + r / O.radius);
    e.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, groundHeight(x, z, O) + s * 0.1, z), q, new THREE.Vector3(s * (0.8 + rnd() * 0.5), s * (0.5 + rnd() * 0.4), s * (0.8 + rnd() * 0.5)));
    mesh.setMatrixAt(i, m4); mesh.setColorAt(i, t.copy(pc[Math.floor(rnd() * pc.length)]).multiplyScalar(0.85 + rnd() * 0.3));
  }
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = O.shadows !== false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = "pebbles"; group.add(mesh);
  const fog = new THREE.Fog(O.fogColor, O.fogNear, O.fogFar);
  return { group, terrain, pebbles: mesh, fog, heightAt: (x: number, z: number) => groundHeight(x, z, O),
    dispose() { geo.dispose(); mat.dispose(); pg.dispose(); pm.dispose(); mesh.dispose(); } };
}

/** r3f wrapper: builds once per option set, adds to the scene and (unless setFog is false) sets scene.fog to the rule-33 day fog (#b8d0ec, 25-300 m). */
export const Ground: React.FC<GroundOpts> = (props) => {
  const scene = useThree((s) => s.scene), invalidate = useThree((s) => s.invalidate), key = JSON.stringify(props);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => buildGround(props), [key]);
  useLayoutEffect(() => { const prev = scene.fog; scene.add(g.group); if (props.setFog !== false) scene.fog = g.fog; invalidate(); return () => { scene.remove(g.group); if (props.setFog !== false) scene.fog = prev; }; }, [scene, g, invalidate]);
  useEffect(() => () => g.dispose(), [g]);
  return null;
};
