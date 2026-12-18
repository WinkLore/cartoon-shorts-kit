// The Pudding Guy · PROPS: every object of the story, built once, cel-shaded and outlined with the kit's thick inverted-hull ink
// (kit/ink.ts) on top of the full-screen depth ink pass (inkpass.tsx). Pictures only, never letters or digits.
// Many cups and cartons are InstancedMeshes (towers of thousands of cups cost a few draw calls); `set(i, matrix)` moves one.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { inkOutline } from "../../kit/ink";
import { toon, shiny, glow, canvasTex, drawCupIcon, drawHeart, drawStar, drawBarcode, drawCart, PAL, hash } from "./mats";
import { CUP, BOX } from "./layout";

export const ink = <T extends THREE.Object3D>(g: T, w = 0.012, max = 5, min = 1.6): T => { inkOutline(g, { width: w, min, max }); return g; };
const rbox = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.3));
export const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent?: THREE.Object3D) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent?.add(m); return m; };
export const boxAt = (p: THREE.Object3D, w: number, h: number, d: number, col: string | THREE.Material, x: number, y: number, z: number, r = 0.02) =>
  mesh(r > 0 ? rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), typeof col === "string" ? toon(col) : col, x, y, z, p);
export const cylAt = (p: THREE.Object3D, rt: number, rb: number, h: number, col: string | THREE.Material, x: number, y: number, z: number, seg = 20) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof col === "string" ? toon(col) : col, x, y, z, p);

// ======================= PUDDING CUP =======================
let cupGeo: { body: THREE.BufferGeometry; label: THREE.BufferGeometry; lid: THREE.BufferGeometry; dome: THREE.BufferGeometry } | null = null;
const cupGeos = () => {
  if (cupGeo) return cupGeo;
  const { rTop, rBot, h } = CUP;
  const body = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(rBot, 0), new THREE.Vector2(rTop, h * 0.96), new THREE.Vector2(rTop * 1.08, h * 0.97), new THREE.Vector2(rTop * 1.08, h), new THREE.Vector2(0, h)], 24);
  const lr = (y: number) => rBot + (rTop - rBot) * (y / (h * 0.96)) + 0.0015;
  const label = new THREE.CylinderGeometry(lr(h * 0.78), lr(h * 0.18), h * 0.6, 24, 1, true); label.translate(0, h * 0.48, 0);
  const lid = new THREE.CylinderGeometry(rTop * 1.1, rTop * 1.1, 0.004, 24); lid.translate(0, h + 0.002, 0);
  const dome = new THREE.SphereGeometry(rTop * 0.98, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.4, 1); dome.translate(0, h * 0.92, 0);
  cupGeo = { body, label, lid, dome }; return cupGeo;
};
let cupMats: { body: THREE.Material; label: THREE.Material; lid: THREE.Material[]; dome: THREE.Material } | null = null;
const cupMaterials = () => {
  if (cupMats) return cupMats;
  const labelTex = canvasTex(512, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, PAL.chocLight); gr.addColorStop(1, PAL.choc); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = PAL.cream; g.fillRect(0, h * 0.08, w, h * 0.08); g.fillRect(0, h * 0.84, w, h * 0.08);
    drawCupIcon(g, w * 0.17, h * 0.5, h * 0.36); drawStar(g, w * 0.4, h * 0.48, h * 0.2, PAL.gold); drawBarcode(g, w * 0.62, h * 0.26, w * 0.22, h * 0.48, 3);
  });
  const lidTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#f1d27a"; g.fillRect(0, 0, w, h); g.strokeStyle = PAL.choc; g.lineWidth = 10;
    g.beginPath(); for (let k = 0; k < 40; k++) { const q = k * 0.4, r = 8 + k * 1.2; g.lineTo(w / 2 + r * Math.cos(q), h / 2 + r * Math.sin(q)); } g.stroke(); });
  cupMats = { body: toon("#fff7ea"), label: toon("#ffffff", { map: labelTex }), lid: [toon("#e8c25c"), toon("#ffffff", { map: lidTex }), toon("#e8c25c")], dome: shiny(PAL.choc) };
  return cupMats;
};
/** many cups as instanced meshes; set(i, m) places cup i; open = peeled lid showing the chocolate dome */
export const cupInstances = (n: number, o: { open?: boolean; label?: boolean } = {}) => {
  const G = cupGeos(), M = cupMaterials(), g = new THREE.Group();
  const parts = [new THREE.InstancedMesh(G.body, M.body, n), ...(o.label === false ? [] : [new THREE.InstancedMesh(G.label, M.label, n)]), o.open ? new THREE.InstancedMesh(G.dome, M.dome, n) : new THREE.InstancedMesh(G.lid, M.lid, n)];
  parts.forEach((p) => { p.castShadow = p.receiveShadow = true; p.frustumCulled = false; g.add(p); });
  ink(parts[0], 0.006, 3.5, 1.4);
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const set = (i: number, m: THREE.Matrix4 | null) => { parts.forEach((p) => p.setMatrixAt(i, m ?? hidden)); };
  const done = () => parts.forEach((p) => { p.instanceMatrix.needsUpdate = true; });
  for (let i = 0; i < n; i++) set(i, null); done();
  return { g, set, done, n };
};
/** one single cup (held, spotlit) */
export const puddingCup = (open = false) => { const c = cupInstances(1, { open }); c.set(0, new THREE.Matrix4()); c.done(); return c.g; };

