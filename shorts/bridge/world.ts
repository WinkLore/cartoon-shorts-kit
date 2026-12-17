// Ol' Ba-Dump · THE WORLD: canyon + both bridges + every prop, mounted once; update(F, cam, hands) places everything for frame F
// (a pure function of the frame: same F in → same world out). Held props follow the hand points the acting gives.
import * as THREE from "three";
import { staticFile } from "remotion";
import { texBase, texturesReady } from "../../kit/materials";
import { INK } from "../../kit/ink";
import { mountCanyon } from "./canyon";
import { buildTeal, buildRival } from "./bridges";
import { makeCar, makeCrane, CAR_STYLES, cheeseburger, donut, hotdog, potatoChip, tapeMeasure, wheelbarrow, scissors, wrench, interstateSign, thermometer, plankSign, bunting, fireworks, confetti, popText, popK, loadFont } from "./props";
import { PAL } from "./mats";
import { XE, TEAL, RIVAL, gap, slotX, FOOD, deckEnd, carX, WHEELBASE, bumpAt, stream, CRANES, SIGN_AT, THERMO_AT, PLANK_AT, RIBBON_X, RIBBON_CUT, mercury, degreesAt, monthAt, rivalDeckY, ramp, clamp, HUMP, craneAt, plankSwing, burgerY, BURGER_LET_GO, heatAt } from "./layout";

export type Hands = Partial<Record<"burger" | "donut" | "hotdog" | "chip" | "tape" | "barrow" | "scissors" | "wrench", { pos: [number, number, number]; yaw?: number; open?: number }>>;
/** the heat of the summer, 0-1 (sun halo, sky, light, shimmer) */
export { heatAt };

