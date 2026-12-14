// test-01 · PROPS: procedural painted 3D hero props using Builder, paintedWood, paintedMetal, paintedStone, inkOutline.
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { paintedWood, paintedMetal, flatPaint } from "../../kit/painted_wood";
import { inkOutline } from "../../kit/ink";

/** Crisp bold English emissive sign (MeshBasicMaterial so bright key lights never wash out text) */
export function makeSign(text: string, w: number, h: number, bg = "#23324a", fg = "#fff6dc", border = "#e8a838"): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round(512 * (h / w));
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
  ctx.fillStyle = fg;
  ctx.font = `900 ${Math.round(c.height * 0.48)}px Arial Black, Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const boardMat = paintedWood({ base: "#6e472c", width: 0.16, grain: 0.4, seed: text.length * 13 });
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), boardMat);
  backing.castShadow = true;
  backing.receiveShadow = true;
  g.add(backing);
  // 4 cm proud? No, 8 mm proud on box face so zero z-fighting
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, h * 0.92), faceMat);
  face.position.z = 0.036;
  g.add(face);
  inkOutline(backing, { width: 1.8 });
  return g;
}

/** Oak quenching barrel with iron hoops and glowing icy-blue water surface */
export function makeWaterBarrel(radius: number, height: number, seed = 11): { group: THREE.Group; water: THREE.Mesh; steam: THREE.Group } {
  const group = new THREE.Group();
  const wood = paintedWood({ base: "#8e5a34", width: 0.16, grain: 0.55, seed });
  const iron = paintedMetal("#3f4959", { rough: 0.45, metal: 0.55 });
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const r = radius * (0.9 + 0.1 * Math.sin(Math.PI * t));
    pts.push(new THREE.Vector2(r, t * height));
  }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), wood);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Iron hoops
  for (const frac of [0.16, 0.50, 0.84]) {
    const hr = radius * (0.9 + 0.1 * Math.sin(Math.PI * frac)) + 0.012;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.018, 8, 24), iron);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = frac * height;
    hoop.castShadow = true;
    group.add(hoop);
  }
  // Dark wooden rim lip
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.89, 0.028, 8, 24), wood);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height - 0.01;
  group.add(rim);

  // Icy cyan-blue water disc slightly below rim
  const waterMat = new THREE.MeshStandardMaterial({
    color: "#38c6e8",
    emissive: "#145c8a",
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.1,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.86, 20), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = height - 0.06;
  group.add(water);

  // Stylized cartoon steam puffs (animated per frame)
  const steam = new THREE.Group();
  const puffMat = new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.72, toneMapped: false });
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + (i % 3) * 0.04, 10, 8), puffMat.clone());
    puff.userData.idx = i;
    steam.add(puff);
  }
  steam.position.y = height;
  group.add(steam);

  inkOutline(body, { width: 1.8 });
  return { group, water, steam };
}

/** Prince Rupert's Drop (bulbous teardrop head + graceful curved fragile tail) */
export function makeTeardrop(scale = 1, mode: "molten" | "clear" = "clear"): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18; // 0 = front tip of bulb, 1 = start of thin tail
    const r = Math.sin(Math.pow(t, 0.62) * Math.PI) * 0.095 * (1 - 0.55 * t) + 0.008;
    pts.push(new THREE.Vector2(r * scale, (t - 0.25) * 0.28 * scale));
  }
  const headGeo = new THREE.LatheGeometry(pts, 18);
  headGeo.rotateZ(-Math.PI / 2);

  // Curved fragile tail extending to -X
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02 * scale, 0, 0),
    new THREE.Vector3(-0.14 * scale, 0.01 * scale, 0.01 * scale),
    new THREE.Vector3(-0.28 * scale, 0.03 * scale, -0.01 * scale),
    new THREE.Vector3(-0.40 * scale, 0.015 * scale, 0),
  ]);
  const tailGeo = new THREE.TubeGeometry(curve, 16, 0.011 * scale, 8, false);

  const mat =
    mode === "molten"
      ? new THREE.MeshStandardMaterial({
          color: "#ff9b2a",
          emissive: "#ff5a08",
          emissiveIntensity: 1.8,
          roughness: 0.2,
          metalness: 0,
          toneMapped: false,
        })
      : new THREE.MeshStandardMaterial({
          color: "#9ef0ff",
          emissive: "#2ca8d6",
          emissiveIntensity: 0.32,
          roughness: 0.08,
          metalness: 0.15,
          transparent: true,
          opacity: 0.84,
        });

  const head = new THREE.Mesh(headGeo, mat);
  const tail = new THREE.Mesh(tailGeo, mat);
  head.castShadow = true;
  g.add(head, tail);

  // Inner bright specular highlight bead for cartoon glass sparkle
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.028 * scale, 8, 8),
    new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })
  );
  glint.position.set(0.05 * scale, 0.045 * scale, 0.055 * scale);
  g.add(glint);
  return g;
}

/** Heavy blacksmith anvil on thick timber stump */
export function makeAnvil(): THREE.Group {
  const B = new Builder();
  const stump = paintedWood({ base: "#6b4328", width: 0.16, grain: 0.6, seed: 41 });
  const iron = paintedMetal("#353e4e", { rough: 0.38, metal: 0.65 });
  const faceSteel = paintedMetal("#5c687c", { rough: 0.25, metal: 0.78 });
  const band = paintedMetal("#222834", { rough: 0.5, metal: 0.5 });

  // Timber stump base (y = 0 .. 0.46)
  B.cyl(0.36, 0.46, stump, 0, 0.23, 0, [0, 0, 0], 14, 0.33);
  B.cyl(0.365, 0.05, band, 0, 0.36, 0, [0, 0, 0], 14, 0.365);

  // Anvil foot + waist + wide working face (top at y = 0.90!)
  B.box(0.58, 0.12, 0.38, iron, 0, 0.52, 0, 0.02);
  B.box(0.36, 0.14, 0.26, iron, 0, 0.65, 0, 0.02);
  B.box(0.76, 0.16, 0.38, iron, 0, 0.80, 0, 0.025);
  B.box(0.74, 0.04, 0.36, faceSteel, 0, 0.88, 0, 0.01);

  // Tapered horn pointing +X
  B.cyl(0.03, 0.34, iron, 0.52, 0.80, 0, [0, 0, -Math.PI / 2], 12, 0.12);
  // Square heel on -X
  B.box(0.20, 0.12, 0.28, iron, -0.44, 0.81, 0, 0.015);

  const g = B.done(true);
  inkOutline(g, { width: 1.9 });
  return g;
}

/** Oversized cartoon iron sledgehammer (pivot at grip center so hands lock onto it) */
export function makeSledgehammer(): THREE.Group {
  const B = new Builder();
  const hickory = paintedWood({ base: "#a96e3c", width: 0.16, grain: 0.5, seed: 77 });
  const iron = paintedMetal("#3a4456", { rough: 0.36, metal: 0.68 });
  const brass = paintedMetal("#e8b03c", { rough: 0.32, metal: 0.72 });

  // Handle along +Y (y = -0.35 .. +0.72)
  B.cyl(0.032, 1.08, hickory, 0, 0.18, 0, [0, 0, 0], 10, 0.036);
  B.cyl(0.042, 0.06, brass, 0, -0.32, 0, [0, 0, 0], 10, 0.042);
  // Heavy iron head at top (y = 0.72)
  B.box(0.46, 0.24, 0.24, iron, 0, 0.72, 0, 0.03);
  B.box(0.49, 0.18, 0.18, brass, 0, 0.72, 0, 0.015);

  const g = B.done(true);
  inkOutline(g, { width: 1.8 });
  return g;
}

/** Glassblower's iron blowpipe rod with glowing molten tip */
export function makeBlowpipe(): { group: THREE.Group; glowTip: THREE.Mesh } {
  const group = new THREE.Group();
  const iron = paintedMetal("#4a5568", { rough: 0.4, metal: 0.65 });
  const grip = paintedWood({ base: "#9c5a2e", width: 0.16, grain: 0.4, seed: 9 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 10), iron);
  rod.position.y = 0.25;
  rod.castShadow = true;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 10), grip);
  handle.position.y = -0.22;
  const glowTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshStandardMaterial({
      color: "#ffa834",
      emissive: "#ff5c0a",
      emissiveIntensity: 2.0,
      roughness: 0.2,
      toneMapped: false,
    })
  );
  glowTip.position.y = 0.90;
  group.add(rod, handle, glowTip);
  return { group, glowTip };
}

/** Flying blacksmith tricorn/forge hat launched skyward during the big exaggeration (S19) */
export function makeFlyingHat(): THREE.Group {
  const B = new Builder();
  const navy = flatPaint("#263258", 0.65);
  const gold = paintedMetal("#e8a638", { rough: 0.3, metal: 0.65 });
  B.cyl(0.26, 0.26, navy, 0, 0.14, 0, [0, 0, 0], 16, 0.21);
  B.cyl(0.42, 0.04, navy, 0, 0.02, 0, [0, 0, 0], 18, 0.40);
  B.cyl(0.255, 0.055, gold, 0, 0.07, 0, [0, 0, 0], 16, 0.25);
  B.box(0.09, 0.08, 0.03, gold, 0, 0.08, 0.25, 0.008);
  const g = B.done(true);
  inkOutline(g, { width: 1.8 });
  return g;
}

/** Giant 3x X-Ray Cutaway Teardrop rig for Place D (Mechanism S14–S16) */
export interface CutawayRig {
  group: THREE.Group;
  outerShell: THREE.Mesh;
  innerCore: THREE.Mesh;
  arrows: THREE.Group[];
  ghostHammer: THREE.Group;
  crackLine: THREE.Mesh;
}

export function makeCutawayTeardrop(): CutawayRig {
  const group = new THREE.Group();

  // Giant cutaway outer shell (open front half so core is crystal clear!)
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const r = Math.sin(Math.pow(t, 0.58) * Math.PI) * 0.92 * (1 - 0.52 * t) + 0.06;
    pts.push(new THREE.Vector2(r, (t - 0.32) * 2.55));
  }
  const outerGeo = new THREE.LatheGeometry(pts, 28, Math.PI * 0.18, Math.PI * 1.64);
  outerGeo.rotateZ(-Math.PI / 2);
  const outerMat = new THREE.MeshStandardMaterial({
    color: "#3ad8f5",
    emissive: "#117ca8",
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
  });
  const outerShell = new THREE.Mesh(outerGeo, outerMat);
  group.add(outerShell);

  // Glowing molten-to-amber shrinking inner core
  const corePts = pts.map((p) => new THREE.Vector2(p.x * 0.58, p.y * 0.72));
  const coreGeo = new THREE.LatheGeometry(corePts, 22);
  coreGeo.rotateZ(-Math.PI / 2);
  const coreMat = new THREE.MeshStandardMaterial({
    color: "#ff9d2e",
    emissive: "#ff4e08",
    emissiveIntensity: 1.65,
    roughness: 0.25,
    toneMapped: false,
  });
  const innerCore = new THREE.Mesh(coreGeo, coreMat);
  innerCore.position.x = 0.08;
  group.add(innerCore);

  // 10 glowing radial inward tension arrows ("stretched rubber band" pulling shell inward)
  const arrows: THREE.Group[] = [];
  const arrowMat = new THREE.MeshBasicMaterial({ color: "#ffe156", toneMapped: false });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const ag = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), arrowMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 8), arrowMat);
    tip.position.y = -0.22;
    tip.rotation.z = Math.PI;
    ag.add(shaft, tip);
    const rad = 0.88;
    ag.position.set(0.18 + Math.cos(a) * rad * 0.82, Math.sin(a) * rad * 0.72, 0.25);
    ag.rotation.z = a - Math.PI / 2;
    group.add(ag);
    arrows.push(ag);
  }

  // Stylized hammer head tapping & bouncing off the compressed outer shell in S16
  const ghostHammer = makeSledgehammer();
  ghostHammer.scale.setScalar(0.95);
  ghostHammer.position.set(1.55, 0.75, 0.25);
  group.add(ghostHammer);

  // Tiny micro-crack flash line that snaps shut on S16
  const crackLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.32, 0.04),
    new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })
  );
  crackLine.position.set(0.92, 0.32, 0.35);
  crackLine.rotation.z = 0.45;
  group.add(crackLine);

  return { group, outerShell, innerCore, arrows, ghostHammer, crackLine };
}
