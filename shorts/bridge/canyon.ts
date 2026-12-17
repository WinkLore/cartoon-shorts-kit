// Ol' Ba-Dump · THE CANYON: striped red-orange walls (sheer under the bridges, leaning in towards the river), the two plateaus with their
// roads, a turquoise river 48 m down that flows, flat-topped mesas on the horizon, a painted sky with drifting clouds, the sun, birds.
//   const C = mountCanyon(scene, gl);  await C.load();  every frame: C.update(F, cam)
import * as THREE from "three";
import { staticFile } from "remotion";
import { mountLight, palette, setSky } from "../../kit/light";
import { toon, illustrated, PAL, fbm, hash, vnoise, signTex, signMat, FONT } from "./mats";
import { Builder } from "../../kit/builder";
import { inkOutline } from "../../kit/ink";
import { GORGE, wallX, RIVAL, TEAL, sheer, riverCX } from "./layout";

// ---------- the stripes: colour of the rock at height y (bands of 2-6 m with a little waviness) ----------
const BANDS = [PAL.rockA, PAL.rockB, PAL.rockC, PAL.rockD, PAL.rockE, PAL.rockB, PAL.rockA, "#e88a52", PAL.rockC, PAL.rockD];
const bandColor = (y: number, z: number, out: THREE.Color) => {
  const w = y + 1.2 * Math.sin(z * 0.045) + 0.7 * fbm(z * 0.05, y * 0.1), i = Math.floor(((-w) / 4.3) + 100) % BANDS.length;
  out.set(BANDS[i]); const v = 0.94 + 0.12 * hash(Math.floor(z / 3), Math.floor(y)); out.multiplyScalar(v); return out;
};

/** a wall as a grid over (z, y): x = side * (wallX(y) + ledges + noise); sheer and clean where the bridges meet it */
function wallGeo(side: 1 | -1) {
  const z0 = -320, z1 = 320, nz = 200, ny = 60, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) {
    const z = z0 + ((z1 - z0) * i) / nz, y = -GORGE.depth - 2 + ((GORGE.depth + 2) * j) / ny;
    // ledges every 7 m (stepped), noise; near the bridges the top 7 m stays a sheer face exactly at the rim
    const ledge = 0.9 * (((-y) % 7) / 7) ** 3, n = 2.2 * (fbm(z * 0.03 + side * 9, y * 0.06) - 0.5) + 1.2 * (vnoise(z * 0.12, y * 0.2) - 0.5);
    const nearBridge = Math.max(0, 1 - Math.min(Math.abs(z - 0), Math.abs(z - RIVAL.z)) / 14) * Math.max(0, 1 - (-y) / 9);
    const top = Math.max(0, 1 - (-y) / 1.2);     // the rim itself is clean
    let x = wallX(y) + (ledge + n) * (1 - nearBridge) * (1 - top) + 1.6 * (fbm(z * 0.011, 3) - 0.5) * (1 - nearBridge) * (1 - top);
    if (side > 0) { const m = sheer(z), cliff = GORGE.rim + 0.05 + (0.9 * fbm(z * 0.06, y * 0.08) + 0.4 * ledge) * (1 - top); x = x + (cliff - x) * m; }
    pos.push(side * x, y, z); bandColor(y, z, c); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i, b = a + 1, d = a + nz + 1, e = d + 1;
    if (side > 0) idx.push(a, b, d, b, e, d); else idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;   // flat facets: painted, not photo
}