// ======================= PUDDING CARTON =======================
const boxTex = {
  front: () => canvasTex(384, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#8a4a22"); gr.addColorStop(1, PAL.choc); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = PAL.cream; g.beginPath(); g.ellipse(w * 0.5, h * 0.56, w * 0.36, h * 0.36, 0, 0, Math.PI * 2); g.fill();
    drawCupIcon(g, w * 0.5, h * 0.58, h * 0.3); drawCupIcon(g, w * 0.2, h * 0.68, h * 0.14); drawCupIcon(g, w * 0.8, h * 0.68, h * 0.14);
    g.fillStyle = PAL.gold; g.fillRect(0, 0, w, h * 0.1); g.strokeStyle = PAL.ink; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }),
  back: () => canvasTex(384, 256, (g, w, h) => { g.fillStyle = "#8a4a22"; g.fillRect(0, 0, w, h); g.fillStyle = PAL.cream; g.fillRect(w * 0.05, h * 0.1, w * 0.9, h * 0.8);
    drawStar(g, w * 0.3, h * 0.48, h * 0.3, "#ffd23a", 16, 0.78); drawStar(g, w * 0.3, h * 0.48, h * 0.17, "#ffb000", 5, 0.45);
    g.save(); g.translate(w * 0.62, h * 0.45); g.fillStyle = "#3a9cff"; g.beginPath(); g.moveTo(-50, 0); g.lineTo(30, -10); g.lineTo(55, 0); g.lineTo(30, 10); g.closePath(); g.fill();
    g.fillRect(-10, -40, 18, 80); g.restore();   // a little plane icon: the offer
    drawBarcode(g, w * 0.52, h * 0.62, w * 0.36, h * 0.22, 7); g.strokeStyle = PAL.ink; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }),
  side: () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#7a3f1c"; g.fillRect(0, 0, w, h); g.fillStyle = PAL.cream; g.fillRect(0, h * 0.42, w, h * 0.16); g.fillStyle = PAL.gold; g.fillRect(0, 0, w, h * 0.1); }),
  top: () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#b07a48"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(26,14,20,0.4)"; g.fillRect(0, h / 2 - 2, w, 4); g.fillStyle = "#d6a873"; g.fillRect(w * 0.42, 0, w * 0.16, h); }),
};
let boxMats: THREE.Material[] | null = null;
export const boxMaterials = () => { if (boxMats) return boxMats;
  const s = toon("#ffffff", { map: boxTex.side() }), t = toon("#ffffff", { map: boxTex.top() });
  boxMats = [s, s, t, t, toon("#ffffff", { map: boxTex.front() }), toon("#ffffff", { map: boxTex.back() })]; return boxMats; };
export const boxInstances = (n: number) => {
  const geo = new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d), im = new THREE.InstancedMesh(geo, boxMaterials(), n);
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; const g = new THREE.Group(); g.add(im); ink(g, 0.01, 4, 1.6);
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const set = (i: number, m: THREE.Matrix4 | null) => im.setMatrixAt(i, m ?? hidden);
  const done = () => { im.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) set(i, null); done();
  return { g, set, done, n };
};
export const puddingBox = () => { const b = boxInstances(1); b.set(0, new THREE.Matrix4()); b.done(); return b.g; };

/** fill a tower list: a column of cartons, `n` high, at (x, z) on floor y0; jitter makes them hand-stacked */
export const towerMatrices = (x: number, z: number, n: number, seed: number, y0 = 0, rot = 0): THREE.Matrix4[] =>
  Array.from({ length: n }, (_, i) => { const j = hash(seed, i); return new THREE.Matrix4().compose(new THREE.Vector3(x + (j - 0.5) * 0.05, y0 + BOX.h * (i + 0.5), z + (hash(seed + 3, i) - 0.5) * 0.05),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot + (j - 0.5) * 0.18, 0)), new THREE.Vector3(1, 1, 1)); });
/** a pyramid of cups (rows of cups on rows) centred at (x, z) */
export const cupPyramid = (x: number, y0: number, z: number, base: number, deep = 2): THREE.Matrix4[] => {
  const out: THREE.Matrix4[] = [], s = CUP.rTop * 2.1;
  for (let l = 0; l < base; l++) for (let i = 0; i < base - l; i++) for (let k = 0; k < Math.max(1, deep - Math.floor(l / 2)); k++)
    out.push(new THREE.Matrix4().makeTranslation(x + (i - (base - l - 1) / 2) * s, y0 + l * (CUP.h + 0.004), z - k * s));
  return out;
};

