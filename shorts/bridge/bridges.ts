// Ol' Ba-Dump · THE TWO BRIDGES.
//  · TEAL (the rookie's, z = 0): a steel deck on two box girders, carried by twin parabolic arch ribs that spring from the walls 22 m down;
//    the deck stops HALF A FOOT short of the east cliff (gap(F)); jagged finger plates are slapped on and zip shut (plateIn(F, z)).
//    The deck grows into the gap as it heats: the whole deck group slides +x by HALF_FOOT − gap(F) (the west end is buried in its abutment).
//  · ORANGE-RED TRUSS (the rival's, z = −18): Warren trusses on a flush deck, bolted to the rock at both ends. Its geometry is merged per
//    material and bent every frame by rivalDeckY(x, F) (the hump), so the trusses ride the buckle. 8 anchor bolts glow and burst out.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { inkOutline } from "../../kit/ink";
import { toon, glow, signTex, signMat, FONT, PAL } from "./mats";
import { XE, TEAL, HALF_FOOT, gap, PLATES, plateIn, RIVAL, rivalDeckY, humpH, BOLT_POP, boltGlow, RIBBON_X, RIBBON_CUT, ramp, clamp } from "./layout";

const inkAll = (g: THREE.Object3D, w = 0.05, max = 10) => inkOutline(g, { width: w, min: 2.6, max });   // thick comic-book line

// ======================= TEAL ARCH =======================
/** tooth edge: 0 → 1 → 0 over one tooth along z */
const tri = (z: number, p: number) => { const u = (((z / p) % 1) + 1) % 1; return 1 - Math.abs(2 * u - 1); };
const TOOTH_P = (TEAL.z1 - TEAL.z0) / 30, SEG_TEETH = 2, NSEG = 15;
/** a plate segment: from z0 to z0 + SEG_TEETH teeth; the toothed edge at x = edge + depth·tri(z); solid side towards −x (deck) or +x (cliff) */
function plateSeg(z0: number, side: -1 | 1, edge: number) {
  const s = new THREE.Shape(), n = SEG_TEETH * 8, len = SEG_TEETH * TOOTH_P;
  // shape in (x, z) → (shape.x = x, shape.y = z); extruded up along +y after rotation
  const back = edge + side * PLATES.plateW;
  s.moveTo(back, z0);
  for (let i = 0; i <= n; i++) { const z = z0 + (len * i) / n; s.lineTo(edge + PLATES.depth * tri(z - TEAL.z0, TOOTH_P), z); }
  s.lineTo(back, z0 + len); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 0.03, 0);   // y from 0 to 0.03
  return g;
}

