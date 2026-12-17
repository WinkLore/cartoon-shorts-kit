// Ol' Ba-Dump · THE ACTING: every pose is a PURE function of the frame (no scene, no browser). Group space = D (1 D = 0.5 m), at the world
// origin, so a mark at (x, z) metres is (x/0.5, z/0.5) D. Every gesture has three beats (anticipation → strike → settle, beat3), nobody is
// ever frozen (alive(): breathing + a slow head drift that moves the head on EVERY frame), feet sit on the real floor (floorAt: the 3 cm
// plates on the teal joint), and the face light follows the head's real turn (faceLight, rule 3).
import { local, DIM, solvePose, type Pose3, type V3, type Face, type Foot } from "../../kit/character/skeleton";
import { stepWalk, blinkAt, faceChange, talk, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import * as THREE from "three";
import { ROOKIE, ROOKIE_SMUG, ROOKIE_GRIN, ROOKIE_SHRUG, FOREMAN, FOREMAN_DOUBT, FOREMAN_JOY, FOREMAN_SHOCK, FLAWLESS, FLAWLESS_SWEAT, FLAWLESS_DOOM, WORKER, WORKER_YELP, type CastMember } from "./cast";
import { D_SCALE, FOOD, XE, TEAL, PLATES, deckEnd, slotX, gap, camAt, SHOTS, RIBBON_X, RIBBON_CUT, BOLT_POP, RIVAL, rivalDeckY, humpH } from "./layout";
import { WORDS } from "./words";
import type { Hands } from "./world";

export const HAND_R = DIM.hand * D_SCALE;
type XZ = [number, number];
const toD = (m: number) => m / D_SCALE;
const DM = (p: XZ): XZ => [toD(p[0]), toD(p[1])];
export const toM = (p: V3 | THREE.Vector3): [number, number, number] => { const q = Array.isArray(p) ? p : [p.x, p.y, p.z]; return [q[0] * D_SCALE, q[1] * D_SCALE, q[2] * D_SCALE]; };
export const fromM = (p: [number, number, number]): V3 => [toD(p[0]), toD(p[1]), toD(p[2])];
const towards = (p: XZ, q: XZ) => Math.atan2(q[0] - p[0], q[1] - p[1]);
/** a fixed camera point per shot (the middle of the shot), so bodies don't spin with a moving camera */
const camMid = (id: string): XZ => { const i = SHOTS.findIndex((s) => s.id === id), f0 = SHOTS[i].f0, f1 = (SHOTS[i + 1]?.f0 ?? 1965) - 1, p = camAt(Math.round((f0 + f1) / 2)).pos; return DM([p[0], p[2]]); };
const faceCam = (at: XZ, shot: string, bias = 0) => towards(at, camMid(shot)) + bias;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const mixA = (a: number, b: number, t: number) => a + wrap(b - a) * t;

// ---------- the floor (metres) under a point: the jagged plates add 3 cm on the teal joint once they are on; the rival deck bends ----------
export const floorAt = (x: number, z: number, F: number) => {
  if (z > TEAL.z0 && z < TEAL.z1 && F >= PLATES.slap && x > deckEnd(F) - 0.55 && x < XE + 0.55) return 0.03;
  if (Math.abs(z - RIVAL.z) < RIVAL.half && Math.abs(x) < XE) return rivalDeckY(x, F);
  if (x >= XE && x <= XE + 0.9 && Math.abs(z) < TEAL.z1 + 0.6) return 0.02;                                  // the cliff ledge (canyon.ts)
  if (Math.abs(x) > XE + 0.6 && (Math.abs(z) < 4.3 || Math.abs(z - RIVAL.z) < 4.3)) return 0.02;              // the roads
  return 0;
};

// ---------- life: breathing and a tiny head drift, on every frame ----------
const alive = (F: number, seed: number) => ({ breath: 0.012 * Math.sin((F / 30) * 2 * Math.PI * 0.32 + seed), hx: 0.012 * Math.cos(F * 0.31 + seed), hy: 0.012 * Math.sin(F * 0.31 + seed), sway: 0.015 * Math.sin(F * 0.05 + seed) });

/** THREE BEATS: rest → anticipation (t0−6..t0) → strike (t0..t0+5, overshoots a little) → settle (t0+5..t0+12) → hold; release over [t1, t1+10] */
export const beat3 = (f: number, t0: number, rest: V3, anti: V3, strike: V3, t1 = 1e9, os = 0.12, rel = 10): V3 => {
  const over: V3 = [strike[0] + os * (strike[0] - anti[0]), strike[1] + os * (strike[1] - anti[1]), strike[2] + os * (strike[2] - anti[2])];
  let p = mix3(rest, anti, ramp(f, t0 - 6, t0)); p = mix3(p, over, ramp(f, t0, t0 + 5)); p = mix3(p, strike, ramp(f, t0 + 5, t0 + 12));
  return mix3(p, rest, ramp(f, t1, t1 + rel));
};
/** several three-beat hits of one hand in a row (pats, taps): each adds its offset from rest, so they hand over smoothly */
const beats = (f: number, ts: number[], rest: V3, anti: V3, strike: V3, hold: number, os: number, rel: number): V3 =>
  ts.reduce<V3>((acc, t) => { const b = beat3(f, t, rest, anti, strike, t + hold, os, rel); return [acc[0] + b[0] - rest[0], acc[1] + b[1] - rest[1], acc[2] + b[2] - rest[2]]; }, rest);
/** the three-beat schedule of every gesture (read by checks.ts: rule 4.1) */
export const GESTURES: { who: string; name: string; t0: number }[] = [];
const G = (who: string, name: string, t0: number) => { GESTURES.push({ who, name, t0 }); return t0; };

// ---------- one body ----------
type Body = { at: XZ; turn: number; F: number; hipsY?: number; crouch?: number; weight?: 1 | -1; lean?: [number, number]; bend?: [number, number];
  head?: { turn?: number; tilt?: number; dx?: number; dy?: number }; handR: V3; handL: V3; abs?: { R?: boolean; L?: boolean }; elbowR?: V3; elbowL?: V3; face: Face; seed: number };
const FREE_TOE = 0.45, FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
/** a standing / crouching body: weight on one leg, the other foot on its toe; feet on floorAt; hips lowered by `crouch` (D) */
function body(o: Body): Pose3 {
  const g = o.turn, w = o.weight ?? 1, life = alive(o.F, o.seed), cr = o.crouch ?? 0;
  const fl = (x: number, z: number) => toD(floorAt(x * D_SCALE, z * D_SCALE, o.F));
  const fwide = 0.3 + 0.12 * cr;
  const sp = local([o.at[0], 0, o.at[1]], g, fwide * w, 0, -0.1 * cr), fp = local([o.at[0], 0, o.at[1]], g, -(0.36 + 0.1 * cr) * w, 0, 0.22 + 0.1 * cr);
  // the floor under a whole foot (heel AND toe): a toe that reaches onto the 3 cm plates lifts the foot instead of sinking into them
  const flFoot = (x: number, z: number, h: number) => Math.max(fl(x, z), fl(x + DIM.foot * Math.sin(h), z + DIM.foot * Math.cos(h)), fl(x + 0.5 * DIM.foot * Math.sin(h), z + 0.5 * DIM.foot * Math.cos(h)));
  const hs = g - 0.6 * w, hf = cr > 0.2 ? g + 0.5 * w : g + 0.55 * w;
  const support: Foot = { p: [sp[0], 0.034 + flFoot(sp[0], sp[2], hs), sp[2]], heading: hs };
  const free: Foot = cr > 0.2 ? { p: [fp[0], 0.034 + flFoot(fp[0], fp[2], hf), fp[2]], heading: hf } : { p: [fp[0], 0.034 + FREE_TOE_LIFT + flFoot(fp[0], fp[2], hf), fp[2]], heading: hf, toe: FREE_TOE };
  const base = fl(o.at[0], o.at[1]), c = local([o.at[0], (o.hipsY ?? 1.21) - cr + base + life.breath, o.at[1]], g, 0.1 * w + life.sway, 0, -0.05 * cr);
  const dl = (r: number, u: number, f: number) => local([0, 0, 0], g, r, u, f);
  const hd = o.head ?? {};
  return { hips: c, turn: g, lean: o.lean, bend: o.bend, head: { turn: hd.turn ?? g, tilt: hd.tilt ?? 0, dx: (hd.dx ?? 0) + life.hx, dy: (hd.dy ?? 0) + life.hy },
    footR: w > 0 ? support : free, footL: w > 0 ? free : support, kneePoleR: dl(0.6 * w + 0.2, 0, 1), kneePoleL: dl(-0.6 * w - 0.2, 0, 1),
    handR: o.abs?.R ? o.handR : local(c, g, ...o.handR), handL: o.abs?.L ? o.handL : local(c, g, ...o.handL),
    elbowPoleR: o.elbowR ?? dl(1, -0.3, -0.4), elbowPoleL: o.elbowL ?? dl(-1, -0.3, -0.4), face: o.face };
}
const speaking = (base: Face, f: number, f0: number, f1: number): Face => { if (f < f0 || f > f1) return base; const s = talk(f, WORDS.filter((w) => w.f0 >= f0 && w.f1 <= f1 + 2)); return s.talking ? { ...base, mouth: "talk", talk: s.mouth } : base; };
const blinks = (f: number, every: number, seed: number) => { const ts: number[] = []; for (let t = 8 + seed * 7; t < 1965; t += every + ((t * 7 + seed) % 23)) ts.push(t); return blinkAt(f, ts); };
const withBlink = (fc: Face, f: number, seed: number, extra: number[] = []): Face => ({ ...fc, blink: Math.max(fc.blink ?? 0, blinks(f, 74, seed), blinkAt(f, extra)) });

const REST_R: V3 = [0.5, 0.32, 0.12], REST_L: V3 = [-0.5, 0.32, 0.12];

// ======================= THE ROOKIE =======================
/** where the rookie looks at f0 (m): the gap, just in front of him */
export const HOOK_LOOK: XZ = [21.95, -3.9];
const R1: XZ = DM([21.56, -3.45]), R2: XZ = DM([21.38, -1.3]), R3: XZ = DM([21.22, 3.86]), R4: XZ = DM([20.6, -2.8]), R5: XZ = DM([20.55, -1.95]), R6: XZ = DM([20.92, -0.6]), R7: XZ = DM([21.0, -3.95]);
const SLAP = fromM([21.47, 0.03 + HAND_R + 0.001, 4.12]);
G("rookie", "point at the gap", 27); G("rookie", "tap temple (deliberately)", 112); G("rookie", "shrug", 466); G("rookie", "slap the plate", 498); G("rookie", "thumbs up", 566);
G("rookie", "shrug at the empty bridge", 880); G("rookie", "show half a foot", 1758); G("rookie", "point at the deck", 1729); G("rookie", "wave at the traffic", 1880); G("rookie", "fist pump", 1925);
export function rookiePose(f: number): Pose3 {
  const seed = 1;
  if (f < 358) {   // R1 · the hook: looking at the gap, turns to camera, points at the gap; taps his temple on "Deliberately"
    // f0-12: stands at the deck end LOOKING AT THE GAP (body 3/4 to the lens, head turned to the slot and tipped down), then turns to camera
    const tc = mixA(faceCam(R1, "S01"), faceCam(R1, "S03"), ramp(f, 100, 109)), gapDir = towards(R1, DM(HOOK_LOOK)), turn = mixA(mixA(gapDir, tc, 0.45), tc, ramp(f, 14, 26)), ht = mixA(gapDir, tc, ramp(f, 10, 20));
    // the RIGHT hand points at the gap (it is on the gap's side of the frame), then taps the temple on "Deliberately"
    const handR = f < 105 ? beat3(f, 27, REST_R, [0.45, 0.85, 0.15], [1.0, 0.3, 0.55], 96, 0.12, 9) : beat3(f, 112, REST_R, [0.6, 0.5, 0.2], [0.42, 1.62, 0.32], 134);
    const handL: V3 = REST_L;
    const point = ramp(f, 27, 32) * (1 - ramp(f, 96, 104));
    const face = withBlink(faceChange(ROOKIE.face, ROOKIE_SMUG, ramp(f, 18, 26)), f, seed, [118]);
    return body({ at: R1, turn, F: f, seed, head: { turn: ht + (f > 112 && f < 134 ? 0.15 : 0), tilt: f > 108 && f < 134 ? -0.12 : 0.05 * ramp(f, 20, 30) - 0.14 * (1 - ramp(f, 10, 18)) }, lean: [0, 0.04 * point],
      handR, handL, face, weight: 1 });
  }
  if (f < 498) {   // R2 · listens with arms crossed; shrugs on "shrugs"
    const turn = mixA(faceCam(R2, "S07"), faceCam(R2, "S08"), ramp(f, 446, 452)), up = ramp(f, 460, 466) * (1 - ramp(f, 486, 496));
    const handR = beat3(f, 466, [0.12, 0.95, 0.32], [0.18, 0.8, 0.3], [0.68, 0.86, 0.28], 486), handL = beat3(f, 466, [-0.14, 0.9, 0.3], [-0.2, 0.78, 0.28], [-0.68, 0.86, 0.28], 486);
    const face = withBlink(faceChange(ROOKIE_SMUG, ROOKIE_SHRUG, ramp(f, 462, 470) * (1 - ramp(f, 488, 496))), f, seed);
    return body({ at: R2, turn, F: f, seed, head: { turn: turn - 0.25 + 0.2 * up, tilt: 0.16 * up, dy: -0.04 * up }, handR, handL, elbowR: local([0, 0, 0], turn, 1, -0.6, 0.2), elbowL: local([0, 0, 0], turn, -1, -0.6, 0.2), face });
  }
  if (f < 821) {   // R3 · crouched at the deck end: slaps the plate, rises, thumbs up as the teeth zip
    const turn = faceCam(R3, "S09") - 0.45, rise = ramp(f, 520, 536), cr = 0.7 * (1 - rise), slapDir = Math.atan2(SLAP[0] - R3[0], SLAP[2] - R3[1]);
    const rel = f < 520 ? REST_R : beat3(f, 566, REST_R, [0.45, 0.55, 0.25], [0.42, 1.05, 0.38]);
    const face = withBlink(faceChange(ROOKIE_SMUG, ROOKIE_GRIN, ramp(f, 560, 568)), f, seed);
    const p = body({ at: R3, turn, F: f, seed, crouch: cr, lean: [0.75 * (1 - rise) * Math.sin(slapDir), 0.75 * (1 - rise) * Math.cos(slapDir)], head: { turn: faceCam(R3, "S09"), tilt: 0.1 * (1 - rise) },
      handR: rel, handL: [-0.48, 0.3, 0.2], face, weight: 1 });
    if (f >= 490 && f < 520) {   // the slap: up (anticipation) → down onto the plate (strike) → rests on it (settle) → lifts off
      const raised = local(p.hips, turn, 0.45, 1.3, 0.35), restP = p.handR;
      let h = mix3(restP, raised, ramp(f, 490, 497)); h = mix3(h, SLAP, ramp(f, 497, 500)); h = mix3(h, restP, ramp(f, 510, 520)); p.handR = h as V3;
    }
    return p;
  }
  if (f < 1121) {   // R4 · on his empty bridge, shrugs at the cars going next door
    const turn = faceCam(R4, "S13"), face = withBlink(ROOKIE_SHRUG, f, seed);
    return body({ at: R4, turn, F: f, seed, head: { turn: turn + 0.2 * Math.sin(f * 0.04), tilt: 0.1 }, handR: beat3(f, 880, REST_R, [0.3, 0.3, 0.2], [0.66, 0.84, 0.3], 910), handL: beat3(f, 880, REST_L, [-0.3, 0.3, 0.2], [-0.66, 0.84, 0.3], 910), face });
  }
  if (f < 1726) {   // R5 · arms crossed, smug, next to the thrilled foreman
    const turn = faceCam(R5, "S18") + 0.3, face = withBlink(ROOKIE_SMUG, f, seed);
    return body({ at: R5, turn, F: f, seed, head: { turn: turn - 0.3, tilt: -0.06 }, handR: [0.12, 0.95, 0.32], handL: [-0.14, 0.9, 0.3], elbowR: local([0, 0, 0], turn, 1, -0.6, 0.2), elbowL: local([0, 0, 0], turn, -1, -0.6, 0.2), face });
  }
  if (f < 1869) {   // R6 · "This span? Half a foot." shows the tape, "wiggle room": wiggles
    const turn = faceCam(R6, "S25"), wig = ramp(f, 1792, 1798) * (1 - ramp(f, 1815, 1821)), s = Math.sin((f - 1792) * 0.55) * wig;
    let handR = beat3(f, 1729, REST_R, [0.35, 0.5, 0.2], [0.55, 0.3, 0.75], 1748), handL = REST_L as V3;
    if (f >= 1748) { handR = beat3(f, 1758, REST_R, [0.42, 0.62, 0.3], [0.18, 0.95, 0.42], 1786); handL = beat3(f, 1758, REST_L, [-0.42, 0.62, 0.3], [-0.14, 0.95, 0.42], 1786); }
    handR = mix3(handR, [0.7, 1.0 + 0.2 * s, 0.2], wig) as V3; handL = mix3(handL, [-0.7, 1.0 - 0.2 * s, 0.2], wig) as V3;
    const face = withBlink(faceChange(ROOKIE_SMUG, ROOKIE_GRIN, ramp(f, 1790, 1796)), f, seed);
    const p = body({ at: R6, turn, F: f, seed, head: { turn: turn + 0.25 * s, tilt: 0.12 * s }, handR, handL, face, weight: s > 0 ? 1 : -1 });
    p.hips = [p.hips[0] + 0.12 * s * Math.cos(turn), p.hips[1] - 0.03 * Math.abs(s), p.hips[2] - 0.12 * s * Math.sin(turn)];
    return p;
  }
  // R7 · Labor Day: by the rail as the traffic bumps over his joint; waves, then pumps a fist on the last "Ba-DUMP!"
  const turn = faceCam(R7, "S27"), wave = Math.sin((f - 1880) * 0.5) * ramp(f, 1874, 1880) * (1 - ramp(f, 1912, 1918));
  const handR = mix3(beat3(f, 1880, REST_R, [0.4, 0.6, 0.1], [0.55, 1.75, 0.2]), [0.55 + 0.18 * wave, 1.75, 0.2], ramp(f, 1886, 1890) * (1 - ramp(f, 1912, 1918)));
  const fist = beat3(f, 1925, REST_L, [-0.4, 0.2, 0.2], [-0.4, 1.8, 0.25]);
  const face = withBlink(faceChange(ROOKIE_SMUG, ROOKIE_GRIN, ramp(f, 1920, 1926)), f, seed);
  return body({ at: R7, turn, F: f, seed, head: { turn, tilt: 0.06 * wave }, handR: f >= 1918 ? REST_R : handR, handL: fist, face });
}

// ======================= THE FOREMAN =======================
const F1_FROM: XZ = DM([21.05, 3.4]), F1: XZ = DM([21.48, 1.32]), F2: XZ = DM([21.58, 0.98]), F3: XZ = DM([21.38, 1.28]), F4_FROM: XZ = DM([25.6, 1.35]), F4: XZ = DM([23.15, 1.35]);
const F1_WALK: StepPlan = { f0: 280, origin: F1_FROM, heading: towards(F1_FROM, F1), L: (Math.hypot(F1[0] - F1_FROM[0], F1[1] - F1_FROM[1]) - 0.1) / 2, width: 0.17, steps: 3, height: 1.21, drop: 0.1 };
const F4_WALK: StepPlan = { f0: 1404, origin: F4_FROM, heading: -Math.PI / 2, L: (F4_FROM[0] - F4[0] - 0.1) / 3, width: 0.19, steps: 4, height: 1.18, drop: 0.08 };
/** the burger over the slot (row 6): where the foreman's right hand holds it out and lets go (f337) */
export const BURGER_DROP: V3 = fromM([21.925, 0.4, 0.95]);
G("foreman", "hold the burger out over the slot", 322); G("foreman", "point at the rookie (measure)", 408); G("foreman", "hand over eyes (blindfolded)", 420);
G("foreman", "food into the slot", 990); G("foreman", "food into the slot", 1032); G("foreman", "food into the slot", 1078); G("foreman", "hands to cheeks (thrilled)", 1128);
G("foreman", "pat the joint", 1184); G("foreman", "pat the joint", 1200); G("foreman", "pat the joint", 1216); G("foreman", "hands fly off the barrow", 1448); G("foreman", "hands to the hat", 1462);
/** the wheelbarrow: its axle x (metres) at frame f; the handles are where his hands are */
export const barrowAxleX = (f: number) => { const w = stepWalk(F4_WALK, f); return w.hips[0] * D_SCALE - 1.94; };
export function foremanPose(f: number): Pose3 {
  const seed = 2;
  if (f < 980) {   // F1 · walks in with his lunch, spots the slot, drops the burger in; then "Buddy... did you measure blindfolded?"
    if (f < 358) {
      const w = stepWalk(F1_WALK, f), lookDown = ramp(f, 300, 312), turn = mixA(F1_WALK.heading, towards(F1, DM([21.9, 0.9])), ramp(f, 306, 318));
      const face = withBlink(faceChange(FOREMAN.face, FOREMAN_DOUBT, ramp(f, 306, 314)), f, seed);
      const holdOut: V3 = [0.48, 0.55, 0.35];
      const p = body({ at: [w.hips[0], w.hips[2]], turn, F: f, seed, lean: [0.18 * lookDown * Math.sin(turn), 0.18 * lookDown * Math.cos(turn)], head: { turn, tilt: -0.1 * lookDown, dy: -0.05 * lookDown }, handR: holdOut, handL: REST_L, face, weight: 1 });
      if (f < 300) { p.hips = [w.hips[0], w.hips[1], w.hips[2]]; p.footR = w.footR; p.footL = w.footL; p.handR = local(p.hips, turn, 0.48, 0.55 + 0.04 * w.forwardR, 0.35); p.handL = local(p.hips, turn, -0.5, 0.3, 0.12 - 0.25 * w.forwardR); }
      else if (f >= 310) { const rest = local(p.hips, turn, ...holdOut), anti = local(p.hips, turn, 0.3, 0.95, 0.1); p.handR = beat3(f, 322, rest, anti, BURGER_DROP, 1e9, 0.06); }
      if (f >= 340) p.handR = mix3(BURGER_DROP, local(p.hips, turn, ...REST_R), ramp(f, 340, 352)) as V3;
      return p;
    }
    const turn = faceCam(F1, "S07") + 0.35;
    let handR = beat3(f, 408, [0.42, 0.6, 0.2], [0.35, 0.8, 0.1], [0.3, 1.0, 0.85], 416);
    handR = mix3(handR, beat3(f, 420, [0.3, 1.0, 0.85], [0.35, 1.2, 0.6], [0.05, 1.78, 0.42], 442), ramp(f, 416, 420));
    const face = withBlink(speaking(faceChange(FOREMAN_DOUBT, FOREMAN_DOUBT, 1), f, 358, 446), f, seed);
    return body({ at: F1, turn, F: f, seed, head: { turn: turn + (f < 420 ? -0.5 : 0), tilt: f > 420 && f < 446 ? 0.1 : 0 }, handR, handL: [-0.42, 0.42, -0.05], face, elbowL: local([0, 0, 0], turn, -1, 0, -0.2) });
  }
  if (f < 1121) {   // F2 · crouched at the joint: stands the donut, the hot dog, the chip in the slot (his fingers on it)
    const turn = towards(F2, DM([slotX(f), 0.6133])) + 0.2, foodAt = (f: number): V3 => fromM([slotX(f) - 0.03, FOOD.top[f < 1016 ? 0 : f < 1062 ? 1 : 2] + HAND_R * 0.9, 0.6133 + 0.05]);
    const t0 = f < 1016 ? 990 : f < 1062 ? 1032 : 1078, at = foodAt(f), up = (k: number): V3 => [at[0] - 0.3 * k, at[1] + 0.5 * k, at[2] + 0.2 * k];
    const handR = beat3(f, t0, up(0.5), up(0.8), at, 1e9, 0.04);
    const face = withBlink(faceChange(FOREMAN_DOUBT, FOREMAN_JOY, ramp(f, 1074, 1084)), f, seed);
    return body({ at: F2, turn, F: f, seed, crouch: 0.42, lean: [0.42 * Math.sin(turn), 0.42 * Math.cos(turn)], head: { turn: turn - 0.4, tilt: -0.12 }, handR, abs: { R: true }, handL: [-0.45, 0.5, 0.45], face });
  }
  if (f < 1404) {   // F3 · thrilled: hands to cheeks; "Aww": pats the joint like a kid's head three times
    const turn = faceCam(F3, "S18") - 0.2, patPt = (k: number): V3 => fromM([21.62, 0.03 + HAND_R + 0.001 + 0.08 * k, 1.05]);
    const cheeks = ramp(f, 1124, 1130) * (1 - ramp(f, 1158, 1166));
    let handR = beat3(f, 1128, REST_R, [0.35, 0.4, 0.2], [0.24, 1.66, 0.4], 1158), handL = beat3(f, 1128, REST_L, [-0.35, 0.4, 0.2], [-0.24, 1.66, 0.4], 1158);
    const crouchK = ramp(f, 1162, 1176), pats = [1184, 1200, 1216], patDir = Math.atan2(patPt(0)[0] - F3[0], patPt(0)[2] - F3[1]);
    const p = body({ at: F3, turn, F: f, seed, crouch: 0.75 * crouchK, lean: [0.9 * crouchK * Math.sin(patDir), 0.9 * crouchK * Math.cos(patDir)], head: { turn: turn + 0.2, tilt: 0.12 * cheeks + 0.08 * Math.sin(f * 0.2) * cheeks }, handR, handL, face: withBlink(speaking(FOREMAN_JOY, f, 1160, 1231), f, seed) });
    if (crouchK > 0) p.handR = mix3(p.handR, beats(f, pats, patPt(1), patPt(1.8), patPt(0), 9, 0.015, 5), crouchK) as V3;
    return p;
  }
  // F4 · pushes the wheelbarrow of cement up to the joint… nothing left to plug: hands fly up, then to his hat
  const w = stepWalk(F4_WALK, f), turn = -Math.PI / 2, ax = barrowAxleX(f), grip = (s: number): V3 => fromM([ax + 1.56, 0.88, 1.35 + s * 0.22]);
  const fly = ramp(f, 1446, 1451), hat = ramp(f, 1458, 1466);
  const face = withBlink(faceChange(FOREMAN.face, FOREMAN_SHOCK, ramp(f, 1444, 1452)), f, seed);
  const p = body({ at: [w.hips[0], w.hips[2]], turn, F: f, seed, lean: [-0.12 * (1 - fly), 0], head: { turn: turn + 0.9 * ramp(f, 1446, 1456), tilt: 0.08 * fly }, handR: [0, 0, 0], handL: [0, 0, 0], abs: { R: true, L: true }, face });
  if (f < 1404 + 4 * 10.6) { const lift = toD(0.02);   // the walk is on the road / cliff ledge, 2 cm above the deck level (canyon.ts)
    const up2 = (q: V3): V3 => [q[0], q[1] + lift, q[2]];
    p.hips = up2(w.hips); p.footR = { ...w.footR, p: up2(w.footR.p) }; p.footL = { ...w.footL, p: up2(w.footL.p) }; }
  const up = (s: number): V3 => local(p.hips, turn, s * 0.62, 1.5, 0.25), top = (s: number): V3 => local(p.hips, turn, s * 0.22, 2.62, 0.1);
  p.handR = mix3(mix3(grip(-1), up(1), fly), top(1), hat) as V3; p.handL = mix3(mix3(grip(1), up(-1), fly), top(-1), hat) as V3;
  return p;
}

// ======================= MR. FLAWLESS =======================
const L1: XZ = DM([18.7, -17.3]), L2: XZ = DM([12.5, -16.4]), L3: XZ = DM([16.4, -16.3]);
G("flawless", "wave to the crowd", 600); G("flawless", "snip the ribbon", 652); G("flawless", "mop his brow", 1276); G("flawless", "facepalm", 1834);
export function flawlessPose(f: number): Pose3 {
  const seed = 3;
  if (f < 1231) {   // L1 · proud wave, then snips the ribbon on "cut the ribbon"
    const turn = faceCam(L1, "S10") + 0.5, snip = ramp(f, 640, 648);
    const handL = beat3(f, 600, REST_L, [-0.45, 0.6, 0.1], [-0.55, 1.75, 0.25], 626);
    const handR = beat3(f, 652, [0.55, 0.62, 0.45], [0.5, 0.75, 0.25], [0.62, 0.68, 0.75]);
    const face = withBlink(FLAWLESS.face, f, seed);
    return body({ at: L1, turn, F: f, seed, head: { turn: turn - 0.4 + 0.3 * snip, tilt: -0.08 }, handR, handL: f < 628 ? mix3(handL, [-0.55 + 0.1 * Math.sin(f * 0.5), 1.75, 0.25], ramp(f, 606, 610) * (1 - ramp(f, 622, 628))) : [-0.42, 0.42, -0.05], face, elbowL: local([0, 0, 0], turn, -1, 0, -0.2) });
  }
  if (f < 1821) {   // L2 · the heat: his bridge groans and shivers under him; he mops his brow
    const turn = faceCam(L2, "S19") - 0.2, sh = humpH(f) * 0.8;
    const handR = beat3(f, 1276, REST_R, [0.4, 0.7, 0.2], [0.05, 1.86, 0.45], 1300);
    const face = withBlink(faceChange(FLAWLESS.face, FLAWLESS_SWEAT, ramp(f, 1240, 1250)), f, seed);
    return body({ at: L2, turn, F: f, seed, head: { turn: turn + 0.3 * Math.sin(f * 0.11), tilt: 0.05 * Math.sin(f * 0.9), dy: toD(sh) }, handR, handL: [-0.5, 0.3 + toD(sh), 0.12], face });
  }
  // L3 · "They hit a wall.": facepalm in front of his humped bridge
  const turn = faceCam(L3, "S26"), handR = beat3(f, 1834, REST_R, [0.5, 0.9, 0.3], [0.02, 1.74, 0.5]);
  const face = withBlink(faceChange(FLAWLESS_SWEAT, FLAWLESS_DOOM, ramp(f, 1832, 1838)), f, seed);
  return body({ at: L3, turn, F: f, seed, head: { turn, tilt: 0.14 * ramp(f, 1834, 1840) }, handR, handL: REST_L, face });
}

// ======================= THE RIVAL WORKER =======================
const W1: XZ = DM([20.95, -14.45]), W2: XZ = DM([20.1, -14.3]);
const BOLT_TOP = fromM([XE - 0.55, 0.21, -15.0]);
G("worker", "crank the anchor bolt", 593); G("worker", "clap", 656); G("worker", "flinch from the bolts", 1504);
export function workerPose(f: number): Pose3 {
  const seed = 4;
  if (f < 1486) {   // W1 · cranks an anchor bolt with a long wrench; claps at the ribbon
    const turn = towards(W1, DM([XE - 0.55, -15.0])) + 0.5, crank = f < 640 ? ramp(f, 587, 593) : 1 - ramp(f, 640, 646);
    // grab the wrench handle (three beats at f593), then crank it round from f605
    const wpAt = (a: number): V3 => [BOLT_TOP[0] + 0.62 * Math.cos(a) * 0.5 - 0.3, BOLT_TOP[1] + 0.3, BOLT_TOP[2] + 0.62 * Math.sin(a) * 0.5 + 0.2];
    const a0 = 605 * 0.18, wp = wpAt(f < 605 ? a0 : f * 0.18);
    const clap = (t: number) => Math.max(0, 1 - Math.abs(f - t) / 4);
    const c = Math.max(clap(656), clap(664), clap(672)) * ramp(f, 650, 654);
    const handR: V3 = mix3([0.22 - 0.12 * c, 1.0, 0.45], wp, 0), handL: V3 = [-0.22 + 0.12 * c, 1.0, 0.45];
    const face = withBlink(faceChange(WORKER.face, WORKER.face, 0), f, seed);
    const p = body({ at: W1, turn, F: f, seed, lean: [0.2 * crank * Math.sin(turn), 0.2 * crank * Math.cos(turn)], head: { turn: f < 640 ? turn : turn - 0.6 }, handR, handL, face });
    if (f < 640 && f >= 580) { const grab = f < 605 ? beat3(f, 593, p.handR, local(p.hips, turn, 0.35, 1.25, 0.2), wp, 1e9, 0.1) : wp; p.handR = grab; p.handL = mix3(p.handL, [grab[0] + 0.1, grab[1] + 0.05, grab[2] + 0.12] as V3, ramp(f, 590, 598)) as V3; }
    else if (crank > 0) { p.handR = mix3(p.handR, wp, crank) as V3; p.handL = mix3(p.handL, [wp[0] + 0.1, wp[1] + 0.05, wp[2] + 0.12] as V3, crank) as V3; }
    return p;
  }
  // W2 · the bolts burst: he flinches back, arms up over his face
  const turn = faceCam(W2, "S22") + 0.4, fl = ramp(f, 1502, 1507);
  const face = withBlink(faceChange(WORKER.face, WORKER_YELP, ramp(f, 1501, 1505)), f, seed);
  return body({ at: W2, turn, F: f, seed, lean: [-0.25 * fl * Math.sin(turn + 1.2), -0.25 * fl * Math.cos(turn + 1.2)], head: { turn: turn - 0.8 * (1 - fl), tilt: 0.1 * fl },
    handR: beat3(f, 1504, REST_R, [0.4, 0.3, 0.2], [0.2, 1.7, 0.55]), handL: beat3(f, 1504, REST_L, [-0.4, 0.3, 0.2], [-0.2, 1.6, 0.6]), face, weight: -1 });
}

// ======================= WHO IS ON, AND WHEN =======================
export type Actor = { id: string; cast: CastMember; span: [number, number]; pose: (f: number) => Pose3; hat: CastMember["hat"]; style: CastMember["style"] };
const A = (cast: CastMember, span: [number, number], pose: (f: number) => Pose3): Actor => ({ id: cast.id, cast, span, pose, hat: cast.hat, style: cast.style });
export const ACTORS: Actor[] = [
  A(ROOKIE, [0, 587], rookiePose), A(ROOKIE, [821, 921], rookiePose), A(ROOKIE, [1121, 1230], rookiePose), A(ROOKIE, [1726, 1820], rookiePose), A(ROOKIE, [1869, 1964], rookiePose),
  A(FOREMAN, [280, 497], foremanPose), A(FOREMAN, [980, 1230], foremanPose), A(FOREMAN, [1404, 1485], foremanPose),
  A(FLAWLESS, [587, 693], flawlessPose), A(FLAWLESS, [1231, 1339], flawlessPose), A(FLAWLESS, [1821, 1868], flawlessPose),
  A(WORKER, [587, 693], workerPose), A(WORKER, [1486, 1558], workerPose),
];
export const actorsAt = (F: number) => ACTORS.filter((a) => F >= a.span[0] && F <= a.span[1]);

/** the solved joints of an actor at frame F (D), with the camera of that frame (as Bridge.tsx solves them) */
export const jointsOf = (pose: (f: number) => Pose3, F: number) => { const p = pose(F), c = camAt(F).pos, cD: V3 = [toD(c[0]), toD(c[1]), toD(c[2])];
  return solvePose(p, new THREE.Vector3(cD[0] - p.hips[0], cD[1] - p.hips[1] - 1.5, cD[2] - p.hips[2]).normalize()); };
/** where the speaker's head is (metres), for the speech bubble's tail */
export const speakerHead = (who: string, F: number): [number, number, number] | null => { const a = actorsAt(F).find((x) => x.id === who); return a ? toM(jointsOf(a.pose, F).head) : null; };

/** the props held by hands this frame (metres) */
export const handsAt = (F: number): Hands => {
  const h: Hands = {};
  if (F >= 280 && F < 337) h.burger = { pos: toM(jointsOf(foremanPose, F).handR) };
  if (F >= 1726 && F < 1821) { const j = jointsOf(rookiePose, F); const show = ramp(F, 1752, 1758) * (1 - ramp(F, 1786, 1792)); if (show > 0.5) { const p = toM(j.handL); h.tape = { pos: [p[0], p[1], p[2]], yaw: -rookiePose(F).turn - Math.PI / 2 }; } }
  if (F >= 1404 && F < 1486) h.barrow = { pos: [barrowAxleX(F), 0.02, 1.35], yaw: Math.PI };
  if (F >= 587 && F < 694) { const p = toM(jointsOf(flawlessPose, F).handR); h.scissors = { pos: [p[0] + 0.12, p[1], p[2]], yaw: 0, open: F < RIBBON_CUT ? ramp(F, 640, 648) : 1 - ramp(F, RIBBON_CUT, RIBBON_CUT + 3) }; }
  if (F >= 587 && F < 640) { const p = toM(jointsOf(workerPose, F).handR); h.wrench = { pos: p, yaw: F * 0.18 }; }
  return h;
};

// ---------- rule 3: the face is shaded by the light AS SEEN BY THE TURNED HEAD ----------
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const headOffCamera = (headTurn: number, head: V3, cam: V3) => { const toCam = Math.atan2(cam[0] - head[0], cam[2] - head[2]); let d = headTurn - toCam;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
/** the light vector (group space) for the face: the sun's direction from the head, turned by the head's offset from the camera; quantised to 0.01 */
export const faceLight = (headTurn: number, head: V3, cam: V3, lamp: V3): V3 => {
  const raw = norm([lamp[0] - head[0], lamp[1] - head[1], lamp[2] - head[2]]), d = headOffCamera(headTurn, head, cam);
  return rotY(raw, -d).map((x) => Math.round(x * 100) / 100) as V3;
};
export { gap, RIBBON_X, BOLT_POP };
