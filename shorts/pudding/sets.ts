// The Pudding Guy · THE SETS: nine stages, each built complete once at its own origin (layout STAGE_X), stage-local metres.
// Interiors have no shadow-casting walls or ceilings (the sun fills them: bright, never gloomy); props inside still cast crisp shadows.
// Every floor is at y = 0; anything laid on a floor sits ≥ 2 cm above it with a polygon offset (house rule 10).
import * as THREE from "three";
import { toon, glow, canvasTex, TEX, PAL, hash, drawCupIcon, drawHeart, drawCart, drawStar } from "./mats";
import { ink, mesh, boxAt, cylAt, boxInstances, cupInstances, towerMatrices, cupPyramid, soupCan, pastaBox, goodsInstances, shoppingCart, minivan, charityTruck, jet,
  stairsTruck, mailbox, tree, bush, picnicTable, seatGeo, globe, arcPoints, latLon, quarter, wheel } from "./props";
import { STAGE_X, type StageId, BOX, CUP, SHELF, S06_CUP, COIN, BELT, MAILBOX, STAIRS, GLOBE, SCREEN } from "./layout";

const plane = (p: THREE.Object3D, w: number, d: number, mat: THREE.Material, x: number, y: number, z: number, over = false) => {
  const m = mesh(new THREE.PlaneGeometry(w, d), mat, x, y, z, p); m.rotation.x = -Math.PI / 2; m.castShadow = false;
  if (over) { (m.material as THREE.Material).polygonOffset = true; (m.material as THREE.Material).polygonOffsetFactor = -2; } return m; };
const texMat = (t: THREE.Texture, rep: [number, number], col = "#ffffff") => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(...rep); return toon(col, { map: c, key: c.uuid }); };
/** a wall along x (length len, height h) at z, with one rectangular opening [x0,x1]×[y0,y1] (wall-local x from the left end) */
const wall = (p: THREE.Object3D, len: number, h: number, t: number, mat: THREE.Material, cx: number, z: number, hole?: [number, number, number, number], ry = 0) => {
  const g = new THREE.Group(); g.position.set(cx, 0, z); g.rotation.y = ry; p.add(g);
  const piece = (a: number, b: number, y0: number, y1: number) => { if (b - a < 1e-3 || y1 - y0 < 1e-3) return; const m = mesh(new THREE.BoxGeometry(b - a, y1 - y0, t), mat, (a + b) / 2 - len / 2, (y0 + y1) / 2, 0, g); m.castShadow = false; };
  if (!hole) piece(0, len, 0, h); else { const [x0, x1, y0, y1] = hole; piece(0, x0, 0, h); piece(x1, len, 0, h); piece(x0, x1, 0, y0); piece(x0, x1, y1, h); }
  return g;
};
const noShadow = (o: THREE.Object3D) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const frame = (p: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, col = "#ffffff", t = 0.08) => {
  for (const [a, b, c, d] of [[w + t, t, 0, h / 2], [w + t, t, 0, -h / 2], [t, h, -w / 2, 0], [t, h, w / 2, 0]]) boxAt(p, a, b, 0.1, col, x + c, y + d, z, 0.01); };

export type Stage = { id: StageId; root: THREE.Group; [k: string]: unknown };

// ============================ DRIVE: the suburban house, driveway, street, mailbox ============================
export const buildDrive = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.drive;
  plane(root, 160, 160, texMat(TEX.grass(), [40, 40]), 0, 0, 0);
  plane(root, 160, 7.4, texMat(TEX.asphalt(), [30, 2]), 0, 0.02, 12.3, true);
  for (let x = -60; x < 60; x += 4) plane(root, 2, 0.14, toon("#ffe14a"), x, 0.03, 12.3, true);
  plane(root, 160, 1.8, texMat(TEX.concrete(), [80, 1]), 0, 0.02, 7.7, true);
  boxAt(root, 160, 0.14, 0.2, PAL.concrete, 0, 0.07, 8.6, 0);
  plane(root, 3.4, 12.8, texMat(TEX.concrete(), [2, 6]), 0.1, 0.021, 0.4, true);
  // the house: yellow siding, white trim, red roof, blue windows, red door, white garage door behind the driveway
  const house = new THREE.Group(); house.position.set(-3, 0, -6.5); root.add(house);
  boxAt(house, 14, 6, 6, texMat(TEX.siding("#ffd65a"), [5, 3]), 0, 3, -3, 0.05);
  const roof = new THREE.Shape(); roof.moveTo(-7.6, 0); roof.lineTo(0, 3.4); roof.lineTo(7.6, 0); roof.closePath();
  const r = mesh(new THREE.ExtrudeGeometry(roof, { depth: 7.0, bevelEnabled: false }), toon("#ff4d3d"), 0, 6, -6.5, house); void r;
  boxAt(house, 3.4, 2.5, 0.12, "#f7f7fb", 3.1, 1.25, 0.04, 0.03);
  for (let i = 0; i < 5; i++) boxAt(house, 3.3, 0.04, 0.05, "#d4d8e4", 3.1, 0.3 + i * 0.5, 0.12, 0);
  boxAt(house, 1.0, 2.2, 0.1, "#e8384a", -1.6, 1.1, 0.06, 0.02); cylAt(house, 0.05, 0.05, 0.06, PAL.gold, -1.25, 1.1, 0.14).rotation.x = Math.PI / 2;
  boxAt(house, 2.2, 0.15, 1.4, PAL.concrete, -1.6, 0.075, 0.7, 0.02);
  for (const [x, y] of [[-5, 1.6], [-3.5, 1.6], [-5, 4.4], [-1.6, 4.4], [1.8, 4.4], [4.6, 4.4]]) { boxAt(house, 1.2, 1.3, 0.06, toon("#8fdcff", { e: 0.25 }), x, y, 0.03, 0.01); frame(house, 1.2, 1.3, x, y, 0.06); boxAt(house, 0.05, 1.3, 0.08, "#ffffff", x, y, 0.07, 0); }
  boxAt(house, 1.0, 0.7, 0.7, "#c9c9d4", 5.6, 6.8, -3.0, 0.02);   // chimney
  ink(house, 0.03, 6, 2);
  for (const [x, z, h, s] of [[-12, -2, 6.5, 1], [9, -4, 5.5, 2], [-16, -14, 8, 3], [12, -16, 7, 4], [3, -22, 9, 5], [-8, -24, 8, 6], [-20, 4, 5, 7], [18, 2, 6, 8]] as const) { const t = tree(h, "#4cc43a", s); t.position.set(x, 0, z); root.add(t); }
  for (const [x, z] of [[-8, -0.3], [-5.5, -0.4], [2.6, -0.5], [6.2, -0.3]]) { const b = bush(0.55); b.position.set(x, 0, z); root.add(b); }
  // flowers: little bright dots along the beds
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), toon("#ff6aa8"), 60); for (let i = 0; i < 60; i++) fl.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-9 + i * 0.27 + (i > 30 ? 3.6 : 0), 0.25 + 0.1 * hash(i), 0.25 + 0.3 * hash(i, 3))); root.add(fl);
  // distant houses for depth
  [["#7fc8ff", -24, -30], ["#ff9ad0", 22, -28], ["#9fe870", 40, -36], ["#ffb36b", -40, -34]].forEach(([c, x, z]) => { const h = new THREE.Group(); h.position.set(x as number, 0, z as number); boxAt(h, 10, 5, 7, c as string, 0, 2.5, 0, 0.05);
    const rs = new THREE.Shape(); rs.moveTo(-5.5, 0); rs.lineTo(0, 2.8); rs.lineTo(5.5, 0); rs.closePath(); mesh(new THREE.ExtrudeGeometry(rs, { depth: 7.4, bevelEnabled: false }), toon("#c83a52"), 0, 5, -3.7, h); ink(h, 0.05, 4, 1.6); root.add(h); });
  const mb = mailbox(); mb.g.position.set(...MAILBOX); root.add(mb.g);
  // S01: towering stacks of cartons and cup pyramids around David (he stands at 0,0,0)
  const stacks = new THREE.Group(); root.add(stacks);
  const T: [number, number, number, number][] = [[-1.05, -0.55, 9, 1], [1.15, -0.85, 11, 2], [-0.55, -1.85, 14, 3], [0.75, -2.25, 9, 4], [-1.75, 0.35, 6, 5], [1.85, 0.15, 7, 6], [-2.3, -1.3, 12, 7], [2.4, -1.6, 13, 8],
    [-0.1, -3.2, 15, 9], [1.6, -3.4, 10, 10], [-1.6, -3.0, 11, 11], [2.9, -0.4, 8, 12], [-2.9, 0.1, 9, 13]];
  const nb = T.reduce((a, t) => a + t[2], 0) + 40; const boxes = boxInstances(nb); let bi = 0;
  T.forEach(([x, z, n, s]) => towerMatrices(x, z, n, s, 0, (hash(s) - 0.5) * 0.5).forEach((m) => boxes.set(bi++, m)));
  for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) boxes.set(bi++, new THREE.Matrix4().compose(new THREE.Vector3(sd * (0.9 + 0.45 * (i % 4)), BOX.h * (0.5 + Math.floor(i / 4)), 0.9 + 0.1 * hash(i)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sd * 0.3, 0)), new THREE.Vector3(1, 1, 1)));
  boxes.done(); stacks.add(boxes.g);
  const pyr = [...cupPyramid(-0.95, 0, 1.25, 6, 2), ...cupPyramid(1.0, 0, 1.35, 5, 2), ...cupPyramid(-1.5, BOX.h * 2, 0.95, 4, 1), ...cupPyramid(1.55, BOX.h * 2, 0.95, 4, 1)];
  const cups = cupInstances(pyr.length); pyr.forEach((m, i) => cups.set(i, m)); cups.done(); stacks.add(cups.g);
  return { id: "drive" as StageId, root, stacks, mailbox: mb };
};