/** a plateau: a big flat top (sand with darker patches), from the rim outwards; its rim follows the sheer wall */
function plateauGeo(side: 1 | -1) {
  const n = 90, m = 90, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, x = GORGE.rim + 700 * u * u, z = -800 + (1600 * j) / m;
    const roadMask = Math.min(Math.abs(z - 0), Math.abs(z - RIVAL.z)) < 9 && x < 120 ? 0 : 1;
    const y = roadMask * (x > 60 ? 3.5 * (fbm(x * 0.01, z * 0.01) - 0.4) * Math.min(1, (x - 60) / 80) : 0) - 0.02;
    pos.push(side * x, y, z);
    const p = fbm(x * 0.02, z * 0.02); c.set(PAL.sand).lerp(new THREE.Color("#e39a62"), Math.max(0, p - 0.45) * 2.2).multiplyScalar(0.95 + 0.08 * hash(i, j)); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1;
    if (side > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** a mesa: flat top, banded sides, a talus skirt */
function mesaGeo(r: number, h: number, seed: number) {
  const seg = 11, pos: number[] = [], col: number[] = [], c = new THREE.Color(), rings: [number, number][] = [[1.55, 0], [1.18, 0.22], [1.04, 0.3], [1.0, 1.0], [0.0, 1.0]];
  const R = (a: number) => r * (0.8 + 0.35 * hash(seed, Math.round(a * 10)));
  const P = (k: number, a: number): [number, number, number] => { const [s, t] = rings[k], rr = R(a) * s; return [rr * Math.cos(a), h * t, rr * Math.sin(a)]; };
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, p = [P(k, a0), P(k, a1), P(k + 1, a1), P(k + 1, a0)];
    for (const q of [p[0], p[2], p[1], p[0], p[3], p[2]]) { pos.push(...q); bandColor(q[1] - h, seed * 50 + a0 * 30, c); if (k === 3) c.set("#f0b47a"); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

// ---------- the river: turquoise, flowing streaks (custom shader, unlit-ish so it stays bright 48 m down) ----------
const riverMat = () => new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: { value: 0 } },
  vertexShader: `varying vec2 vP; varying float vE;
#include <fog_pars_vertex>
void main(){ vP = (modelMatrix * vec4(position,1.)).xz; vE = 0.0; vec4 mvPosition = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float uT; varying vec2 vP;
#include <fog_pars_fragment>
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){ vec2 p = vec2(vP.x * 0.9, vP.y * 0.12 - uT * 0.55); float s = n(p * vec2(1.0, 1.0)) * 0.6 + n(p * 2.3 + 7.0) * 0.4;
  float edge = smoothstep(${(GORGE.riverHalf - 1.6).toFixed(2)}, ${GORGE.riverHalf.toFixed(2)}, abs(vP.x - 15.2 * exp(-pow((vP.y + 6.0) / 36.0, 2.0))));
  vec3 c = mix(vec3(0.06, 0.72, 0.76), vec3(0.18, 0.86, 0.84), s); c = mix(c, vec3(0.95, 0.98, 0.95), smoothstep(0.72, 0.8, s) * 0.85 + edge * 0.7);
  // white ripple strokes: wavy dashes along the flow (two sizes, so they read from the rim and from close), drifting downstream
  for (int k = 0; k < 2; k++) { float sx = k == 0 ? 0.55 : 1.7, sy = k == 0 ? 0.11 : 0.34, fl = k == 0 ? 0.6 : 1.1;
    float lc = vP.x * sx + 0.45 * sin(vP.y * sy * 3.0 - uT * 2.2 + float(k) * 1.7) + 0.2 * n(vec2(vP.y * 0.05, float(k)));
    float fw = max(fwidth(lc), 1e-5), d = abs(fract(lc) - 0.5);
    float stroke = (1.0 - smoothstep(0.7 * fw, 1.9 * fw, d)) * (1.0 - smoothstep(0.12, 0.3, fw));
    float dash = smoothstep(0.55, 0.62, n(vec2(floor(lc) * 3.7 + float(k) * 11.0, vP.y * sy - uT * fl)));
    c = mix(c, vec3(1.0), stroke * dash * 0.9); }
  gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
#include <fog_fragment>
}` });

// ---------- the sky: painted gradient, drifting cumulus, a hot sun halo that grows with the heat ----------
const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uS: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, uHeat: { value: 0 } },
  vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }",
  fragmentShader: `uniform vec3 uS; uniform float uT, uHeat; varying vec3 vD;
    float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * ns(p); p *= 2.03; a *= 0.5; } return v; }
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
      vec3 hor = mix(vec3(0.99, 0.9, 0.74), vec3(1.0, 0.84, 0.62), uHeat), mid = vec3(0.47, 0.76, 0.98), top = vec3(0.16, 0.47, 0.9);
      vec3 c = h < 0.06 ? mix(hor, mid, smoothstep(0.0, 0.06, h)) : mix(mid, top, pow((h - 0.06) / 0.94, 0.7));
      float s = max(dot(d, normalize(uS)), 0.0);
      vec2 uv = d.xz / max(d.y + 0.1, 0.05) * 1.1 + vec2(uT * 0.004, uT * 0.0016);
      float nn = fbm(uv * 0.85 + vec2(3.1, 1.7)), m = smoothstep(0.5 + 0.06 * uHeat, 0.66, nn) * smoothstep(0.0, 0.1, d.y);
      vec3 cloud = mix(vec3(0.72, 0.8, 0.95), vec3(1.0, 0.99, 0.97), smoothstep(0.5, 0.8, fbm(uv * 1.7 + 4.0)));
      cloud += vec3(0.5, 0.36, 0.18) * pow(s, 5.0) * 0.6;
      c = mix(c, cloud, m * 0.85);
      c += vec3(1.0, 0.78, 0.45) * (0.18 + 0.3 * uHeat) * pow(s, 10.0) + vec3(1.0, 0.92, 0.7) * (0.4 + 0.5 * uHeat) * pow(s, 90.0);
      c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.99955 - 0.0002 * uHeat, 0.99975 - 0.0002 * uHeat, s));
      if (d.y < 0.0) c = hor; gl_FragColor = vec4(c, 1.0); }` });

