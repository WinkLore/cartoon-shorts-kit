// The Pudding Guy · LAYOUT: every WHERE and WHEN of the short as plain numbers and pure functions (no three.js, no browser).
// The scene, the acting and the checkers read the SAME numbers.
// World in metres, y up. The short has 20 shots in 10 places; each place is a STAGE with its own origin (far apart on +x), and only the
// stage of the current shot is drawn. Inside a stage the camera mostly looks towards −z, the sun comes from behind it (+z, a bit left),
// so faces are lit and shadows fall away from the lens. Characters hang from ONE group at the world origin scaled to D_SCALE (1 D = 0.5 m).

export const FPS = 30, WIDTH = 1080, HEIGHT = 1920;
/** audio/Pudding.mp3 measured with ffprobe: 51.330583 s → ceil(51.330583 × 30) = 1540 f (51.333 s) */
export const AUDIO_SECS = 51.330583, FRAMES = Math.ceil(AUDIO_SECS * FPS);
export const D_SCALE = 0.5;
export type V3n = [number, number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const ramp = (f: number, a: number, b: number) => smooth((f - a) / (b - a));
/** house rule 23: smootherstep */
export const glide = (u: number) => { const t = clamp(u); return t * t * t * (t * (6 * t - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3n, b: V3n, t: number): V3n => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const add3 = (a: V3n, b: V3n): V3n => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ======================= STAGES =======================
export type StageId = "drive" | "kitchen" | "store" | "fronts" | "living" | "charity" | "airport" | "globe" | "cinema";
export const STAGE_X: Record<StageId, number> = { drive: 0, kitchen: 400, store: 800, fronts: 1200, living: 1600, charity: 2000, airport: 2400, globe: 2800, cinema: 3200 };
/** stage-local point → world */
export const W = (s: StageId, p: V3n): V3n => [p[0] + STAGE_X[s], p[1], p[2]];
export const INDOOR: Record<StageId, boolean> = { drive: false, kitchen: true, store: true, fronts: false, living: true, charity: false, airport: false, globe: false, cinema: true };

// ---- props that are measured (stage-local metres) ----
/** the cartoon pudding cup (1.4× a real snack cup so it reads on a phone): top radius, bottom radius, height */
export const CUP = { rTop: 0.05, rBot: 0.038, h: 0.075 };
/** a carton of cups: w (x), h (y), d (z) */
export const BOX = { w: 0.42, h: 0.26, d: 0.3 };
/** store shelves: board tops (y), depth, the pudding wall along x at z = SHELF.zBack..zFront */
export const SHELF = { tops: [0.14, 0.56, 1.0, 1.44, 1.88], depth: 0.6, zBack: -1.5, zFront: -0.9, x0: 6.5, x1: 17.5, top: 2.3 };
/** the quarter on the pudding shelf (S06) and the lit cup next to it */
export const S06_CUP: V3n = [11.0, SHELF.tops[2] + 0.004, -1.0], COIN = { at: [11.2, SHELF.tops[2] + 0.004, -0.99] as V3n, r: 0.055 };
/** checkout (store stage): belt along x at z = BELT.z, top at BELT.y, cups flow towards +x */
export const BELT = { x0: 20.6, x1: 23.6, z: 0.15, y: 0.86, w: 0.5 };
/** the curbside mailbox (drive stage) and the jet that takes off out of it (S04) */
export const MAILBOX: V3n = [4.5, 0, 7.6];
/** airport stairs (S17): step i (0..n-1) top at y = rise·(i+1), front edge at z = z0 − run·i, centred on x */
export const STAIRS = { x: -4.0, z0: -1.2, rise: 0.27, run: 0.28, n: 11, w: 1.2 };
export const stepTop = (i: number) => STAIRS.rise * (Math.max(0, Math.min(STAIRS.n - 1, i)) + 1);
export const stepZ = (i: number) => STAIRS.z0 - STAIRS.run * (i + 0.5);
/** the globe (S18) */
export const GLOBE = { r: 6 };
/** the sun (world direction, towards the sun): behind the cameras (+z), high, a little left */
export const SUN: V3n = [-0.36, 0.78, 0.52];
/** S07: the sweep front along the pudding board (x, stage-local), the cart just behind it */
export const SWEEP = { x0: 11.55, x1: 14.25 };
export const sweepX = (u: number) => lerp(SWEEP.x0, SWEEP.x1, 0.15 * u + 0.85 * smooth(u));
/** cinema (S19-20): the screen is a real opening in the front wall; the movie set is built behind it */
export const SCREEN = { z: -14, w: 12, h: 6.75, y: 4.4 };

// ======================= SHOTS =======================
export type Shot = { pos: V3n; target: V3n; fov: number; roll: number };
type Key = { pos: V3n; target: V3n; fov: number; roll?: number };
/** one continuous glide from a to b over the whole shot: 45 % linear + 55 % smootherstep, so it never stops (no still frames) */
// arrive < 1: the glide covers 96 % of the path by that fraction of the shot, then creeps the last 4 % (a wipe that lands on a subject)
const move = (s: StageId, a: Key, b: Key, arrive = 1) => (F: number, f0: number, f1: number): Shot => {
  const u = clamp((F - f0) / (f1 - f0)), v = clamp(u / arrive), e0 = 0.45 * v + 0.55 * glide(v), e = arrive < 1 ? (u < arrive ? 0.96 * e0 : 0.96 + 0.04 * (u - arrive) / (1 - arrive)) : e0;
  return { pos: W(s, lerp3(a.pos, b.pos, e)), target: W(s, lerp3(a.target, b.target, e)), fov: lerp(a.fov, b.fov, e), roll: lerp(a.roll ?? 0, b.roll ?? 0, e) };
};
export type ShotType = "CU" | "MS" | "FS" | "WS" | "EWS" | "INSERT";
export type ShotDef = { id: string; stage: StageId; type: ShotType; beat: string; cam: (F: number, f0: number, f1: number) => Shot };
const S = (id: string, stage: StageId, type: ShotType, beat: string, a: Key, b: Key, arrive = 1): ShotDef => ({ id, stage, type, beat, cam: move(stage, a, b, arrive) });

export const SHOTS: ShotDef[] = [
  S("S01", "drive", "CU", "Shock hook: David wide-eyed to camera among towering pudding stacks, holding one cup up",
    { pos: [0.34, 1.3, 2.55], target: [0.02, 1.24, 0], fov: 50, roll: -1.5 }, { pos: [0.14, 1.32, 1.95], target: [0.0, 1.27, 0], fov: 50, roll: 1.0 }),
  S("S02", "kitchen", "MS", "The engineer: sunny kitchen, David reads the back of a pudding box with a gleaming gold seal",
    { pos: [-0.95, 1.36, 2.65], target: [0.02, 1.12, 0], fov: 50 }, { pos: [-0.55, 1.36, 2.2], target: [0.06, 1.14, 0], fov: 50 }),
  S("S03", "kitchen", "CU", "The loophole: lightbulb grin as he spots the barcode offer",
    { pos: [0.42, 1.36, 1.62], target: [0.0, 1.36, 0], fov: 46, roll: 1.5 }, { pos: [0.26, 1.38, 1.28], target: [0.0, 1.4, 0], fov: 46, roll: -1.0 }),
  S("S04", "drive", "WS", "Barcode-to-plane: paper barcodes fly into the blue mailbox, a jet bursts out and takes off",
    { pos: [8.2, 1.15, 13.4], target: [4.4, 1.35, 7.5], fov: 56 }, { pos: [7.7, 1.25, 12.6], target: [3.4, 3.6, 4.5], fov: 58 }),
  S("S05", "store", "FS", "Expensive aisle: giant soup cans and pasta boxes tower over David, he shakes his head",
    { pos: [0.45, 0.78, 3.6], target: [0.0, 1.55, 0], fov: 62 }, { pos: [0.12, 0.84, 3.0], target: [0.0, 1.6, 0], fov: 62 }),
  S("S06", "store", "INSERT", "The quarter find: spotlight on one pudding cup next to a spinning quarter",
    { pos: [11.34, 1.2, -0.2], target: [11.08, 1.06, -1.0], fov: 40 }, { pos: [11.24, 1.16, -0.36], target: [11.08, 1.07, -1.0], fov: 40 }),
  S("S07", "store", "MS", "Clearing shelves: David sweeps rows of cups off the shelf into carts",
    { pos: [10.9, 1.32, 3.3], target: [11.7, 1.02, -0.3], fov: 56, roll: -2 }, { pos: [13.3, 1.32, 3.0], target: [13.0, 1.02, -0.3], fov: 56, roll: 2 }),
  S("S08", "fronts", "WS", "Ten stores: fast wipe along sunny storefronts as full carts roll out",
    { pos: [5.0, 1.7, 2.6], target: [6.5, 1.3, -6], fov: 56 }, { pos: [18.3, 1.5, -0.3], target: [18.6, 1.1, -5.0], fov: 56 }, 0.55),
  S("S09", "fronts", "FS", "Stuffing the minivan: packed to the roof, the last box barely fits",
    { pos: [24.2, 1.55, 12.4], target: [20.8, 1.2, 6.9], fov: 50 }, { pos: [23.5, 1.5, 11.5], target: [20.8, 1.25, 6.9], fov: 50 }),
  S("S10", "store", "MS", "Shocked cashier: jaw dropped as an endless river of cups rolls down the belt",
    { pos: [21.8, 1.62, 2.6], target: [23.7, 1.12, -0.3], fov: 52 }, { pos: [22.3, 1.6, 2.15], target: [23.75, 1.15, -0.3], fov: 52 }),
  S("S11", "living", "FS", "Peeling marathon: living room buried in boxes, David peels labels at the table",
    { pos: [-1.9, 1.62, 4.3], target: [0.0, 0.98, 0], fov: 55 }, { pos: [-1.25, 1.52, 3.6], target: [0.0, 1.0, 0], fov: 55 }),
  S("S12", "living", "CU", "Blistered fingers: David winces and blows on red, sore fingertips",
    { pos: [0.34, 1.26, 1.5], target: [0.0, 1.12, 0], fov: 46, roll: -1.5 }, { pos: [0.2, 1.27, 1.2], target: [0.0, 1.16, 0], fov: 46, roll: 1.5 }),
  S("S13", "living", "FS", "Charity idea: David at the sunny window sees the charity truck and smiles",
    { pos: [-0.7, 1.45, 2.2], target: [1.7, 1.3, -2.6], fov: 52 }, { pos: [-0.3, 1.42, 1.5], target: [1.8, 1.32, -2.6], fov: 52 }),
  S("S14", "charity", "FS", "Donating: David hands stacks of boxes to cheerful volunteers",
    { pos: [0.4, 1.36, 3.7], target: [0.02, 0.95, 0.2], fov: 54 }, { pos: [0.12, 1.33, 3.05], target: [0.02, 0.97, 0.2], fov: 54 }),
  S("S15", "charity", "FS", "Volunteers peel barcodes happily at a sunny picnic table",
    { pos: [7.7, 1.6, 3.7], target: [8.0, 0.95, -0.4], fov: 55 }, { pos: [8.3, 1.52, 3.05], target: [8.0, 0.97, -0.4], fov: 55 }),
  S("S16", "charity", "INSERT", "Tax break: a green paper with a gold check lands in David's hand, volunteers wave",
    { pos: [11.45, 1.36, 2.65], target: [10.4, 1.18, 1.5], fov: 46 }, { pos: [11.25, 1.3, 2.35], target: [10.4, 1.16, 1.5], fov: 46 }),
  S("S17", "airport", "WS", "Million miles: David climbs the airplane stairs as jets soar overhead",
    { pos: [3.0, 1.5, 6.8], target: [-3.6, 2.4, -2.6], fov: 56 }, { pos: [2.0, 2.1, 5.8], target: [-3.9, 3.0, -3.0], fov: 56 }),
  S("S18", "globe", "WS", "Fly free for life: the jet draws glowing golden routes across a bright 3D globe",
    { pos: [3.5, 4.0, 16.5], target: [0, 0.4, 0], fov: 52 }, { pos: [-3.0, 3.0, 16.0], target: [0, 0.4, 0], fov: 50 }),
  S("S19", "cinema", "WS", "Hollywood: a vibrant cinema, the camera pushes into the screen",
    { pos: [0, 2.3, 8.0], target: [0, 3.7, SCREEN.z], fov: 56 }, { pos: [0, 3.2, -4.5], target: [0, 3.55, SCREEN.z], fov: 56 }),
  S("S20", "cinema", "MS", "Inside the movie: a cartoon star in a blue suit hugs towering pudding stacks and winks",
    { pos: [0.55, 1.5, -20.6], target: [0.15, 1.18, -24], fov: 50, roll: 1.5 }, { pos: [0.25, 1.46, -21.4], target: [0.15, 1.22, -24], fov: 50, roll: -1.5 }),
];
/** proportional sync to the audio: shot i starts at round(i × FRAMES / 20) */
export const SHOT_F0 = SHOTS.map((_, i) => Math.round((i * FRAMES) / SHOTS.length));

// ---------- bird's-eye transitions (user note after Stop 3) ----------
// The camera rises into a high angle (≤ ~70° down: the kit's face decals need the head's up axis to stay off the view axis),
// glides over the scene, then dives into the next shot's own camera. A key with no `key` is the shot's own camera at that
// frame, so a transition joins its shots exactly. Inside a transition the cut is gone; S10 → S11 changes place, so it rises
// to the apex over the belt and match-cuts to the same high angle over the living room, then dives.
type TKey = { f: number; key?: Key };
export type Transition = { name: string; stage: StageId; keys: TKey[] };
const F0 = (id: string) => SHOT_F0[SHOTS.findIndex((s) => s.id === id)];
export const TRANSITIONS: Transition[] = [
  { name: "T1 S08→S09: over the lot, over the van trunk, down to David", stage: "fronts", keys: [
    { f: F0("S08") + 40 },
    { f: F0("S09") - 8, key: { pos: [17.6, 3.6, 2.6], target: [16.6, 0.3, -1.2], fov: 52 } },     // high over the lot beside the van: neither his store door nor the van in view
    { f: F0("S09") + 22, key: { pos: [22.1, 4.0, 11.1], target: [20.85, 1.0, 8.3], fov: 52 } },   // high behind the van, looking down into the packed trunk (from straight above the open hatch hides it)
    { f: F0("S09") + 62 } ] },
  { name: "T2a S10: up from the checkout belt", stage: "store", keys: [
    { f: F0("S10") + 20 },
    { f: F0("S11") - 1, key: { pos: [22.95, 3.8, 2.0], target: [23.3, 0.86, -0.1], fov: 54 } } ] },
  { name: "T2b S11: the living-room floor from above, down onto David", stage: "living", keys: [
    { f: F0("S11"), key: { pos: [-0.3, 4.2, 2.9], target: [-0.05, 0.6, 0.4], fov: 54 } },
    { f: F0("S11") + 24, key: { pos: [-1.0, 3.0, 3.6], target: [0.0, 0.85, 0.2], fov: 55 } },
    { f: F0("S11") + 54 } ] },
  { name: "T3 S14→S16: over the yard, over the picnic table, swoop to the paper", stage: "charity", keys: [
    { f: F0("S14") + 32 },
    { f: F0("S15") - 1, key: { pos: [4.4, 4.8, 2.6], target: [4.4, 0.5, -1.0], fov: 52 } },     // over the donated cartons: neither group in view
    { f: F0("S15") + 20, key: { pos: [7.7, 4.5, 1.7], target: [7.9, 0.7, -0.3], fov: 52 } },     // the picnic table, top-down, peeling
    { f: F0("S15") + 50, key: { pos: [8.4, 4.4, 1.5], target: [7.92, 0.7, -0.29], fov: 52 } },
    { f: F0("S16") - 4, key: { pos: [10.58, 3.8, 4.5], target: [9.73, 0.7, 1.36], fov: 50 } },      // the end of the table and David waiting beside it
    { f: F0("S16") + 46 } ] },
];
/** a cut is kept unless a transition runs across it */
export const CUTS = SHOT_F0.slice(1).filter((f) => !TRANSITIONS.some((t) => f > t.keys[0].f && f <= t.keys[t.keys.length - 1].f));
export const shotIndex = (F: number) => { let i = 0; while (i + 1 < SHOTS.length && F >= SHOT_F0[i + 1]) i++; return i; };
export const shotEnd = (i: number) => (SHOT_F0[i + 1] ?? FRAMES) - 1;
export const shotAt = (F: number) => SHOTS[shotIndex(F)];
export const stageAt = (F: number): StageId => shotAt(F).stage;
/** the shot's own camera (its two-key glide) */
export const ownCamAt = (F: number): Shot => { const i = shotIndex(F); return SHOTS[i].cam(F, SHOT_F0[i], shotEnd(i)); };
// uniform Catmull-Rom through the keys (ends doubled), parameter s(F) a monotone cubic through (f_i, i) with zero slope at both
// ends: the camera starts and lands at rest and its speed is continuous through every key
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
const transAt = (T: Transition, F: number): Shot | null => {
  const K = T.keys, n = K.length; if (F < K[0].f || F > K[n - 1].f) return null;
  const P = K.map((k) => (k.key ? { pos: W(T.stage, k.key.pos), target: W(T.stage, k.key.target), fov: k.key.fov, roll: k.key.roll ?? 0 } : ownCamAt(k.f)));
  const d = K.slice(1).map((k, i) => 1 / (k.f - K[i].f)), m = K.map((_, i) => (i === 0 || i === n - 1 ? 0 : (d[i - 1] + d[i]) / 2));
  let i = 0; while (i < n - 2 && F > K[i + 1].f) i++;
  const h = K[i + 1].f - K[i].f, u = (F - K[i].f) / h, h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const sp = clamp(h00 * i + h10 * h * m[i] + h01 * (i + 1) + h11 * h * m[i + 1], 0, n - 1), j = Math.min(n - 2, Math.floor(sp)), v = sp - j;
  const q = (g: (p: Shot) => number) => cr(g(P[Math.max(0, j - 1)]), g(P[j]), g(P[j + 1]), g(P[Math.min(n - 1, j + 2)]), v);
  const v3 = (g: (p: Shot) => V3n): V3n => [q((p) => g(p)[0]), q((p) => g(p)[1]), q((p) => g(p)[2])];
  return { pos: v3((p) => p.pos), target: v3((p) => p.target), fov: lerp(P[j].fov, P[j + 1].fov, v), roll: lerp(P[j].roll ?? 0, P[j + 1].roll ?? 0, v) };
};
export const transitionAt = (F: number) => TRANSITIONS.find((t) => F >= t.keys[0].f && F <= t.keys[t.keys.length - 1].f);
export const camAt = (F: number): Shot => { const t = transitionAt(F); return (t && transAt(t, F)) || ownCamAt(F); };
/** frame inside shot `id` (0 at its first frame) and its length */
export const shotT = (id: string, F: number) => { const i = SHOTS.findIndex((s) => s.id === id); return { t: F - SHOT_F0[i], n: shotEnd(i) - SHOT_F0[i] + 1, f0: SHOT_F0[i] }; };
export const inShot = (id: string, F: number) => shotAt(F).id === id;
/** the middle frame of a shot (bodies face the shot's middle camera, so they do not spin with a moving camera) */
export const midOf = (id: string) => { const i = SHOTS.findIndex((s) => s.id === id); return Math.round((SHOT_F0[i] + shotEnd(i)) / 2); };

/** projection of a world point with the shot camera (x, y in 0..1 of the frame, y down) */
const sub3 = (a: V3n, b: V3n): V3n => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a: V3n, b: V3n): V3n => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3n, b: V3n) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a: V3n): V3n => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const project = (p: V3n, F: number): { x: number; y: number; front: boolean; depth: number } => {
  const s = camAt(F), f = norm3(sub3(s.target, s.pos)), r0 = norm3(cross3(f, [0, 1, 0])), u0 = cross3(r0, f), d = sub3(p, s.pos);
  const ro = (s.roll * Math.PI) / 180, r: V3n = [r0[0] * Math.cos(ro) + u0[0] * Math.sin(ro), r0[1] * Math.cos(ro) + u0[1] * Math.sin(ro), r0[2] * Math.cos(ro) + u0[2] * Math.sin(ro)];
  const u = cross3(r, f), z = dot3(d, f), t = Math.tan((s.fov * Math.PI) / 360), asp = WIDTH / HEIGHT;
  return { x: 0.5 + dot3(d, r) / (z * t * asp) / 2, y: 0.5 - dot3(d, u) / (z * t) / 2, front: z > 0, depth: z };
};