// ======================= SMALL THINGS =======================
/** the hero carton he reads in S02/S03: back to camera (gold seal + barcode + plane icon); the seal is a separate shiny disc that gleams */
export const heroBox = () => { const g = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d), boxMaterials(), 0, 0, 0, g); b.rotation.y = Math.PI; ink(g, 0.008, 4);
  const sealTex = canvasTex(128, 128, (x, w, h) => { drawStar(x, w / 2, h / 2, w * 0.48, "#ffd23a", 16, 0.8); drawStar(x, w / 2, h / 2, w * 0.27, "#ffb000", 5, 0.45); });
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshBasicMaterial({ map: sealTex, transparent: true, toneMapped: false }));
  seal.position.set(-BOX.w * 0.2, 0.0, BOX.d / 2 + 0.006); g.add(seal); return { g, seal }; };
/** a flat 4-point twinkle (glow); billboard it to the camera */
export const twinkle = (col = "#fff6b0", s = 1) => { const sh = new THREE.Shape(); for (let k = 0; k < 8; k++) { const q = (k / 8) * Math.PI * 2, r = k % 2 ? 0.18 : 1; const x = r * Math.sin(q), y = r * Math.cos(q); if (k) sh.lineTo(x, y); else sh.moveTo(x, y); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.4), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.scale.setScalar(s); m.renderOrder = 8; return m; };
/** the idea lightbulb: glowing bulb, metal screw base, rays */
export const lightbulb = () => { const g = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.11, 24, 16), glow("#fff27a", 1.15), 0, 0.05, 0, g); mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 16), glow("#ffe14a", 1.1), 0, -0.06, 0, g);
  for (let i = 0; i < 3; i++) cylAt(g, 0.05, 0.05, 0.022, "#9aa8c0", 0, -0.095 - i * 0.025, 0);
  const rays = new THREE.Group(); for (let k = 0; k < 8; k++) { const q = (k / 8) * Math.PI * 2, r = mesh(new THREE.BoxGeometry(0.018, 0.09, 0.01), glow("#ffd400", 1.2), 0.22 * Math.sin(q), 0.05 + 0.22 * Math.cos(q), 0, rays); r.rotation.z = -q; r.castShadow = false; }
  g.add(rays); ink(g, 0.006, 4); return { g, rays }; };
/** a cut-out barcode label (paper, both sides printed) */
let bcTex: THREE.Texture | null = null;
export const barcodeLabel = (s = 1) => { bcTex = bcTex ?? canvasTex(128, 80, (g, w, h) => drawBarcode(g, 2, 2, w - 4, h - 4, 5));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1 * s, 0.065 * s), new THREE.MeshToonMaterial({ map: bcTex, side: THREE.DoubleSide })); m.castShadow = true; return m; };
/** the green tax paper with a big gold check (no writing: a border and the check) */
export const taxPaper = () => { const t = canvasTex(256, 340, (g, w, h) => { g.fillStyle = "#e9ffe9"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1fae4b"; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = "#1fae4b"; g.fillRect(28, 28, w - 56, 40);
    g.strokeStyle = "#1a0e14"; g.lineWidth = 34; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(w * 0.24, h * 0.56); g.lineTo(w * 0.43, h * 0.74); g.lineTo(w * 0.8, h * 0.3); g.stroke();
    g.strokeStyle = "#ffc824"; g.lineWidth = 22; g.stroke(); drawStar(g, w * 0.78, h * 0.84, 26, "#ffc824", 12, 0.75); });
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.29, 4, 4), new THREE.MeshToonMaterial({ map: t, side: THREE.DoubleSide })); m.castShadow = true; g.add(m); return g; };
/** a silver quarter: ridged rim, raised ring (no portrait, no lettering) */
export const quarter = (r: number) => { const g = new THREE.Group(); const side = canvasTex(256, 16, (x, w, h) => { x.fillStyle = "#cfd6e0"; x.fillRect(0, 0, w, h); x.fillStyle = "#7d8796"; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 2, h); });
  const face = canvasTex(128, 128, (x, w, h) => { const gr = x.createRadialGradient(w * 0.4, h * 0.35, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#aab4c4"); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#7d8796"; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2); x.stroke(); drawStar(x, w / 2, h / 2, w * 0.2, "#dfe6ef"); });
  const c = mesh(new THREE.CylinderGeometry(r, r, r * 0.16, 40), [shiny("#ffffff", side), shiny("#ffffff", face), shiny("#ffffff", face)], 0, 0, 0, g); c.rotation.x = Math.PI / 2; ink(g, 0.004, 3); return g; };

// ======================= STORE GOODS =======================
export const soupCan = (col: string, s = 1) => { const g = new THREE.Group();
  const lab = canvasTex(256, 128, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h / 2); x.fillStyle = "#fff6ec"; x.fillRect(0, h / 2, w, h / 2); x.fillStyle = PAL.gold; x.fillRect(0, h * 0.46, w, h * 0.08);
    for (const cx of [w * 0.25, w * 0.75]) { x.fillStyle = "#ff3a2a"; x.beginPath(); x.arc(cx, h * 0.72, h * 0.16, 0, Math.PI * 2); x.fill(); x.fillStyle = "#2fbf4a"; x.fillRect(cx - 6, h * 0.53, 12, 8); }
    drawStar(x, w * 0.5, h * 0.24, h * 0.16, "#ffffff"); });
  mesh(new THREE.CylinderGeometry(0.065 * s, 0.065 * s, 0.17 * s, 28), [toon("#ffffff", { map: lab }), shiny("#c8d0dc"), shiny("#c8d0dc")], 0, 0.085 * s, 0, g); ink(g, 0.006 * s, 6); return g; };