// ============================ KITCHEN ============================
export const buildKitchen = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.kitchen;
  plane(root, 60, 60, texMat(TEX.grass(), [20, 20]), 0, -0.01, -20);   // the yard outside the window
  plane(root, 8, 8, texMat(TEX.tiles("#bff3e4", "#ffffff"), [3, 3]), 0, 0.0, 1.5);
  const wm = toon("#ffd98a"), H = 2.9;
  wall(root, 8, H, 0.2, wm, 0, -1.9, [4.6, 6.6, 1.1, 2.4]);
  wall(root, 6, H, 0.2, wm, -3.9, 1.0, undefined, Math.PI / 2); wall(root, 6, H, 0.2, wm, 3.9, 1.0, undefined, Math.PI / 2);
  noShadow(mesh(new THREE.BoxGeometry(8, 0.1, 8), toon("#fff6e6"), 0, H, 1.0, root));
  frame(root, 2.0, 1.3, 1.6, 1.75, -1.8, "#ffffff", 0.12); boxAt(root, 0.06, 1.3, 0.1, "#ffffff", 1.6, 1.75, -1.78, 0);
  // backsplash tiles + lower cabinets + counter + upper cabinets (mint) + fridge
  const tiles = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7fd8f0"; g.lineWidth = 4; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); } for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * h / 4); g.lineTo(w, j * h / 4); g.stroke(); } });
  mesh(new THREE.PlaneGeometry(7.6, 0.6), toon("#ffffff", { map: tiles }), 0, 1.25, -1.78, root).castShadow = false;
  const cab = new THREE.Group(); root.add(cab);
  for (let i = 0; i < 6; i++) { const x = -3.3 + i * 0.9; if (x > 0.9 && x < 2.4) continue; boxAt(cab, 0.86, 0.85, 0.6, "#5ad6c0", x, 0.45, -1.5, 0.03); cylAt(cab, 0.02, 0.02, 0.2, "#ffd23a", x + 0.3, 0.7, -1.18).rotation.z = Math.PI / 2;
    boxAt(cab, 0.86, 0.75, 0.4, "#5ad6c0", x, 2.15, -1.6, 0.03); }
  boxAt(cab, 1.5, 0.85, 0.6, "#5ad6c0", 1.6, 0.45, -1.5, 0.03); boxAt(cab, 7.6, 0.06, 0.66, "#ffffff", 0, 0.9, -1.48, 0.02);
  boxAt(cab, 0.9, 2.0, 0.75, "#ff8ac0", 3.25, 1.0, -1.4, 0.08); boxAt(cab, 0.04, 0.5, 0.04, "#ffffff", 2.9, 1.4, -1.0, 0.01);
  // island counter in front of David (top at 0.92) and its stools
  boxAt(cab, 2.4, 0.86, 0.7, "#ff9f4a", 0.0, 0.43, 0.62, 0.04); boxAt(cab, 2.6, 0.07, 0.8, "#ffffff", 0.0, 0.89, 0.62, 0.02);
  // things on the counters: fruit bowl, kettle, plant, pudding cartons
  const bowl = mesh(new THREE.SphereGeometry(0.18, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon("#3fa9f5"), -0.75, 1.1, 0.62, cab); bowl.position.y = 1.11;
  for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.07, 12, 8), toon(["#ff4a3a", "#ffd23a", "#7ad13a", "#ff8a1f"][i]), -0.75 + (i - 1.5) * 0.08, 1.06, 0.62 + (i % 2) * 0.05, cab);
  cylAt(cab, 0.1, 0.13, 0.22, "#ff4d6d", -2.5, 1.04, -1.45); cylAt(cab, 0.12, 0.1, 0.18, "#e0894a", 2.6, 1.0, -1.5); mesh(new THREE.IcosahedronGeometry(0.2, 1), toon("#4cc43a"), 2.6, 1.25, -1.5, cab);
  const cb = boxInstances(6); towerMatrices(-1.9, -1.45, 3, 21, 0.93, 0.2).forEach((m, i) => cb.set(i, m)); towerMatrices(0.95, 0.6, 2, 22, 0.925, -0.3).forEach((m, i) => cb.set(3 + i, m)); cb.done(); root.add(cb.g);
  // pendant lamps over the island
  for (const x of [-0.7, 0.7]) { cylAt(cab, 0.008, 0.008, 0.6, "#1a0e14", x, 2.6, 0.62, 6); mesh(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon("#ffd23a"), x, 2.28, 0.62, cab); mesh(new THREE.SphereGeometry(0.07, 12, 8), glow("#fff6c0", 1.3), x, 2.26, 0.62, cab); }
  ink(cab, 0.012, 5);
  for (const [x, z] of [[1.4, -6], [-2, -9], [4, -12]]) { const t = tree(4, "#4cc43a", x * 3); t.position.set(x, 0, z); root.add(t); }
  return { id: "kitchen" as StageId, root };
};