export function buildTeal() {
  const root = new THREE.Group(), deck = new THREE.Group(); root.add(deck);
  const T = toon(PAL.teal), TD = toon(PAL.tealDark), AS = toon("#4d5060"), Y = toon("#ffd23a", { e: 0.25 }), W = toon("#f4f1ea", { e: 0.15 }), ST = toon("#93a7b8"), CON = toon(PAL.concrete);
  const B = new Builder(), x0 = -XE - 0.6, x1 = XE - HALF_FOOT, L = x1 - x0, cx = (x0 + x1) / 2;
  // deck slab + asphalt + lane paint
  // the slab: 0.42 m deep, thinned to 0.25 m over the last 1.3 m (the cantilever lip the hook looks through)
  B.box(L - 1.3, 0.36, TEAL.z1 - TEAL.z0, TD, x0 + (L - 1.3) / 2, -0.24, 0, 0.03); B.box(0.84, 0.19, TEAL.z1 - TEAL.z0, TD, x1 - 0.5 - 0.42, -0.155, 0, 0.02); B.box(0.5, 0.06, TEAL.z1 - TEAL.z0, TD, x1 - 0.25, -0.09, 0, 0.01);   // the last 0.5 m: a 12 cm steel lip
  B.box(L, 0.06, TEAL.z1 - TEAL.z0 - 0.5, AS, cx, -0.03, 0, 0);
  for (let x = x0 + 1.5; x < x1 - 2; x += 5) B.box(2.6, 0.012, 0.15, Y, x + 1.3, 0.004, 0, 0);
  for (const z of [3.7, -3.7]) B.box(L, 0.012, 0.14, W, cx, 0.004, z, 0);
  // curbs, rails and posts
  for (const s of [1, -1]) { const zc = s * (TEAL.z1 - 0.2);
    B.box(L, 0.22, 0.4, TD, cx, 0.11, zc, 0.03);
    for (let x = x0 + 1; x < x1 - 0.2; x += 2.0) B.box(0.14, TEAL.railH, 0.14, T, x, 0.22 + TEAL.railH / 2, zc, 0.03);
    B.box(L - 0.3, 0.12, 0.18, T, cx, 0.22 + TEAL.railH, zc, 0.04); B.box(L - 0.3, 0.08, 0.1, T, cx, 0.22 + TEAL.railH * 0.5, zc, 0.02); }
  // two box girders under the slab
  // the girders stop 1.3 m before the east end: the last 1.3 m of slab is a thin cantilever (0.42 m), so the half-foot slot can be seen THROUGH
  const gL = L - 1.3; for (const z of [3.0, -3.0]) { B.box(gL, 1.3, 0.7, T, x0 + gL / 2, -1.07, z, 0.05); B.box(0.7, 1.0, 0.7, T, x0 + gL - 0.1, -0.95, z, 0.05); }
  // floor beams under the deck every 4 m
  for (let x = x0 + 2; x < x1; x += 4) B.box(0.4, 0.8, 6.6, TD, x, -0.85, 0, 0.03);
  deck.add(B.done());
  // the deck end face: a steel end plate with a dark seam (the half foot is read against it)
  const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, TEAL.z1 - TEAL.z0), toon("#5f7482")); endPlate.position.set(x1 - 0.03, -0.06, 0); deck.add(endPlate);
  // the arch: twin ribs (they do not slide with the deck: they are the fixed support; the deck rides on bearings)
  const A = new Builder(), ys = -22, xs = XE - 0.5, yc = -2.1, rib = (x: number) => yc - (yc - ys) * (x / xs) ** 2, N = 44;
  for (const z of [3.0, -3.0]) {
    for (let i = 0; i < N; i++) { const xa = -xs + (2 * xs * i) / N, xb = -xs + (2 * xs * (i + 1)) / N, ya = rib(xa), yb = rib(xb), l = Math.hypot(xb - xa, yb - ya);
      A.box(l + 0.08, 1.0, 0.8, T, (xa + xb) / 2, (ya + yb) / 2, z, 0.04, [0, 0, Math.atan2(yb - ya, xb - xa)]); }
    for (let x = -xs + 3.2; x < xs - 1; x += 3.6) { const y0 = rib(x) + 0.4, y1 = -1.72; if (y1 - y0 > 0.3) A.box(0.42, y1 - y0, 0.42, T, x, (y0 + y1) / 2, z, 0.04); }
    A.box(1.8, 1.2, 1.6, CON, xs + 0.2, ys - 0.3, z, 0.06);   // the east springing seat on the sheer cliff (the west rib runs into the sloping rock)
  }
  for (let x = -xs + 2; x < xs - 1; x += 3.6) { const y = rib(x); A.box(0.3, 0.35, 6.0, TD, x, y, 0, 0.02); }   // struts between the ribs
  for (let x = -xs + 3.8; x < xs - 3; x += 7.2) { const y = rib(x); A.at([x, y, 0], [0, 0, 0], 1, () => { A.box(0.18, 0.18, 7.4, ST, 0, 0, 0, 0, [0, 0.68, 0]); A.box(0.18, 0.18, 7.4, ST, 0, 0, 0, 0, [0, -0.68, 0]); }); }
  const arch = A.done(); root.add(arch);
  inkAll(deck); inkAll(arch, 0.08, 8);
  // the jagged plates: deck-side segments (ride with the deck) and cliff-side segments (fixed); each segment its own mesh for the zip
  const PM = toon("#8fa2b4"), segs: { m: THREE.Mesh; side: -1 | 1; zc: number }[] = [];
  for (let i = 0; i < NSEG; i++) { const z0 = TEAL.z0 + i * SEG_TEETH * TOOTH_P;
    const d = new THREE.Mesh(plateSeg(z0, -1, x1), PM); deck.add(d); segs.push({ m: d, side: -1, zc: z0 + TOOTH_P });
    const c = new THREE.Mesh(plateSeg(z0, 1, XE), PM); root.add(c); segs.push({ m: c, side: 1, zc: z0 + TOOTH_P });
    inkOutline(d, { width: 0.012, min: 1.6, max: 4 }); inkOutline(c, { width: 0.012, min: 1.6, max: 4 }); }
  // diamond tread dots on the plates (read as steel at macro range)
  const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.008, 0.016), toon("#b6c6d4"), NSEG * 2 * 18); let ti = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const treads: { side: -1 | 1; zc: number; p: THREE.Vector3; r: number }[] = [];
  for (const s of segs) for (let k = 0; k < 18; k++) { const p = new THREE.Vector3((s.side < 0 ? x1 : XE) + s.side * (0.12 + 0.36 * ((k % 6) / 5)), 0.034, s.zc - TOOTH_P * 0.8 + (TOOTH_P * 1.6 * Math.floor(k / 6)) / 2); treads.push({ side: s.side, zc: s.zc, p, r: (k % 2 ? 0.6 : -0.6) }); }
  root.add(tread); tread.frustumCulled = false;
  return { root, deck, segs, tread, update: (F: number) => {
    const shift = HALF_FOOT - gap(F); deck.position.x = shift;
    for (const s of segs) { const k = plateIn(F, s.zc); s.m.visible = F >= PLATES.slap;
      s.m.position.set(s.side * 0.35 * (1 - k), 0.32 * (1 - k) * (1 - k), 0); s.m.rotation.z = -s.side * 0.4 * (1 - k); }
    ti = 0; for (const t of treads) { const k = plateIn(F, t.zc); const p = t.p.clone(); if (t.side < 0) p.x += shift; p.x += t.side * 0.35 * (1 - k); p.y += 0.32 * (1 - k) * (1 - k);
      M.compose(p, Q.setFromEuler(new THREE.Euler(0, t.r, 0)), new THREE.Vector3(F >= PLATES.slap ? 1 : 0, 1, 1)); tread.setMatrixAt(ti++, M); }
    tread.instanceMatrix.needsUpdate = true;
  } };
}