export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  texBase(staticFile("tex/"));
  INK.color.set(PAL.ink);
  const C = mountCanyon(scene, gl), teal = buildTeal(), rival = buildRival();
  scene.add(teal.root, rival.root);
  // cranes on the west rim (one per bridge)
  const cranes = CRANES.map((c, i) => { const k = makeCrane(i ? "#f5b321" : "#ffcf2a"); k.g.position.set(...c.at); scene.add(k.g); return k; });
  // signs
  const shield = interstateSign(); shield.position.set(...SIGN_AT); shield.rotation.y = -0.35; scene.add(shield);
  const thermo = thermometer(); thermo.g.position.set(...THERMO_AT); thermo.g.rotation.y = -0.25; scene.add(thermo.g);
  const plank = plankSign(); plank.g.position.set(...PLANK_AT); scene.add(plank.g);
  const flags = [bunting(new THREE.Vector3(14, 1.3, TEAL.z1 - 0.2), new THREE.Vector3(21.6, 1.3, TEAL.z1 - 0.2), 18, 0.25), bunting(new THREE.Vector3(14, 1.3, TEAL.z0 + 0.2), new THREE.Vector3(21.6, 1.3, TEAL.z0 + 0.2), 18, 0.25),
    bunting(new THREE.Vector3(21.6, 1.3, TEAL.z1 - 0.2), new THREE.Vector3(23.6, 5.9, THERMO_AT[2]), 8, 0.4)];
  flags.forEach((f) => scene.add(f.g));
  // the Fourth's fireworks (row 20): in the sky right behind the thermometer as the S20 camera tilts up it (and over the west rim in S21)
  const fw = fireworks([{ at: [-6, 50, -58], f: 1346, color: "#ff3a5a", r: 12 }, { at: [-22, 64, -76], f: 1354, color: "#3ac8ff", r: 14 }, { at: [8, 44, -50], f: 1362, color: "#ffe23a", r: 10 },
    { at: [-14, 70, -64], f: 1372, color: "#ff8ac8", r: 13 }, { at: [2, 58, -70], f: 1382, color: "#7aff6a", r: 12 }, { at: [-30, 52, -60], f: 1392, color: "#ffb03a", r: 12 }]);
  scene.add(fw.g);
  const conf = confetti(new THREE.Vector3(RIBBON_X, 1.6, RIVAL.z), RIBBON_CUT); scene.add(conf.g);
  // held and placed props
  const burger = cheeseburger(), dn = donut(), hd = hotdog(), chip = potatoChip(), tape = tapeMeasure(), barrow = wheelbarrow(), sc = scissors(), wr = wrench();
  for (const o of [burger, dn, hd, chip, tape.g, barrow, sc.g, wr]) { o.visible = false; scene.add(o); }
  // cars: hero cars + a pool for traffic
  const hatch = makeCar(CAR_STYLES.hatch), sleek = makeCar(CAR_STYLES.sleek), van = makeCar(CAR_STYLES.van);
  const poolStyles = ["taxi", "green", "pink", "purple", "hatch", "sleek", "taxi", "green", "purple", "pink", "hatch", "taxi"];
  const pool = poolStyles.map((s) => makeCar(CAR_STYLES[s]));
  for (const c of [hatch, sleek, van, ...pool]) { c.g.visible = false; scene.add(c.g); }
  const pops: ReturnType<typeof popText>[] = [];
  return { C, teal, rival,
    load: async () => { await C.load(); await loadFont(staticFile("fonts/helvetiker_bold.typeface.json")); await texturesReady();
      for (let i = 0; i < 4; i++) { const p = popText("BA-DUMP!", 0.55); p.g.visible = false; scene.add(p.g); pops.push(p); } },
    update: (F: number, cam: THREE.PerspectiveCamera, hands: Hands) => {
      const heat = heatAt(F); C.update(F, cam, heat); teal.update(F); rival.update(F);
      // cranes: slow slews with the hook and a girder load swinging (they keep working until the ribbon, then park)
      cranes.forEach((k, i) => { const c = craneAt(i, F); k.set(c.yaw, c.trolley, c.drop, c.load ? "load" : "none", c.swing); });
      thermo.set(mercury(F), degreesAt(F), monthAt(F));
      plank.g.visible = F >= 821; plank.set(plankSwing(F));
      flags.forEach((f) => { f.g.visible = F >= 1340 && F < 1869 + 200; f.set(F); });
      fw.set(F); conf.set(F);
      // ---- held props ----
      const put = (o: THREE.Object3D, h: { pos: [number, number, number]; yaw?: number } | undefined) => { o.visible = !!h; if (h) { o.position.set(...h.pos); o.rotation.set(0, h.yaw ?? 0, 0); } };
      // the cheeseburger: in the foreman's hand, then (f337) it drops through the slot and keeps falling into the gorge
      if (F >= BURGER_LET_GO && F < 450) { const t = F - BURGER_LET_GO; burger.visible = true; burger.position.set(slotX(F), burgerY(F), 0.95); burger.rotation.set(0.06 * t, 0, 0.08 * t); }
      else put(burger, hands.burger);
      // the food that fits the shrinking slot (rows 15-17): stood in the slot on its edge, held by the foreman's fingers
      // the food sits ON TOP of the jagged plates (top y = 0.03), bridging the slot, at 1.8× size (FOOD in layout.ts)
      const onPlates = (o: THREE.Object3D, f0: number, f1: number, y: number, rx: number, ry: number) => { o.visible = F >= f0 && F < f1; if (o.visible) { o.position.set(slotX(F), y, 0.6133); o.rotation.set(rx, ry, 0); o.scale.setScalar(FOOD.scale); } };
      onPlates(dn, 980, 1016, FOOD.donutY, -Math.PI / 2, 0.3);
      onPlates(hd, 1016, 1062, FOOD.hotdogY, 0, 0.12);
      onPlates(chip, 1062, 1121, FOOD.chipY, -Math.PI / 2, 0.5);
      put(tape.g, hands.tape); if (hands.tape) tape.setLen(0.1524);
      if (F >= 55 && F < 109) { tape.g.visible = true; tape.g.position.set(deckEnd(F) - 0.12, 0.035, -2.75); tape.g.rotation.set(0, 0, 0); tape.setLen(0.1524 + 0.08); }
      put(barrow, hands.barrow); put(sc.g, hands.scissors); if (hands.scissors) sc.set(hands.scissors.open ?? 0); put(wr, hands.wrench);
      // ---- cars ----
      const all = [hatch, sleek, van, ...pool]; all.forEach((c) => { c.g.visible = false; });
      const place = (c: ReturnType<typeof makeCar>, x: number, z: number, dir: 1 | -1, onTeal: boolean, onRival = false) => {
        c.g.visible = true; const front = x + dir * c.wb, back = x - dir * c.wb;
        const yF = onTeal ? bumpAt(front, F) : onRival ? rivalDeckY(front, F) : 0, yB = onTeal ? bumpAt(back, F) : onRival ? rivalDeckY(back, F) : 0;
        c.g.position.set(x, (yF + yB) / 2, z); c.g.rotation.set(0, dir > 0 ? 0 : Math.PI, Math.atan2(yF - yB, 2 * c.wb) * dir);
        c.wheels.forEach((w) => { w.rotation.z = -x / c.r * dir; });
        return { yF, yB }; };
      if (F >= 694 && F < 761) place(sleek, carX("glide", F), RIVAL.laneZ[0], 1, false, true);
      if (F >= 761 && F < 821) { place(hatch, carX("bump", F), TEAL.laneZ[0], 1, true); }
      if (F >= 1480) { const x = carX("van", F); const v = place(van, x, RIVAL.laneZ[1], -1, false, true); const brake = ramp(F, 1620, 1646) * (1 - ramp(F, 1646, 1660));
        van.body.rotation.z = -0.07 * brake; void v; }
      // traffic: next door on the rival deck (f862-1230), then everybody back on Ol' Ba-Dump (Labor Day, f1869+)
      let k = 0;
      if (F >= 862 && F < 1231) { for (const x of stream(F, 4, 13, 0.3, -60)) if (k < pool.length && x > -80 && x < 90) place(pool[k++], x, RIVAL.laneZ[0], 1, false, true);
        for (const x of stream(F, 4, 15, -0.3, 120)) if (k < pool.length && x > -80 && x < 90) place(pool[k++], x, RIVAL.laneZ[1], -1, false, true);
        for (let i = 0; i < 3 && k < pool.length; i++) { const x = 45 + i * 7 - 0.05 * (F - 862); place(pool[k++], Math.max(26 + i * 6, x), RIVAL.laneZ[1] + 0.2, -1, false); } }
      if (F >= 1869) { for (const x of stream(F - 1869, 5, 9.5, 0.33, 22)) if (k < pool.length) place(pool[k++], x, TEAL.laneZ[0], 1, true);
        for (const x of stream(F - 1869, 5, 10.5, -0.33, 30)) if (k < pool.length) place(pool[k++], x, TEAL.laneZ[1], -1, true); }
      // ---- the BA-DUMP pops: on each front-wheel crossing of the joint (hero car f787 + its rear wheel), and on the last word ----
      const hits: { f: number; at: [number, number, number]; big?: number }[] = [];
      if (F >= 761 && F < 821) { hits.push({ f: 787, at: [XE + 0.1, 2.85, TEAL.laneZ[0] - 0.6], big: 1.2 }, { f: 797, at: [XE - 1.6, 2.4, TEAL.laneZ[0] - 1.6], big: 0.95 }); }
      if (F >= 1869) { for (const f of [1886, 1904, 1925, 1940]) hits.push({ f, at: [XE + 0.6 * Math.sin(f), 2.7 + 0.5 * ((f / 7) % 1), (f % 2 ? 1 : -1) * 2.15], big: f === 1925 ? 1.7 : 1.3 }); }
      pops.forEach((p, i) => { const h = hits[i]; if (!h) { p.g.visible = false; return; } const kk = popK(F, h.f) * (h.big ?? 1); p.set(kk, 0.08 * Math.sin((F - h.f) * 0.9)); p.g.position.set(...h.at); p.g.position.y += 0.02 * Math.max(0, F - h.f); p.g.lookAt(cam.position); });
      return { heat };
    },
  };
};
export { clamp, HUMP };