// ============================ STORE: expensive aisle, pudding wall, checkout ============================
export const buildStore = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.store;
  plane(root, 44, 26, texMat(TEX.tiles("#ffffff", "#d6f0ff", 2), [11, 6.5]), 11, 0, -2);
  const H = 4.4, wm = toon("#ffe9a8");
  noShadow(mesh(new THREE.BoxGeometry(44, 0.1, 26), toon("#fffaf0"), 11, H, -2, root));
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) noShadow(mesh(new THREE.BoxGeometry(2.4, 0.04, 0.5), glow("#ffffff", 1.05), -6 + i * 4, H - 0.06, -10 + j * 4, root));
  wall(root, 44, H, 0.2, toon("#ff9a6a"), 11, -13, undefined); wall(root, 26, H, 0.2, wm, -11, -2, undefined, Math.PI / 2);
  // a big painted produce mural on the end wall of the expensive aisle (shapes only)
  const mural = canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#ffcf5a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = ["#ff4a3a", "#7ad13a", "#ff8a1f", "#a04ad6", "#ffd23a", "#3ac2ff", "#ff6aa8"][i]; g.beginPath(); g.arc(40 + i * 72, h * 0.55, 34, 0, Math.PI * 2); g.fill(); g.strokeStyle = PAL.ink; g.lineWidth = 6; g.stroke(); } });
  mesh(new THREE.PlaneGeometry(6, 3), toon("#ffffff", { map: mural }), 0, 2.6, -12.88, root).castShadow = false;
  // --- the expensive aisle (S05): shelf units along z on both sides, loaded with GIANT cans and pasta boxes ---
  const aisle = new THREE.Group(); root.add(aisle);
  const unit = (x: number, side: 1 | -1, z0: number, z1: number, col = "#f4f6fb") => { const L = z1 - z0, zc = (z0 + z1) / 2;
    boxAt(aisle, 0.75, 3.2, L, col, x + side * 0.35, 1.6, zc, 0.02); for (const y of [0.1, 0.95, 1.85, 2.75]) boxAt(aisle, 0.8, 0.06, L, "#cfd6e2", x, y, zc, 0.01); };
  unit(-1.9, -1, -11, 1.5); unit(1.9, 1, -11, 1.5);
  const canCols = ["#e8323a", "#2f7bff", "#ff8a1f", "#2fbf71", "#8a5cff"];
  for (const sd of [-1, 1]) for (let lvl = 0; lvl < 3; lvl++) for (let k = 0; k < 7; k++) { const z = 1.0 - k * 1.55 - (lvl % 2) * 0.4, x = sd * 1.72;
    const big = k < 3 ? 3.6 : 2.6, item = (k + lvl + (sd > 0 ? 1 : 0)) % 2 ? soupCan(canCols[(k + lvl) % 5], big) : pastaBox(canCols[(k + lvl + 2) % 5], big);
    item.position.set(x, [0.13, 0.98, 1.88][lvl], z); item.rotation.y = -sd * Math.PI / 2 + (hash(k, lvl) - 0.5) * 0.2; aisle.add(item); }
  // the exaggeration: GIANT cans and pasta boxes stacked on the floor, towering over him (2-3 high, 1.2 m each)
  ([[-1.2, -2.3, 2, 0], [1.25, -2.0, 3, 1], [-1.25, -5.0, 3, 2], [1.3, -5.6, 2, 3], [-1.05, 1.55, 2, 4]] as [number, number, number, number][]).forEach(([x, z, n, k]) => {
    for (let i = 0; i < n; i++) { const it = (k + i) % 3 === 2 ? pastaBox(canCols[(k + i + 1) % 5], 5.2) : soupCan(canCols[(k + i) % 5], 7); it.position.set(x + 0.04 * (i % 2), i * ((k + i) % 3 === 2 ? 1.25 : 1.19), z); it.rotation.y = (hash(k, i) - 0.5) * 0.6; aisle.add(it); } });
  // icon sign hanging over the aisle (a can picture)
  const sign = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#ff3a3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.fillRect(w * 0.4, h * 0.18, w * 0.2, h * 0.64); g.fillStyle = "#ffd23a"; g.fillRect(w * 0.4, h * 0.42, w * 0.2, h * 0.14); g.strokeStyle = PAL.ink; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
  const sg = mesh(new THREE.BoxGeometry(1.4, 0.7, 0.06), [toon("#ff3a3a"), toon("#ff3a3a"), toon("#ff3a3a"), toon("#ff3a3a"), toon("#ffffff", { map: sign }), toon("#ffffff", { map: sign })], 0, 3.5, -5, aisle);
  cylAt(aisle, 0.01, 0.01, 0.6, "#1a0e14", -0.5, 4.1, -5, 6); cylAt(aisle, 0.01, 0.01, 0.6, "#1a0e14", 0.5, 4.1, -5, 6); void sg;
  ink(aisle, 0.015, 5);
  // --- the pudding wall (S06, S07): one long shelf unit along x facing +z, every board filled with cups and cartons ---
  const pw = new THREE.Group(); root.add(pw);
  const W = SHELF.x1 - SHELF.x0, xc = (SHELF.x0 + SHELF.x1) / 2, zc = (SHELF.zBack + SHELF.zFront) / 2;
  boxAt(pw, W, SHELF.top, 0.08, "#ff9fcb", xc, SHELF.top / 2, SHELF.zBack - 0.04, 0.01);
  for (const x of [SHELF.x0, SHELF.x1]) boxAt(pw, 0.08, SHELF.top, SHELF.depth + 0.08, "#ff8ac0", x, SHELF.top / 2, zc, 0.01);
  for (const y of SHELF.tops) { boxAt(pw, W, 0.04, SHELF.depth, "#ffd0e6", xc, y - 0.02, zc, 0.005); boxAt(pw, W, 0.07, 0.03, "#ff3a8a", xc, y - 0.03, SHELF.zFront + 0.015, 0.005); }
  ink(pw, 0.01, 4);
  // cups on boards 1, 2, 3 (rows 3 deep), cartons on boards 0 and 4. The sweep (S07) uses board 2 between x 11.6 and 14.2: those cups
  // are the SWEEP set (animated by world.ts); the spotlit cup and the quarter (S06) sit at S06_CUP / COIN.
  const shelfCups: THREE.Matrix4[] = [], sweep: THREE.Vector3[] = [], s = CUP.rTop * 2.15;
  for (const b of [1, 2, 3]) for (let x = SHELF.x0 + 0.12; x < SHELF.x1 - 0.1; x += s) for (let k = 0; k < 4; k++) {
    const p = new THREE.Vector3(x, SHELF.tops[b] + 0.004, SHELF.zFront - 0.07 - k * s);
    if (b === 2 && Math.abs(x - S06_CUP[0] - 0.08) < 0.34) continue;   // a clear spot for the hero cup and the coin
    if (b === 2 && x > 11.6 && x < 14.2) { sweep.push(p); continue; }
    shelfCups.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); for (let l = 1; l < 3; l++) shelfCups.push(new THREE.Matrix4().makeTranslation(p.x, p.y + l * (CUP.h + 0.004), p.z)); }
  const sc = cupInstances(shelfCups.length); shelfCups.forEach((m, i) => sc.set(i, m)); sc.done(); pw.add(sc.g);
  const cartonM: THREE.Matrix4[] = []; for (const b of [0, 4]) for (let x = SHELF.x0 + 0.25; x < SHELF.x1 - 0.2; x += BOX.w + 0.03) for (let l = 0; l < (b === 0 ? 1 : 1); l++) cartonM.push(new THREE.Matrix4().makeTranslation(x, SHELF.tops[b] + BOX.h * (l + 0.5) + 0.004, SHELF.zFront - BOX.d / 2 - 0.05));
  const sb = boxInstances(cartonM.length); cartonM.forEach((m, i) => sb.set(i, m)); sb.done(); pw.add(sb.g);
  const sweepCups = cupInstances(sweep.length * 3); pw.add(sweepCups.g);
  const hero = cupInstances(1); hero.set(0, new THREE.Matrix4().makeTranslation(...S06_CUP)); hero.done(); pw.add(hero.g);
  const coin = quarter(COIN.r); pw.add(coin);
  // the spotlight of S06: a soft cone and a warm pool on the board (both transparent: no ink, no depth)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3b0").multiplyScalar(1.1), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }));
  cone.position.set(S06_CUP[0] + 0.05, S06_CUP[1] + 0.6, S06_CUP[2]); pw.add(cone);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshBasicMaterial({ color: "#fff1a0", transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(S06_CUP[0] + 0.06, SHELF.tops[2] + 0.021, S06_CUP[2] + 0.02); pw.add(pool);
  // far shelves of other goods (colour variety behind the pudding wall and the checkout)
  const gi = goodsInstances(700); let n = 0; const gcol = ["#ff4a3a", "#ffd23a", "#3ac2ff", "#7ad13a", "#ff8ac0", "#a04ad6", "#ff8a1f", "#ffffff"];
  for (let r = 0; r < 3; r++) { const z = -5 - r * 3.2; boxAt(root, 22, 2.2, 0.9, "#f4f6fb", 15, 1.1, z, 0.02);
    for (let y = 0; y < 4; y++) for (let x = 4.6; x < 25.6 && n < 700; x += 0.36) { const h = 0.3 + 0.12 * hash(x, y + r * 7); gi.im.setMatrixAt(n, new THREE.Matrix4().compose(new THREE.Vector3(x, 0.08 + y * 0.53 + h / 2, z + 0.46), new THREE.Quaternion(), new THREE.Vector3(0.3, h, 0.25)));
      gi.im.setColorAt(n++, new THREE.Color(gcol[Math.floor(hash(x * 3, y + r) * 8)])); } }
  gi.im.count = n; root.add(gi.g);
  // carts by the pudding wall (S07)
  const carts = [shoppingCart(), shoppingCart()]; carts[0].g.position.set(11.5, 0, 0.55); carts[1].g.position.set(13.9, 0, 0.6); carts.forEach((c) => root.add(c.g));
  const cartCups = cupInstances(160); root.add(cartCups.g);
  // --- checkout (S10) ---
  const co = new THREE.Group(); root.add(co);
  boxAt(co, BELT.x1 - BELT.x0 + 0.6, BELT.y - 0.05, BELT.w + 0.3, "#3a9cff", (BELT.x0 + BELT.x1) / 2, (BELT.y - 0.05) / 2, BELT.z, 0.03);
  boxAt(co, 1.4, BELT.y + 0.05, 0.9, "#3a9cff", BELT.x1 + 0.85, (BELT.y + 0.05) / 2, BELT.z - 0.1, 0.03);
  boxAt(co, 0.4, 0.3, 0.35, "#2a2a36", BELT.x1 + 1.35, BELT.y + 0.22, BELT.z - 0.25, 0.03); const scr = boxAt(co, 0.34, 0.2, 0.03, glow("#6dff9a", 1.0), BELT.x1 + 1.3, BELT.y + 0.28, BELT.z - 0.06, 0.01); scr.rotation.y = -0.5;
  boxAt(co, 0.08, 1.1, 0.08, "#c9d2df", BELT.x1 + 1.75, BELT.y + 0.55, BELT.z - 0.4, 0.01); mesh(new THREE.SphereGeometry(0.1, 16, 10), glow("#ffd23a", 1.2), BELT.x1 + 1.75, BELT.y + 1.15, BELT.z - 0.4, co);
  for (let i = 0; i < 3; i++) boxAt(co, 0.7, 0.05, 0.25, "#c9d2df", BELT.x0 - 0.3, 0.5 + i * 0.45, BELT.z + 0.55, 0.01);
  const candy = goodsInstances(30); for (let i = 0; i < 30; i++) { candy.im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(BELT.x0 - 0.6 + (i % 5) * 0.12, 0.6 + Math.floor(i / 5) % 3 * 0.45, BELT.z + 0.6), new THREE.Quaternion(), new THREE.Vector3(0.1, 0.16, 0.05))); candy.im.setColorAt(i, new THREE.Color(gcol[i % 8])); } co.add(candy.g);
  ink(co, 0.012, 5);
  const beltTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = "#2a2a36"; g.fillRect(0, 0, w, h); g.fillStyle = "#4a4a5e"; for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, 8, h); }, [4, 1]);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(BELT.x1 - BELT.x0, BELT.w), new THREE.MeshToonMaterial({ map: beltTex, polygonOffset: true, polygonOffsetFactor: -2 })); belt.rotation.x = -Math.PI / 2; belt.position.set((BELT.x0 + BELT.x1) / 2, BELT.y + 0.021 - 0.05 + 0.05, BELT.z); belt.receiveShadow = true; root.add(belt);
  const beltCups = cupInstances(80); root.add(beltCups.g);
  // big bright windows behind the checkout (outside: the sunny lot), painted
  const outside = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#6cc4ff"); gr.addColorStop(0.65, "#d8f1ff"); gr.addColorStop(0.66, "#9aa3b4"); gr.addColorStop(1, "#7d8596"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { g.fillStyle = ["#ff6a6a", "#ffd23a", "#6ad1ff", "#9fe870", "#ff9ad0"][i]; g.beginPath(); g.roundRect(30 + i * 95, h * 0.58, 70, 34, 10); g.fill(); g.strokeStyle = PAL.ink; g.lineWidth = 4; g.stroke(); }
    g.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(60 + i * 130, 40 + 18 * (i % 2), 48, 18, 0, 0, Math.PI * 2); g.fill(); } });
  const win = mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshBasicMaterial({ map: outside, toneMapped: false, color: new THREE.Color(0.97, 0.97, 0.97) }), 25, 1.9, -12.88, root); win.castShadow = false;
  for (let i = 0; i <= 4; i++) boxAt(root, 0.12, 3.3, 0.12, "#ffffff", 20.5 + i * 2.25, 1.9, -12.8, 0.01);
  return { id: "store" as StageId, root, sweep, sweepCups, hero, coin, cone, pool, carts, cartCups, beltCups, beltTex };
};

