// test-01 · WORLD: four complete painted 3D sets at 200 m offsets (Glass Shop Day, Midnight Furnace, Dawn Courtyard, X-Ray Cutaway).
import * as THREE from "three";
import { staticFile } from "remotion";
import { Builder } from "../../kit/builder";
import { texBase, texturesReady } from "../../kit/materials";
import { paintedWood, paintedMetal, paintedStone, flatPaint } from "../../kit/painted_wood";
import { cloth, sailDrawing, type Cloth } from "../../kit/cloth";
import { Ropes, ropeMat } from "../../kit/rope";
import { inkOutline } from "../../kit/ink";
import { contactShadow } from "../../kit/light";
import { applySiteLight, type Lamp } from "../../kit/character/paint";
import { mountLights } from "./lights";
import {
  ANVIL_C, BARREL_A, BARREL_B, BEATS, D_SCALE, PLACE_X, POS_A, POS_C, placeAt, type PlaceId,
} from "./layout";
import {
  makeAnvil, makeBlowpipe, makeCutawayTeardrop, makeFlyingHat, makeSign, makeSledgehammer, makeTeardrop, makeWaterBarrel, type CutawayRig,
} from "./props";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

/** Build a brick glass furnace with glowing fire chamber & live point light */
function buildFurnace(seed = 1): { group: THREE.Group; fire: THREE.Mesh; glowLight: THREE.PointLight } {
  const B = new Builder();
  const brick = paintedStone({ base: "#a4523a", metres: 2.2, cracks: 0.45, seed });
  const trim = paintedStone({ base: "#6c5d58", metres: 2.0, cracks: 0.3, seed: seed + 5 });
  const iron = paintedMetal("#2d3442", { rough: 0.42, metal: 0.6 });

  B.box(1.9, 1.45, 1.4, brick, 0, 0.725, 0, 0.04);
  B.cyl(0.65, 1.65, brick, 0, 2.25, -0.1, [0, 0, 0], 14, 0.38);
  B.box(2.05, 0.14, 1.52, trim, 0, 1.48, 0, 0.03);
  // Iron arch surround
  B.box(0.86, 0.09, 0.12, iron, 0, 1.08, 0.70, 0.02);
  B.box(0.10, 0.62, 0.12, iron, -0.40, 0.78, 0.70, 0.015);
  B.box(0.10, 0.62, 0.12, iron, 0.40, 0.78, 0.70, 0.015);

  const group = B.done(true);
  inkOutline(group, { width: 1.8 });

  const fire = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.56, 0.20),
    new THREE.MeshBasicMaterial({ color: "#ff8c24", toneMapped: false })
  );
  fire.position.set(0, 0.78, 0.62);
  group.add(fire);

  const glowLight = new THREE.PointLight("#ff8a28", 12, 9, 1.6);
  glowLight.position.set(0, 0.86, 1.05);
  group.add(glowLight);

  return { group, fire, glowLight };
}

/** Build a wooden shelf stocked with saturated cobalt/teal/amber hand-blown glass bottles */
function buildBottleShelf(seed = 3): THREE.Group {
  const B = new Builder();
  const wood = paintedWood({ base: "#7c5032", width: 0.16, grain: 0.45, seed });
  B.box(1.5, 0.07, 0.34, wood, 0, 1.25, 0, 0.012);
  B.box(1.5, 0.07, 0.34, wood, 0, 1.85, 0, 0.012);
  B.box(0.08, 0.72, 0.30, wood, -0.68, 1.55, 0, 0.01);
  B.box(0.08, 0.72, 0.30, wood, 0.68, 1.55, 0, 0.01);

  const colors = ["#2688e8", "#18b8a8", "#f0a424", "#e44c3c", "#2d68d4", "#24c48a"];
  for (let row = 0; row < 2; row++) {
    const y = row === 0 ? 1.285 : 1.885;
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[(i + row * 2) % colors.length],
        roughness: 0.14,
        metalness: 0.1,
      });
      const h = 0.22 + ((i * 3 + row) % 3) * 0.06;
      const x = -0.54 + i * 0.215;
      B.cyl(0.062, h, mat, x, y + h / 2, 0.02, [0, 0, 0], 10, 0.048);
      B.cyl(0.022, 0.07, mat, x, y + h + 0.035, 0.02, [0, 0, 0], 8, 0.022);
    }
  }
  const g = B.done(true);
  inkOutline(g, { width: 1.4 });
  return g;
}

