// Ol' Ba-Dump · PROPS: cars and the minivan, two tower cranes, the food (cheeseburger, pink donut, hot dog, potato chip), the tape measure,
// the wheelbarrow of cement, giant scissors, a wrench, the signs (interstate shield, giant thermometer + month card, OL' BA-DUMP plank),
// July-4th bunting, daytime fireworks, confetti, and the 3D "BA-DUMP!" pop. All cel-shaded with an ink outline. Metres.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import type { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { inkOutline } from "../../kit/ink";
import { toon, glow, signTex, signMat, FONT, PAL, hash } from "./mats";

const ink = (g: THREE.Object3D, w = 0.012, max = 4) => { inkOutline(g, { width: w, min: 1.4, max }); return g; };

// ======================= CARS =======================
export type CarStyle = { body: string; roof?: string; len: number; wid: number; h: number; cab: number; van?: boolean; stripe?: string };
export const CAR_STYLES: Record<string, CarStyle> = {
  hatch: { body: "#e8302a", len: 3.9, wid: 1.75, h: 0.75, cab: 0.62 },
  sleek: { body: "#c9d3dc", len: 4.7, wid: 1.85, h: 0.62, cab: 0.5 },
  van: { body: "#e0302a", len: 4.9, wid: 1.95, h: 0.95, cab: 0.85, van: true, stripe: "#ffffff" },
  taxi: { body: "#ffcc22", len: 4.4, wid: 1.8, h: 0.7, cab: 0.58 },
  green: { body: "#3dbb6a", len: 4.2, wid: 1.8, h: 0.72, cab: 0.6 },
  pink: { body: "#ff7eb0", len: 3.7, wid: 1.7, h: 0.78, cab: 0.64 },
  purple: { body: "#7a5ce0", len: 4.5, wid: 1.85, h: 0.7, cab: 0.58 },
};
/** a cartoon car: chunky body, glass cabin, 4 wheels; returns the group and its wheels (to spin) and body (to bounce). Origin = road under its centre, +x forward. */
export function makeCar(st: CarStyle) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const B = new Builder(), M = toon(st.body), GL = toon("#2b4a78"), GLL = toon("#9fd0ff", { e: 0.35 }), CH = toon("#d8dde4"), RL = toon("#ff4a3a", { e: 0.6 }), HL = toon("#fff6c8", { e: 0.8 });
  const r = 0.34, y0 = r + 0.08;
  B.box(st.len, st.h, st.wid, M, 0, y0 + st.h / 2 - 0.05, 0, 0.18);
  const cl = st.van ? st.len * 0.78 : st.len * 0.55, cx = st.van ? -st.len * 0.06 : -st.len * 0.06;
  B.box(cl, st.cab, st.wid * 0.9, M, cx, y0 + st.h + st.cab / 2 - 0.12, 0, 0.16);
  // windows: side panes + windscreen (dark glass with a light streak)
  for (const s of [1, -1]) { B.box(cl * 0.86, st.cab * 0.68, 0.02, GL, cx, y0 + st.h + st.cab / 2 - 0.1, s * st.wid * 0.452, 0);
    B.box(cl * 0.18, st.cab * 0.5, 0.025, GLL, cx + cl * 0.18, y0 + st.h + st.cab / 2 - 0.08, s * st.wid * 0.455, 0); }
  B.box(0.03, st.cab * 0.7, st.wid * 0.8, GL, cx + cl / 2 + 0.005, y0 + st.h + st.cab / 2 - 0.12, 0, 0, [0, 0, -0.35]);
  B.box(0.03, st.cab * 0.65, st.wid * 0.8, GL, cx - cl / 2 - 0.005, y0 + st.h + st.cab / 2 - 0.12, 0, 0, [0, 0, 0.3]);
  for (const s of [1, -1]) { B.box(0.06, 0.16, 0.36, HL, st.len / 2 + 0.01, y0 + st.h * 0.62, s * st.wid * 0.32, 0.03); B.box(0.06, 0.14, 0.32, RL, -st.len / 2 - 0.01, y0 + st.h * 0.62, s * st.wid * 0.32, 0.03); }
  B.box(0.12, 0.16, st.wid * 1.02, CH, st.len / 2 + 0.02, y0 + 0.12, 0, 0.05); B.box(0.12, 0.16, st.wid * 1.02, CH, -st.len / 2 - 0.02, y0 + 0.12, 0, 0.05);
  if (st.stripe) for (const s of [1, -1]) B.box(st.len * 0.9, 0.1, 0.02, toon(st.stripe), 0, y0 + st.h * 0.4, s * st.wid * 0.505, 0);
  const shell = B.done(); body.add(shell); ink(shell, 0.02, 4);
  const wheels: THREE.Group[] = [], tire = new THREE.CylinderGeometry(r, r, 0.26, 18), hub = new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.27, 10);
  const wb = st.len * 0.32;
  for (const [x, z] of [[wb, 1], [wb, -1], [-wb, 1], [-wb, -1]] as [number, number][]) {
    const w = new THREE.Group(), t = new THREE.Mesh(tire, toon("#25232c")), h = new THREE.Mesh(hub, toon("#c9ced6")); t.rotation.x = Math.PI / 2; h.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.0, 0.06, 0.28), toon("#8f96a2")); w.add(t, h, spoke); w.position.set(x, r, z * (st.wid / 2 - 0.08)); g.add(w); wheels.push(w); ink(t, 0.01, 3); }
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
  return { g, body, wheels, wb, r };
}