// ============================ FRONTS: sunny row of grocery stores and their parking lot ============================
export const buildFronts = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.fronts;
  plane(root, 200, 200, texMat(TEX.grass(), [50, 50]), 0, -0.01, 0);
  plane(root, 96, 38, texMat(TEX.asphalt(), [16, 7]), 0, 0.0, 11);
  for (let x = -44; x <= 44; x += 3.2) { plane(root, 0.14, 5, toon("#ffffff"), x, 0.021, 2.5, true); plane(root, 0.14, 5, toon("#ffffff"), x, 0.021, 13.5, true); }
  plane(root, 96, 2.2, texMat(TEX.concrete(), [48, 1]), 0, 0.03, -6.9, true); boxAt(root, 96, 0.14, 0.2, PAL.concrete, 0, 0.07, -5.8, 0);
  const cols = ["#5ad6c0", "#ff7a6a", "#ffd65a", "#6ab8ff", "#c79bff", "#9fe870"], aw = ["#ff3a3a", "#1f8cff", "#2fbf71", "#ff8a1f", "#ff3a8a", "#ffd23a"];
  const doors: number[] = [];
  for (let i = 0; i < 6; i++) { const x = -30 + i * 12, g = new THREE.Group(); g.position.set(x, 0, -8); root.add(g); doors.push(x);
    const h = 6 + (i % 3) * 0.8; boxAt(g, 11.6, h, 8, cols[i], 0, h / 2, -4, 0.05); boxAt(g, 11.9, 0.5, 8.3, "#ffffff", 0, h + 0.25, -4, 0.04);
    for (const sx of [-3.6, 3.6]) { boxAt(g, 3.6, 2.4, 0.06, toon("#a8e6ff", { e: 0.35 }), sx, 1.7, 0.03, 0.01); frame(g, 3.6, 2.4, sx, 1.7, 0.06); }
    boxAt(g, 2.4, 2.7, 0.06, toon("#c8f0ff", { e: 0.4 }), 0, 1.35, 0.03, 0.01); frame(g, 2.4, 2.7, 0, 1.35, 0.06, "#ffffff", 0.12);
    // striped awning
    const st = canvasTex(256, 64, (c, w, hh) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#ffffff" : aw[i]; c.fillRect(k * w / 8, 0, w / 8, hh); } });
    const a = mesh(new THREE.BoxGeometry(11.0, 0.08, 1.6), [toon(aw[i]), toon(aw[i]), toon("#ffffff", { map: st }), toon(aw[i]), toon(aw[i]), toon(aw[i])], 0, 3.35, 0.7, g); a.rotation.x = 0.35;
    // icon sign (cup, cart or heart picture; no letters)
    const sign = canvasTex(256, 128, (c, w, hh) => { c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(4, 4, w - 8, hh - 8, 26); c.fill(); c.strokeStyle = aw[i]; c.lineWidth = 10; c.stroke();
      drawCupIcon(c, w * 0.32, hh * 0.52, hh * 0.32); if (i % 2) drawCart(c, w * 0.68, hh * 0.5, hh * 0.42, aw[i]); else drawStar(c, w * 0.68, hh * 0.5, hh * 0.3, PAL.gold); });
    mesh(new THREE.BoxGeometry(5, 1.4, 0.2), [toon("#ffffff"), toon("#ffffff"), toon("#ffffff"), toon("#ffffff"), toon("#ffffff", { map: sign, e: 0.15 }), toon("#ffffff")], 0, h - 0.9, 0.15, g);
    ink(g, 0.03, 6, 2); }
  for (const x of [-38, -18, 6, 30, 42]) { const t = tree(5, "#4cc43a", x); t.position.set(x, 0, -6.2 + (x > 0 ? 0 : 0)); t.position.z = 24; root.add(t); }
  for (const x of [-24, -6, 18, 36]) { const p = new THREE.Group(); p.position.set(x, 0, 8); root.add(p); cylAt(p, 0.08, 0.1, 6, "#3a4a6a", 0, 3, 0, 10); boxAt(p, 1.2, 0.18, 0.4, "#3a4a6a", 0.5, 6, 0, 0.03); mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), glow("#fff6c0", 1.05), 0.7, 5.9, 0, p); ink(p, 0.02, 4); }
  // parked cars (bright) for life in the lot
  const carCol = ["#ff4d6d", "#ffd23a", "#3ac2ff", "#7ad13a", "#a04ad6"]; [[-24, 9.6], [-12.5, 9.6], [-1.5, 9.6], [3.5, 9.6], [29, 2.5]].forEach(([x, z], i) => { const c = new THREE.Group(); c.position.set(x, 0, z); root.add(c);
    boxAt(c, 1.8, 0.7, 4.2, carCol[i], 0, 0.6, 0, 0.12); boxAt(c, 1.6, 0.6, 2.2, toon("#a8e6ff", { e: 0.3 }), 0, 1.2, -0.2, 0.15); for (const s of [-1, 1]) for (const zz of [-1.3, 1.3]) wheel(0.34, 0.24, c, s * 0.85, 0.34, zz); ink(c, 0.02, 5); });
  // the carts that roll out of each door (S08), each loaded with cartons
  // five loaded carts roll out of every store (S08); the middle one of store 3 is David's
  const outCarts = doors.flatMap(() => [0, 1, 2, 3, 4].map(() => { const c = shoppingCart(); root.add(c.g); return c; }));
  const outBoxes = boxInstances(outCarts.length * 9); root.add(outBoxes.g);
  // the minivan (S09), rear towards +z, and the boxes in it
  const van = minivan("#ff8a1f"); van.g.position.set(20, 0, 4.2); root.add(van.g);
  const vanBoxes = boxInstances(van.cargo.length + 4); root.add(vanBoxes.g);
  return { id: "fronts" as StageId, root, doors, outCarts, outBoxes, van, vanBoxes };
};