// ---------- birds: three flocks circling over the gorge, wings flapping ----------
type Bird = { g: THREE.Group; wl: THREE.Mesh; wr: THREE.Mesh; c: [number, number, number]; r: number; w: number; ph: number };
function makeBirds(parent: THREE.Object3D) {
  const wing = new THREE.BufferGeometry(); wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.12, 0.75, 0.0, 0.05], 3)); wing.computeVertexNormals();
  const m = new THREE.MeshBasicMaterial({ color: "#2a1d2e", side: THREE.DoubleSide }), body = new THREE.SphereGeometry(0.13, 8, 6);
  const out: Bird[] = [], flocks: [[number, number, number], number, number][] = [[[0, 14, -8], 26, 0.010], [[-40, 24, -60], 34, -0.008], [[60, 30, 40], 40, 0.007]];
  flocks.forEach(([c, r, w], k) => { for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(), b = new THREE.Mesh(body, m); b.scale.set(1, 0.7, 2.2); g.add(b);
    const wl = new THREE.Mesh(wing, m), wr = new THREE.Mesh(wing, m); wr.scale.x = -1; g.add(wl, wr); g.scale.setScalar(1.6 + 0.4 * hash(k, i)); parent.add(g);
    out.push({ g, wl, wr, c: [c[0] + 3 * Math.sin(i * 2.1), c[1] + 2.2 * Math.cos(i * 1.7), c[2]], r: r + 2.5 * i, w, ph: k * 2 + i * 0.35 }); } });
  return (F: number) => out.forEach((b, i) => { const a = b.ph + F * b.w; b.g.position.set(b.c[0] + b.r * Math.cos(a), b.c[1] + 0.6 * Math.sin(F * 0.05 + i), b.c[2] + b.r * Math.sin(a));
    b.g.rotation.y = -a - Math.sign(b.w) * Math.PI / 2 + (b.w > 0 ? Math.PI : 0); const fl = 0.55 * Math.sin(F * 0.45 + i * 1.3);
    b.wl.rotation.z = fl; b.wr.rotation.z = -fl; });
}

/** the sun: high, warm, from the east and in front (+z) so faces and the bridges' fronts are lit and the shadows fall back into the gorge */
export const SUN_DIR = new THREE.Vector3(0.52, 0.66, 0.54).normalize();