// ======================= TOWER CRANE =======================
export function makeCrane(color = "#f5b321") {
  const g = new THREE.Group(), top = new THREE.Group(), B = new Builder(), Y = toon(color), D = toon("#3b3d48"), H = 34, R = toon("#e8482a");
  // lattice mast: 4 legs + zig-zag braces
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]) B.box(0.18, H, 0.18, Y, x, H / 2, z, 0);
  for (let y = 0; y < H - 1; y += 1.8) for (const [a, b] of [[[-0.9, -0.9], [0.9, -0.9]], [[0.9, -0.9], [0.9, 0.9]], [[0.9, 0.9], [-0.9, 0.9]], [[-0.9, 0.9], [-0.9, -0.9]]] as [number, number][][]) {
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, along = a[0] === b[0] ? "z" : "x";
    B.box(along === "x" ? 2.4 : 0.1, 0.1, along === "z" ? 2.4 : 0.1, Y, mx, y + 0.9, mz, 0, along === "x" ? [0, 0, 0.75] : [0.75, 0, 0]); }
  B.box(3.4, 0.8, 3.4, toon("#9aa0aa"), 0, 0.4, 0, 0.05);
  const mast = B.done(); g.add(mast);
  // the slewing top: cab, jib (long, +x), counter-jib with its weights, a peak with tie bars, trolley + hook
  const T = new Builder(); T.box(2.2, 1.8, 2.0, Y, 0.6, H + 1.0, 1.4, 0.1); T.box(1.0, 0.8, 1.6, toon("#9fd0ff", { e: 0.3 }), 1.25, H + 1.2, 1.4, 0.02);
  for (let x = 0; x < 34; x += 1.7) { T.box(1.75, 0.12, 0.12, Y, x + 0.85, H + 2.0, -0.6, 0); T.box(1.75, 0.12, 0.12, Y, x + 0.85, H + 2.0, 0.6, 0); T.box(1.8, 0.1, 0.1, Y, x + 0.85, H + 3.0, 0, 0, [0, 0, x % 3.4 ? 0.5 : -0.5]); }
  for (let x = 0; x > -12; x -= 1.7) T.box(1.75, 0.3, 1.4, Y, x - 0.85, H + 2.0, 0, 0);
  T.box(2.2, 1.6, 1.6, D, -10.5, H + 1.2, 0, 0.05); T.box(0.3, 6, 0.3, Y, 0, H + 5, 0, 0);
  T.box(0.08, 0.08, 1, D, 0, 0, 0, 0);   // keep D batch
  const jib = T.done(); top.add(jib);
  const tie1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 4), D), tie2 = tie1.clone();
  const tl = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); };
  tl(tie1, new THREE.Vector3(0, H + 8, 0), new THREE.Vector3(24, H + 3, 0)); tl(tie2, new THREE.Vector3(0, H + 8, 0), new THREE.Vector3(-11, H + 2.5, 0)); top.add(tie1, tie2);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), toon("#ff3a2a", { e: 1 })); lamp.position.set(0, H + 8.2, 0); top.add(lamp);
  const trolley = new THREE.Group(), cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4), D), hookG = new THREE.Group();
  const hk = new Builder(); hk.box(0.6, 0.5, 0.4, R, 0, 0, 0, 0.05); hk.cyl(0.08, 0.5, D, 0, -0.45, 0);
  // the load: a bundle of teal girders on two slings
  hk.box(6.0, 0.45, 0.5, toon(PAL.teal), 0, -2.0, -0.3, 0.04); hk.box(6.0, 0.45, 0.5, toon(PAL.teal), 0, -2.0, 0.3, 0.04); hk.box(6.0, 0.45, 0.5, toon(PAL.teal), 0, -1.55, 0, 0.04);
  const hook = hk.done(); hookG.add(hook); trolley.add(cable, hookG); top.add(trolley);
  top.position.set(0, 0, 0); g.add(top);
  ink(mast, 0.03, 3); ink(jib, 0.03, 3); ink(hook, 0.03, 3);
  return { g, top, H, set: (yaw: number, trolleyX: number, drop: number, load: string, swing: number) => {
    top.rotation.y = yaw; trolley.position.set(trolleyX, H + 1.8, 0); cable.scale.y = drop; cable.position.y = -drop / 2; hookG.position.set(0, -drop, 0); hookG.rotation.z = swing; hookG.rotation.y = 0.4 * swing;
    (hook.children as THREE.Mesh[]).forEach((m) => { const mm = m.material as THREE.MeshToonMaterial; if (mm.color && mm.color.getHexString() === new THREE.Color(PAL.teal).getHexString()) m.visible = load !== "none"; }); } };
}

