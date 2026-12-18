// The Pudding Guy · THE WORLD: every stage, the sun and the sky, mounted once; update(F, cam) shows the stage of the current shot and
// places everything for frame F (a pure function of the frame: same F in → same world out). Held props follow the hands the acting gives.
import * as THREE from "three";
import { staticFile } from "remotion";
import { texBase, texturesReady } from "../../kit/materials";
import { INK } from "../../kit/ink";
import { mountLight, palette, paintedSky } from "../../kit/light";
import { buildDrive, buildKitchen, buildStore, buildFronts, buildLiving, buildCharity, buildAirport, buildGlobe, buildCinema, ROUTES } from "./sets";
import { puddingCup, heroBox, lightbulb, twinkle, barcodeLabel, jet, taxPaper, boxInstances, cupInstances, ink } from "./props";
import { PAL, toon, hash } from "./mats";
import { STAGE_X, INDOOR, type StageId, stageAt, shotAt, shotT, SUN, MAILBOX, S06_CUP, COIN, BELT, CUP, BOX, ramp, clamp, lerp, sweepX, SHELF, GLOBE , SHOT_F0 } from "./layout";
import { jointsOf, POSES, toM, sweepHand, s07Cart, S09_SLOT, stackAt, PAPER_REST, S08_WALK } from "./acting";
import { stepWalk } from "../../kit/character/motion";

export const SUN_DIR = new THREE.Vector3(...SUN).normalize();
/** ACES filmic tone mapping (RULES.md §4), with the colour it bleaches out of sunlit toon paint given back: three's ACES curve leaves the
 *  shot about 25 % greyer than the approved Neutral look, so the chunk ends with a luma-preserving saturation gain (linear light, before the
 *  clamp). Patched once, before any material compiles; the kit's paint shaders and toneMapped:false layers (faces, ink) are untouched. */
