// Ol' Ba-Dump · what the kit's character system does not draw, added AFTER buildCharacter (kit/ is not changed): the HARD HATS.
// A painted dome with a front peak and a ridge, shaded by the SAME face-light vector as the face (rule 3), with a thick ink shell.
// It sits on the head's axis (follows the tilt) and its peak points at the camera, like the face card.
import * as THREE from "three";
import { paintMat, inkMat } from "../../kit/character/paint";
import type { Joints, V3 } from "../../kit/character/skeleton";

export type HatStyle = { color: string; band?: string; sticker?: string };
const geo = (() => { let g: { dome: THREE.BufferGeometry; brim: THREE.BufferGeometry; ridge: THREE.BufferGeometry; sticker: THREE.BufferGeometry } | null = null; return () => {
  if (g) return g;
  const dome = new THREE.SphereGeometry(0.56, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.78, 0.94);
  // brim: a flat ring, wider at the front (the peak) — built in the hat's frame (+z = front)
  const s = new THREE.Shape(), n = 48; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, f = Math.max(0, Math.cos(a)); const r = 0.6 + 0.2 * Math.pow(f, 3); const x = r * Math.sin(a), z = r * Math.cos(a); if (i) s.lineTo(x, z); else s.moveTo(x, z); }
  const hole = new THREE.Path(); for (let i = 0; i <= n; i++) { const a = -(i / n) * Math.PI * 2; const x = 0.5 * Math.sin(a), z = 0.47 * Math.cos(a); if (i) hole.lineTo(x, z); else hole.moveTo(x, z); } s.holes.push(hole);
  const brim = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); brim.rotateX(Math.PI / 2); brim.translate(0, 0.02, 0);
  const ridge = new THREE.TorusGeometry(0.5, 0.045, 6, 24, Math.PI); ridge.rotateY(Math.PI / 2); ridge.scale(1, 0.8, 0.94);
  const sticker = new THREE.CircleGeometry(0.11, 16);
  g = { dome, brim, ridge, sticker }; return g; }; })();
const matCache = new Map<string, THREE.ShaderMaterial>();
const pm = (color: string, light: V3) => { const k = color + light.join(","); let m = matCache.get(k);
  if (!m) { m = paintMat({ color, shade: [0.72, 0.68, 0.8], bright: 0.05, rim: 0.12, sheen: 0.6, paint: 1, light, side: THREE.DoubleSide }); matCache.set(k, m); } return m; };
const INK_M = inkMat("#1a0f16", THREE.BackSide);

/** puts a hard hat on a built character (group space, D) */
export function hardHat(g: THREE.Object3D, jt: Joints, toCam: THREE.Vector3, light: V3, st: HatStyle, cam?: V3) {
  const G = geo(), hat = new THREE.Group(), axis = jt.headAxis.clone().normalize();
  // the face is a card that always faces the lens, so the hat sits on the CARD's top: "up" is the head axis flattened onto the card plane
  // (seen from high above, a hat on the 3D axis would slide down over the face); the dome is still tipped a little towards the real axis
  const tc = cam ? new THREE.Vector3(...cam).sub(jt.head).normalize() : toCam.clone().normalize();
  const cardUp = axis.clone().addScaledVector(tc, -axis.dot(tc)); if (cardUp.lengthSq() < 1e-6) cardUp.copy(axis); cardUp.normalize();
  const up = axis.clone().lerp(cardUp, 0.7).normalize();
  const fwd = tc.clone().addScaledVector(up, -tc.dot(up)).normalize(), right = new THREE.Vector3().crossVectors(up, fwd);
  hat.matrix.makeBasis(right, up, fwd); hat.quaternion.setFromRotationMatrix(hat.matrix);
  hat.position.copy(jt.head).addScaledVector(cardUp, 0.28).addScaledVector(tc, cam ? 0 : 0.04);
  const dome = new THREE.Mesh(G.dome, pm(st.color, light)), brim = new THREE.Mesh(G.brim, pm(st.color, light)), ridge = new THREE.Mesh(G.ridge, pm(st.band ?? st.color, light));
  ridge.position.y = 0.0; hat.add(dome, brim, ridge);
  for (const m of [dome, brim]) { const sh = new THREE.Mesh(m.geometry, INK_M); sh.scale.setScalar(1.055); sh.position.copy(m.position); hat.add(sh); }
  if (st.sticker) { const sk = new THREE.Mesh(G.sticker, pm(st.sticker, light)); sk.position.set(0, 0.2, 0.47); sk.rotation.x = -0.45; hat.add(sk); }
  // the kit draws the head and its face layer pulled towards the lens (and scaled down to keep their size on screen); the hat gets the same
  // projective push, a little further than the face layer, so the dome and brim always cover the top of the head card from any angle (seen
  // from above, the face layer no longer shows through the dome) while it stays exactly where a real hat would be on screen
  if (cam) { const c = new THREE.Vector3(...cam), d = c.distanceTo(hat.position), push = Math.max(0, Math.min(0.42 + 0.57 + 0.08, d - 0.3));
    hat.position.lerp(c, push / d); hat.scale.setScalar(1 - push / d); }
  hat.renderOrder = 6; g.add(hat); return hat;
}