export const pastaBox = (col: string, s = 1) => { const g = new THREE.Group();
  const f = canvasTex(160, 256, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = "#fff6ec"; x.beginPath(); x.roundRect(w * 0.15, h * 0.3, w * 0.7, h * 0.5, 18); x.fill();
    x.strokeStyle = "#f2b630"; x.lineWidth = 9; x.lineCap = "round"; for (let i = 0; i < 6; i++) { x.beginPath(); for (let k = 0; k <= 10; k++) x.lineTo(w * 0.22 + k * w * 0.056, h * (0.36 + i * 0.07) + 7 * Math.sin(k * 1.4 + i)); x.stroke(); }
    x.fillStyle = "#ffffff"; x.fillRect(0, h * 0.08, w, h * 0.1); });
  const side = toon(col), fm = toon("#ffffff", { map: f });
  mesh(new THREE.BoxGeometry(0.12 * s, 0.24 * s, 0.06 * s), [side, side, side, side, fm, side], 0, 0.12 * s, 0, g); ink(g, 0.006 * s, 6); return g; };
/** generic shelf goods (cereal-ish boxes, bottles) for the far shelves: one instanced box set with colour variety */
export const goodsInstances = (n: number) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshToonMaterial({ color: "#ffffff" }), n);
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; const g = new THREE.Group(); g.add(im); ink(g, 0.006, 3, 1.2); return { g, im }; };