// ============================ LIVING ROOM (with the street and the charity truck outside the window) ============================
export const buildLiving = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.living;
  plane(root, 120, 120, texMat(TEX.grass(), [30, 30]), 0, -0.01, -40);
  plane(root, 120, 7, texMat(TEX.asphalt(), [24, 2]), 0, 0.0, -11.5);
  plane(root, 11, 10, texMat(TEX.planks("#e7a35e", "#d98f4a"), [3, 3]), 0, 0.0, 1.5);
  plane(root, 4.2, 3.0, texMat(TEX.carpet("#3ac2c8", "#ffe14a"), [2, 2]), -2.6, 0.022, 1.6, true);
  const H = 2.8, wm = toon("#ffb08a");
  wall(root, 11, H, 0.2, wm, 0, -3.0, [6.4, 8.9, 0.75, 2.35]);
  wall(root, 10, H, 0.2, toon("#ffc4a0"), -5.5, 2.0, undefined, Math.PI / 2); wall(root, 10, H, 0.2, toon("#ffc4a0"), 5.5, 2.0, undefined, Math.PI / 2);
  const ceil = noShadow(mesh(new THREE.BoxGeometry(11, 0.1, 10), toon("#fff4ea"), 0, H, 2.0, root));   // lifted away when the camera is above it (T2b)
  frame(root, 2.5, 1.6, 2.15, 1.55, -2.9, "#ffffff", 0.14); boxAt(root, 0.07, 1.6, 0.12, "#ffffff", 2.15, 1.55, -2.9, 0); boxAt(root, 2.8, 0.1, 0.3, "#ffffff", 2.15, 0.72, -2.8, 0.02);
  // curtains beside the window (no shadow)
  for (const s of [-1, 1]) noShadow(boxAt(root, 0.45, 2.2, 0.1, "#ff5a8a", 2.15 + s * 1.55, 1.6, -2.82, 0.05));
  // wall art: abstract shapes
  const art = canvasTex(256, 192, (g, w, h) => { g.fillStyle = "#fff6d0"; g.fillRect(0, 0, w, h); g.fillStyle = "#3ac2ff"; g.beginPath(); g.arc(w * 0.35, h * 0.55, 50, 0, Math.PI * 2); g.fill(); g.fillStyle = "#ff6a3a"; g.fillRect(w * 0.5, h * 0.25, 80, 80); g.fillStyle = "#ffd23a"; g.beginPath(); g.moveTo(40, h - 20); g.lineTo(120, 40); g.lineTo(200, h - 20); g.fill(); });
  mesh(new THREE.PlaneGeometry(1.4, 1.05), toon("#ffffff", { map: art }), -2.2, 1.7, -2.88, root); frame(root, 1.4, 1.05, -2.2, 1.7, -2.86, "#c8642e", 0.08);
  const furn = new THREE.Group(); root.add(furn);
  // table in front of David (top 0.74) and his chair behind him
  boxAt(furn, 1.6, 0.06, 0.9, "#ffd23a", 0, 0.74, 0.55, 0.02); for (const x of [-0.72, 0.72]) for (const z of [0.18, 0.92]) boxAt(furn, 0.07, 0.72, 0.07, "#c8642e", x, 0.36, z, 0.01);
  boxAt(furn, 0.55, 0.06, 0.5, "#3a9cff", 0, 0.42, -0.08, 0.02); boxAt(furn, 0.55, 0.6, 0.06, "#3a9cff", 0, 0.75, -0.33, 0.02); for (const x of [-0.24, 0.24]) for (const z of [-0.3, 0.14]) boxAt(furn, 0.05, 0.42, 0.05, "#1f6bcc", x, 0.21, z, 0.01);
  // sofa, lamp, plant
  boxAt(furn, 2.4, 0.45, 0.95, "#ff6a6a", -3.6, 0.32, -1.9, 0.12); boxAt(furn, 2.4, 0.7, 0.25, "#ff6a6a", -3.6, 0.75, -2.3, 0.1); for (const x of [-4.8, -2.4]) boxAt(furn, 0.25, 0.65, 0.95, "#e8484a", x, 0.4, -1.9, 0.1);
  cylAt(furn, 0.025, 0.025, 1.6, "#1a0e14", 4.6, 0.8, -2.2, 8); mesh(new THREE.ConeGeometry(0.3, 0.35, 20, 1, true), toon("#ffe14a", { side: THREE.DoubleSide }), 4.6, 1.7, -2.2, furn); mesh(new THREE.SphereGeometry(0.08, 10, 8), glow("#fff6c0", 1.3), 4.6, 1.62, -2.2, furn);
  cylAt(furn, 0.22, 0.17, 0.4, "#ff8a1f", -4.8, 0.2, 0.6); mesh(new THREE.IcosahedronGeometry(0.42, 1), toon("#4cc43a"), -4.8, 0.75, 0.6, furn);
  ink(furn, 0.012, 5);
  // the peeling: cups on the table (peeled to the left, to-do to the right), peeled-label pile, a bin
  const tableCups = cupInstances(24); let i = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) tableCups.set(i++, new THREE.Matrix4().makeTranslation(-0.65 + c * 0.11 + (c > 3 ? 0.36 : 0), 0.772, 0.75 - r * 0.11 + 0.05)); tableCups.done(); root.add(tableCups.g);
  const pile = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.065), new THREE.MeshToonMaterial({ color: "#ffffff", map: canvasTex(128, 80, (g, w, h) => { g.fillStyle = "#7a3f1c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.fillRect(w * 0.55, h * 0.2, w * 0.35, h * 0.6); g.fillStyle = "#111"; for (let k = 0; k < 8; k++) g.fillRect(w * 0.58 + k * 5, h * 0.25, 2, h * 0.5); }), side: THREE.DoubleSide }), 120);
  for (let k = 0; k < 120; k++) { const a = hash(k) * Math.PI * 2, rr = 0.25 * Math.sqrt(hash(k, 2)); pile.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(0.55 + rr * Math.cos(a) * 0.6, 0.0, 1.3 + rr * Math.sin(a)).setY(0.03 + 0.004 * (k % 20) * (1 - rr * 3)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (hash(k, 4) - 0.5) * 0.6, 0, a)), new THREE.Vector3(1, 1, 1))); }
  pile.castShadow = true; root.add(pile);
  const flying = new THREE.InstancedMesh(pile.geometry, pile.material, 12); flying.castShadow = true; root.add(flying);
  // boxes everywhere: walls of cartons
  const bm: THREE.Matrix4[] = []; const T: [number, number, number, number][] = [[-1.2, -2.6, 9, 1], [-0.75, -2.6, 8, 2], [-0.3, -2.65, 10, 3], [0.15, -2.6, 7, 4], [3.8, -2.6, 9, 5], [4.25, -2.6, 10, 6], [4.7, -2.55, 8, 7], [5.1, -1.8, 9, 8], [5.1, -1.3, 7, 9],
    [-1.9, 0.0, 6, 10], [-1.45, -0.35, 7, 11], [1.6, -0.4, 6, 12], [2.1, -0.9, 8, 13], [1.4, 1.5, 4, 14], [-1.6, 1.4, 5, 15], [3.3, 0.6, 6, 16], [4.2, 0.4, 9, 17], [4.6, 1.4, 7, 18], [-4.9, -0.8, 6, 19], [-4.9, 2.2, 8, 20]];
  T.forEach(([x, z, n, s]) => bm.push(...towerMatrices(x, z, n, s, 0, (hash(s) - 0.5) * 0.4)));
  for (let k = 0; k < 18; k++) bm.push(...towerMatrices(-3.3 + (k % 6) * 0.45, -1.4 + Math.floor(k / 6) * 0.35, 1, 30 + k, 0.55, 0.1 * k));
  const bx = boxInstances(bm.length); bm.forEach((m, k) => bx.set(k, m)); bx.done(); root.add(bx.g);
  // outside the window: the street, the charity truck parked across it and the charity centre behind
  const truck = charityTruck(); truck.position.set(8.6, 0, -13); truck.rotation.y = Math.PI / 2; root.add(truck);
  const cc = new THREE.Group(); cc.position.set(10, 0, -22); root.add(cc); boxAt(cc, 18, 5.5, 6, "#5ad6c0", 0, 2.75, 0, 0.05); boxAt(cc, 18.4, 0.5, 6.3, "#ffffff", 0, 5.6, 0, 0.04);
  const hs = new THREE.Shape(); hs.moveTo(0, -0.9); hs.bezierCurveTo(-1.8, 0.2, -0.9, 1.5, 0, 0.6); hs.bezierCurveTo(0.9, 1.5, 1.8, 0.2, 0, -0.9);
  mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.4, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 }), toon("#ff3a5a"), 0, 4.0, 3.0, cc); boxAt(cc, 2.4, 2.8, 0.06, toon("#c8f0ff", { e: 0.3 }), 0, 1.4, 3.03, 0.01);
  ink(cc, 0.04, 5, 1.8);
  for (const [x, z] of [[-5, -16], [9, -17], [-10, -24], [13, -25]]) { const t = tree(5, "#4cc43a", x + z); t.position.set(x, 0, z); root.add(t); }
  return { id: "living" as StageId, root, tableCups, flying, truck, ceil };
};

