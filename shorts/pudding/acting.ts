// The Pudding Guy · THE ACTING: every pose is a PURE function of the frame (no scene, no browser). Group space = D (1 D = 0.5 m) at the
// world origin, so a stage-local mark (x, z) m is ((STAGE_X + x)/0.5, z/0.5) D. As in the bridge short: every gesture has three beats
// (anticipation → strike → settle, beat3), nobody is ever frozen (alive(): breathing + head drift on EVERY frame), planted feet sit on the
// real floor (0, or a stair tread), and the face light follows the head's real turn (faceLight).
import { local as bodyLocal, DIM, solvePose, type Pose3, type V3, type Face, type Foot, type Joints } from "../../kit/character/skeleton";
import { stepWalk, blinkAt, faceChange, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import * as THREE from "three";
import { DAVID, DAVID_SHOCK, DAVID_READ, DAVID_GRIN, DAVID_NO, DAVID_SMUG, DAVID_FOCUS, DAVID_OUCH, DAVID_BLOW, DAVID_IDEA, DAVID_PROUD, CASHIER, CASHIER_GASP, VOL1, VOL2, VOL3, VOL_CHEER,
  STAR, STAR_WINK, STAR_HUG, type CastMember } from "./cast";
import { D_SCALE, STAGE_X, type StageId, camAt, shotT, midOf, inShot, SHOTS, SHOT_F0, shotEnd, STAIRS, stepTop, stepZ, sweepX, BOX } from "./layout";

type XZ = [number, number];
const toD = (m: number) => m / D_SCALE;
/** stage-local metres → group D */
export const at = (s: StageId, x: number, z: number): XZ => [toD(STAGE_X[s] + x), toD(z)];
export const atV = (s: StageId, p: [number, number, number]): V3 => [toD(STAGE_X[s] + p[0]), toD(p[1]), toD(p[2])];
export const toM = (p: V3 | THREE.Vector3): [number, number, number] => { const q = Array.isArray(p) ? p : [p.x, p.y, p.z]; return [q[0] * D_SCALE, q[1] * D_SCALE, q[2] * D_SCALE]; };
const towards = (p: XZ, q: XZ) => Math.atan2(q[0] - p[0], q[1] - p[1]);
const camMid = (id: string): XZ => { const p = camAt(midOf(id)).pos; return [toD(p[0]), toD(p[2])]; };
const faceCam = (p: XZ, shot: string, bias = 0) => towards(p, camMid(shot)) + bias;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const mixA = (a: number, b: number, t: number) => a + wrap(b - a) * t;

// ---------- life ----------
// the head's life is a ROLL about the neck pivot (tilt), never an offset: the head is one rigid disc on the chin (RULES.md rigid head)
const alive = (F: number, seed: number) => ({ breath: 0.012 * Math.sin((F / 30) * 2 * Math.PI * 0.32 + seed), ht: 0.025 * Math.sin(F * 0.31 + seed), sway: 0.015 * Math.sin(F * 0.05 + seed) });
/** THREE BEATS: rest → anticipation (t0−6..t0) → strike (t0..t0+5, overshoots) → settle (t0+5..t0+12) → hold; release over [t1, t1+rel] */
export const beat3 = (f: number, t0: number, rest: V3, anti: V3, strike: V3, t1 = 1e9, os = 0.12, rel = 10): V3 => {
  const over: V3 = [strike[0] + os * (strike[0] - anti[0]), strike[1] + os * (strike[1] - anti[1]), strike[2] + os * (strike[2] - anti[2])];
  let p = mix3(rest, anti, ramp(f, t0 - 6, t0)); p = mix3(p, over, ramp(f, t0, t0 + 5)); p = mix3(p, strike, ramp(f, t0 + 5, t0 + 12));
  return mix3(p, rest, ramp(f, t1, t1 + rel));
};
export const GESTURES: { who: string; name: string; t0: number }[] = [];
const G = (who: string, name: string, t0: number) => { GESTURES.push({ who, name, t0 }); return t0; };

type Body = { at: XZ; turn: number; F: number; hipsY?: number; crouch?: number; weight?: 1 | -1; lean?: [number, number]; bend?: [number, number]; floor?: number;
  head?: { turn?: number; tilt?: number }; handR: V3; handL: V3; abs?: { R?: boolean; L?: boolean }; elbowR?: V3; elbowL?: V3; face: Face; seed: number; seated?: boolean };
const FREE_TOE = 0.45, FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
/** a standing / seated body: weight on one leg, the other on its toe; feet on the floor (`floor` D, default 0) */
function body(o: Body): Pose3 {
  const g = o.turn, w = o.weight ?? 1, life = alive(o.F, o.seed), cr = o.crouch ?? 0, fy = o.floor ?? 0;
  const dl = (r: number, u: number, f: number) => bodyLocal([0, 0, 0], g, r, u, f);
  let footR: Foot, footL: Foot;
  if (o.seated) {   // seated: both feet flat on the floor, forward of the chair
    const a = bodyLocal([o.at[0], 0, o.at[1]], g, 0.26, 0, 0.75), b = bodyLocal([o.at[0], 0, o.at[1]], g, -0.26, 0, 0.75);
    footR = { p: [a[0], 0.034 + fy, a[2]], heading: g - 0.2 }; footL = { p: [b[0], 0.034 + fy, b[2]], heading: g + 0.2 };
  } else {
    const sp = bodyLocal([o.at[0], 0, o.at[1]], g, (0.3 + 0.12 * cr) * w, 0, -0.1 * cr), fp = bodyLocal([o.at[0], 0, o.at[1]], g, -(0.36 + 0.1 * cr) * w, 0, 0.22 + 0.1 * cr);
    const hs = g - 0.6 * w, hf = g + 0.55 * w;
    const support: Foot = { p: [sp[0], 0.034 + fy, sp[2]], heading: hs };
    const free: Foot = { p: [fp[0], 0.034 + FREE_TOE_LIFT + fy, fp[2]], heading: hf, toe: FREE_TOE };
    footR = w > 0 ? support : free; footL = w > 0 ? free : support;
  }
  const c = bodyLocal([o.at[0], (o.hipsY ?? 1.21) - cr + fy + life.breath, o.at[1]], g, o.seated ? 0 : 0.1 * w + life.sway, 0, o.seated ? -0.05 : -0.05 * cr);
  const hd = o.head ?? {};
  return { hips: c, turn: g, lean: o.lean, bend: o.bend, head: { turn: hd.turn ?? g, tilt: (hd.tilt ?? 0) + life.ht },
    footR, footL, kneePoleR: dl(0.6 * w + 0.2, 0, 1), kneePoleL: dl(-0.6 * w - 0.2, 0, 1),
    handR: o.abs?.R ? o.handR : bodyLocal(c, g, ...o.handR), handL: o.abs?.L ? o.handL : bodyLocal(c, g, ...o.handL),
    elbowPoleR: o.elbowR ?? dl(1, -0.3, -0.4), elbowPoleL: o.elbowL ?? dl(-1, -0.3, -0.4), face: o.face };
}
const blinks = (f: number, every: number, seed: number) => { const ts: number[] = []; for (let t = 8 + seed * 7; t < 1600; t += every + ((t * 7 + seed) % 23)) ts.push(t); return blinkAt(f, ts); };
const withBlink = (fc: Face, f: number, seed: number, extra: number[] = []): Face => ({ ...fc, blink: Math.max(fc.blink ?? 0, blinks(f, 70, seed), blinkAt(f, extra)) });
const REST_R: V3 = [0.5, 0.32, 0.12], REST_L: V3 = [-0.5, 0.32, 0.12];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ======================= the marks (stage-local metres) =======================
export const MARK = {
  S01: at("drive", 0, 0), S02: at("kitchen", 0, 0), S05: at("store", 0, 0), S11: at("living", 0, -0.05), S13: at("living", 1.12, -2.3),
  S14d: at("charity", -0.5, 0.35), S14v1: at("charity", 0.5, 0.0), S14v2: at("charity", 1.25, -1.6),
  S15v: [at("charity", 7.25, -1.02), at("charity", 8.0, -1.02), at("charity", 8.75, -1.02)] as XZ[], S16d: at("charity", 10.2, 1.2), S16v: [at("charity", 15.0, -3.2), at("charity", 17.3, -3.6), at("charity", 13.9, -4.2)] as XZ[],
  S09: at("fronts", 21.12, 7.12), S10: at("store", 24.05, -0.55), S20: at("cinema", 0.3, -24.1),
};
/** where the box he reads is (S02-S03), world m: between his hands */
export const S08_WALK = (): StepPlan => ({ f0: SHOT_F0[7] + 4, origin: at("fronts", 18.6, -6.3), heading: 0, L: 0.62, width: 0.18, steps: 7, height: 1.19, drop: 0.08 });
const S08_CART = { dz: 0.95 };   // the cart runs ahead of him, metres in +z
/** S09: the last box goes from his hands into the top slot of the cargo */
export const S09_SLOT: [number, number, number] = [20.0 + 0.66, 0.625 + BOX.h * 3.5, 6.5 - 0.3];
/** S07: where his sweeping hand is (stage-local m) */
export const sweepHand = (F: number): [number, number, number] => { const { t, n } = shotT("S07", F), u = t / (n - 1); return [sweepX(u) + 0.04, 1.06 + 0.03 * Math.sin(t * 0.9), -0.98]; };
export const s07Cart = (F: number) => { const { t, n } = shotT("S07", F), u = t / (n - 1); return sweepX(u) - 0.62; };

// ======================= DAVID =======================
G("david", "cup up (hook)", SHOT_F0[0] - 2); G("david", "point up: idea", SHOT_F0[2] + 14); G("david", "box push", SHOT_F0[8] + 34); G("david", "hand over the stack", SHOT_F0[13] + 30);
G("david", "catch the paper", SHOT_F0[15] + 40); G("david", "fingers to the mouth", SHOT_F0[11] + 6);
export function davidPose(F: number): Pose3 {
  const seed = 1, id = SHOTS[shotIndexOf(F)].id, { t } = shotT(id, F);
  if (id === "S01") {   // SHOCK HOOK: wide-eyed to camera from frame 0, cup held up beside the face, other hand flung open; trembles
    const turn = faceCam(MARK.S01, "S01", -0.12), tr = 0.03 * Math.sin(F * 1.7);
    const handR = beat3(F, SHOT_F0[0] - 2, [0.5, 1.5, 0.35], [0.5, 1.45, 0.35], [0.62, 1.84, 0.42]).map((v, i) => v + (i === 1 ? tr : 0)) as V3;
    const handL = beat3(F, 30, [-0.62, 1.15, 0.4], [-0.55, 1.05, 0.35], [-0.72, 1.3, 0.45], 1e9, 0.1);
    const face = withBlink(DAVID_SHOCK, F, seed, [40]);
    return body({ at: MARK.S01, turn, F, seed, lean: [0, -0.06], head: { turn: turn + 0.12 + 0.05 * Math.sin(F * 0.4), tilt: 0.06 * Math.sin(F * 0.23) + 0.02 * Math.sin(F * 0.9) }, handR, handL, face });
  }
  if (id === "S02" || id === "S03") {   // reads the back of the box; on S03 the grin and the finger up
    const turn = faceCam(MARK.S02, "S02", 0.15), read = id === "S02";
    const t3 = id === "S03" ? t : -1, box = 0.04 * Math.sin(F * 0.2);
    let handR: V3 = [0.42, 0.86 + box, 0.62], handL: V3 = [-0.42, 0.86 + box, 0.62];
    if (!read) { handL = [-0.5, 0.75 + box, 0.6]; handR = beat3(t3, 14, [0.42, 0.95, 0.58], [0.45, 0.85, 0.5], [0.55, 2.1, 0.35]); }
    const face = read ? withBlink(faceChange(DAVID_READ, { ...DAVID_READ, brows: { ang: 0.22, height: 0.1 } }, ramp(t, 44, 54)), F, seed) : withBlink(faceChange(DAVID_READ, DAVID_GRIN, ramp(t3, 4, 14)), F, seed);
    return body({ at: MARK.S02, turn, F, seed, head: { turn: turn + (read ? -0.1 : 0.12), tilt: read ? 0.1 + 0.04 * Math.sin(t * 0.1) : -0.08 * ramp(t3, 6, 14) }, lean: [0, read ? 0.05 : -0.03], handR, handL, face });
  }
  if (id === "S05") {   // giant cans: looks up, then shakes his head, hands on hips
    const turn = faceCam(MARK.S05, "S05"), shake = ramp(t, 26, 32) * (1 - ramp(t, 62, 70)), ht = turn + 0.38 * Math.sin((t - 26) * 0.42) * shake;
    const face = withBlink(faceChange({ ...DAVID_SHOCK, mouth: "line" }, DAVID_NO, ramp(t, 20, 30)), F, seed);
    return body({ at: MARK.S05, turn, F, seed, head: { turn: ht, tilt: -0.1 * (1 - ramp(t, 18, 28)) }, handR: [0.48, 0.55, -0.05], handL: [-0.48, 0.55, -0.05],
      elbowR: bodyLocal([0, 0, 0], turn, 1, 0, 0.1), elbowL: bodyLocal([0, 0, 0], turn, -1, 0, 0.1), face });
  }
  if (id === "S07") {   // sweeps cups off the board into the cart he pushes along
    const hx = sweepHand(F), atS: XZ = at("store", hx[0] + 0.34, -0.22), turn = mixA(towards(atS, at("store", hx[0] + 0.3, -1.2)), faceCam(atS, "S07"), 0.55);
    const handR = atV("store", hx), cx = s07Cart(F), handL = atV("store", [cx + 0.625 - 0.02, 1.07, -0.35 - 0.2]);
    const face = withBlink(DAVID_SMUG, F, seed);
    return body({ at: atS, turn, F, seed, lean: [-0.08, -0.1], head: { turn: faceCam(atS, "S07"), tilt: 0.05 * Math.sin(t * 0.3) }, handR, handL, abs: { R: true, L: true }, face, weight: t % 22 < 11 ? 1 : -1 });
  }
  if (id === "S08") {   // walks out of the middle store behind a loaded cart
    const w = stepWalk(S08_WALK(), F), turn = 0, life = alive(F, seed), hips: V3 = [w.hips[0], w.hips[1] + life.breath, w.hips[2]];
    const cz = hips[2] + toD(S08_CART.dz - 0.625);
    return { hips, turn, lean: [0, 0.12], head: { turn: faceCam([hips[0], hips[2]], "S08"), tilt: 0.04 + life.ht }, footR: w.footR, footL: w.footL,
      handR: [hips[0] + 0.32, toD(1.04), cz], handL: [hips[0] - 0.32, toD(1.04), cz], face: withBlink(DAVID_PROUD, F, seed), kneePoleR: [0.3, 0, 1], kneePoleL: [-0.3, 0, 1] };
  }
  if (id === "S09") {   // pushes the last carton into the stuffed van: carry → push (strain) → it fits → proud
    const turn = mixA(towards(MARK.S09, at("fronts", 20.0, 5.0)), faceCam(MARK.S09, "S09"), 0.35), push = ramp(t, 28, 44), done = ramp(t, 52, 60);
    const slot = atV("fronts", S09_SLOT), hold: V3 = atV("fronts", [20.68, 1.32, 6.98]);
    const box = mix3(hold, [slot[0], slot[1], slot[2] + toD(BOX.d / 2 + 0.02) * (1 - push)], push) as V3;
    const back = toD(BOX.d / 2 + 0.035);   // both palms on the carton's back face, pushing it in (−z)
    const handR: V3 = mix3([box[0] + 0.2, box[1] + 0.1, box[2] + back], bodyLocal([MARK.S09[0], toD(0.6), MARK.S09[1]], turn, 0.5, 0.4, 0.2), done) as V3;
    const handL: V3 = mix3([box[0] - 0.2, box[1] - 0.1, box[2] + back], bodyLocal([MARK.S09[0], toD(0.6), MARK.S09[1]], turn, -0.5, 0.4, 0.2), done) as V3;
    const face = withBlink(faceChange(faceChange(DAVID_FOCUS, DAVID_OUCH, ramp(t, 30, 36)), DAVID_PROUD, done), F, seed);
    return body({ at: [MARK.S09[0], MARK.S09[1] - 0.25 * push * (1 - done)], turn, F, seed, lean: [0, 0.18 * push * (1 - done)], head: { turn: faceCam(MARK.S09, "S09"), tilt: 0.08 * Math.sin(t * 0.5) * push * (1 - done) },
      handR, handL, abs: { R: true, L: true }, face, weight: push > 0.5 ? -1 : 1 });
  }
  if (id === "S11" || id === "S12") {   // seated at the table: peels fast (S11), winces and blows on sore fingers (S12)
    const turn = faceCam(MARK.S11, id, 0.05);
    if (id === "S11") { const k = t * 0.95, jr = Math.sin(k), jl = Math.sin(k + 1.6);
      return body({ at: MARK.S11, turn, F, seed, seated: true, hipsY: 0.95, lean: [0, 0.16], head: { turn, tilt: 0.12 }, handR: [0.26 + 0.05 * jr, 0.68 + 0.08 * Math.abs(jr), 0.95], handL: [-0.3 + 0.05 * jl, 0.62 + 0.06 * Math.abs(jl), 0.85],
        face: withBlink(DAVID_FOCUS, F, seed) }); }
    const up = ramp(t, 0, 6), blow = ramp(t, 30, 36), wig = Math.sin(t * 0.8) * 0.05;
    const handR = mix3([0.3, 0.7, 0.9], [0.22 + wig, 1.12, 0.95], up) as V3, handL = mix3([-0.3, 0.65, 0.85], [-0.2 - wig, 1.06, 0.95], up) as V3;
    const face = withBlink(faceChange(DAVID_OUCH, DAVID_BLOW, blow), F, seed);
    return body({ at: MARK.S11, turn, F, seed, seated: true, hipsY: 0.95, lean: [0, -0.04], head: { turn: turn + 0.06 * Math.sin(t * 0.35), tilt: 0.1 * Math.sin(t * 0.5) * (1 - blow) }, handR, handL, face });
  }
  if (id === "S13") {   // at the window: looks out, then turns to camera with the idea smile
    const out = towards(MARK.S13, at("living", 8.8, -12)), turn = mixA(out, faceCam(MARK.S13, "S13"), 0.25 + 0.35 * ramp(t, 34, 46)), ht = mixA(out, faceCam(MARK.S13, "S13"), ramp(t, 30, 40));
    const face = withBlink(faceChange(DAVID_FOCUS, DAVID_IDEA, ramp(t, 32, 42)), F, seed);
    return body({ at: MARK.S13, turn, F, seed, head: { turn: ht, tilt: 0.06 }, handR: beat3(t, 40, REST_R, [0.45, 0.5, 0.2], [0.42, 1.55, 0.4], 66), handL: [-0.4, 0.95, 0.5], face, weight: -1 });
  }
  if (id === "S14") {   // hands the stack of cartons to the volunteer
    const turn = mixA(towards(MARK.S14d, MARK.S14v1), faceCam(MARK.S14d, "S14"), 0.6), give = ramp(t, 24, 40);
    const st = stackAt(F), off = toD(BOX.w / 2 + 0.015), y = st[1] + toD(0.08), let_ = give >= 0.55;
    const handR: V3 = !let_ ? [st[0] - off, y, st[2]] : bodyLocal([MARK.S14d[0], toD(0.6), MARK.S14d[1]], turn, 0.55, 0.8, 0.2), handL: V3 = !let_ ? [st[0] + off, y, st[2]] : beat3(t, 46, bodyLocal([MARK.S14d[0], toD(0.6), MARK.S14d[1]], turn, -0.5, 0.3, 0.1), bodyLocal([MARK.S14d[0], toD(0.6), MARK.S14d[1]], turn, -0.6, 0.6, 0.1), bodyLocal([MARK.S14d[0], toD(0.6), MARK.S14d[1]], turn, -0.6, 1.9, 0.2));
    return body({ at: MARK.S14d, turn, F, seed, lean: [0.1 * Math.sin(Math.PI * give), 0], head: { turn: faceCam(MARK.S14d, "S14"), tilt: 0.05 }, handR, handL, abs: { R: true, L: true }, face: withBlink(DAVID_PROUD, F, seed) });
  }
  if (id === "S15" || id === "S16") {   // S15: he waits by the picnic table (the swoop of T3 finds him there); S16: the paper lands in his hand
    const t0 = id === "S15" ? 0 : t;
    const turn = faceCam(MARK.S16d, "S16", 0.25), catchK = ramp(t0, 34, 42);
    const handR = beat3(t0, 38, bodyLocal([MARK.S16d[0], toD(0.6), MARK.S16d[1]], turn, 0.45, 0.6, 0.6), bodyLocal([MARK.S16d[0], toD(0.6), MARK.S16d[1]], turn, 0.5, 0.95, 0.75), atV("charity", PAPER_REST));
    return body({ at: MARK.S16d, turn, F, seed, head: { turn: turn - 0.2, tilt: 0.08 }, handR, handL: REST_L, abs: { R: true }, face: withBlink(faceChange(DAVID_IDEA, DAVID_PROUD, catchK), F, seed) });
  }
  // S17: climbs the airplane stairs, confident, one step every 12 frames; looks back at the lens
  const T = 12, k = t / T, i = Math.floor(k), q = k - i, s0 = 2 + i;
  const sx = toD(STAGE_X.airport + STAIRS.x);
  const tread = (j: number): number => toD(stepTop(j));
  const foot = (j: number, side: 1 | -1): Foot => ({ p: [sx - side * 0.17, tread(j) + 0.034, toD(stepZ(j)) + 0.1], heading: Math.PI });
  const swing = (a: number, b: number, side: 1 | -1, u: number): Foot => { const e = u * u * (3 - 2 * u), A = foot(a, side), B = foot(b, side), lift = 0.35 * Math.sin(Math.PI * u);
    return { p: [A.p[0], mix(A.p[1], B.p[1], e) + lift, mix(A.p[2], B.p[2], e)], heading: Math.PI, toe: 0.3 * Math.sin(Math.PI * u) }; };
  const lead = i % 2 === 0 ? 1 : -1;   // the foot that moves this step
  const footA = swing(s0 - 1, s0 + 1, lead as 1 | -1, q), footB = foot(s0, (-lead) as 1 | -1);
  const life = alive(F, seed), y = mix(tread(s0 - 1), tread(s0), q) + toD(STAIRS.rise) * 0.5 + 1.17 - 0.05 * Math.cos(Math.PI * 2 * q);
  const hips: V3 = [sx + 0.03 * Math.sin(Math.PI * k), y + life.breath, mix(toD(stepZ(s0 - 1)), toD(stepZ(s0)), q) + 0.15];
  const turn = Math.PI, swingA = Math.sin(Math.PI * k);
  return { hips, turn, lean: [0, -0.12], head: { turn: faceCam([hips[0], hips[2]], "S17"), tilt: 0.05 + life.ht },
    footR: lead > 0 ? footA : footB, footL: lead > 0 ? footB : footA, kneePoleR: [0, 0, -1], kneePoleL: [0, 0, -1],
    handR: bodyLocal(hips, turn, 0.6, 1.95 + 0.1 * swingA, 0.2), handL: [sx + toD(STAIRS.w / 2 + 0.06) - 0.12, y + 0.35 + 0.05 * swingA, hips[2] - 0.3], face: withBlink(DAVID_PROUD, F, seed) };
}
/** S16: where the paper rests in his palm (stage-local m) and its fall from above */
export const PAPER_REST: [number, number, number] = [10.45, 1.12, 1.52];
/** S14: the carton stack (centre of the bottom carton, D): with David, then in the volunteer's hands */
export const stackAt = (F: number): V3 => { const { t } = shotT("S14", F), give = ramp(t, 24, 40), a = atV("charity", [-0.28, 0.56, 0.6]), b = atV("charity", [0.36, 0.56, 0.28]);
  const p = mix3(a, b, give) as V3; p[1] += toD(0.07 * Math.sin(Math.PI * give) + 0.012 * Math.sin(F * 0.3)); return p; };

// ======================= CASHIER (S10) =======================
G("cashier", "hands up: shock", SHOT_F0[9] + 10);
export function cashierPose(F: number): Pose3 {
  const seed = 3, { t } = shotT("S10", F), turn = faceCam(MARK.S10, "S10", 0.2);
  const handR = beat3(t, 10, [0.45, 0.7, 0.3], [0.4, 0.5, 0.25], [0.55, 1.75, 0.45]), handL = beat3(t, 12, [-0.45, 0.7, 0.3], [-0.4, 0.5, 0.25], [-0.55, 1.7, 0.45]);
  const face = withBlink(faceChange({ ...CASHIER.face, eyes: "O" }, CASHIER_GASP, ramp(t, 6, 14)), F, seed);
  return body({ at: MARK.S10, turn, F, seed, lean: [0, -0.1 * ramp(t, 8, 16)], head: { turn: turn - 0.35 + 0.2 * ramp(t, 8, 18), tilt: -0.08 * ramp(t, 8, 16) + 0.02 * Math.sin(t * 0.7) }, handR, handL, face });
}

// ======================= VOLUNTEERS (S14, S15, S16) =======================
const volFace = [VOL1.face, VOL2.face, VOL3.face];
export function volPose(k: 0 | 1 | 2, F: number): Pose3 {
  const seed = 5 + k * 3, id = SHOTS[shotIndexOf(F)].id, { t } = shotT(id, F);
  if (id === "S14") {
    if (k === 0) { const turn = mixA(towards(MARK.S14v1, MARK.S14d), faceCam(MARK.S14v1, "S14"), 0.6), st = stackAt(F), off = toD(BOX.w / 2 + 0.015), got = ramp(t, 14, 26), y = st[1] + toD(0.08);
      const reach: V3 = bodyLocal([MARK.S14v1[0], toD(0.6), MARK.S14v1[1]], turn, 0.5, 0.75, 0.7);
      const handR: V3 = mix3(reach, [st[0] - off, y, st[2]], got) as V3, handL: V3 = mix3(bodyLocal([MARK.S14v1[0], toD(0.6), MARK.S14v1[1]], turn, -0.5, 0.75, 0.7), [st[0] + off, y, st[2]], got) as V3;
      return body({ at: MARK.S14v1, turn, F, seed, head: { turn: faceCam(MARK.S14v1, "S14"), tilt: -0.06 }, handR, handL, abs: { R: true, L: true }, face: withBlink(faceChange(VOL1.face, VOL_CHEER, ramp(t, 40, 48)), F, seed) }); }
    const turn = faceCam(MARK.S14v2, "S14"), wave = Math.sin(t * 0.45);
    return body({ at: MARK.S14v2, turn, F, seed, head: { turn, tilt: 0.08 * wave }, handR: beat3(t, 8, REST_R, [0.4, 0.6, 0.1], [0.55 + 0.15 * wave, 1.8, 0.2]), handL: [-0.4, 0.4, 0.2], face: withBlink(VOL_CHEER, F, seed) });
  }
  if (id === "S15") {   // seated at the picnic table, peeling happily, each at its own rhythm
    const p = MARK.S15v[k], turn = faceCam(p, "S15", (k - 1) * 0.08), j = Math.sin(t * (0.7 + 0.12 * k) + k);
    const toss = beat3((t + k * 17) % 34, 20, [0.26, 0.66, 0.92], [0.3, 0.75, 0.9], [0.15, 0.95, 1.2], 28, 0.1, 5);
    return body({ at: p, turn, F, seed, seated: true, hipsY: 0.96, floor: 0, lean: [0, 0.08], head: { turn: turn + 0.15 * Math.sin(t * 0.07 + k), tilt: 0.08 * Math.sin(t * 0.11 + k * 2) }, handR: toss, handL: [-0.28 + 0.04 * j, 0.66 + 0.04 * Math.abs(j), 0.92],
      face: withBlink(k === 1 ? VOL_CHEER : faceChange(volFace[k], VOL_CHEER, ramp(t, 20 + 10 * k, 28 + 10 * k)), F, seed) });
  }
  // S16: still seated at the picnic table (no jump across the T3 swoop), they wave behind him
  const p = MARK.S15v[k], turn = faceCam(p, "S16"), wave = Math.sin(t * 0.5 + k);
  return body({ at: p, turn, F, seed, seated: true, hipsY: 0.96, floor: 0, head: { turn, tilt: 0.08 * wave }, handR: beat3(t, 6 + 4 * k, REST_R, [0.4, 0.6, 0.1], [0.55 + 0.18 * wave, 1.85, 0.2]), handL: k === 1 ? beat3(t, 10, REST_L, [-0.4, 0.6, 0.1], [-0.55 - 0.18 * wave, 1.85, 0.2]) : REST_L, face: withBlink(VOL_CHEER, F, seed) });
}

// ======================= THE STAR (S19 through the screen, S20) =======================
export const TOWER_AT: [number, number, number] = [0.95, 0, -24.25];   // the carton tower he hugs (cinema stage-local, see sets.ts MT[6])
G("star", "hug", SHOT_F0[19] + 4); G("star", "wink", SHOT_F0[19] + 44);
export function starPose(F: number): Pose3 {
  const seed = 9, t = F - SHOT_F0[19], turn = faceCam(MARK.S20, "S20", -0.45), hug = ramp(t, -2, 8);
  const front = toD(TOWER_AT[2] + BOX.d / 2 + 0.02), left = toD(STAGE_X.cinema + TOWER_AT[0] - BOX.w / 2 - 0.02);
  const handL: V3 = mix3(bodyLocal([MARK.S20[0], toD(0.6), MARK.S20[1]], turn, -0.5, 0.4, 0.2), [left + 0.35, toD(1.28), front], hug) as V3;
  const handR: V3 = mix3(bodyLocal([MARK.S20[0], toD(0.6), MARK.S20[1]], turn, 0.5, 0.4, 0.2), [left + 0.1, toD(1.62) + 0.03 * Math.sin(t * 0.25), front + 0.05], hug) as V3;
  const face = withBlink(faceChange(STAR_HUG, STAR_WINK, ramp(t, 40, 48)), F, seed);
  return body({ at: MARK.S20, turn, F, seed, lean: [0.1 * hug, 0], head: { turn: faceCam(MARK.S20, "S20"), tilt: -0.14 * hug - 0.1 * ramp(t, 42, 50) }, handR, handL, abs: { R: true, L: true }, face });
}

// ======================= who is where =======================
function shotIndexOf(F: number) { let i = 0; while (i + 1 < SHOT_F0.length && F >= SHOT_F0[i + 1]) i++; return i; }
const span = (a: string, b = a): [number, number] => [SHOT_F0[SHOTS.findIndex((s) => s.id === a)], shotEnd(SHOTS.findIndex((s) => s.id === b))];
export type Actor = { id: string; cast: CastMember; span: [number, number]; pose: (f: number) => Pose3; focus?: boolean };
const A = (cast: CastMember, sp: [number, number], pose: (f: number) => Pose3, id = cast.id): Actor => ({ id, cast, span: sp, pose });
export const ACTORS: Actor[] = [
  A(DAVID, span("S01", "S03"), davidPose), A(DAVID, span("S05"), davidPose), A(DAVID, span("S07", "S09"), davidPose), A(DAVID, span("S11", "S14"), davidPose), A(DAVID, span("S15", "S17"), davidPose),
  A(CASHIER, span("S10"), cashierPose),
  A(VOL1, span("S14", "S16"), (f) => volPose(0, f), "vol1"), A(VOL2, span("S14", "S16"), (f) => volPose(1, f), "vol2"), A(VOL3, span("S15", "S16"), (f) => volPose(2, f), "vol3"),
  A(STAR, span("S19", "S20"), starPose),
];
export const actorsAt = (F: number) => ACTORS.filter((a) => F >= a.span[0] && F <= a.span[1]);
export const POSES: Record<string, (f: number) => Pose3> = { david: davidPose, cashier: cashierPose, vol1: (f) => volPose(0, f), vol2: (f) => volPose(1, f), vol3: (f) => volPose(2, f), star: starPose };

/** the solved joints of an actor at frame F (D), with the camera of that frame (as Pudding.tsx solves them) */
export const jointsOf = (pose: (f: number) => Pose3, F: number) => { const p = cardPose(pose, F), cD = camD(F), T = tiltOf(p, cD), cL = T.toLocal(cD);
  return T.joints(solvePose(p, new THREE.Vector3(cL[0] - p.hips[0], cL[1] - p.hips[1] - 1.5, cL[2] - p.hips[2]).normalize())); };

// ======================= every card, every frame (RULES.md §4: rigid head, high-angle tilt) =======================
/** the camera of frame F in group D */
export const camD = (F: number): V3 => { const c = camAt(F).pos; return [toD(c[0]), toD(c[1]), toD(c[2])]; };
export const CARD = { offMax: 0.5, offPull: 0.9, backFrom: 1.6, backTo: 2.4, e0: 0.35, k: 0.5, tiltMax: 0.35 };
/** RIGID HEAD: the head is one disc on the neck pivot — no dx/dy offset ever (it slid the head off the neck and out of its hair cap), the
 *  only head motion is turn + tilt (a roll about the chin). While the camera swings round a card, the head follows the lens so it is never
 *  more than CARD.offMax off it (the 2.5D face layer squashes its features 1 − 0.5·sin(off): ≤ 0.5 rad keeps that ≥ 0.76 and steady);
 *  a deliberate back-to-camera look (|off| ≥ backTo) is left alone, with a smooth taper in between. */
export const cardPose = (pose: (f: number) => Pose3, F: number): Pose3 => {
  const p = pose(F), cD = camD(F), h = p.head ?? {}, h0 = h.turn ?? p.turn;
  const rel = wrap(h0 - Math.atan2(cD[0] - p.hips[0], cD[2] - p.hips[2])), a = Math.abs(rel);
  const pull = Math.min(Math.max(0, a - CARD.offMax), CARD.offPull) * (1 - ramp(a, CARD.backFrom, CARD.backTo));
  return { ...p, head: { ...h, turn: h0 - Math.sign(rel) * pull, dx: 0, dy: 0 } };
};
/** HIGH-ANGLE TILT: above CARD.e0 of camera elevation (seen from the head) the whole card leans back towards the lens about the floor
 *  between its feet, k·(e − e0) up to tiltMax, so a high or top-down camera never sees a flattened head. The rotation axis is horizontal
 *  and square to the camera's azimuth, so the head still turns the same way; the card is built for the camera brought into its own
 *  tilted frame (toLocal), so the face, ring and skin face the real lens exactly. */
export const tiltOf = (p: Pose3, cD: V3) => {
  const piv = new THREE.Vector3((p.footR.p[0] + p.footL.p[0]) / 2, Math.max(0, Math.min(p.footR.p[1], p.footL.p[1]) - 0.034), (p.footR.p[2] + p.footL.p[2]) / 2);
  const dx = cD[0] - p.hips[0], dz = cD[2] - p.hips[2], dh = Math.hypot(dx, dz) || 1e-6, e = Math.atan2(cD[1] - (p.hips[1] + 1.5), dh);
  const angle = Math.min(CARD.tiltMax, Math.max(0, CARD.k * (e - CARD.e0)));
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / dh, 0, -dx / dh), angle), qi = q.clone().invert();
  const toWorld = (v: THREE.Vector3) => v.clone().sub(piv).applyQuaternion(q).add(piv);
  const toLocal = (c: V3): V3 => { const v = new THREE.Vector3(...c).sub(piv).applyQuaternion(qi).add(piv); return [v.x, v.y, v.z]; };
  const joints = (j: Joints): Joints => {
    const o = { ...j } as Record<string, unknown>;
    for (const [k, v] of Object.entries(j)) if (v instanceof THREE.Vector3) o[k] = k === "headAxis" || k === "front" || k === "right" ? v.clone().applyQuaternion(q) : toWorld(v);
    const sp = j.spine; o.spine = (t: number) => { const s = sp(t); return { p: toWorld(s.p), tan: s.tan.clone().applyQuaternion(q) }; };
    return o as unknown as Joints;
  };
  return { angle, q, qi, piv, toWorld, toLocal, joints };
};
export const headOf = (who: string, F: number): [number, number, number] => toM(jointsOf(POSES[who], F).head);

// ---------- the face is shaded by the light AS SEEN BY THE TURNED HEAD ----------
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const headOffCamera = (headTurn: number, head: V3, cam: V3) => { const toCam = Math.atan2(cam[0] - head[0], cam[2] - head[2]); let d = headTurn - toCam;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
export const faceLight = (headTurn: number, head: V3, cam: V3, lamp: V3): V3 => {
  const raw = norm(sub(lamp, head)), d = headOffCamera(headTurn, head, cam);
  return rotY(raw, -d).map((x) => Math.round(x * 100) / 100) as V3;
};
export { inShot, mix };