// ======================= CART =======================
export const shoppingCart = () => { const g = new THREE.Group(), red = toon("#ff3a3a"), steel = toon("#d6dde8");
  const L = 0.85, Wd = 0.55, H = 0.5, y0 = 0.42;
  const bar = (x0: number, y: number, z0: number, x1: number, y1: number, z1: number, r = 0.012, m: THREE.Material = steel) => { const a = new THREE.Vector3(x0, y, z0), b = new THREE.Vector3(x1, y1, z1), l = a.distanceTo(b);
    const c = mesh(new THREE.CylinderGeometry(r, r, l, 6), m, (x0 + x1) / 2, (y + y1) / 2, (z0 + z1) / 2, g); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); };
  // basket: wire grid (alpha-cut panels) with steel frame bars
  const grid = canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#c9d2df"; for (let i = 0; i <= 8; i++) { x.fillRect(i * w / 8 - 3, 0, 6, h); x.fillRect(0, i * h / 8 - 3, w, 6); } });
  const gm = new THREE.MeshToonMaterial({ map: grid, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffffff" });
  const panel = (w: number, h: number, x: number, y: number, z: number, ry: number) => { const p = mesh(new THREE.PlaneGeometry(w, h), gm, x, y, z, g); p.rotation.y = ry; };
  panel(L, H, 0, y0 + H / 2, Wd / 2, 0); panel(L, H, 0, y0 + H / 2, -Wd / 2, 0); panel(Wd, H, -L / 2, y0 + H / 2, 0, Math.PI / 2); panel(Wd, H, L / 2, y0 + H / 2, 0, Math.PI / 2);
  const fl = mesh(new THREE.PlaneGeometry(L, Wd), gm, 0, y0, 0, g); fl.rotation.x = -Math.PI / 2;
  for (const [xa, za, xb, zb] of [[-L / 2, -Wd / 2, L / 2, -Wd / 2], [-L / 2, Wd / 2, L / 2, Wd / 2], [-L / 2, -Wd / 2, -L / 2, Wd / 2], [L / 2, -Wd / 2, L / 2, Wd / 2]]) { bar(xa, y0 + H, za, xb, y0 + H, zb, 0.016, red); bar(xa, y0, za, xb, y0, zb); }
  for (const [x, z] of [[-L / 2, -Wd / 2], [-L / 2, Wd / 2], [L / 2, -Wd / 2], [L / 2, Wd / 2]]) { bar(x, 0.07, z, x, y0 + H, z, 0.014); cylAt(g, 0.05, 0.05, 0.035, "#2a2a36", x, 0.05, z).rotation.x = Math.PI / 2; }
  bar(-L / 2 - 0.2, y0 + H + 0.12, -Wd / 2, -L / 2 - 0.2, y0 + H + 0.12, Wd / 2, 0.022, red); bar(-L / 2, y0 + H, -Wd / 2 + 0.02, -L / 2 - 0.2, y0 + H + 0.12, -Wd / 2 + 0.02); bar(-L / 2, y0 + H, Wd / 2 - 0.02, -L / 2 - 0.2, y0 + H + 0.12, Wd / 2 - 0.02);
  ink(g, 0.008, 4); return { g, handleX: -L / 2 - 0.2, handleY: y0 + H + 0.12, floorY: y0 + 0.01, L, Wd };
};

// ======================= VEHICLES =======================
export const wheel = (r: number, w: number, p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  mesh(new THREE.CylinderGeometry(r, r, w, 24), toon("#24242e"), 0, 0, 0, g).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.02, 16), toon("#dfe6ef"), 0, 0, 0, g).rotation.x = Math.PI / 2; return g; };
const glass = () => toon("#7fd3ff", { e: 0.25 });
/** the minivan, rear (+z) towards the camera, rear hatch open; `cargo` = carton slots filling the inside up to the roof */
export const minivan = (col = "#ff8a1f") => { const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const L = 4.6, Wd = 1.85, H = 1.65; boxAt(body, Wd, 0.75, L, col, 0, 0.62, 0, 0.12); boxAt(body, Wd * 0.96, 0.8, L * 0.78, col, 0, 1.3, 0.35, 0.16);
  boxAt(body, Wd * 0.9, 0.62, 0.05, glass(), 0, 1.3, -L * 0.42 + 0.35 + 0.02, 0.02).rotation.x = -0.45;
  for (const s of [-1, 1]) { boxAt(body, 0.04, 0.5, L * 0.68, glass(), s * Wd * 0.48, 1.34, 0.35, 0.02); for (const z of [-L * 0.32, L * 0.32]) wheel(0.36, 0.26, body, s * (Wd / 2 - 0.08), 0.36, z); }
  boxAt(body, Wd * 1.02, 0.14, 0.14, "#dfe6ef", 0, 0.32, L / 2, 0.05); boxAt(body, Wd * 1.02, 0.14, 0.14, "#dfe6ef", 0, 0.32, -L / 2, 0.05);
  for (const s of [-1, 1]) { boxAt(body, 0.22, 0.14, 0.05, glow("#ff3030", 1.0), s * 0.72, 0.9, L / 2 + 0.01, 0.02); boxAt(body, 0.22, 0.12, 0.05, glow("#fff6c0", 1.1), s * 0.68, 0.75, -L / 2 - 0.01, 0.02); }
  // rear hatch: hinged at the roof's back edge, swung up
  const hatch = new THREE.Group(); hatch.position.set(0, H + 0.08, L / 2 - 0.06); body.add(hatch);
  boxAt(hatch, Wd * 0.94, 1.05, 0.08, col, 0, -0.52, 0, 0.05); boxAt(hatch, Wd * 0.8, 0.5, 0.03, glass(), 0, -0.36, 0.05, 0.01); hatch.rotation.x = -1.9;
  boxAt(body, Wd * 0.86, 0.04, L * 0.9, "#3a3a4a", 0, 0.6, 0.05, 0);   // cargo floor (seats folded)
  ink(g, 0.02, 6, 2);
  const cargo: THREE.Vector3[] = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let z = 0; z < 7; z++) cargo.push(new THREE.Vector3(-0.66 + x * 0.44, 0.625 + BOX.h * (y + 0.5), L / 2 - 0.3 - z * 0.32));
  return { g, cargo, rearZ: L / 2, floorY: 0.62 };
};
/** the charity box truck: white box with a big heart on both sides and the back */
export const charityTruck = () => { const g = new THREE.Group();
  const heart = canvasTex(256, 256, (x, w, h) => { x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h); drawHeart(x, w / 2, h / 2, w * 0.42); x.strokeStyle = "#16c2b8"; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); });
  const hm = toon("#ffffff", { map: heart }), wm = toon("#ffffff");
  mesh(new THREE.BoxGeometry(2.3, 2.4, 4.4), [hm, hm, wm, wm, hm, wm], 0, 1.75, 0.6, g);
  boxAt(g, 2.2, 1.5, 1.6, "#16c2b8", 0, 1.25, -2.4, 0.18); boxAt(g, 2.0, 0.6, 0.06, glass(), 0, 1.65, -3.21, 0.02);
  for (const s of [-1, 1]) { boxAt(g, 0.05, 0.55, 0.9, glass(), s * 1.1, 1.62, -2.35, 0.02); for (const z of [-2.4, 1.6]) wheel(0.45, 0.32, g, s * 1.0, 0.45, z); }
  boxAt(g, 2.3, 0.2, 5.6, "#3a3a4a", 0, 0.5, -0.1, 0.04); ink(g, 0.025, 7, 2); return g; };