export const mountCanyon = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const root = new THREE.Group(); scene.add(root);
  const P = palette("#f4e6cc", PAL.teal, "#ffb050");
  const light = mountLight(scene, gl, P, { sun: [SUN_DIR.x, SUN_DIR.y, SUN_DIR.z], strength: 3.0, fill: 1.35, warm: "#fff0d8", soft: 1.4, map: 4096, skyCol: "#b8d4ff", groundCol: "#f0b884" });
  scene.fog = new THREE.Fog(new THREE.Color("#f4dcc0"), 160, 1500);
  // illustrated surfaces (mats.ts): ink strata, crack hatching and the rim line on the walls; desert grain and speckles on the plateaus and floor
  const rock = illustrated("strata"), sand = illustrated("grain");
  for (const s of [1, -1] as const) {
    const w = new THREE.Mesh(wallGeo(s), rock); w.receiveShadow = true; w.castShadow = true; root.add(w);
    const p = new THREE.Mesh(plateauGeo(s), sand); p.receiveShadow = true; root.add(p);
  }
  // the canyon floor: sand banks and the river
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 700, 8, 60), illustrated("grain", "#e7b07a", false)); floor.rotation.x = -Math.PI / 2; floor.position.y = GORGE.riverY - 0.6; floor.receiveShadow = true; root.add(floor);
  // the river: a ribbon that follows riverCX(z) (it bends against the east cliff under the bridges)
  const rp: number[] = [], ri: number[] = []; for (let i = 0; i <= 140; i++) { const z = -350 + 5 * i, c = riverCX(z); rp.push(c - GORGE.riverHalf, 0, z, c + GORGE.riverHalf, 0, z); if (i) { const a = 2 * i - 2; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
  const rm = riverMat(), river = new THREE.Mesh(rg, rm); river.position.y = GORGE.riverY; root.add(river);
  // boulders on the banks and a few on the rims (dressing that is seen)
  const boulder = new THREE.IcosahedronGeometry(1, 0), bm = toon("#c8603e");
  for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, z = -300 + (600 * i) / 70 + 6 * hash(i, 2), onRim = i % 5 === 0;
    const b = new THREE.Mesh(boulder, bm); const s = onRim ? 0.6 + 1.4 * hash(i) : 0.8 + 2.2 * hash(i, 9);
    b.scale.set(s, s * 0.7, s * 1.1); b.rotation.set(hash(i, 3) * 3, hash(i, 4) * 3, 0);
    if (onRim) { if (Math.min(Math.abs(z), Math.abs(z - RIVAL.z)) < 16) continue; b.position.set(side * (GORGE.rim + 6 + 30 * hash(i, 5)), 0, z); }
    else { const c = riverCX(z), bx = c + side * (GORGE.riverHalf + 1.2 + 1.5 * hash(i, 6)); if (bx > wallX(GORGE.riverY) + (GORGE.rim - wallX(GORGE.riverY)) * sheer(z) - 1) continue; b.position.set(bx, GORGE.riverY, z); }
    b.castShadow = b.receiveShadow = true; root.add(b); }
  // mesas on the horizon (both ways along the gorge and beyond the plateaus)
  const mesaMat = illustrated("mesa");
  const MESAS: [number, number, number, number][] = [[-150, -420, 70, 120], [130, -480, 90, 140], [-330, -300, 110, 150], [330, -260, 80, 130], [10, -760, 150, 190], [-430, 110, 90, 140],
    [400, 220, 110, 150], [-200, 520, 80, 130], [240, 560, 120, 160], [-620, -560, 160, 200], [620, -520, 150, 180], [-60, 900, 170, 200], [560, 640, 110, 160], [-560, 520, 120, 170]];
  MESAS.forEach(([x, z, r, h], i) => { const m = new THREE.Mesh(mesaGeo(r, h, i + 1), mesaMat); m.position.set(x, -40, z); root.add(m); inkOutline(m, { width: 0.6, min: 2.2, max: 4.5 }); });
  // sky dome and the HDRI only as environment light
  const sm = skyMat(), sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), sm); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  sm.uniforms.uS.value.copy(SUN_DIR);
  const birds = makeBirds(root);
  // the abutments: concrete blocks where both bridges meet both rims (the rock under them), with a darker cap line
  const conc = toon(PAL.concrete), concD = toon("#b9aa92");
  for (const s of [1, -1]) for (const zc of [0, RIVAL.z]) {
    const half = zc === 0 ? TEAL.z1 + 0.6 : RIVAL.half + 0.6, a = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.4, 2 * half), conc);
    a.position.set(s * (GORGE.rim + 2.25), -1.75, zc); a.castShadow = a.receiveShadow = true; a.userData.abutment = true; root.add(a); inkOutline(a, { width: 0.05, min: 2.2, max: 6 });
    if (!(s > 0 && zc === 0)) { const cap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 2 * half + 0.1), concD); cap.position.set(s * (GORGE.rim + 0.15), -0.3, zc); root.add(cap); }
  }
  // THE CLIFF LEDGE (east rim, teal side): a solid concrete approach slab with a clean vertical curb face exactly at the rim (x = XE).
  // Its top (y +0.02) sits 2 cm above the teal deck's asphalt (y 0) and nothing overlaps it, so the seam at the gap never z-fights;
  // a yellow safety stripe runs along the curb face, and the face drops straight onto the abutment below (one wall, no coplanar overlap).
  const LEDGE = { x0: GORGE.rim, x1: GORGE.rim + 0.9, top: 0.02, bot: -0.05, half: TEAL.z1 + 0.6 };
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(LEDGE.x1 - LEDGE.x0, LEDGE.top - LEDGE.bot, 2 * LEDGE.half), toon("#e2d6c2"));
  ledge.position.set((LEDGE.x0 + LEDGE.x1) / 2, (LEDGE.top + LEDGE.bot) / 2, 0); ledge.castShadow = ledge.receiveShadow = true; ledge.userData.abutment = true; root.add(ledge); inkOutline(ledge, { width: 0.03, min: 2.2, max: 6 });
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2 * LEDGE.half, 0.04), toon("#ffd23a", { e: 0.2 })); stripe.rotation.y = -Math.PI / 2; stripe.position.set(LEDGE.x0 - 0.002, LEDGE.top - 0.025, 0); root.add(stripe);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2 * LEDGE.half, 1.2), new THREE.MeshBasicMaterial({ color: "#3b2a33" })); shade.rotation.y = -Math.PI / 2; shade.position.set(LEDGE.x0 - 0.002, -0.045 - 0.6, 0); root.add(shade);   // the curb face below the stripe, in its own shadow: the gap reads as a dark drop
  const nosing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 2 * LEDGE.half), toon("#8e8a86")); nosing.position.set(LEDGE.x0 + 0.03, LEDGE.top + 0.004, 0); root.add(nosing);
  const roads = new THREE.Group(); root.add(roads); buildRoads(roads); dress(root);
  return { root, light, scene, sky: sm,
    load: async () => { await setSky(scene, gl, staticFile("sky/kloppenheim_06_puresky_2k.hdr"), light.sunDir, { env: 0.35, bg: 1, blur: 0, envCap: 3 }); scene.background = null; },
    update: (F: number, cam: THREE.PerspectiveCamera, heat: number) => {
      rm.uniforms.uT.value = F / 30; sm.uniforms.uT.value = F; sm.uniforms.uHeat.value = heat; birds(F);
      light.sun.intensity = 3.0 + 0.5 * heat; light.sun.color.set("#fff0d8").lerp(new THREE.Color("#ffe0b0"), heat);
      const far = cam.position.y > 30 ? 160 : 60; light.fit(cam, far, cam.position.y > 30 ? 30 : 14);
      sky.position.copy(cam.position);
    } };
};