export const ACES = { exposure: 0.9, sat: 1.35 };
{ const C = THREE.ShaderChunk as unknown as Record<string, string>, k = "tonemapping_pars_fragment", end = "\tcolor = ACESOutputMat * color;\n\treturn saturate( color );";
  if (!C[k].includes("ACES_SAT") && C[k].includes(end))
    C[k] = C[k].replace(end, `\tcolor = ACESOutputMat * color;\n\tcolor = mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, ${ACES.sat.toFixed(3)} ); // ACES_SAT\n\treturn saturate( color );`); }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const M4 = (p: THREE.Vector3, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
const parab = (a: THREE.Vector3, b: THREE.Vector3, u: number, h: number) => a.clone().lerp(b, u).add(V(0, h * 4 * u * (1 - u), 0));

export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  texBase(staticFile("tex/"));
  INK.color.set(PAL.ink);
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = ACES.exposure;   // RULES.md §4 crispness: ACES filmic, with its saturation restored (below)
  const P = palette("#fffaf0", "#56657a", "#ff3a3a"); P.skyTop.set("#2f8cff"); P.horizon.set("#cfeeff");
  const light = mountLight(scene, gl, P, { sun: SUN, strength: 3.0, fill: 1.45, warm: "#fff2dc", soft: 1.4, map: 2048, skyCol: "#bfe0ff", groundCol: "#ffe2b8" });
  gl.localClippingEnabled = true;   // RULES.md §5 rule 31: hair caps are clipped to the head circle (per-material planes)
  gl.shadowMap.type = THREE.PCFSoftShadowMap;   // RULES.md §4: 2048² PCF-soft sun shadow (set before the first compile)
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.6 });
  scene.fog = new THREE.Fog(new THREE.Color("#cfeeff"), 80, 700);
  const S = { drive: buildDrive(), kitchen: buildKitchen(), store: buildStore(), fronts: buildFronts(), living: buildLiving(), charity: buildCharity(), airport: buildAirport(), globe: buildGlobe(), cinema: buildCinema() };
  (Object.keys(S) as StageId[]).forEach((k) => scene.add(S[k].root));
  // ---- loose props (world space) ----
  const cup1 = puddingCup(true); scene.add(cup1);
  const hb = heroBox(); scene.add(hb.g);
  const bulb = lightbulb(); scene.add(bulb.g);
  const tw = Array.from({ length: 6 }, () => { const m = twinkle("#fff6b0", 0.06); scene.add(m); return m; });
  const codes = Array.from({ length: 10 }, () => { const m = barcodeLabel(1.6); scene.add(m); return m; });
  const takeoff = jet(0.12, "#ff3a5a"); scene.add(takeoff);
  const poof = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), toon("#ffffff")); m.castShadow = false; scene.add(m); return m; });
  const lastBox = boxInstances(1); lastBox.set(0, new THREE.Matrix4()); lastBox.done(); scene.add(lastBox.g);
  const stack = boxInstances(2); for (let i = 0; i < 2; i++) stack.set(i, M4(V(0, BOX.h * i, 0))); stack.done(); scene.add(stack.g);
  const paper = taxPaper(); scene.add(paper);
  const sore = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), toon("#ff4a4a", { e: 0.25 })); b.castShadow = false; g.add(b);
    for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), toon("#ffd0d0", { e: 0.3 })); d.position.set(0.035 * Math.cos(k * 1.7), 0.03 * Math.sin(k * 2.3), 0.035); g.add(d); } ink(g, 0.004, 3); scene.add(g); return g; });
  const puffs = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: "#e8f6ff", transparent: true, opacity: 0.8, depthWrite: false })); scene.add(m); return m; });
  const throb = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.05, 0.004), new THREE.MeshBasicMaterial({ color: "#ff3a3a", toneMapped: false })); scene.add(m); return m; });
  const basketLabels = Array.from({ length: 9 }, () => { const m = barcodeLabel(1.1); scene.add(m); return m; });
  const basket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.16, 20, 1, true), toon("#e0894a", { side: THREE.DoubleSide })); b.position.y = 0.08; basket.add(b);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), toon("#c8642e")); f.rotation.x = -Math.PI / 2; f.position.y = 0.005; basket.add(f); basket.position.set(STAGE_X.charity + 8.0, 0.78, -0.35); scene.add(basket);
    const fill = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon("#ffffff")); fill.scale.y = 0.4; fill.position.y = 0.1; basket.add(fill); }
  const tableCups = cupInstances(9); scene.add(tableCups.g);
  for (let k = 0; k < 9; k++) tableCups.set(k, M4(V(STAGE_X.charity + 7.25 + 0.75 * Math.floor(k / 3) + ((k % 3) - 1) * 0.12, 0.78, -0.25 + 0.05 * (k % 2)))); tableCups.done();
  return {
    S, light,
    load: async () => { await texturesReady(); },
    update: (F: number, cam: THREE.PerspectiveCamera) => {
      const stage = stageAt(F), shot = shotAt(F).id, { t, n } = shotT(shot, F), u = t / (n - 1);
      (Object.keys(S) as StageId[]).forEach((k) => { S[k].root.visible = k === stage; });
      sky.position.copy(cam.position);
      scene.fog = INDOOR[stage] ? null : (scene.fog ?? new THREE.Fog(new THREE.Color("#cfeeff"), 80, 700));
      if (scene.fog) { (scene.fog as THREE.Fog).near = stage === "globe" ? 400 : 80; (scene.fog as THREE.Fog).far = stage === "globe" ? 1200 : 700; }
      light.fit(cam, stage === "globe" ? 40 : stage === "fronts" || stage === "airport" ? 70 : 32, stage === "airport" ? 30 : 12);
      const X = STAGE_X[stage], L = (x: number, y: number, z: number) => V(X + x, y, z), R = V;   // L: world (loose props), R: stage-local (children of a stage root)
      const bill = (o: THREE.Object3D) => o.quaternion.copy(cam.quaternion);
      // hide all loose props; each shot shows its own
      for (const o of [cup1, hb.g, bulb.g, takeoff, lastBox.g, stack.g, paper, basket, tableCups.g, ...tw, ...codes, ...poof, ...sore, ...puffs, ...throb, ...basketLabels]) o.visible = false;
      const J = (who: string) => jointsOf(POSES[who], F);
      const twk = (i: number, p: THREE.Vector3, s: number, spin = 0) => { const m = tw[i]; m.visible = s > 0.002; m.position.copy(p); bill(m); m.rotateZ(spin); m.scale.setScalar(Math.max(0.001, s)); };

      // S01: the held cup (open, chocolate up) sits on his right hand
      if (shot === "S01") { const h = toM(J("david").handR); cup1.visible = true; cup1.scale.setScalar(1.9); cup1.position.set(h[0], h[1] + 0.035, h[2]); cup1.rotation.set(0.05 * Math.sin(F * 0.8), 0, 0.08 * Math.sin(F * 0.9));
        twk(0, V(h[0] + 0.06, h[1] + 0.12, h[2] + 0.05), 0.05 * (0.6 + 0.4 * Math.sin(F * 0.5)), F * 0.1); }
      S.drive.stacks.visible = shot === "S01";
      // S02-S03: the carton he reads (between his hands), its gold seal gleams; S03: the lightbulb pops over his head
      if (shot === "S02" || shot === "S03") { const j = J("david"), a = toM(j.handR), b = toM(j.handL); hb.g.visible = true; if (shot === "S02") hb.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.02, (a[2] + b[2]) / 2); else hb.g.position.set(b[0] + 0.12, b[1] + 0.05, b[2] + 0.02);
        hb.g.rotation.set(shot === "S02" ? -0.25 : 0.1, Math.atan2(cam.position.x - hb.g.position.x, cam.position.z - hb.g.position.z) - 0.2, 0);
        hb.g.updateMatrixWorld(); const sp = hb.seal.getWorldPosition(V(0, 0, 0)); const gleam = shot === "S02" ? ramp(t, 20, 30) * (0.6 + 0.4 * Math.sin(t * 0.35)) : 0.5 + 0.3 * Math.sin(t * 0.4);
        twk(0, sp.clone().add(V(0.03, 0.03, 0.03)), 0.05 * gleam, t * 0.08); twk(1, sp.clone().add(V(-0.05, -0.02, 0.03)), 0.03 * gleam * (0.5 + 0.5 * Math.sin(t * 0.6)), -t * 0.05);
        if (shot === "S03") { const hd = toM(j.head), pop = ramp(t, 6, 12), over = 1 + 0.25 * Math.sin(Math.PI * clamp((t - 6) / 10)) * (t < 16 ? 1 : 0);
          bulb.g.visible = pop > 0.01; bulb.g.position.set(hd[0] + 0.05, hd[1] + 0.48 + 0.02 * Math.sin(t * 0.3), hd[2]); bulb.g.scale.setScalar(Math.max(0.01, pop * over)); bulb.g.lookAt(cam.position);
          bulb.rays.rotation.z = t * 0.04; bulb.rays.scale.setScalar(1 + 0.12 * Math.sin(t * 0.5));
          for (let i = 2; i < 5; i++) twk(i, V(hd[0] + 0.05 + 0.25 * Math.cos(i * 2.1 + t * 0.05), hd[1] + 0.48 + 0.25 * Math.sin(i * 2.1 + t * 0.05), hd[2] + 0.05), 0.035 * pop * (0.5 + 0.5 * Math.sin(t * 0.4 + i)), t * 0.1); } }
      // S04: barcodes fly into the mailbox, the flap bangs, a poof, and a jet bursts out and climbs away over the house
      if (shot === "S04") { const mb = S.drive.mailbox, slot = L(MAILBOX[0], MAILBOX[1] + 0.86, MAILBOX[2] + 0.3);
        codes.forEach((c, i) => { const t0 = i * 2.4, q = clamp((t - t0) / 16); c.visible = t >= t0 && q < 1; if (!c.visible) return;
          const from = L(MAILBOX[0] + 2.2 + 0.7 * Math.cos(i * 2.3), 1.0 + 1.3 * hash(i), MAILBOX[2] + 3.0 + 0.8 * Math.sin(i * 1.7)); c.position.copy(parab(from, slot, q * q * (3 - 2 * q), 0.6)); c.rotation.set(t * 0.3 + i, t * 0.4, i); c.scale.setScalar(1 - 0.5 * q); });
        mb.flap.rotation.x = -0.7 * Math.abs(Math.sin(t * 0.7)) * (t < 28 ? 1 : 0) - 1.2 * Math.exp(-Math.max(0, t - 30) / 6) * (t >= 30 ? Math.sin((t - 30) * 0.6) ** 2 : 0);
        const boom = t - 30; poof.forEach((p, i) => { p.visible = boom >= 0 && boom < 24; if (!p.visible) return; const a = (i / 10) * Math.PI * 2, r = 0.15 + 0.9 * (1 - Math.exp(-boom / 5));
          p.position.copy(slot).add(V(r * Math.cos(a), 0.2 + 0.4 * r * Math.abs(Math.sin(a)) + 0.02 * boom, 0.3 * r * Math.sin(a))); p.scale.setScalar(Math.max(0.01, (1 + 0.6 * hash(i)) * (1 - ramp(boom, 12, 24)))); });
        if (boom >= 0) { for (let i = 0; i < 4; i++) twk(i, slot.clone().add(V(0.6 * Math.cos(i * 1.6), 0.4 + 0.5 * Math.sin(i * 2.2), 0.2)), 0.12 * (1 - ramp(boom, 8, 20)) * (boom > 1 ? 1 : 0), boom * 0.1); }
        const fly = clamp((t - 32) / 45); takeoff.visible = t >= 32; if (takeoff.visible) { const e = fly * fly;
          takeoff.position.copy(slot).add(V(-1.0 * fly - 6 * e, 0.4 + 2.5 * fly + 10 * e, -2.0 * fly - 14 * e)); takeoff.scale.setScalar(clamp(0.3 + fly * 6, 0.3, 1.8));
          takeoff.rotation.set(0, Math.PI * 0.72, 0.25 + 0.15 * fly); takeoff.rotateZ(0); } }
      // S06: the quarter spins on its edge next to the lit cup; the spotlight breathes
      if (stage === "store") { const st = S.store;
        st.coin.position.set(COIN.at[0], COIN.at[1] + COIN.r + 0.002, COIN.at[2]); st.coin.rotation.set(0, 0.6 + F * 0.16, 0.05 * Math.sin(F * 0.16));
        st.cone.visible = st.pool.visible = shot === "S06"; (st.cone.material as THREE.MeshBasicMaterial).opacity = 0.09 + 0.03 * Math.sin(F * 0.2);
        if (shot === "S06") { twk(0, L(S06_CUP[0] - 0.05, S06_CUP[1] + 0.11, S06_CUP[2] + 0.06), 0.022 * (0.6 + 0.4 * Math.sin(t * 0.5)), t * 0.07); twk(1, L(COIN.at[0] + 0.03, COIN.at[1] + 0.1, COIN.at[2] + 0.05), 0.016 * (0.5 + 0.5 * Math.sin(t * 0.7 + 1)), -t * 0.06); }
        // S07: the sweep: each cup flies off the board when the sweep front passes it, into the cart that rides just behind the front
        const cx = shot === "S07" ? s07Cart(F) : shot === "S06" ? SHELF.x0 : 15.2; const cart = st.carts[0]; cart.g.position.set(cx, 0, -0.35); cart.g.rotation.y = Math.PI; st.carts[1].g.position.set(16.4, 0, 0.5);
        const front = shot === "S07" ? sweepX(u) : shotAt(F).id < "S07" ? -1 : 99; let land = 0;
        st.sweep.forEach((p, i) => { for (let l = 0; l < 3; l++) { const k = i * 3 + l, home = R(p.x, p.y + l * (CUP.h + 0.004), p.z);
          if (front < 0 || p.x > front + 0.02) { st.sweepCups.set(k, M4(home)); continue; }
          if (shot !== "S07") { st.sweepCups.set(k, null); continue; }
          const pass = (p.x - 11.55) / (14.25 - 11.55); const tp = t - pass * (n - 1) * 0.9 - l * 1.5, q = clamp(tp / 9);
          const slot = land++ ; const dst = R(cx + 0.3 - 0.18 * (slot % 5) - 0.1 * ((slot / 5) % 2), 0.45 + 0.05 * Math.floor(slot / 18), -0.35 - 0.2 + 0.1 * (slot % 4));
          st.sweepCups.set(k, q >= 1 ? M4(dst, slot, 1, 0.3 * hash(slot), 0.4 * hash(slot, 2)) : M4(parab(home, dst, q, 0.18), tp * 0.5, 1, tp * 0.6, tp * 0.3)); } });
        st.sweepCups.done();
        // the second cart stands full by the wall
        for (let k = 0; k < st.cartCups.n; k++) st.cartCups.set(k, M4(R(16.4 - 0.36 + 0.12 * (k % 7), 0.45 + 0.07 * Math.floor(k / 28), 0.5 - 0.22 + 0.11 * (Math.floor(k / 7) % 4)), k, 1, 0.2 * hash(k), 0.3 * hash(k, 1)));
        st.cartCups.done();
        // S10: the endless river of cups down the belt, piling up at the end
        const sp = 0.012; for (let k = 0; k < st.beltCups.n; k++) { const s = (k * 0.14 + F * sp) % (BELT.x1 - BELT.x0 + 0.9), x = BELT.x0 + s;
          const onBelt = x < BELT.x1 - 0.05; st.beltCups.set(k, onBelt ? M4(R(x, BELT.y + 0.02, BELT.z + 0.13 * ((k % 3) - 1)), k * 0.7) : M4(R(BELT.x1 + 0.25 + 0.2 * hash(k), BELT.y + 0.06 + 0.12 * hash(k, 3) + 0.1 * (k % 3), BELT.z - 0.1 + 0.25 * hash(k, 5)), k, 1, 0.5 * hash(k, 7) - 0.25, 0.6 * hash(k, 8) - 0.3)); }
        st.beltCups.done(); st.beltTex.offset.x = -F * sp * (4 / (BELT.x1 - BELT.x0)); }
      // S08: carts loaded with cartons roll out of every store; S09: the van, packed, the last carton goes in
      if (stage === "fronts") { const fr = S.fronts; let bi = 0;
        fr.outCarts.forEach((c, n) => { const i = Math.floor(n / 5), j = n % 5, mid = i === 4 && j === 2; let z: number, x = fr.doors[i] + 0.6 + (j - 2) * 2.1;
          if (mid) { const w = stepWalk(S08_WALK(), F); z = w.hips[2] * 0.5 + 0.95; x = 18.6; }
          else z = Math.min(i === 4 && j > 2 ? -3.2 : 0.6, -7.4 + Math.max(0, (F - SHOT_F0[7] + 26 - ((i * 13 + j * 7) % 30)) * 0.095));
          c.g.position.set(x, 0, z); c.g.rotation.y = -Math.PI / 2;
          // six cartons in the basket and three heaped on top, a little askew
          for (let k = 0; k < 9; k++) { if (mid && k === 8) { fr.outBoxes.set(bi++, null); continue; }   // his heap stays below his chin
            const top = k >= 6, sd = k === 6 ? -1 : k === 7 ? 1 : 0, col = k % 2, lay = k === 8 ? 4 : top ? 3 : Math.floor(k / 2);
            const bx = top ? x + 0.1 * sd : x + 0.11 * (col * 2 - 1), bz = top ? z + 0.13 * sd : z + (col ? 0.12 : -0.12);
            fr.outBoxes.set(bi++, M4(R(bx, c.floorY + BOX.h * 0.62 * (lay + 0.5) + (top ? 0.02 : 0), bz), Math.PI / 2 + 0.25 * (hash(k, n) - 0.5), 0.62)); } });
        fr.outBoxes.done();
        const v = fr.van, inT = shot === "S09" ? t : 99, push = ramp(inT, 28, 44);
        v.cargo.forEach((p, k) => fr.vanBoxes.set(k, M4(R(20 + p.x, p.y, 4.2 + p.z), 0.04 * (hash(k) - 0.5))));
        // the empty slot at the top-back (the last carton): filled when he pushes it in; a squash as it fits
        const slotIdx = v.cargo.findIndex((p) => p.y > 1.4 && Math.abs(p.x - 0.66) < 0.01 && p.z > 1.9);
        if (slotIdx >= 0) fr.vanBoxes.set(slotIdx, null);
        if (shot === "S09") { const j = J("david"), a = toM(j.handR), b = toM(j.handL); lastBox.g.visible = true; const sq = 1 - 0.12 * Math.sin(Math.PI * ramp(t, 40, 50));
          lastBox.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - (BOX.d / 2 + 0.035)); if (push >= 1) lastBox.g.position.set(X + S09_SLOT[0], S09_SLOT[1], S09_SLOT[2]); lastBox.g.scale.set(1, sq, 1);
          if (t > 44) for (let i = 0; i < 3; i++) twk(i, V(X + S09_SLOT[0] + 0.3 * (i - 1), S09_SLOT[1] + 0.25, S09_SLOT[2] + 0.2), 0.06 * (1 - ramp(t, 52, 70)), t * 0.1); }
        fr.vanBoxes.done(); }
      // S11: labels flick off the cups into the pile; S12: red sore fingertips, throbbing, and his breath puffs
      S.living.ceil.visible = cam.position.y < 2.7;   // dollhouse cutaway for the bird's-eye view
      if (stage === "living") { const lv = S.living;
        for (let k = 0; k < 12; k++) { const tp = (t + k * 6.5) % 26, q = tp / 26, on = shot === "S11"; const a = R(-0.2 + 0.08 * (k % 3), 0.84, 0.78), b = R(0.55 + 0.3 * hash(k), 0.06, 1.3 + 0.15 * hash(k, 2));
          lv.flying.setMatrixAt(k, on ? M4(parab(a, b, q, 0.5), tp * 0.5 + k, 1, tp * 0.7, k) : new THREE.Matrix4().makeScale(0, 0, 0)); }
        lv.flying.instanceMatrix.needsUpdate = true;
        if (shot === "S12") { const j = J("david"); [j.handR, j.handL].forEach((h, i) => { const p = toM(h); const sx = 1 + 0.12 * Math.sin(t * 0.6 + i); sore[i].visible = true; sore[i].position.set(p[0], p[1] + 0.03, p[2] + 0.02); sore[i].scale.setScalar(sx); bill(sore[i]);
            for (let k = 0; k < 3; k++) { const m = throb[i * 3 + k], a = -0.9 + k * 0.9 + (i ? 0 : Math.PI); m.visible = Math.sin(t * 0.6 + i) > -0.2; m.position.set(p[0] + 0.1 * Math.cos(a + 1.57), p[1] + 0.05 + 0.1 * Math.sin(a + 1.57), p[2] + 0.05); bill(m); m.rotateZ(a); } });
          const hd = toM(j.head), blow = ramp(t, 32, 38); puffs.forEach((m, k) => { const q = ((t * 1.2 + k * 6) % 30) / 30; m.visible = blow > 0.5; m.position.set(hd[0] + 0.02, hd[1] - 0.12 - 0.18 * q, hd[2] + 0.2 + 0.25 * q); m.scale.setScalar(0.6 + 1.4 * q); (m.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - q); }); }
        if (shot === "S13") { const hd = toM(J("david").head), k = ramp(t, 36, 42) * (1 - ramp(t, 60, 72)); twk(0, V(hd[0] + 0.32, hd[1] + 0.25, hd[2]), 0.07 * k, t * 0.1); twk(1, V(hd[0] - 0.28, hd[1] + 0.32, hd[2]), 0.045 * k, -t * 0.1); } }
      // S14: the stack of cartons; S15: labels into the basket; S16: the paper floats down into his palm
      if (stage === "charity") { const ch = S.charity;
        stack.g.visible = shot === "S14"; if (stack.g.visible) { const p = toM(stackAt(F)); stack.g.position.set(p[0], p[1] + BOX.h / 2, p[2]); stack.g.rotation.y = 0.1 * Math.sin(t * 0.1); }
        let bi = 0; for (let k = 0; k < 6; k++) ch.boxes.set(bi++, M4(R(3.0 + 0.45 * (k % 3), 0.79 + BOX.h * (Math.floor(k / 3) + 0.5), -1.6), 0.1 * hash(k)));
        for (let k = 0; k < 12; k++) ch.boxes.set(bi++, M4(R(4.9 + 0.44 * (k % 2), BOX.h * (Math.floor(k / 2) + 0.5), -2.2 + 0.1 * hash(k)), 0.1 * hash(k, 2)));
        for (let k = bi; k < ch.boxes.n; k++) ch.boxes.set(k, null); ch.boxes.done();
        basket.visible = tableCups.g.visible = true;
        if (shot === "S15") basketLabels.forEach((m, k) => { const tp = (t + k * 7) % 34, q = clamp((tp - 20) / 10); m.visible = tp >= 20; const who = k % 3;
          const a = V(X + 7.25 + 0.75 * who + 0.05, 1.08, -0.62), b = V(X + 8.0 + 0.05 * Math.cos(k), 0.92, -0.35 + 0.05 * Math.sin(k)); m.position.copy(parab(a, b, q, 0.35)); m.rotation.set(tp * 0.6, tp * 0.4 + k, k); });
        if (shot === "S16") { paper.visible = true; const fall = clamp(t / 40), rest = V(X + PAPER_REST[0], PAPER_REST[1] + 0.02, PAPER_REST[2]);
          // it drifts down on the camera's right of his head (never across his face), sliding into his palm at the end
          const top = rest.clone().add(V(0, 1.7, 0)); const e = 1 - (1 - fall) * (1 - fall), side = 0.5 * (1 - fall * fall);
          paper.position.copy(top.clone().lerp(rest, e)).add(V(0.76 * side + 0.1 * Math.sin(t * 0.32) * (1 - fall), 0, -0.65 * side + 0.05 * Math.cos(t * 0.32) * (1 - fall)));
          paper.rotation.set(-1.15 * fall + 0.5 * Math.sin(t * 0.3) * (1 - fall), 0.3 + 0.4 * Math.sin(t * 0.2) * (1 - fall), 0.3 * Math.cos(t * 0.3) * (1 - fall));
          if (t >= 38) for (let i = 0; i < 3; i++) twk(i, rest.clone().add(V(0.12 * Math.cos(i * 2.1), 0.14 + 0.06 * i, 0.08)), 0.04 * (0.5 + 0.5 * Math.sin(t * 0.5 + i)) * ramp(t, 38, 44), t * 0.08); }
        ch.balloons.forEach((b, k) => { b.rotation.z = 0.05 * Math.sin(F * 0.05 + k); }); }
      // S17: two jets soar overhead
      if (stage === "airport") { const A = S.airport; A.fly.forEach((j, i) => { const s = (F - 1232) * (i ? 0.9 : 1.1) - (i ? 30 : 80); j.position.set((i ? -40 + s : 40 - s), 15 + 6 * i + 0.05 * s, -16 - 10 * i); j.rotation.set(0, i ? 0 : Math.PI, (i ? 1 : -1) * 0.08); j.rotateZ(0.12); }); }
      // S18: the plane draws golden routes one after another across the globe
      if (stage === "globe") { const G = S.globe; G.spin.rotation.y = 1.25 + 0.0035 * (F - 1309); const per = (n - 1) / ROUTES.length;
        G.trails.forEach((tr, i) => { const q = clamp((t - i * per) / per); const idx = tr.geo.index!.count; tr.geo.setDrawRange(0, Math.floor(idx * q / 6) * 6); tr.m.visible = q > 0; tr.dot.visible = q > 0; });
        const i = Math.min(ROUTES.length - 1, Math.floor(t / per)), q = clamp((t - i * per) / per), pts = G.trails[i].pts, a = Math.min(pts.length - 2, Math.floor(q * (pts.length - 1)));
        const p = pts[a].clone().lerp(pts[a + 1], q * (pts.length - 1) - a); G.plane.position.copy(p.clone().multiplyScalar(1.02)); const ahead = pts[a + 1].clone().sub(pts[a]).normalize(), up = p.clone().normalize();
        const m = new THREE.Matrix4().makeBasis(ahead, up, new THREE.Vector3().crossVectors(ahead, up)); G.plane.quaternion.setFromRotationMatrix(m);
        G.clouds.rotation.y = 0.002 * F; void GLOBE; }
      // S19-S20: confetti over the movie set; S20: the wink sparkle
      if (stage === "cinema") { const C = S.cinema; for (let k = 0; k < 220; k++) { const yy = 7 - ((F * 0.02 + 7 * hash(k)) % 7);
          C.conf.setMatrixAt(k, M4(R(-5 + 10 * hash(k, 1) + 0.2 * Math.sin(F * 0.07 + k), yy, -21 - 6 * hash(k, 2)), F * 0.1 + k, 1, F * 0.13 + k, k)); }
        C.conf.instanceMatrix.needsUpdate = true;
        if (shot === "S20") { const hd = toM(J("star").head), k = ramp(t, 44, 50) * (1 - ramp(t, 66, 76)); twk(0, V(hd[0] + 0.22, hd[1] + 0.08, hd[2] + 0.2), 0.08 * k, t * 0.12); twk(1, V(hd[0] + 0.32, hd[1] + 0.24, hd[2] + 0.15), 0.04 * k, -t * 0.1); } }
      void lerp; void sweepHand;
    },
  };
};