/** the passenger jet (s = 1: 30 m long), nose along +x: white body, sky-blue belly band, orange tail with a cup icon */
export const jet = (s = 1, tailCol = "#ff8a1f") => { const g = new THREE.Group(), k = new THREE.Group(); k.scale.setScalar(s); g.add(k);
  const R = 1.9, L = 24, white = shiny("#ffffff"), band = shiny("#2fa8ff");
  const fus = mesh(new THREE.CapsuleGeometry(R, L, 8, 24), white, 0, 0, 0, k); fus.rotation.z = Math.PI / 2; fus.scale.set(1, 1, 0.98);
  const nose = mesh(new THREE.SphereGeometry(R, 24, 16), white, L / 2 + 0.2, -0.25, 0, k); nose.scale.set(2.0, 0.95, 1.0);
  const belly = mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, L * 0.9, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), band, 0, 0, 0, k); belly.rotation.z = Math.PI / 2;
  boxAt(k, 1.2, 0.5, 0.05, toon("#1f3a7a"), L / 2 + 1.4, 0.75, 0, 0.02).rotation.z = -0.5;
  const win = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), toon("#1f3a7a", { e: 0.2 }), 44); let wi = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 22; i++) win.setMatrixAt(wi++, new THREE.Matrix4().compose(new THREE.Vector3(-L / 2 + 2.5 + i * 0.95, 0.55, side * (R - 0.08)), new THREE.Quaternion(), new THREE.Vector3(0.9, 1.2, 0.5)));
  k.add(win);
  const wingS = new THREE.Shape(); wingS.moveTo(0, 0); wingS.lineTo(-5, 15); wingS.lineTo(-7.5, 15); wingS.lineTo(-6, 0); wingS.closePath();
  for (const sd of [-1, 1]) { const w = mesh(new THREE.ExtrudeGeometry(wingS, { depth: 0.35, bevelEnabled: false }), white, 3, -0.9, 0, k); w.rotation.x = -sd * Math.PI / 2; w.scale.z = 1; if (sd < 0) w.position.y = -0.55;
    const e = mesh(new THREE.CylinderGeometry(0.8, 0.7, 3.2, 20), shiny("#dfe6ef"), 0.6, -1.9, sd * 5.5, k); e.rotation.z = Math.PI / 2; mesh(new THREE.CircleGeometry(0.62, 20), toon("#2a2a36"), 2.22, -1.9, sd * 5.5, k).rotation.y = Math.PI / 2; }
  const finS = new THREE.Shape(); finS.moveTo(0, 0); finS.lineTo(-4.5, 6.5); finS.lineTo(-6.5, 6.5); finS.lineTo(-5.5, 0); finS.closePath();
  const tailTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = tailCol; x.fillRect(0, 0, w, h); drawCupIcon(x, w * 0.5, h * 0.42, 56, "#ffffff"); });
  const fin = mesh(new THREE.ExtrudeGeometry(finS, { depth: 0.3, bevelEnabled: false }), toon("#ffffff", { map: tailTex }), -L / 2 + 3.5, 1.2, -0.15, k);
  fin.geometry.computeBoundingBox(); const uv = fin.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 6.5) / 6.5, uv.getY(i) / 6.5);
  const stab = new THREE.Shape(); stab.moveTo(0, 0); stab.lineTo(-2.5, 5.5); stab.lineTo(-4, 5.5); stab.lineTo(-3.5, 0); stab.closePath();
  for (const sd of [-1, 1]) { const t = mesh(new THREE.ExtrudeGeometry(stab, { depth: 0.2, bevelEnabled: false }), white, -L / 2 + 2.6, 0.6, 0, k); t.rotation.x = -sd * Math.PI / 2; }
  ink(g, 0.05 * s, 7, 1.6); return g; };
/** airport stairs truck: a white flight of steps with rails on a small blue truck */
export const stairsTruck = (n: number, rise: number, run: number, w: number) => { const g = new THREE.Group(); const top = rise * n;
  for (let i = 0; i < n; i++) boxAt(g, w, rise * 0.35, run + 0.02, i % 2 ? "#f4f6fb" : "#e6ebf4", 0, rise * (i + 1) - rise * 0.175, -run * (i + 0.5), 0.01);
  const sideS = new THREE.Shape(); sideS.moveTo(0, 0); sideS.lineTo(0, rise); sideS.lineTo(-n * run, top + 0.05); sideS.lineTo(-n * run, top - 0.5); sideS.lineTo(-0.6, -0.3); sideS.closePath();
  for (const s of [-1, 1]) { const p = mesh(new THREE.ExtrudeGeometry(sideS, { depth: 0.06, bevelEnabled: false }), toon("#1f8cff"), s * (w / 2 + 0.03), 0, 0, g); p.rotation.y = -Math.PI / 2; p.position.x += s > 0 ? 0.06 : 0;
    const a = new THREE.Vector3(s * (w / 2 + 0.06), rise + 0.95, 0), b = new THREE.Vector3(s * (w / 2 + 0.06), top + 0.95, -n * run), l = a.distanceTo(b);
    const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, l, 8), toon("#ffd23a"), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, g); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    for (let i = 0; i <= n; i += 2) cylAt(g, 0.022, 0.022, 0.95, "#ffd23a", s * (w / 2 + 0.06), rise * (i + 1) + 0.475 - (i === n ? rise : 0), -run * i); }
  boxAt(g, w + 0.5, 0.6, n * run + 1.0, "#1f8cff", 0, 0.5, -n * run / 2, 0.1); for (const s of [-1, 1]) for (const z of [0.1, -n * run + 0.2]) wheel(0.32, 0.25, g, s * (w / 2 + 0.25), 0.32, z);
  boxAt(g, w * 1.3, 0.1, 0.5, "#e6ebf4", 0, top - 0.05, -n * run - 0.25, 0.02);
  ink(g, 0.012, 5); return g; };