// ============================ CHARITY CENTRE: plaza, truck, picnic table, volunteers' corner ============================
export const buildCharity = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.charity;
  plane(root, 160, 160, texMat(TEX.grass(), [40, 40]), 0, -0.01, 0);
  plane(root, 40, 16, texMat(TEX.concrete(), [16, 6]), 6, 0.0, 0);
  const b = new THREE.Group(); b.position.set(6, 0, -8); root.add(b);
  boxAt(b, 36, 6, 8, texMat(TEX.bricks("#ff9a6a"), [8, 2]), 0, 3, -4, 0.05); boxAt(b, 36.6, 0.6, 8.4, "#ffffff", 0, 6.3, -4, 0.05);
  for (let k = 0; k < 6; k++) { const x = -15 + k * 6; if (k === 2) continue; boxAt(b, 3.4, 2.2, 0.06, toon("#a8e6ff", { e: 0.35 }), x, 2.0, 0.03, 0.01); frame(b, 3.4, 2.2, x, 2.0, 0.06); }
  boxAt(b, 2.6, 2.9, 0.06, toon("#c8f0ff", { e: 0.4 }), -3, 1.45, 0.03, 0.01); frame(b, 2.6, 2.9, -3, 1.45, 0.06, "#ffffff", 0.14);
  const hs = new THREE.Shape(); hs.moveTo(0, -1.1); hs.bezierCurveTo(-2.2, 0.25, -1.1, 1.8, 0, 0.75); hs.bezierCurveTo(1.1, 1.8, 2.2, 0.25, 0, -1.1);
  mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.4, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1 }), toon("#ff3a5a", { e: 0.1 }), -3, 4.6, 0.1, b);
  const aw = canvasTex(256, 64, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#16c2b8"; c.fillRect(k * w / 8, 0, w / 8, h); } });
  const awn = mesh(new THREE.BoxGeometry(5.5, 0.08, 1.6), [toon("#16c2b8"), toon("#16c2b8"), toon("#ffffff", { map: aw }), toon("#16c2b8"), toon("#16c2b8"), toon("#16c2b8")], -3, 3.3, 0.75, b); awn.rotation.x = 0.3;
  ink(b, 0.03, 6, 2);
  const truck = charityTruck(); truck.position.set(-7.5, 0, -2.5); truck.rotation.y = 0.5; root.add(truck);
  // folding table with carton stacks and a hand dolly (S14)
  const ft = new THREE.Group(); root.add(ft); boxAt(ft, 1.8, 0.05, 0.75, "#ffffff", 3.6, 0.76, -1.6, 0.01); for (const x of [2.85, 4.35]) for (const z of [-1.9, -1.3]) boxAt(ft, 0.04, 0.76, 0.04, "#9aa8c0", x, 0.38, z, 0.005); ink(ft, 0.01, 4);
  const pt = picnicTable(); pt.position.set(8, 0, -0.4); root.add(pt);
  // bunting between the truck and the building, balloons
  const flags = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.34, 3), toon("#ffffff"), 40); const fcol = ["#ff3a5a", "#ffd23a", "#16c2b8", "#8a5cff", "#ff8a1f"];
  for (let k = 0; k < 40; k++) { const t = (k % 20) / 19, row = Math.floor(k / 20), x = row ? -2 + t * 22 : -10 + t * 30, y = 4.2 - 0.6 * Math.sin(Math.PI * t) - row * 0.3;
    flags.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x, y, -1.2 - row * 1.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new THREE.Vector3(1, 1, 0.3))); flags.setColorAt(k, new THREE.Color(fcol[k % 5])); }
  root.add(flags);
  const balloons: THREE.Object3D[] = []; [[14.3, -2.6, "#ff3a5a"], [14.8, -2.9, "#ffd23a"], [15.2, -2.5, "#3ac2ff"], [18.2, -3.2, "#8a5cff"], [18.6, -2.9, "#ff8a1f"], [1.8, -2.4, "#ff6aa8"], [2.2, -2.7, "#7ad13a"]].forEach(([x, z, c], k) => {
    const g = new THREE.Group(); g.position.set(x as number, 0, z as number); root.add(g); cylAt(g, 0.006, 0.006, 2.2, "#ffffff", 0, 1.1, 0, 4); const bb = mesh(new THREE.SphereGeometry(0.28, 16, 12), toon(c as string, { e: 0.1 }), 0, 2.45 + 0.1 * (k % 3), 0, g); bb.scale.set(1, 1.2, 1); ink(g, 0.012, 4); balloons.push(g); });
  for (const [x, z] of [[-14, -6], [24, -5], [-16, 6], [26, 7], [20, -12]]) { const t = tree(5.5, "#4cc43a", x * z); t.position.set(x, 0, z); root.add(t); }
  for (const [x, z] of [[12, -3.2], [20.5, -3.0], [-1.5, -3.5]]) { const bu = bush(0.55, "#46bf3e"); bu.position.set(x, 0, z); root.add(bu); }
  const boxes = boxInstances(80); root.add(boxes.g);
  const labels = new THREE.Group(); root.add(labels);
  return { id: "charity" as StageId, root, boxes, labels, balloons, flags };
};