// ======================= ORANGE TRUSS =======================
export function buildRival() {
  const root = new THREE.Group(); root.position.z = RIVAL.z;
  const O = toon(PAL.orange), OD = toon(PAL.orangeDark), AS = toon("#4d5060"), Y = toon("#ffd23a", { e: 0.25 }), W = toon("#f4f1ea", { e: 0.15 }), GR = toon("#3b3d48");
  const B = new Builder(), x0 = -XE - 0.6, x1 = XE + 0.6, h = RIVAL.half;
  /** a member from a to b split into ~0.9 m pieces (so it bends with the hump) */
  const member = (a: [number, number, number], b: [number, number, number], w: number, d: number, m: THREE.Material) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(l / 0.9)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; B.box(l / n + 0.02, w, d, m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0.02, [0, 0, ang]); } };
  // deck: slab, asphalt, lanes (1 m pieces)
  for (let x = x0; x < x1 - 0.01; x += 1) { B.box(1.02, 0.4, 2 * h, OD, x + 0.5, -0.26, 0, 0); B.box(1.02, 0.06, 2 * h - 0.4, AS, x + 0.5, -0.03, 0, 0);
    B.box(1.02, 0.012, 0.14, W, x + 0.5, 0.004, 3.5, 0); B.box(1.02, 0.012, 0.14, W, x + 0.5, 0.004, -3.5, 0); }
  for (let x = x0 + 1.5; x < x1 - 2; x += 5) member([x, 0.004, 0], [x + 2.6, 0.004, 0], 0.012, 0.15, Y);
  // the two trusses: bottom chord, top chord, verticals, diagonals (Warren), portal struts across the top
  const xa = -XE + 0.8, xb = XE - 0.8, P = RIVAL.panels, pl = (xb - xa) / P, H = RIVAL.trussH;
  for (const z of [-h + 0.25, h - 0.25]) {
    member([xa - 0.4, 0.3, z], [xb + 0.4, 0.3, z], 0.5, 0.45, O); member([xa + pl, H, z], [xb - pl, H, z], 0.5, 0.45, O);
    member([xa, 0.3, z], [xa + pl, H, z], 0.42, 0.42, O); member([xb, 0.3, z], [xb - pl, H, z], 0.42, 0.42, O);   // end posts
    for (let i = 1; i < P; i++) { const x = xa + i * pl; member([x, 0.3, z], [x, H, z], 0.3, 0.3, O); }
    for (let i = 1; i < P - 1; i++) { const x = xa + i * pl; if (i % 2) member([x, 0.3, z], [x + pl, H, z], 0.3, 0.3, O); else member([x, H, z], [x + pl, 0.3, z], 0.3, 0.3, O); }
  }
  // (no cross struts over the roadway: the trusses stand on their own — nothing floats above the deck)
  // low rails along the curbs
  for (const z of [-h + 0.75, h - 0.75]) { member([x0, 0.12, z], [x1, 0.12, z], 0.24, 0.3, OD); }
  const steel = B.done(); root.add(steel);
  // anchor plates (flush into the rock at both ends) with their bolts: the east plate's 8 bolts are their own meshes (they burst)
  const plateM = toon("#5a5c68"), plates: THREE.Mesh[] = [];
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 2 * h - 0.6), plateM); p.position.set(s * XE, 0.025, 0); root.add(p); plates.push(p); }
  const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 6), boltMats = BOLT_POP.map(() => new THREE.MeshToonMaterial({ color: "#8a8c98", emissive: new THREE.Color("#ff3a10"), emissiveIntensity: 0 }));
  const bolts = BOLT_POP.map((_, i) => { const b = new THREE.Mesh(boltGeo, boltMats[i]); const row = i % 2, col = Math.floor(i / 2);
    b.userData.base = new THREE.Vector3(XE - 0.55 + row * 1.1, 0.13, -h + 1.4 + col * ((2 * h - 2.8) / 3)); b.position.copy(b.userData.base); root.add(b); return b; });
  for (const s of [-1]) for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(boltGeo, toon("#8a8c98")); b.position.set(s * XE - 0.55 + (i % 2) * 1.1, 0.13, -h + 1.4 + Math.floor(i / 2) * ((2 * h - 2.8) / 3)); root.add(b); }
  // the portal sign and the GRAND OPENING banner on the east portal; the ribbon on its stanchions
  const brand = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.1), signMat(signTex(1024, 176, (g, w, hh) => { g.fillStyle = "#1d2a5c"; g.fillRect(0, 0, w, hh); g.strokeStyle = "#ffd23a"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, hh - 16);
    g.fillStyle = "#ffffff"; g.font = `bold 92px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FLAWLESS BRIDGE CO.", w / 2, hh / 2 + 4); })));
  brand.position.set(xb - pl + 0.3, H + 0.85, h - 0.02); root.add(brand);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), new THREE.MeshBasicMaterial({ map: signTex(1024, 184, (g, w, hh) => { g.fillStyle = "#ffd23a"; g.fillRect(0, 0, w, hh); g.fillStyle = "#e8482a";
    for (let i = 0; i < w; i += 64) { g.beginPath(); g.moveTo(i, hh); g.lineTo(i + 32, hh - 26); g.lineTo(i + 64, hh); g.fill(); }
    g.fillStyle = "#1d2a5c"; g.font = `bold 104px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GRAND OPENING", w / 2, hh / 2 - 8); }), side: THREE.DoubleSide, toneMapped: false }));
  banner.position.set(xb - 2.0, 3.6, 0); banner.rotation.y = Math.PI / 2; root.add(banner);
  const ribbonM = toon("#e0182a", { side: THREE.DoubleSide }), ribbonL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, h - 0.75), ribbonM), ribbonR = ribbonL.clone();
  const pivotL = new THREE.Group(), pivotR = new THREE.Group(); pivotL.position.set(RIBBON_X, 1.0, -h + 0.75); pivotR.position.set(RIBBON_X, 1.0, h - 0.75);
  ribbonL.position.z = (h - 0.75) / 2; ribbonR.position.z = -(h - 0.75) / 2; pivotL.add(ribbonL); pivotR.add(ribbonR); root.add(pivotL, pivotR);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), ribbonM); bow.position.set(RIBBON_X, 1.0, 0); bow.rotation.y = Math.PI / 2; root.add(bow);
  const SB = new Builder(); for (const z of [-h + 0.75, h - 0.75]) { SB.cyl(0.05, 1.05, toon("#d9b54a"), RIBBON_X, 0.52, z); SB.cyl(0.22, 0.05, toon("#3b3d48"), RIBBON_X, 0.02, z); }
  const stanch = SB.done(); root.add(stanch);
  inkAll(steel); plates.forEach((p) => inkAll(p, 0.016, 4)); bolts.forEach((b) => inkAll(b, 0.01, 3)); inkAll(stanch, 0.016, 4); inkAll(pivotL, 0.01, 3); inkAll(pivotR, 0.01, 3);
  // the deformable meshes: everything merged in `steel` + the brand board + the banner
  const bend: { g: THREE.BufferGeometry; base: Float32Array }[] = [];
  steel.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && !me.userData.isInk) { const p = me.geometry.attributes.position as THREE.BufferAttribute; bend.push({ g: me.geometry, base: new Float32Array(p.array as Float32Array) }); me.frustumCulled = false; } });
  let lastH = -1;
  // sparks of the bursting bolts (points that fly and fall)
  const NSP = 8 * 26, spG = new THREE.BufferGeometry(), spP = new Float32Array(NSP * 3); spG.setAttribute("position", new THREE.BufferAttribute(spP, 3));
  const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ color: new THREE.Color("#ffcf5a").multiplyScalar(2.2), size: 0.07, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.frustumCulled = false; root.add(sparks);
  const update = (F: number) => {
    const hh = Math.round(humpH(F) * 1000) / 1000;
    if (hh !== lastH) { lastH = hh; for (const b of bend) { const p = b.g.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) a[i + 1] = b.base[i + 1] + rivalDeckY(b.base[i], F); p.needsUpdate = true; b.g.computeBoundingSphere(); } }
    brand.position.y = H + 0.85 + rivalDeckY(brand.position.x, F); banner.position.y = 3.6 + rivalDeckY(banner.position.x, F);
    // ribbon: taut until the cut, then both halves swing down
    const cut = ramp(F, RIBBON_CUT, RIBBON_CUT + 10); pivotL.rotation.x = 1.35 * cut; pivotR.rotation.x = -1.35 * cut; bow.visible = F < RIBBON_CUT;
    bow.position.y = 1.0; ribbonM.color.set("#e0182a");
    // bolts: glow, then burst out (up and away, spinning), falling into the gorge
    const gl = boltGlow(F); let k = 0;
    bolts.forEach((b, i) => { const t0 = BOLT_POP[i], t = F - t0, base = b.userData.base as THREE.Vector3; boltMats[i].emissiveIntensity = 1.6 * gl; boltMats[i].color.set("#8a8c98").lerp(new THREE.Color("#ff5a24"), gl);
      if (t <= 0) { b.position.copy(base); b.position.y += t > -4 ? 0.02 * Math.sin(F * 3) : 0; b.rotation.set(0, 0, 0); }
      else { const vx = 0.08 + 0.02 * (i % 3), vy = 0.42 - 0.03 * (i % 4), vz = (i % 2 ? 1 : -1) * 0.05; b.position.set(base.x + vx * t, base.y + vy * t - 0.012 * t * t, base.z + vz * t); b.rotation.set(t * 0.5, t * 0.3, t * 0.7); }
      for (let s = 0; s < 26; s++) { const tt = F - t0; let x = 0, y = -999, z = 0;
        if (tt > 0 && tt < 30) { const a = s * 2.4 + i, sp = 0.05 + 0.1 * ((s * 7) % 10) / 10, up = 0.12 + 0.18 * ((s * 3) % 10) / 10;
          x = base.x + Math.cos(a) * sp * tt; y = base.y + up * tt - 0.008 * tt * tt; z = base.z + Math.sin(a) * sp * tt; }
        spP[k++] = x; spP[k++] = y; spP[k++] = z; } });
    spG.attributes.position.needsUpdate = true;
    plates[0].position.y = 0.025 + 0.06 * clamp((F - BOLT_POP[0]) / 20) * (F > BOLT_POP[0] ? 1 : 0);
  };
  return { root, bolts, update };
}

/** the teal bridge's deck point under the hero props (for the acting): top of the deck at x (y = 0; the plates are 3 cm) */
export const tealTop = (x: number, F: number) => (x > XE - gap(F) - 0.6 && x < XE + 0.6 && F >= PLATES.slap ? 0.03 : 0);
export const glowMat = glow;