// ======================= THINGS OF PLACES =======================
export const mailbox = () => { const g = new THREE.Group(), blue = toon("#1f63e6");
  boxAt(g, 0.52, 0.62, 0.48, blue, 0, 0.62, 0, 0.04); const top = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.48, 24, 1, false, 0, Math.PI), blue, 0, 0.93, 0, g); top.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  for (const [x, z] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) boxAt(g, 0.06, 0.32, 0.06, "#1a3e9a", x, 0.16, z, 0.01);
  const flap = new THREE.Group(); flap.position.set(0, 0.86, 0.25); g.add(flap); boxAt(flap, 0.36, 0.1, 0.04, "#2a7aff", 0, -0.05, 0.02, 0.015);
  const icon = canvasTex(128, 128, (x, w, h) => { x.fillStyle = "#1f63e6"; x.fillRect(0, 0, w, h); x.fillStyle = "#ffffff"; x.fillRect(w * 0.18, h * 0.3, w * 0.64, h * 0.42); x.strokeStyle = "#1f63e6"; x.lineWidth = 8; x.beginPath(); x.moveTo(w * 0.18, h * 0.3); x.lineTo(w * 0.5, h * 0.55); x.lineTo(w * 0.82, h * 0.3); x.stroke(); });
  mesh(new THREE.PlaneGeometry(0.3, 0.3), toon("#ffffff", { map: icon }), 0, 0.56, 0.245, g);
  ink(g, 0.012, 5); return { g, flap, slot: new THREE.Vector3(0, 0.86, 0.3) }; };
export const tree = (h = 4, col = "#4cc43a", seed = 1) => { const g = new THREE.Group(); cylAt(g, 0.14, 0.2, h * 0.45, "#8a5a32", 0, h * 0.225, 0, 10);
  for (let i = 0; i < 5; i++) { const r = h * (0.2 + 0.08 * hash(seed, i)); mesh(new THREE.IcosahedronGeometry(r, 1), toon(i % 2 ? col : "#3aae36"), (hash(seed + 1, i) - 0.5) * h * 0.35, h * (0.55 + 0.12 * hash(seed + 2, i)) + (i === 0 ? h * 0.15 : 0), (hash(seed + 3, i) - 0.5) * h * 0.3, g); }
  ink(g, 0.03, 5, 1.8); return g; };
export const bush = (r = 0.6, col = "#46bf3e") => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) mesh(new THREE.IcosahedronGeometry(r * (0.8 + 0.2 * i % 2), 1), toon(col), (i - 1) * r * 0.8, r * 0.7, 0, g); ink(g, 0.02, 5, 1.8); return g; };
export const picnicTable = () => { const g = new THREE.Group(), wood = toon("#e0894a"), dk = toon("#b8642e");
  boxAt(g, 2.4, 0.06, 0.8, wood, 0, 0.75, 0, 0.02); for (const z of [-0.62, 0.62]) boxAt(g, 2.4, 0.05, 0.3, wood, 0, 0.45, z, 0.02);
  for (const x of [-0.95, 0.95]) for (const s of [-1, 1]) { const l = boxAt(g, 0.07, 0.95, 0.07, dk, x, 0.42, s * 0.3, 0.01); l.rotation.x = s * 0.5; }
  ink(g, 0.012, 5); return g; };
/** cinema seat (instanced in rows by the set) */
export const seatGeo = () => { const s = rbox(0.56, 0.5, 0.5, 0.08); s.translate(0, 0.25, 0); const b = rbox(0.56, 0.62, 0.14, 0.06); b.translate(0, 0.72, -0.2);
  const merged = new THREE.BufferGeometry(); const pa = [s, b].map((x) => x.toNonIndexed()); const n = pa.reduce((a, x) => a + x.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; for (const x of pa) { pos.set(x.attributes.position.array as Float32Array, o * 3); nor.set(x.attributes.normal.array as Float32Array, o * 3); o += x.attributes.position.count; }
  merged.setAttribute("position", new THREE.BufferAttribute(pos, 3)); merged.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); return merged; };

// ======================= GLOBE =======================
/** a stylised globe, CRISP (RULES.md §4): a 2048x1024 equirectangular map computed per pixel — turquoise sea, green-yellow continents
 *  shaped like the real ones (lat/long blobs whose edges wobble with SMOOTH noise on the sphere, so coastlines are curves, not 3° steps),
 *  a dark-green coastline stroke and a pale shallow-water rim; every edge is antialiased analytically (coverage across one texel of
 *  the field), there is no blur, and the texture is mipmapped with 16x anisotropy: razor-sharp at any distance, no pixel stairs */