// ======================= FOOD =======================
export function cheeseburger() {
  const B = new Builder(), bun = toon("#e8a24a"), patty = toon("#6a3a24"), cheese = toon("#ffcf2a"), let_ = toon("#5fd04a"), tom = toon("#ee3a2e"), seed = toon("#fff6dc");
  B.put(new THREE.SphereGeometry(0.06, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), bun, [0, 0.055, 0], [0, 0, 0], [1, 0.75, 1]);
  B.cyl(0.058, 0.018, bun, 0, 0.0, 0, [0, 0, 0], 16); B.cyl(0.062, 0.022, patty, 0, 0.022, 0, [0, 0, 0], 16);
  B.box(0.11, 0.006, 0.11, cheese, 0, 0.036, 0, 0, [0, 0.4, 0]); B.cyl(0.066, 0.008, let_, 0, 0.042, 0, [0, 0, 0], 9); B.cyl(0.05, 0.01, tom, 0, 0.049, 0, [0, 0, 0], 14);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 0.025 + 0.012 * (i % 3); B.ball(0.004, seed, rr * Math.cos(a), 0.055 + 0.04 * Math.sqrt(1 - (rr / 0.06) ** 2) * 0.75, rr * Math.sin(a), [1.8, 0.6, 1]); }
  const g = B.done(); ink(g, 0.004, 3); return g;
}
export function donut() {
  const g = new THREE.Group(), d = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.017, 12, 24), toon("#e0a050")), f = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0145, 10, 24, Math.PI * 2), toon("#ff8ac8"));
  f.position.z = 0.004; g.add(d, f); const B = new Builder(), cols = ["#ffffff", "#ffe23a", "#3ac8ff", "#7a5ce0", "#3dbb6a"];
  for (let i = 0; i < 22; i++) { const a = i * 0.29 + hash(i) * 0.2, rr = 0.03 + 0.008 * (hash(i, 2) - 0.5); B.box(0.008, 0.0025, 0.0025, toon(cols[i % 5]), rr * Math.cos(a), rr * Math.sin(a), 0.017, 0, [0, 0, a + hash(i, 3)]); }
  g.add(B.done()); ink(d, 0.003, 3); return g;   // ring in the x-y plane: stands on its edge in a slot that runs along z → rotate y by 90° when used
}
export function hotdog() {
  const g = new THREE.Group(), bun = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.12, 6, 12), toon("#e8a24a")), dog = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.15, 6, 12), toon("#d0482e"));
  bun.rotation.z = Math.PI / 2; dog.rotation.z = Math.PI / 2; bun.scale.set(1, 1, 0.8); dog.position.y = 0.012; g.add(bun, dog);
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) pts.push(new THREE.Vector3(-0.065 + (0.13 * i) / 24, 0.025, 0.006 * Math.sin(i * 1.6)));
  const must = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.0028, 6), toon("#ffd21a", { e: 0.2 })); g.add(must);
  ink(bun, 0.003, 3); ink(dog, 0.002, 2); return g;   // long along x
}
export function potatoChip() {
  const geo = new THREE.CircleGeometry(0.03, 24), p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.35 * (x * x - y * y) / 0.03); p.setY(i, y * 0.85); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, toon("#f6c94a", { side: THREE.DoubleSide })); const g = new THREE.Group(); g.add(m);
  const e = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.031, 24), toon("#c99428", { side: THREE.DoubleSide })); { const q = e.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, 0.35 * (x * x - y * y) / 0.03); q.setY(i, y * 0.85); } } g.add(e);
  return g;   // a thin disc in the x-y plane (stands on edge in the slot)
}