// ============================ AIRPORT ============================
export const buildAirport = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.airport;
  plane(root, 400, 400, texMat(TEX.grass(), [80, 80]), 0, -0.01, 0);
  plane(root, 140, 60, texMat(TEX.concrete(), [40, 18], "#e4e6ee"), 0, 0.0, -10);
  for (let x = -60; x < 60; x += 6) plane(root, 3, 0.25, toon("#ffd23a"), x, 0.022, 2.2, true);
  plane(root, 0.25, 30, toon("#ffd23a"), -12, 0.022, -6, true);
  // the jet at the gate, nose along +x, its fuselage axis at z = −6.7, door at x = STAIRS.x
  const J = jet(1, "#ff8a1f"); J.position.set(STAIRS.x - 8, 3.5, -6.7); root.add(J);
  for (const [x, z] of [[STAIRS.x + 2, -6.7], [STAIRS.x - 10, -3.6], [STAIRS.x - 10, -9.8]]) { cylAt(root, 0.12, 0.12, 1.6, "#c9d2df", x, 1.25, z, 10); wheel(0.5, 0.4, root, x, 0.5, z); }
  const door = new THREE.Group(); door.position.set(STAIRS.x, 3.0, -4.86); root.add(door); boxAt(door, 1.0, 1.9, 0.06, "#2a3a6a", 0, 0.95, 0, 0.12); const dp = boxAt(door, 0.95, 1.85, 0.1, "#ffffff", 0.95, 0.95, 0.35, 0.1); dp.rotation.y = -1.2; ink(door, 0.01, 4);
  const st = stairsTruck(STAIRS.n, STAIRS.rise, STAIRS.run, STAIRS.w); st.position.set(STAIRS.x, 0, STAIRS.z0); root.add(st);
  // the terminal and the tower, far behind
  const term = new THREE.Group(); term.position.set(0, 0, -48); root.add(term); boxAt(term, 90, 9, 14, "#e9eef8", 0, 4.5, 0, 0.1); boxAt(term, 86, 5, 0.2, toon("#7fd3ff", { e: 0.35 }), 0, 4.5, 7.05, 0.02);
  const arch = mesh(new THREE.CylinderGeometry(9, 9, 90, 32, 1, false, 0, Math.PI), toon("#ffffff"), 0, 9, 0, term); arch.rotation.z = Math.PI / 2; arch.scale.set(1, 1, 0.5);
  cylAt(term, 1.2, 1.6, 24, "#e9eef8", 30, 12, -4, 16); cylAt(term, 3.4, 2.6, 3.2, toon("#7fd3ff", { e: 0.35 }), 30, 25, -4, 16); cylAt(term, 3.8, 3.8, 0.4, "#ff8a1f", 30, 26.8, -4, 16);
  ink(term, 0.1, 5, 1.6);
  const parked = jet(1, "#2fbf71"); parked.position.set(40, 3.5, -22); parked.rotation.y = 0.4; root.add(parked);
  // jets soaring overhead (S17), and a small one taxiing far off
  const fly = [jet(1, "#ff3a8a"), jet(1, "#1f8cff")]; fly.forEach((j) => root.add(j));
  return { id: "airport" as StageId, root, fly, jetDoor: door };
};

// ============================ GLOBE in the bright sky ============================
export const ROUTES: [number, number, number, number][] = [[37, -122, 40, -74], [40, -74, 51, 0], [51, 0, 35, 139], [40, -74, -23, -46], [34, -118, -33, 151], [51, 0, -26, 28], [19, -99, 48, 2]];
export const buildGlobe = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.globe;
  const spin = new THREE.Group(); root.add(spin); spin.rotation.set(0.35, 1.25, 0); spin.add(globe(GLOBE.r));
  const trails = ROUTES.map(([a, b, c, d]) => { const pts = arcPoints(GLOBE.r, latLon(a, b), latLon(c, d), 0.1); const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.07, 8, false);
    const m = new THREE.Mesh(geo, glow("#ffc824", 1.35)); spin.add(m); const dot = mesh(new THREE.SphereGeometry(0.16, 12, 8), glow("#fff2a0", 1.5), pts[0].x, pts[0].y, pts[0].z, spin); return { m, pts, geo, dot }; });
  const plane = jet(0.045, "#ff8a1f"); spin.add(plane);
  const clouds = new THREE.Group(); root.add(clouds);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = 10 + 4 * hash(k), c = new THREE.Group(); c.position.set(r * Math.cos(a), -4 + 6 * hash(k, 2), r * Math.sin(a) - 6);
    for (let j = 0; j < 4; j++) mesh(new THREE.IcosahedronGeometry(0.9 + 0.6 * hash(k, j), 1), toon("#ffffff"), (j - 1.5) * 1.0, 0.3 * hash(j, k), 0.3 * hash(k + j), c); noShadow(c); clouds.add(c); }
  ink(clouds, 0.06, 4, 1.6);
  return { id: "globe" as StageId, root, spin, trails, plane, clouds };
};