export const globe = (r: number) => {
  const CONT: [number, number, number][] = [   // [lat°, lon°, radius°]: blobs that union into continents
    [50, -100, 22], [35, -95, 18], [62, -120, 16], [20, -100, 9], [70, -45, 12], [-10, -60, 20], [-30, -65, 13], [5, -70, 10],
    [50, 15, 14], [55, 40, 18], [60, 90, 24], [45, 100, 20], [30, 80, 14], [25, 45, 12], [20, 105, 10], [65, 140, 18],
    [10, 20, 20], [-10, 25, 18], [25, 10, 16], [-25, 135, 14], [-20, 125, 10], [35, 138, 5], [-2, 115, 7], [54, -3, 4]];
  const D2R = Math.PI / 180, BL = CONT.map(([a, b, rr]) => ({ sa: Math.sin(a * D2R), ca: Math.cos(a * D2R), b: b * D2R, rr }));
  const W = 2048, H = 1024, sat = (x: number) => Math.min(1, Math.max(0, x)), cover = (d: number, w: number) => sat(d / w + 0.5);
  // smooth, seamless wobble on the unit sphere (two octaves of sine products)
  const wob = (x: number, y: number, z: number) => 0.5 * Math.sin(5.1 * x + 1.3) * Math.sin(4.3 * y + 0.7) * Math.sin(5.7 * z + 2.1) + 0.3 * Math.sin(13.7 * x + 0.4) * Math.sin(11.9 * y + 2.6) * Math.sin(12.3 * z + 1.1)
    + 0.14 * Math.sin(31.3 * x + 2.2) * Math.sin(27.1 * y + 0.3) * Math.sin(29.7 * z + 1.7) + 0.06 * Math.sin(67.0 * x + 0.9) * Math.sin(59.3 * y + 1.4) * Math.sin(63.1 * z + 2.8);
  const SEA0 = [24, 190, 255], SEA1 = [10, 128, 236], SHALLOW = [70, 222, 250], COAST = [14, 84, 40], LAND = [58, 196, 52], TROP = [196, 190, 70], ICE = [245, 250, 255];
  const mixc = (p: number[], q: number[], t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const tex = canvasTex(W, H, (x, w, h) => {
    const img = x.createImageData(w, h), px = Math.PI / h;   // one texel in radians of latitude
    for (let j = 0; j < h; j++) {
      const lat = Math.PI / 2 - ((j + 0.5) / h) * Math.PI, sl = Math.sin(lat), cl = Math.cos(lat), latD = Math.abs(lat) / D2R;
      const sea = mixc(SEA0, SEA1, 1 - Math.abs(lat) / (Math.PI / 2));
      for (let i = 0; i < w; i++) {
        const lon = ((i + 0.5) / w) * 2 * Math.PI - Math.PI, X = cl * Math.sin(lon), Y = sl, Z = cl * Math.cos(lon);
        // signed distance (radians) to the nearest coast: > 0 on land
        let d = -1e9;
        for (const c of BL) { const dl = Math.acos(Math.min(1, sl * c.sa + cl * c.ca * Math.cos(lon - c.b))); d = Math.max(d, c.rr * D2R - dl); }
        d += 0.07 * wob(X, Y, Z);
        // the texel footprint in radians along the surface (longitude texels shrink towards the poles)
        const aa = px * 1.0;
        const land = cover(d, aa), coast = cover(d + 2.4 * px, aa) * (1 - cover(d - 2.4 * px, aa)), shallow = cover(d + 14 * px, 10 * px) * (1 - land);
        const tr = latD < 34 ? 0.65 * Math.max(0, 1 - Math.abs(latD - 20) / 14) : 0;
        let c = mixc(sea, SHALLOW, 0.55 * shallow);
        c = mixc(c, mixc(LAND, TROP, tr), land);
        c = mixc(c, COAST, coast);
        const ice = cover(latD - 74 + 1.2 * wob(Z, X, Y), (px / D2R) * 1.0);
        c = mixc(c, ICE, ice);
        const k = (j * w + i) * 4; img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0); });
  tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  const g = new THREE.Group(); mesh(new THREE.SphereGeometry(r, 128, 96), toon("#ffffff", { map: tex }), 0, 0, 0, g); ink(g, 0.2, 8, 3); return g;
};
/** great-circle arc (unit vectors a → b) lifted to radius r with a hump, as points */
export const arcPoints = (r: number, a: THREE.Vector3, b: THREE.Vector3, lift = 0.12, n = 64) => { const out: THREE.Vector3[] = []; const ang = a.angleTo(b), ax = new THREE.Vector3().crossVectors(a, b).normalize();
  for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().applyAxisAngle(ax, ang * t); out.push(p.multiplyScalar(r * (1 + lift * Math.sin(Math.PI * t)))); } return out; };
export const latLon = (lat: number, lon: number) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); };

export { drawCart, drawHeart, drawStar, drawCupIcon };