/** the two roads on each plateau: asphalt with a yellow centre line and white edges, running out to the horizon */
function buildRoads(g: THREE.Group) {
  // the roads START where the bridge or the ledge ENDS (no overlap with any deck), their top at y +0.02 (4 cm above the plateau, 2 cm above
  // the decks) and pulled forward in depth, so asphalt, plateau and decks never fight for the same pixels
  const off = (m: THREE.Material) => { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; return m; };
  const asph = off(toon("#525466")), yel = off(toon("#ffd23a", { e: 0.25 })), wht = off(toon("#f4f1ea", { e: 0.2 }));
  for (const s of [1, -1]) for (const zc of [0, RIVAL.z]) {
    const start = GORGE.rim + (s > 0 && zc === 0 ? 0.9 : 0.6), len = 600, x0 = s * (start + len / 2);
    const r = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 8.6), asph); r.position.set(x0, -0.02, zc); r.receiveShadow = true; g.add(r);
    for (const dz of [-4.0, 4.0]) { const e = new THREE.Mesh(new THREE.BoxGeometry(len, 0.016, 0.16), wht); e.position.set(x0, 0.028, zc + dz); g.add(e); }
    for (let i = 0; i < 120; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.16), yel); d.position.set(s * (GORGE.rim + 3 + i * 5), 0.028, zc); g.add(d); }
  }
}