// ======================= TOOLS =======================
/** tape measure: yellow case + a tape of length L along +x with inch ticks and a "6 IN" mark; origin = case */
export function tapeMeasure(L = 0.3) {
  const g = new THREE.Group(), cs = new Builder(); cs.box(0.07, 0.07, 0.03, toon("#ffd21a"), 0, 0, 0, 0.012); cs.cyl(0.018, 0.032, toon("#25232c"), 0, 0, 0, [Math.PI / 2, 0, 0], 12);
  const c = cs.done(); g.add(c); ink(c, 0.003, 3);
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.025), new THREE.MeshBasicMaterial({ map: signTex(1024, 26, (q, w, h) => { q.fillStyle = "#ffe23a"; q.fillRect(0, 0, w, h); q.fillStyle = "#1a1a22";
    for (let i = 0; i <= 40; i++) { const x = (i / 40) * w; q.fillRect(x, 0, 2, i % 4 === 0 ? 14 : 7); } q.font = `bold 15px ${FONT}`; for (let i = 1; i <= 10; i++) q.fillText(String(i), (i / 10) * w - 10, 24); }), toneMapped: false, side: THREE.DoubleSide }));
  tape.rotation.x = -Math.PI / 2; tape.position.set(0.035, -0.03, 0); g.add(tape);
  return { g, setLen: (l: number) => { tape.scale.x = Math.max(0.001, l); tape.position.x = 0.035 + l / 2; ((tape.material as THREE.MeshBasicMaterial).map as THREE.Texture).repeat.set(l / 0.254, 1); } };
}
/** wheelbarrow of grey cement (origin = under the wheel axle; handles towards −x) */
export function wheelbarrow() {
  const B = new Builder(), R = toon("#2f7fe0"), D = toon("#3b3d48"), C = toon("#b9b6ae");
  B.put(new THREE.CylinderGeometry(0.42, 0.28, 0.32, 16, 1, true), R, [-0.55, 0.62, 0], [0, 0, 0], [1.25, 1, 0.95]);
  B.cyl(0.28, 0.04, R, -0.55, 0.47, 0, [0, 0, 0], 16); B.cyl(0.4, 0.06, C, -0.55, 0.74, 0, [0, 0, 0], 16, 0.36);
  B.ball(0.12, C, -0.6, 0.78, 0.08, [1.4, 0.5, 1]); B.cyl(0.03, 1.5, D, -0.75, 0.55, 0.22, [0, 0, Math.PI / 2 - 0.25]); B.cyl(0.03, 1.5, D, -0.75, 0.55, -0.22, [0, 0, Math.PI / 2 - 0.25]);
  B.cyl(0.02, 0.4, D, -0.9, 0.22, 0.2); B.cyl(0.02, 0.4, D, -0.9, 0.22, -0.2);
  B.cyl(0.2, 0.09, toon("#25232c"), 0, 0.2, 0, [Math.PI / 2, 0, 0], 16); B.cyl(0.07, 0.1, toon("#c9ced6"), 0, 0.2, 0, [Math.PI / 2, 0, 0], 8);
  B.box(0.18, 0.06, 0.08, toon("#ff8a2a"), -1.48, 0.88, 0.22, 0.02); B.box(0.18, 0.06, 0.08, toon("#ff8a2a"), -1.48, 0.88, -0.22, 0.02);
  const g = B.done(); ink(g, 0.012, 3); return g;
}
/** giant ceremonial scissors (blades along +x, open by `open`) */
export function scissors() {
  const g = new THREE.Group(), a = new THREE.Group(), b = new THREE.Group(), G = toon("#f2c230"), S = toon("#dfe6ee");
  for (const [p, s] of [[a, 1], [b, -1]] as [THREE.Group, number][]) { const B = new Builder(); B.box(0.62, 0.05, 0.02, S, 0.32, 0, 0, 0.01); B.put(new THREE.TorusGeometry(0.09, 0.025, 6, 14), G, [-0.12, s * 0.06, 0]);
    const m = B.done(); p.add(m); ink(m, 0.005, 3); g.add(p); }
  return { g, set: (open: number) => { a.rotation.z = 0.35 * open; b.rotation.z = -0.35 * open; } };
}
export function wrench() { const B = new Builder(), S = toon("#c9d3dc"); B.box(0.75, 0.07, 0.03, S, 0, 0, 0, 0.012); B.put(new THREE.TorusGeometry(0.08, 0.03, 6, 12, Math.PI * 1.5), S, [0.42, 0, 0], [0, 0, -0.8]);
  const g = B.done(); ink(g, 0.006, 3); return g; }