// ============================ CINEMA (and the movie set behind its screen) ============================
export const buildCinema = () => {
  const root = new THREE.Group(); root.position.x = STAGE_X.cinema;
  const Z = SCREEN.z, HH = 9.5;
  plane(root, 20, 26, texMat(TEX.carpet("#d6263f", "#ffcf3a"), [6, 8]), 0, 0, -1);
  wall(root, 20, HH, 0.4, toon("#ff3a8a"), 0, Z, [10 - SCREEN.w / 2, 10 + SCREEN.w / 2, SCREEN.y - SCREEN.h / 2, SCREEN.y + SCREEN.h / 2]);
  for (const s of [-1, 1]) wall(root, 26, HH, 0.3, toon("#ff5aa0"), s * 10, -1, undefined, Math.PI / 2);
  wall(root, 20, HH, 0.3, toon("#ff5aa0"), 0, 12);
  noShadow(mesh(new THREE.BoxGeometry(20, 0.2, 26), toon("#8a5cff"), 0, HH, -1, root));
  const ceilDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), glow("#fff2a0", 1.4), 120); for (let k = 0; k < 120; k++) ceilDots.setMatrixAt(k, new THREE.Matrix4().makeTranslation(-9 + 18 * hash(k), HH - 0.12, -13 + 24 * hash(k, 5))); root.add(ceilDots);
  // gold frame and marquee bulbs around the screen opening
  const fr = new THREE.Group(); root.add(fr); const w2 = SCREEN.w / 2, h2 = SCREEN.h / 2, y = SCREEN.y;
  for (const [a, b, c, d] of [[SCREEN.w + 0.8, 0.4, 0, h2 + 0.2], [SCREEN.w + 0.8, 0.4, 0, -h2 - 0.2], [0.4, SCREEN.h + 0.8, -w2 - 0.2, 0], [0.4, SCREEN.h + 0.8, w2 + 0.2, 0]]) boxAt(fr, a, b, 0.5, "#ffc824", c, y + d, Z + 0.1, 0.06);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 10, 8), glow("#fff6c0", 1.6), 80); let k = 0;
  for (let i = 0; i < 24; i++) { const t = i / 23 - 0.5; bulbs.setMatrixAt(k++, new THREE.Matrix4().makeTranslation(t * (SCREEN.w + 0.4), y + h2 + 0.2, Z + 0.4)); bulbs.setMatrixAt(k++, new THREE.Matrix4().makeTranslation(t * (SCREEN.w + 0.4), y - h2 - 0.2, Z + 0.4)); }
  for (let i = 0; i < 14; i++) { const t = i / 13 - 0.5; bulbs.setMatrixAt(k++, new THREE.Matrix4().makeTranslation(-w2 - 0.2, y + t * (SCREEN.h + 0.4), Z + 0.4)); bulbs.setMatrixAt(k++, new THREE.Matrix4().makeTranslation(w2 + 0.2, y + t * (SCREEN.h + 0.4), Z + 0.4)); }
  bulbs.count = k; root.add(bulbs);
  // red velvet curtains drawn aside, with folds, and a valance
  const fold = (w: number, h: number, n: number) => { const g = new THREE.PlaneGeometry(w, h, n * 6, 1), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.18 * Math.sin((p.getX(i) / w) * n * Math.PI * 2)); g.computeVertexNormals(); return g; };
  for (const s of [-1, 1]) { const c = mesh(fold(2.6, 8.4, 5), toon("#e0182a", { side: THREE.DoubleSide }), s * (w2 + 1.4), 4.2, Z + 0.7, root); c.castShadow = false;
    const tie = mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 16), toon("#ffc824"), s * (w2 + 1.1), 3.0, Z + 0.95, root); tie.rotation.y = Math.PI / 2; }
  const val = mesh(fold(SCREEN.w + 5, 1.2, 12), toon("#e0182a", { side: THREE.DoubleSide }), 0, y + h2 + 1.0, Z + 0.75, root); val.castShadow = false;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const sc = new THREE.Group(); sc.position.set(s * 9.82, 4.2, -10 + i * 6); root.add(sc); boxAt(sc, 0.12, 0.8, 0.5, "#ffc824", 0, 0, 0, 0.04); mesh(new THREE.SphereGeometry(0.16, 10, 8), glow("#fff2a0", 1.4), -s * 0.18, 0.15, 0, sc); }
  ink(fr, 0.02, 5);
  // seats: rows of red seats with a centre aisle, gold row lights
  const sg = seatGeo(), seats = new THREE.InstancedMesh(sg, toon("#e8243a"), 260); k = 0;
  for (let r = 0; r < 11; r++) for (let i = 0; i < 24; i++) { const x = -8.2 + i * 0.62 + (i >= 12 ? 1.4 : 0); if (x > 8.6) continue; seats.setMatrixAt(k++, new THREE.Matrix4().makeTranslation(x - 0.7, 0, -8 + r * 1.3)); }
  seats.count = k; seats.castShadow = seats.receiveShadow = true; const sgp = new THREE.Group(); sgp.add(seats); root.add(sgp); ink(sgp, 0.012, 4);
  // the MOVIE SET behind the screen: a sunny painted backdrop, pastel floor, towering pudding stacks, a giant cup, spotlights, confetti
  const set = new THREE.Group(); root.add(set);
  plane(set, 30, 24, texMat(TEX.tiles("#ffe14a", "#ff9ad0", 6), [4, 3]), 0, 0, Z - 12);
  const drop = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#4fb0ff"); gr.addColorStop(0.7, "#bfe6ff"); gr.addColorStop(0.71, "#7ad13a"); gr.addColorStop(1, "#4cc43a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffe14a"; g.beginPath(); g.arc(w * 0.78, h * 0.22, 60, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#ffb000"; g.lineWidth = 8; g.stroke();
    g.fillStyle = "#ffffff"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(90 + i * 170, 90 + 40 * (i % 2), 70, 26, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#3aa83a"; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(i * 140, h * 0.72, 120, 50, 0, Math.PI, 0); g.fill(); }
    for (let i = 0; i < 7; i++) drawStar(g, 60 + i * 150, h * 0.86, 22, "#ffd23a"); });
  mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshBasicMaterial({ map: drop, toneMapped: false }), 0, 7.5, Z - 22, set).castShadow = false;
  const mb: THREE.Matrix4[] = []; const MT: [number, number, number, number][] = [[-2.4, -24.6, 12, 1], [-1.9, -25.8, 15, 2], [2.0, -25.2, 14, 3], [2.6, -24.0, 10, 4], [-3.4, -26.5, 16, 5], [3.6, -26.8, 16, 6], [0.95, -24.25, 11, 7], [-0.2, -27.0, 18, 8], [1.2, -27.4, 13, 9]];
  MT.forEach(([x, z, n, s]) => mb.push(...towerMatrices(x, z, n, s, 0, (hash(s) - 0.5) * 0.3)));
  const mbx = boxInstances(mb.length); mb.forEach((m, i) => mbx.set(i, m)); mbx.done(); set.add(mbx.g);
  const mc = [...cupPyramid(-1.2, 0, -23.0, 8, 2), ...cupPyramid(1.9, 0, -22.9, 7, 2)]; const cups = cupInstances(mc.length); mc.forEach((m, i) => cups.set(i, m)); cups.done(); set.add(cups.g);
  const giant = cupInstances(1, { open: true }); giant.set(0, new THREE.Matrix4().compose(new THREE.Vector3(-4.2, 0, -29), new THREE.Quaternion(), new THREE.Vector3(30, 30, 30))); giant.done(); set.add(giant.g);
  for (const s of [-1, 1]) { const sp = new THREE.Group(); sp.position.set(s * 5.5, 0, -19.5); set.add(sp); cylAt(sp, 0.05, 0.05, 2.6, "#2a2a36", 0, 1.3, 0, 8); const hd = cylAt(sp, 0.25, 0.35, 0.6, "#2a2a36", 0, 2.7, 0, 16); hd.rotation.x = 0.6; hd.rotation.z = s * 0.4; mesh(new THREE.CircleGeometry(0.3, 16), glow("#fff6c0", 1.5), -s * 0.12, 2.52, 0.28, sp).rotation.x = 0.6; ink(sp, 0.012, 4); }
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 1 }), 220);
  const ccol = ["#ff3a5a", "#ffd23a", "#16c2b8", "#8a5cff", "#ff8a1f", "#7ad13a"]; for (let i = 0; i < 220; i++) conf.setColorAt(i, new THREE.Color(ccol[i % 6])); conf.frustumCulled = false; set.add(conf);
  return { id: "cinema" as StageId, root, conf, movieSet: set };
};