/** desert dressing on both plateaus (away from the roads): sagebrush, cacti, rocks; and the work sites: cones, barriers, a site trailer per crew */
function dress(root: THREE.Group) {
  const B = new Builder(), sage = toon("#8fae6a"), sageD = toon("#6f9150"), cact = toon("#4f9a5a"), rk = toon("#c66a44"), rk2 = toon("#e09a6a");
  const free = (x: number, z: number) => Math.abs(x) > GORGE.rim + 3 && Math.abs(z) > 6.5 && Math.abs(z - RIVAL.z) > 6.5;
  for (let i = 0; i < 900; i++) { const s = i % 2 ? 1 : -1, x = s * (GORGE.rim + 3 + 220 * hash(i, 1) ** 1.6), z = -260 + 520 * hash(i, 2); if (!free(x, z)) continue;
    const k = hash(i, 3);
    if (k < 0.62) { const r = 0.25 + 0.45 * hash(i, 4); B.put(new THREE.IcosahedronGeometry(r, 0), k < 0.3 ? sage : sageD, [x, r * 0.55, z], [hash(i, 5) * 3, hash(i, 6) * 3, 0], [1.3, 0.8, 1.2]); }
    else if (k < 0.72) { const h = 2 + 2.5 * hash(i, 7); B.cyl(0.22, h, cact, x, h / 2, z, [0, 0, 0], 9); B.ball(0.22, cact, x, h, z);
      for (const a of [1, -1]) if (hash(i, a + 9) > 0.3) { const ay = h * (0.45 + 0.2 * hash(i, a + 11)); B.cyl(0.15, 0.6, cact, x + a * 0.42, ay, z, [0, 0, Math.PI / 2], 8); B.cyl(0.15, 0.9, cact, x + a * 0.7, ay + 0.42, z, [0, 0, 0], 8); B.ball(0.15, cact, x + a * 0.7, ay + 0.87, z); } }
    else { const r = 0.3 + 1.1 * hash(i, 8); B.put(new THREE.DodecahedronGeometry(r, 0), k < 0.86 ? rk : rk2, [x, r * 0.3, z], [hash(i, 9) * 3, hash(i, 10) * 3, 0], [1.4, 0.7, 1.1]); }
  }
  // work sites: cones along the road edges near the bridge ends, two barriers, a trailer per crew with its sign
  const cone = toon("#ff7a1a", { e: 0.1 }), wh = toon("#f4f1ea"), bar = toon("#f4f1ea"), barR = toon("#e8302a");
  for (const zc of [0, RIVAL.z]) for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = s * (GORGE.rim + 3 + i * 2.6), z = zc + (i % 2 ? 4.7 : -4.7);
    B.cyl(0.04, 0.55, cone, x, 0.3, z, [0, 0, 0], 10, 0.17); B.cyl(0.172, 0.06, wh, x, 0.36, z, [0, 0, 0], 10, 0.15); B.box(0.42, 0.05, 0.42, cone, x, 0.025, z, 0.01); }
  for (const [x, z] of [[31, 6.4], [-31, -6.4], [33, RIVAL.z - 6.2]] as [number, number][]) { B.box(2.0, 0.8, 0.5, bar, x, 0.4, z, 0.08); for (let j = 0; j < 3; j++) B.box(0.3, 0.25, 0.52, barR, x - 0.6 + j * 0.6, 0.55, z, 0.02); }
  const trailer = (x: number, z: number, col: string) => { B.box(7, 2.6, 2.6, toon(col), x, 1.7, z, 0.12); B.box(7.2, 0.15, 2.8, toon("#3b3d48"), x, 3.05, z, 0.04);
    for (let j = 0; j < 3; j++) B.box(1.0, 0.8, 0.05, toon("#9fd0ff", { e: 0.3 }), x - 2.2 + j * 2.2, 2.0, z + 1.31, 0.02); B.box(0.9, 1.9, 0.05, toon("#3b3d48"), x + 2.9, 1.35, z + 1.31, 0.02);
    for (const dx of [-2.5, 2.5]) B.cyl(0.4, 0.3, toon("#25232c"), x + dx, 0.4, z + 1.2, [Math.PI / 2, 0, 0], 12); };
  trailer(38, 11.5, "#17a6b8"); trailer(40, RIVAL.z - 10, "#e8482a");
  const g = B.done(); root.add(g); inkOutline(g, { width: 0.035, min: 2.0, max: 5 });
  // trailer signs (emissive, readable)
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), signMat(signTex(840, 160, (q, w, h) => { q.fillStyle = "#ffffff"; q.fillRect(0, 0, w, h); q.fillStyle = "#0d6f86"; q.font = `bold 96px ${FONT}`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText("ROOKIE CREW", w / 2, h / 2 + 4); })));
  s1.position.set(38, 3.5, 11.5 + 1.32); root.add(s1);
  const s2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), signMat(signTex(920, 160, (q, w, h) => { q.fillStyle = "#1d2a5c"; q.fillRect(0, 0, w, h); q.fillStyle = "#ffd23a"; q.font = `bold 84px ${FONT}`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText("FLAWLESS BRIDGE CO.", w / 2, h / 2 + 4); })));
  s2.position.set(40, 3.5, RIVAL.z - 10 + 1.32); root.add(s2);
}