// ======================= SIGNS =======================
/** interstate shield on two posts (2.4 m wide), with an arrow board */
export function interstateSign() {
  const g = new THREE.Group(), P = new Builder(); P.cyl(0.07, 4.4, toon("#9aa0aa"), -0.8, 2.2, 0); P.cyl(0.07, 4.4, toon("#9aa0aa"), 0.8, 2.2, 0); const posts = P.done(); g.add(posts); ink(posts, 0.02, 3);
  const t = signTex(512, 560, (q, w, h) => { q.fillStyle = "#ffffff"; q.beginPath(); q.moveTo(20, 40); q.quadraticCurveTo(w / 2, -20, w - 20, 40); q.lineTo(w - 30, 320); q.quadraticCurveTo(w - 60, 480, w / 2, 545); q.quadraticCurveTo(60, 480, 30, 320); q.closePath(); q.fill();
    q.fillStyle = "#d8262a"; q.beginPath(); q.moveTo(40, 58); q.quadraticCurveTo(w / 2, 8, w - 40, 58); q.lineTo(w - 44, 150); q.lineTo(44, 150); q.closePath(); q.fill();
    q.fillStyle = "#1d48a8"; q.beginPath(); q.moveTo(44, 165); q.lineTo(w - 44, 165); q.lineTo(w - 48, 320); q.quadraticCurveTo(w - 74, 460, w / 2, 520); q.quadraticCurveTo(74, 460, 48, 320); q.closePath(); q.fill();
    q.fillStyle = "#ffffff"; q.textAlign = "center"; q.font = `bold 62px ${FONT}`; q.fillText("INTERSTATE", w / 2, 125); q.font = `bold 230px ${FONT}`; q.fillText("99", w / 2, 410); });
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide }));
  shield.position.set(0, 4.1, 0.08); g.add(shield);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), signMat(signTex(640, 220, (q, w, h) => { q.fillStyle = "#1f7a3e"; q.fillRect(0, 0, w, h); q.strokeStyle = "#fff"; q.lineWidth = 8; q.strokeRect(10, 10, w - 20, h - 20);
    q.fillStyle = "#fff"; q.font = `bold 70px ${FONT}`; q.textAlign = "center"; q.fillText("FIRST TO FINISH", w / 2, 100); q.font = `bold 60px ${FONT}`; q.fillText("WINS ←", w / 2, 180); })));
  board.position.set(0, 2.55, 0.08); g.add(board);
  return g;
}
/** the giant roadside thermometer: a tall board with a glass tube whose red mercury rises, the °F readout and a month card under it */
export function thermometer() {
  const g = new THREE.Group(), H = 5.2, P = new Builder(); P.box(1.3, H, 0.18, toon("#f4f1ea"), 0, H / 2 + 0.4, 0, 0.08); P.box(0.3, 0.5, 0.3, toon("#9aa0aa"), 0, 0.25, 0, 0.03);
  const post = P.done(); g.add(post); ink(post, 0.02, 4);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, H - 0.15), signMat(signTex(256, 1100, (q, w, h) => { q.fillStyle = "#fffaf0"; q.fillRect(0, 0, w, h); q.fillStyle = "#1d2a5c"; q.font = `bold 46px ${FONT}`; q.textAlign = "center";
    q.fillText("TEMP", w / 2, 60); q.font = `bold 26px ${FONT}`; for (let i = 0; i <= 8; i++) { const y = 980 - i * 105; q.fillRect(w * 0.62, y, 40, 5); q.textAlign = "left"; q.fillText(`${40 + i * 10}°`, w * 0.66 + 22, y + 10); } }), 0.95));
  face.position.set(0, H / 2 + 0.4, 0.1); g.add(face);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, H - 1.2, 14), toon("#e6eef6")); tube.position.set(-0.2, H / 2 + 0.45, 0.16); g.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), glow("#ff2a1a", 1.1)); bulb.position.set(-0.2, 0.95, 0.18); g.add(bulb);
  const merc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 12), glow("#ff2a1a", 1.1)); merc.position.set(-0.2, 0, 0.22); g.add(merc);
  ink(tube, 0.01, 3);
  // the readout and the month card (redrawn when they change)
  const rc = document.createElement("canvas"); rc.width = 512; rc.height = 300; const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), signMat(rt, 0.95)); card.position.set(0, H + 0.95, 0.12); g.add(card);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.08), toon("#1d2a5c")); frame.position.set(0, H + 0.95, 0.06); g.add(frame); ink(frame, 0.012, 3);
  let last = "";
  return { g, set: (level: number, deg: number, month: string) => {
    const y0 = 1.1, y1 = H - 0.15, top = y0 + (y1 - y0) * level; merc.scale.y = top - y0; merc.position.y = (top + y0) / 2;
    const key = `${deg}|${month}`; if (key !== last) { last = key; const q = rc.getContext("2d")!; q.fillStyle = "#ffd23a"; q.fillRect(0, 0, 512, 300); q.fillStyle = "#1d2a5c"; q.textAlign = "center";
      q.font = `bold 96px ${FONT}`; q.fillText(month, 256, 112); q.fillStyle = "#e0241a"; q.font = `bold 140px ${FONT}`; q.fillText(`${deg}°F`, 256, 262); rt.needsUpdate = true; } } };
}
/** the locals' hand-painted plank: "OL' BA-DUMP", hung on two chains, it swings */
export function plankSign() {
  const g = new THREE.Group(), pivot = new THREE.Group(); g.add(pivot);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.05), toon("#b8783e")); plank.position.y = -0.55; pivot.add(plank); ink(plank, 0.01, 3);
  const t = signTex(768, 256, (q, w, h) => { q.fillStyle = "#c98a4a"; q.fillRect(0, 0, w, h); q.strokeStyle = "#9a6232"; q.lineWidth = 3; for (let i = 0; i < 9; i++) { q.beginPath(); q.moveTo(0, 20 + i * 28); q.bezierCurveTo(w * 0.3, 10 + i * 28, w * 0.7, 34 + i * 28, w, 22 + i * 28); q.stroke(); }
    q.fillStyle = "#fff6e6"; q.font = `bold 120px ${FONT}`; q.textAlign = "center"; q.textBaseline = "middle"; q.save(); q.translate(w / 2, h / 2 + 6); q.rotate(-0.04); q.fillText("OL' BA-DUMP", 0, 0); q.restore(); });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.46), signMat(t, 0.9)); face.position.set(0, -0.55, 0.03); pivot.add(face);
  const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.03; pivot.add(back);
  for (const x of [-0.6, 0.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), toon("#3b3d48")); c.position.set(x, -0.15, 0); pivot.add(c); }
  return { g, set: (swing: number) => { pivot.rotation.x = swing; } };
}
/** July-4th bunting: little red-white-blue flags on a line between two points, fluttering */
export function bunting(a: THREE.Vector3, b: THREE.Vector3, n = 16, sag = 0.5) {
  const g = new THREE.Group(), flags: THREE.Mesh[] = [], cols = ["#e8302a", "#f4f1ea", "#2a52c8"];
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(a.clone().lerp(b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0))); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 4), toon("#3b3d48")));
  const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-0.16, 0, 0, 0.16, 0, 0, 0, -0.34, 0], 3)); tri.computeVertexNormals();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, f = new THREE.Mesh(tri, toon(cols[i % 3], { side: THREE.DoubleSide, e: 0.15 })); f.position.copy(a.clone().lerp(b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)));
    f.lookAt(f.position.clone().add(new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize())); g.add(f); flags.push(f); }
  return { g, set: (F: number) => flags.forEach((f, i) => { f.rotation.z = 0.25 * Math.sin(F * 0.25 + i); }) };
}
/** daytime fireworks: bursts of coloured streak points, each a pure function of F */
export function fireworks(bursts: { at: [number, number, number]; f: number; color: string; r: number }[]) {
  const n = 60, groups = bursts.map((b) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: new THREE.Color(b.color).multiplyScalar(1.6), size: 0.9, toneMapped: false, transparent: true, depthWrite: false, fog: false })); p.frustumCulled = false; return { p, b }; });
  const g = new THREE.Group(); groups.forEach(({ p }) => g.add(p));
  return { g, set: (F: number) => groups.forEach(({ p, b }) => { const t = (F - b.f) / 30, a = p.geometry.attributes.position as THREE.BufferAttribute, m = p.material as THREE.PointsMaterial;
    p.visible = t > 0 && t < 1.6; m.opacity = Math.max(0, 1 - Math.max(0, t - 0.6)); const R = b.r * (1 - Math.exp(-3 * t));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, th = Math.acos(1 - 2 * u), ph = i * 2.399; a.setXYZ(i, b.at[0] + R * Math.sin(th) * Math.cos(ph), b.at[1] + R * Math.cos(th) - 4 * t * t, b.at[2] + R * Math.sin(th) * Math.sin(ph)); }
    a.needsUpdate = true; }) };
}
/** confetti over the ribbon (row 11): little cards that burst up and flutter down */
export function confetti(at: THREE.Vector3, f0: number) {
  const n = 90, cols = ["#e8302a", "#ffd23a", "#2a52c8", "#3dbb6a", "#ff7eb0", "#ffffff"], g = new THREE.Group(), geo = new THREE.PlaneGeometry(0.06, 0.04);
  const bits = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(geo, toon(cols[i % 6], { side: THREE.DoubleSide, e: 0.3 })); g.add(m); return m; });
  return { g, set: (F: number) => { const t = (F - f0) / 30; bits.forEach((m, i) => { m.visible = t > 0 && t < 3;
    const a = i * 2.399, s = 0.8 + 1.4 * hash(i), up = 2.6 + 1.8 * hash(i, 2), tt = Math.max(0, t);
    m.position.set(at.x + Math.cos(a) * s * Math.min(tt, 0.6) + 0.15 * Math.sin(tt * 6 + i), at.y + up * Math.min(tt, 0.5) - Math.max(0, tt - 0.5) * 0.9, at.z + Math.sin(a) * s * Math.min(tt, 0.6));
    m.rotation.set(tt * 7 + i, tt * 5 + i * 0.3, tt * 3); }); } };
}