export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1.0;

  texBase(staticFile("tex/"));
  const lights = mountLights(scene, gl);
  const cloths: Cloth[] = [];
  
  const placeGroups: Record<PlaceId, THREE.Group> = {
    shopDay: new THREE.Group(),
    furnaceNight: new THREE.Group(),
    courtyardDawn: new THREE.Group(),
    cutaway: new THREE.Group(),
  };

  (Object.keys(placeGroups) as PlaceId[]).forEach((id) => {
    placeGroups[id].position.set(PLACE_X[id], 0, 0);
    scene.add(placeGroups[id]);
  });

  // Character container group scaled by D_SCALE, repositioned to active place X each frame
  const chars = new THREE.Group();
  chars.scale.setScalar(D_SCALE);
  scene.add(chars);

  // =========================================================================
  // PLACE A (x = 0): GLASS SHOP DAY (Hook S01–S04 + Loop S20)
  // =========================================================================
  const gA = placeGroups.shopDay;
  {
    const cobble = paintedStone({ base: "#7e8a9c", metres: 4.5, cracks: 0.55, seed: 10 });
    const plaster = flatPaint("#e4ded2", 0.78);
    const beam = paintedWood({ base: "#6e462b", width: 0.16, grain: 0.5, seed: 14 });
    const tealTrim = flatPaint("#1a7c8c", 0.62);
    const B = new Builder();

    // Cobblestone ground + raised curb + scattered foreground stones
    B.box(16, 0.2, 16, cobble, 0, -0.1, 0, 0);
    // Back workshop facade (clean saturated plaster + warm timber beams + teal doorway)
    B.box(10, 4.6, 0.35, plaster, 0, 2.3, -2.55, 0.02);
    B.box(0.24, 4.6, 0.42, beam, -3.2, 2.3, -2.45, 0.02);
    B.box(0.24, 4.6, 0.42, beam, -1.1, 2.3, -2.45, 0.02);
    B.box(0.24, 4.6, 0.42, beam, 1.6, 2.3, -2.45, 0.02);
    B.box(0.24, 4.6, 0.42, beam, 3.6, 2.3, -2.45, 0.02);
    B.box(10.2, 0.26, 0.46, beam, 0, 3.35, -2.42, 0.02);
    // Teal doorway arch frame on left
    B.box(1.5, 2.4, 0.16, flatPaint("#1c2b3c", 0.8), -2.15, 1.2, -2.35, 0.01);
    B.box(1.75, 0.16, 0.24, tealTrim, -2.15, 2.46, -2.32, 0.02);
    // Side stone garden wall & foreground timber post (frames shots on edge)
    B.box(0.42, 2.1, 8, cobble, -4.4, 1.05, 0.5, 0.03);
    B.box(0.42, 2.1, 8, cobble, 4.4, 1.05, 0.5, 0.03);
    B.box(0.22, 1.3, 0.22, beam, 2.35, 0.65, 1.35, 0.02);
    // Wooden workbench on right
    B.box(1.5, 0.10, 0.72, beam, 2.3, 0.88, -1.35, 0.02);
    B.box(0.10, 0.88, 0.10, beam, 1.65, 0.44, -1.05, 0.01);
    B.box(0.10, 0.88, 0.10, beam, 2.95, 0.44, -1.05, 0.01);
    B.box(0.10, 0.88, 0.10, beam, 1.65, 0.44, -1.65, 0.01);
    B.box(0.10, 0.88, 0.10, beam, 2.95, 0.44, -1.65, 0.01);

    const staticA = B.done(true);
    gA.add(staticA);
  }
  const furnA = buildFurnace(1);
  furnA.group.position.set(-2.5, 0, -1.4);
  furnA.group.rotation.y = 0.48;
  gA.add(furnA.group);

  const shelfA = buildBottleShelf(3);
  shelfA.position.set(0.35, 0, -2.2);
  gA.add(shelfA);

  const barrelA = makeWaterBarrel(BARREL_A.radius, BARREL_A.height, 11);
  barrelA.group.position.set(BARREL_A.at[0], 0, BARREL_A.at[1]);
  gA.add(barrelA.group);
  contactShadow(gA, BARREL_A.at[0], 0.01, BARREL_A.at[1], 0.52, 0.52, 0.5);

  // Signs in Place A (emissive English)
  const signGlassShop = makeSign("GLASS SHOP", 1.85, 0.46, "#184664", "#fff6dc", "#f2b92e");
  signGlassShop.position.set(-0.35, 3.68, -2.15);
  gA.add(signGlassShop);

  const signHotA = makeSign("HOT GLASS", 1.25, 0.34, "#7a241c", "#ffe9b8", "#ff9a2e");
  signHotA.position.set(-2.45, 1.95, -0.78);
  signHotA.rotation.y = 0.48;
  gA.add(signHotA);

  const signBetA = makeSign("BET: 1 FORGE", 1.45, 0.40, "#242c44", "#ffe478", "#e85438");
  signBetA.position.set(2.3, 1.48, -1.35);
  signBetA.rotation.y = -0.35;
  gA.add(signBetA);

  // Fluttering cloth awning banner & rope in Place A
  const bannerA = cloth({
    corners: [[-1.0, 3.25], [1.6, 3.25], [1.6, 2.48], [-1.0, 2.48]],
    drawing: sailDrawing({ color: "#e85432", seam: "#9e2b18", cloths: 5 }),
    belly: 0.14,
    wind: 0.7,
  });
  bannerA.position.set(0, 0, -2.18);
  gA.add(bannerA);
  cloths.push(bannerA);

  gA.add(new Ropes().rope([-2.9, 3.22, -2.30], [2.4, 3.22, -2.30], { sag: 0.16, r: 0.018 }).mesh(ropeMat("#c9a46a")));

  // Interactive props in Place A: blowpipe, falling molten drop, smith's sledgehammer, drifting sky gulls
  const blowpipeA = makeBlowpipe();
  gA.add(blowpipeA.group);
  const fallingDropA = makeTeardrop(1.25, "molten");
  gA.add(fallingDropA);
  const hammerA = makeSledgehammer();
  gA.add(hammerA);

  const gullsA: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const wMat = flatPaint("#ffffff", 0.6);
    const lW = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.14), wMat);
    const rW = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.14), wMat);
    lW.position.x = -0.2;
    rW.position.x = 0.2;
    g.add(lW, rW);
    g.position.set(-3 + i * 2.4, 5.2 + i * 0.5, -6.5);
    gA.add(g);
    gullsA.push(g);
  }

  // =========================================================================
  // PLACE B (x = 200): MIDNIGHT GLASS FURNACE (S05–S06, CLOSED INTERIOR!)
  // =========================================================================
  const gB = placeGroups.furnaceNight;
  {
    const floorStone = paintedStone({ base: "#3d4c68", metres: 3.5, cracks: 0.5, seed: 22 });
    const wallStone = paintedStone({ base: "#324464", metres: 3.2, cracks: 0.45, seed: 25 });
    const timber = paintedWood({ base: "#5a3c28", width: 0.16, grain: 0.55, seed: 29 });
    const B = new Builder();

    // Fully enclosed stone room (floor, ceiling, back wall, left/right walls — ZERO sky leaks!)
    B.box(9, 0.2, 9, floorStone, 0, -0.1, 0, 0);
    B.box(9, 0.24, 9, timber, 0, 4.1, 0, 0);
    B.box(9, 4.2, 0.35, wallStone, 0, 2.1, -2.4, 0);
    B.box(0.35, 4.2, 9, wallStone, -3.4, 2.1, 0, 0);
    B.box(0.35, 4.2, 9, wallStone, 3.4, 2.1, 0, 0);
    // Overhead rafters
    for (const z of [-1.4, 0.0, 1.4]) B.box(7.0, 0.20, 0.22, timber, 0, 3.85, z, 0.02);

    // Front wall with open paned window frame at z = 2.85 (camera looks THROUGH window in S05, then enters!)
    B.box(3.2, 4.2, 0.28, wallStone, -2.85, 2.1, 2.85, 0);
    B.box(3.2, 4.2, 0.28, wallStone, 2.85, 2.1, 2.85, 0);
    B.box(2.7, 0.82, 0.28, wallStone, 0, 0.41, 2.85, 0);
    B.box(2.7, 1.5, 0.28, wallStone, 0, 3.45, 2.85, 0);
    // Window frame & mullions (framing edges cleanly without sweeping face)
    B.box(2.6, 0.09, 0.14, timber, 0, 0.84, 2.85, 0.01);
    B.box(2.6, 0.09, 0.14, timber, 0, 2.68, 2.85, 0.01);
    B.box(0.08, 1.85, 0.14, timber, -1.25, 1.76, 2.85, 0.01);
    B.box(0.08, 1.85, 0.14, timber, 1.25, 1.76, 2.85, 0.01);

    // Workbench with glass tools
    B.box(1.7, 0.10, 0.72, timber, 1.55, 0.86, -1.45, 0.02);
    B.box(0.10, 0.86, 0.10, timber, 0.82, 0.43, -1.18, 0.01);
    B.box(0.10, 0.86, 0.10, timber, 2.28, 0.43, -1.18, 0.01);

    gB.add(B.done(true));
  }
  const furnB = buildFurnace(2);
  furnB.group.position.set(-1.55, 0, -1.15);
  furnB.group.rotation.y = 0.58;
  gB.add(furnB.group);

  const shelfB = buildBottleShelf(8);
  shelfB.position.set(1.4, 0, -2.05);
  gB.add(shelfB);

  const barrelB = makeWaterBarrel(BARREL_B.radius, BARREL_B.height, 21);
  barrelB.group.position.set(BARREL_B.at[0], 0, BARREL_B.at[1]);
  gB.add(barrelB.group);

  // Swaying hanging oil lantern (practical warm light #2 at night!)
  const lanternPivotB = new THREE.Group();
  lanternPivotB.position.set(0.35, 3.75, 0.2);
  const lanChain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 6), paintedMetal("#2a3242"));
  lanChain.position.y = -0.68;
  const lanBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 0.24, 8),
    new THREE.MeshBasicMaterial({ color: "#ffd272", toneMapped: false })
  );
  lanBody.position.y = -1.42;
  const lanLightB = new THREE.PointLight("#ffbd58", 9, 8, 1.6);
  lanLightB.position.y = -1.42;
  lanternPivotB.add(lanChain, lanBody, lanLightB);
  gB.add(lanternPivotB);

  // Cool blue moonlight fill inside Place B
  const moonLightB = new THREE.PointLight("#6fa6ff", 6, 12, 1.4);
  moonLightB.position.set(0.8, 2.4, 2.2);
  gB.add(moonLightB);

  const signHotB = makeSign("HOT GLASS", 1.35, 0.36, "#6a1f1a", "#ffe8b4", "#ff962e");
  signHotB.position.set(-1.45, 2.02, -0.52);
  signHotB.rotation.y = 0.58;
  gB.add(signHotB);

  const signNoEntryB = makeSign("NO ENTRY", 1.15, 0.32, "#243554", "#ffd55e", "#e84a36");
  signNoEntryB.position.set(1.78, 1.85, 3.02);
  gB.add(signNoEntryB);

  const blowpipeB = makeBlowpipe();
  gB.add(blowpipeB.group);
  const nightTeardropB = makeTeardrop(1.4, "clear");
  gB.add(nightTeardropB);

  // Slow floating moonbeam motes (big & slow, never twinkling)
  const motesB: THREE.Mesh[] = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: "#cce4ff", transparent: true, opacity: 0.48, toneMapped: false });
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), moteMat);
    m.position.set(-1.6 + (i % 4) * 1.1, 0.9 + Math.floor(i / 4) * 0.75, -0.8 + (i % 3) * 0.9);
    gB.add(m);
    motesB.push(m);
  }

  // =========================================================================
  // PLACE C (x = 400): DAWN FORGE COURTYARD (S07–S13 & S17–S19 + BIG EXAGGERATION!)
  // =========================================================================
  const gC = placeGroups.courtyardDawn;
  {
    const subGround = paintedStone({ base: "#3a3846", metres: 6, cracks: 0.7, seed: 31 });
    const stoneWall = paintedStone({ base: "#78849a", metres: 3.5, cracks: 0.45, seed: 34 });
    const timber = paintedWood({ base: "#744c2e", width: 0.16, grain: 0.55, seed: 37 });
    const B = new Builder();

    // Deep sub-ground under breakable cobblestone plates (revealed when plates crack & sink at S19!)
    B.box(20, 0.4, 20, subGround, 0, -0.35, 0, 0);

    // Timber forge archway & stone pillars behind courtyard
    B.box(1.1, 3.8, 1.1, stoneWall, -3.1, 1.9, -3.4, 0.04);
    B.box(1.1, 3.8, 1.1, stoneWall, 3.1, 1.9, -3.4, 0.04);
    B.box(7.6, 0.55, 1.2, timber, 0, 3.95, -3.4, 0.03);
    // Forge roof overhang & chimney
    B.box(8.2, 0.35, 2.2, paintedStone({ base: "#4d5c78", metres: 3, cracks: 0.3, seed: 39 }), 0, 4.35, -3.6, 0.03);
    B.box(1.15, 2.4, 1.15, stoneWall, 2.4, 5.4, -3.9, 0.03);

    // Timber spectator fence behind anvil
    B.box(7.8, 0.12, 0.12, timber, 0, 1.02, -1.65, 0.01);
    B.box(7.8, 0.12, 0.12, timber, 0, 0.54, -1.65, 0.01);
    for (const px of [-3.4, -1.7, 0.0, 1.7, 3.4]) B.box(0.16, 1.25, 0.16, timber, px, 0.625, -1.65, 0.015);

    // Side courtyard walls
    B.box(0.5, 2.2, 10, stoneWall, -5.2, 1.1, 0, 0.03);
    B.box(0.5, 2.2, 10, stoneWall, 5.2, 1.1, 0, 0.03);

    gC.add(B.done(true));
  }

  // Breakable cobblestone courtyard plates (6x6 grid of stone slabs that CRACK & SINK permanently on BEATS.bigBlast!)
  interface StonePlate { mesh: THREE.Mesh; x: number; z: number; dist: number; rx: number; rz: number; drop: number }
  const platesC: StonePlate[] = [];
  const plateMats = [
    paintedStone({ base: "#8894a8", metres: 2.2, cracks: 0.4, seed: 51 }),
    paintedStone({ base: "#7c889e", metres: 2.2, cracks: 0.5, seed: 52 }),
    paintedStone({ base: "#949db0", metres: 2.2, cracks: 0.35, seed: 53 }),
  ];
  for (let gx = -3; gx <= 2; gx++) {
    for (let gz = -3; gz <= 2; gz++) {
      const px = gx * 1.45 + 0.72;
      const pz = gz * 1.45 + 0.72;
      const idx = Math.abs(gx * 7 + gz * 13);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 1.36), plateMats[idx % plateMats.length]);
      mesh.position.set(px, -0.08, pz);
      mesh.receiveShadow = true;
      gC.add(mesh);
      const dist = Math.hypot(px, pz);
      platesC.push({
        mesh,
        x: px,
        z: pz,
        dist,
        rx: (pz >= 0 ? 1 : -1) * (0.08 + (idx % 4) * 0.045),
        rz: (px >= 0 ? -1 : 1) * (0.08 + ((idx + 1) % 4) * 0.045),
        drop: dist < 2.2 ? 0.18 + (idx % 3) * 0.04 : 0.07 + (idx % 3) * 0.03,
      });
    }
  }

  // Giant Hero Anvil & Teardrop on top
  const anvilC = makeAnvil();
  anvilC.position.set(ANVIL_C.at[0], 0, ANVIL_C.at[1]);
  gC.add(anvilC);
  contactShadow(gC, ANVIL_C.at[0], 0.012, ANVIL_C.at[1], 0.58, 0.44, 0.55);

  const heroTeardropC = makeTeardrop(1.65, "clear");
  heroTeardropC.position.set(0.06, ANVIL_C.height + 0.11, 0);
  gC.add(heroTeardropC);

  const hammerC = makeSledgehammer();
  gC.add(hammerC);

  // Signs in Place C (emissive English)
  const signIronForge = makeSign("IRON FORGE", 2.6, 0.62, "#24304c", "#ffe788", "#e85c34");
  signIronForge.position.set(0, 3.96, -2.78);
  gC.add(signIronForge);

  const signBetC = makeSign("BET: 1 FORGE", 1.35, 0.36, "#242c44", "#fff4c2", "#f0a030");
  signBetC.position.set(-1.7, 1.48, -1.56);
  gC.add(signBetC);

  // Fluttering courtyard cloth banner
  const bannerC = cloth({
    corners: [[-2.5, 3.65], [-1.3, 3.65], [-1.3, 2.25], [-2.5, 2.25]],
    drawing: sailDrawing({ color: "#1d5ec4", seam: "#103982", cloths: 3 }),
    belly: 0.16,
    wind: 0.85,
  });
  bannerC.position.set(0, 0, -2.85);
  gC.add(bannerC);
  cloths.push(bannerC);

  // Hammer impact sparks & smoke cloud (f877..f960)
  const sparksC = new THREE.Group();
  sparksC.position.set(0.04, ANVIL_C.height + 0.14, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: "#ffcf40", toneMapped: false });
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.035), sparkMat);
    sp.userData.ang = (i / 18) * Math.PI * 2;
    sp.userData.spd = 1.4 + (i % 4) * 0.45;
    sp.userData.elev = 0.25 + (i % 3) * 0.35;
    sparksC.add(sp);
  }
  gC.add(sparksC);

  const smokeC = new THREE.Group();
  smokeC.position.set(0.0, ANVIL_C.height + 0.22, 0.15);
  for (let i = 0; i < 7; i++) {
    const sm = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 + (i % 3) * 0.08, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#e8eef6", transparent: true, opacity: 0.82, toneMapped: false })
    );
    sm.userData.idx = i;
    smokeC.add(sm);
  }
  gC.add(smokeC);

  // BIG EXAGGERATION: Supersonic white glass-snow blast burst + shockwave ring + flying smith hat!
  const snowBurstC = new THREE.Group();
  snowBurstC.position.set(0.0, ANVIL_C.height + 0.12, 0);
  const snowMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, toneMapped: false });
  for (let i = 0; i < 42; i++) {
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.045 + (i % 4) * 0.02, 0), snowMat);
    fl.userData.ang = (i / 42) * Math.PI * 2 + (i % 3) * 0.2;
    fl.userData.elev = -0.1 + (i % 7) * 0.22;
    fl.userData.spd = 2.6 + (i % 5) * 0.85;
    snowBurstC.add(fl);
  }
  const shockRingC = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: "#dff6ff", transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false })
  );
  shockRingC.rotation.x = -Math.PI / 2;
  shockRingC.position.y = 0.12;
  gC.add(snowBurstC, shockRingC);

  const flyingHatC = makeFlyingHat();
  gC.add(flyingHatC);

  // Chimney smoke puffs (living element in Place C)
  const chimneySmokeC: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 + i * 0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: "#dce6f2", transparent: true, opacity: 0.45, toneMapped: false })
    );
    gC.add(p);
    chimneySmokeC.push(p);
  }

  // =========================================================================
  // PLACE D (x = 600): INSIDE THE TEARDROP X-RAY CUTAWAY (S14–S16)
  // =========================================================================
  const gD = placeGroups.cutaway;
  {
    const chamberMat = flatPaint("#1a2644", 0.88);
    const gridRingMat = new THREE.MeshBasicMaterial({ color: "#284c82", transparent: true, opacity: 0.35, toneMapped: false });
    const backBowl = new THREE.Mesh(new THREE.SphereGeometry(12, 24, 16), chamberMat);
    backBowl.material.side = THREE.BackSide;
    gD.add(backBowl);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4 + i * 0.9, 0.015, 6, 48), gridRingMat);
      ring.position.set(0, 1.15, -1.6 - i * 0.5);
      gD.add(ring);
    }
  }
  const cutawayRig: CutawayRig = makeCutawayTeardrop();
  cutawayRig.group.position.set(-0.12, 1.18, 0.0);
  gD.add(cutawayRig.group);
  const coreGlowD = new THREE.PointLight("#ff7c24", 10, 8, 1.5);
  coreGlowD.position.set(0.15, 1.18, 1.1);
  gD.add(coreGlowD);

  // =========================================================================
  // PER-FRAME UPDATE
  // =========================================================================
  return {
    chars,
    load: async () => {
      await Promise.all([lights.load((p) => staticFile(p)), texturesReady()]);
    },
    update: (F: number, cam: THREE.Camera) => {
      const place = placeAt(F);
      const ox = PLACE_X[place];
      chars.position.set(ox, 0, 0);
      (Object.keys(placeGroups) as PlaceId[]).forEach((id) => {
        placeGroups[id].visible = id === place;
      });

      const focus = new THREE.Vector3(ox, 1.0, 0);
      const e = lights.apply(place, focus);
      gl.toneMappingExposure = e.expo;

      // Update cloth & ropes
      const tSec = F / 30;
      cloths.forEach((c) => c.update(tSec, e.sun, e.sunCol, cam));

      // Gentle ±4% furnace fire flicker (per references/look_and_light.md §4!)
      const flk = 1 + 0.04 * Math.sin(F * 0.9) * Math.cos(F * 0.37);
      furnA.glowLight.intensity = 12 * flk;
      furnB.glowLight.intensity = 15 * flk;
      (furnA.fire.material as THREE.MeshBasicMaterial).color.setHSL(0.075, 0.95, 0.56 * flk);
      (furnB.fire.material as THREE.MeshBasicMaterial).color.setHSL(0.075, 0.95, 0.58 * flk);

      // ----- Place A dynamic props (S01–S04 & S20 Loop) -----
      if (place === "shopDay") {
        const isLoop = F >= BEATS.s20Loop;
        const dropT = isLoop ? clamp((F - (BEATS.s20Loop + 30)) / 42) : clamp((F - 4) / 28);
        // Blowpipe grip anchored cleanly at handR (world pos ~ [-0.52, 0.90, 0.05]) aiming tip straight over barrel
        blowpipeA.group.position.set(-0.48, 0.92, 0.02);
        blowpipeA.group.rotation.set(0.08, 0.08, -0.68 + 0.08 * Math.sin(F * 0.08));
        blowpipeA.glowTip.visible = dropT < 0.15;

        // Glowing drop plunging straight into icy water barrel
        fallingDropA.visible = dropT > 0.02 && dropT < 0.95;
        fallingDropA.position.set(0.0, 1.32 - dropT * 0.48, 0.0);
        fallingDropA.rotation.z = Math.PI / 2;

        // Rising steam plume reacting to drop plunge
        const steamBoost = isLoop ? smooth((F - (BEATS.s20Loop + 55)) / 30) : smooth((F - 16) / 14);
        barrelA.steam.children.forEach((ch) => {
          const idx = ch.userData.idx as number;
          const cyc = ((F * 0.028 + idx * 0.14) % 1);
          ch.position.set(Math.sin(cyc * 5 + idx) * 0.16, cyc * 1.15, Math.cos(cyc * 4 + idx) * 0.12);
          const sc = (0.45 + cyc * 0.95) * (0.45 + 0.75 * steamBoost);
          ch.scale.setScalar(sc);
          ((ch as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.68 * (0.4 + 0.6 * steamBoost);
        });

        // Smith's sledgehammer resting next to him in Place A (hidden in S20 loop since smith holds blowpipe)
        hammerA.visible = !isLoop;
        hammerA.position.set(POS_A.smith[0] - 0.34, 0.42, POS_A.smith[1] + 0.22);
        hammerA.rotation.set(0.12, 0.25, 0.16);

        // Drifting gulls
        gullsA.forEach((g, i) => {
          g.position.x = -4.2 + (((F * 0.032 + i * 2.7) % 9.5));
          const flap = Math.sin(F * 0.25 + i * 2) * 0.45;
          g.children[0].rotation.z = flap;
          g.children[1].rotation.z = -flap;
        });
      }

      // ----- Place B dynamic props (Midnight Furnace S05–S06) -----
      if (place === "furnaceNight") {
        // Lantern swings wildly right after nightPop!
        const popAmp = F >= BEATS.nightPop ? Math.exp(-(F - BEATS.nightPop) / 28) * 0.42 : 0.06;
        lanternPivotB.rotation.z = Math.sin(F * 0.22) * popAmp;
        blowpipeB.group.position.set(-0.18, 0.92, 0.22);
        blowpipeB.group.rotation.set(0.06, 0.12, -0.62 + 0.14 * Math.sin(F * 0.11));
        nightTeardropB.visible = F >= BEATS.nightPop + 18;
        nightTeardropB.position.set(BARREL_B.at[0] - 0.08, 1.04 + 0.08 * Math.sin(F * 0.12), BARREL_B.at[1]);
        barrelB.steam.children.forEach((ch) => {
          const idx = ch.userData.idx as number;
          const cyc = ((F * 0.024 + idx * 0.13) % 1);
          ch.position.set(Math.sin(cyc * 4 + idx) * 0.14, cyc * 0.95, Math.cos(cyc * 4 + idx) * 0.10);
          ch.scale.setScalar(0.35 + cyc * 0.75);
          ((ch as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.52;
        });
        motesB.forEach((m, i) => {
          m.position.y = 0.7 + ((i * 0.37 + F * 0.004) % 2.2);
          m.position.x += Math.sin(F * 0.03 + i) * 0.0008;
        });
      }

      // ----- Place C dynamic props (Dawn Courtyard S07–S13 & S17–S19) -----
      if (place === "courtyardDawn") {
        // Hero teardrop appears once apprentice sets it on anvil (~f695), vanishes when blasted to white dust at bigBlast!
        const placed = F >= BEATS.s08Sets + 14;
        const blasted = F >= BEATS.bigBlast;
        heroTeardropC.visible = placed && !blasted;
        // Subtle gleam shimmer in S12
        const glintPulse = F >= BEATS.s12Bounces && F < BEATS.s14Well ? 1 + 0.16 * Math.sin(F * 0.5) : 1;
        heroTeardropC.scale.setScalar(glintPulse);

        // Sledgehammer arc: rests by smith -> hoists high overhead (S09) -> slams anvil (f877) -> bounces up rattling (S12) -> rests
        const hoist = smooth((F - BEATS.s09Hoist) / 28);
        const slam = smooth((F - BEATS.s10Slam) / (BEATS.hammerImpact - BEATS.s10Slam));
        const rebound = smooth((F - (BEATS.s12Bounces - 2)) / 18);
        const settle = smooth((F - (BEATS.s13Question - 6)) / 24);
        hammerC.visible = F < BEATS.s17Tail;
        if (F < BEATS.s09Hoist) {
          hammerC.position.set(POS_C.smith[0] - 0.30, 0.44, POS_C.smith[1] + 0.15);
          hammerC.rotation.set(0.1, 0, 0.18);
        } else if (F < BEATS.s10Slam) {
          hammerC.position.set(POS_C.smith[0] - 0.18 * hoist, 0.65 + 1.15 * hoist, POS_C.smith[1] + 0.10);
          hammerC.rotation.set(0, 0, 0.18 - 0.85 * hoist);
        } else if (F < BEATS.s12Bounces) {
          hammerC.position.set(POS_C.smith[0] - 0.18 - 0.72 * slam, 1.80 - 0.78 * slam, POS_C.smith[1] + 0.10 - 0.10 * slam);
          hammerC.rotation.set(0, 0, -0.67 + 2.18 * slam);
        } else {
          const rattle = (1 - settle) * Math.sin(F * 1.9) * 0.18;
          hammerC.position.set(
            0.16 + 0.56 * rebound,
            1.02 + 0.52 * rebound * (1 - 0.45 * settle) + Math.abs(rattle) * 0.12,
            0.0 + 0.14 * rebound
          );
          hammerC.rotation.set(0, 0, 1.51 - 1.35 * rebound + rattle);
        }

        // Hammer impact sparks (f877..f910)
        const sAge = (F - BEATS.hammerImpact) / 26;
        sparksC.visible = sAge >= 0 && sAge <= 1;
        if (sparksC.visible) {
          sparksC.children.forEach((sp) => {
            const a = sp.userData.ang as number, spd = sp.userData.spd as number, el = sp.userData.elev as number;
            sp.position.set(Math.cos(a) * sAge * spd, el * sAge * 1.6 - sAge * sAge * 0.9, Math.sin(a) * sAge * spd);
            sp.scale.setScalar(1 - sAge);
          });
        }

        // Clearing smoke cloud (f879..f965)
        const smAge = (F - (BEATS.hammerImpact + 2)) / 80;
        smokeC.visible = smAge >= 0 && smAge <= 1;
        if (smokeC.visible) {
          smokeC.children.forEach((ch) => {
            const idx = ch.userData.idx as number;
            const spread = 0.2 + smAge * 1.1;
            ch.position.set(Math.cos(idx * 1.2) * spread + smAge * 0.8, 0.12 + smAge * 0.65 + (idx % 2) * 0.15, Math.sin(idx * 1.2) * spread * 0.6);
            ch.scale.setScalar(0.5 + smAge * 1.2);
            ((ch as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.min(1, smAge) * Math.PI) * 0.72;
          });
        }

        // BIG EXAGGERATION: Permanent cracked & sunken cobblestone plates (0–2 f after bigBlast!)
        const crackK = smooth((F - BEATS.bigBlast) / 8);
        platesC.forEach((p) => {
          p.mesh.position.y = -0.08 - p.drop * crackK;
          p.mesh.rotation.set(p.rx * crackK, 0, p.rz * crackK);
        });

        // Supersonic white glass-snow explosion burst & shockwave ring
        const bAge = (F - BEATS.bigBlast) / 55;
        snowBurstC.visible = bAge >= 0 && bAge <= 1.25;
        if (snowBurstC.visible) {
          const u = clamp(bAge, 0, 1.25);
          snowBurstC.children.forEach((fl) => {
            const a = fl.userData.ang as number, spd = fl.userData.spd as number, el = fl.userData.elev as number;
            fl.position.set(Math.cos(a) * u * spd, el * u * 2.2 - u * u * 1.15, Math.sin(a) * u * spd);
            fl.rotation.set(u * 8, u * 6, 0);
            fl.scale.setScalar(Math.max(0.01, 1 - u * 0.7));
          });
        }
        shockRingC.visible = bAge >= 0 && bAge <= 0.55;
        if (shockRingC.visible) {
          const sc = 1 + bAge * 18;
          shockRingC.scale.set(sc, sc, 1);
          (shockRingC.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - bAge / 0.55);
        }

        // Smith's tall hat launched skyward (+8..+24 f sky reaction!)
        const hAge = (F - (BEATS.bigBlast + 4)) / 95;
        flyingHatC.visible = hAge >= 0;
        if (flyingHatC.visible) {
          const u = clamp(hAge, 0, 1.5);
          flyingHatC.position.set(POS_C.smith[0] - 0.15 * u, 1.62 + u * 6.8, POS_C.smith[1] - 0.4 * u);
          flyingHatC.rotation.set(u * 14, u * 9, u * 11);
        }

        // Living chimney smoke
        chimneySmokeC.forEach((p, i) => {
          const cyc = ((F * 0.014 + i * 0.2) % 1);
          p.position.set(2.4 + cyc * 0.9, 6.6 + cyc * 2.4, -3.9);
          p.scale.setScalar(0.6 + cyc * 1.3);
        });
      }

      // ----- Place D dynamic cutaway animation (S14–S16) -----
      if (place === "cutaway") {
        const freezeT = smooth((F - BEATS.s14Well) / 55);
        const coolT = smooth((F - BEATS.s15Cools) / 70);
        const squeezeT = smooth((F - BEATS.s16Squeezes) / 55);

        // Outer icy shell intensifies cyan compression glow
        const om = cutawayRig.outerShell.material as THREE.MeshStandardMaterial;
        om.emissiveIntensity = 0.35 + 0.55 * freezeT + 0.35 * squeezeT;

        // Inner core shrinks visibly & cools from bright molten orange to tense amber-red
        const coreScale = 1.0 - 0.26 * coolT;
        cutawayRig.innerCore.scale.setScalar(coreScale);
        const cm = cutawayRig.innerCore.material as THREE.MeshStandardMaterial;
        cm.color.setHSL(0.08 - 0.04 * coolT, 0.96, 0.56 - 0.08 * coolT);

        // Inward tension arrows ("stretched rubber band") appear on S15 and pulse inward
        cutawayRig.arrows.forEach((ag, i) => {
          ag.visible = F >= BEATS.s15Cools - 8;
          const a = (i / 10) * Math.PI * 2;
          const pull = 0.88 - 0.18 * coolT - 0.08 * squeezeT + 0.03 * Math.sin(F * 0.35 + i);
          ag.position.set(0.18 + Math.cos(a) * pull * 0.82, Math.sin(a) * pull * 0.72, 0.25);
        });

        // Ghost hammer strikes and bounces off sealed micro-crack in S16!
        const tapCyc = smooth((F - (BEATS.s16Squeezes + 15)) / 18);
        const bounceCyc = smooth((F - (BEATS.s16Squeezes + 34)) / 24);
        cutawayRig.ghostHammer.visible = F >= BEATS.s16Squeezes;
        cutawayRig.ghostHammer.position.set(1.65 - 0.65 * tapCyc + 0.55 * bounceCyc, 0.72 - 0.38 * tapCyc + 0.42 * bounceCyc, 0.25);
        cutawayRig.ghostHammer.rotation.z = 0.45 + 0.65 * tapCyc - 0.55 * bounceCyc;

        // Micro-crack appears briefly on tap then snaps shut!
        const crackAge = F - (BEATS.s16Squeezes + 31);
        cutawayRig.crackLine.visible = crackAge >= 0 && crackAge <= 14;
        cutawayRig.crackLine.scale.setScalar(Math.max(0.01, 1 - crackAge / 14));
      }

      return e;
    },
    siteLight: (group: THREE.Object3D, e: { character: { color: string; ambient: string }; night: number }, F: number) => {
      const place = placeAt(F);
      const lamps: Lamp[] = [];
      if (place === "furnaceNight") {
        // Warm practical furnace & hanging lantern lamps in D space
        lamps.push({ pos: [-1.45 / D_SCALE, 0.88 / D_SCALE, -0.6 / D_SCALE], color: "#ff9030", strength: 1.45, reach: 5.5 / D_SCALE });
        lamps.push({ pos: [0.35 / D_SCALE, 2.3 / D_SCALE, 0.2 / D_SCALE], color: "#ffbe58", strength: 1.0, reach: 5.0 / D_SCALE });
      } else if (place === "shopDay") {
        lamps.push({ pos: [-2.2 / D_SCALE, 0.85 / D_SCALE, -1.0 / D_SCALE], color: "#ff8c28", strength: 0.45, reach: 4.5 / D_SCALE });
      }
      applySiteLight(group, { color: e.character.color, ambient: e.character.ambient, lamps });
    },
  };
};