// ======================= THE 3D "BA-DUMP!" POP =======================
let FONT3: Font | null = null;
export const loadFont = async (url: string) => { const { FontLoader } = await import("three/examples/jsm/loaders/FontLoader.js"); FONT3 = await new FontLoader().loadAsync(url); };
/** extruded bold letters, yellow face, red-orange sides, thick ink; scale and wobble set per frame */
export function popText(text: string, size = 0.5, face = "#ffd23a", side = "#e8482a") {
  const g = new THREE.Group(); if (!FONT3) return { g, set: (_k: number, _w: number) => {} };
  return buildPop(g, text, size, face, side);
}
function buildPop(g: THREE.Group, text: string, size: number, face: string, side: string) {
  const geo = new TextGeometry(text, { font: FONT3!, size, depth: size * 0.35, curveSegments: 5, bevelEnabled: true, bevelThickness: size * 0.04, bevelSize: size * 0.03, bevelSegments: 2 });
  geo.computeBoundingBox(); const bb = geo.boundingBox!; geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, 0);
  const m = new THREE.Mesh(geo, [toon(face, { e: 0.45 }), toon(side, { e: 0.3 })]); g.add(m);
  const shell = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#141018", side: THREE.BackSide })); shell.scale.set(1.06, 1.1, 1.3); g.add(shell);
  return { g, set: (k: number, wob: number) => { g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, k)); g.rotation.z = wob; } };
}
/** pop curve: 0 → 1.25 in 3 f → 1 at 6 f → holds → 0 over the last 4 f */
export const popK = (F: number, f0: number, hold = 14) => { const t = F - f0; if (t < 0 || t > hold + 4) return 0; if (t < 3) return 1.25 * (t / 3); if (t < 6) return 1.25 - 0.25 * ((t - 3) / 3); if (t <= hold) return 1; return 1 - (t - hold) / 4; };
