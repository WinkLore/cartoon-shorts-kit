// test-01 · ACTING: pure frame-based character poses (no Three.js scene state).
// Same frame in -> exact same pose out. Used by both Test01.tsx and checks.ts.
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, talk, blinkAt, faceChange, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { APPRENTICE, FACES, SMITH, SMITH_HATLESS, SPECTATORS } from "./cast";
import {
  BARREL_A, BEATS, D_SCALE, POS_A, POS_B, POS_C, SMITH_LINE_1, SMITH_LINE_2, m2D, placeAt,
} from "./layout";

/** Hand ball radius in metres (DIM.hand 0.08 D * D_SCALE) */
export const HAND_R = 0.08 * D_SCALE;
const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);

type Stance = {
  at: [number, number];
  turn: number;
  weight?: 1 | -1;
  open?: number;
  lean?: [number, number];
  bend?: [number, number];
  head?: Pose3["head"];
  handR: V3;
  handL: V3;
  handRAt?: V3;
  handLAt?: V3;
  elbowR?: V3;
  elbowL?: V3;
  face: Face;
};

const FREE_TOE = 0.42;
const FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);

/** Asymmetric planted stance: support foot flat on floor (0.034 D), free foot resting on its toe tip */
export function stance(o: Stance): Pose3 {
  const g = o.turn, w = o.weight ?? 1;
  const c = local([o.at[0], 1.21, o.at[1]], g, 0.1 * w, 0, 0);
  const floor: V3 = [o.at[0], 0.034, o.at[1]];
  const support = { p: local(floor, g, 0.28 * w, 0, 0), heading: g - 0.55 * w };
  const free = { p: local(floor, g, -(0.34 + (o.open ?? 0)) * w, FREE_TOE_LIFT, 0.20), heading: g + 0.5 * w, toe: FREE_TOE };
  const kneeA = dl(g, 0.85 * w, 0, 0.45);
  const kneeB = dl(g, -0.25 * w, 0, 1.0);
  return {
    hips: c,
    turn: g,
    lean: o.lean,
    bend: o.bend,
    head: o.head,
    footR: w > 0 ? support : free,
    footL: w > 0 ? free : support,
    kneePoleR: w > 0 ? kneeA : kneeB,
    kneePoleL: w > 0 ? kneeB : kneeA,
    handR: o.handRAt ?? local(c, g, ...o.handR),
    handL: o.handLAt ?? local(c, g, ...o.handL),
    elbowPoleR: o.elbowR ?? dl(g, 1, -0.25, -0.35),
    elbowPoleL: o.elbowL ?? dl(g, -1, -0.25, -0.35),
    face: o.face,
  };
}

const speaking = (base: Face, f: number, words: { t: string; f0: number; f1: number }[]): Face => {
  const s = talk(f, words);
  return s.talking ? { ...base, mouth: "talk", talk: s.mouth } : base;
};

/** Exact grip point on Place A oak barrel rim (in D space) for hand-contact verification */
export const BARREL_A_RIM_HAND: V3 = [
  m2D(BARREL_A.at[0] - BARREL_A.radius * 0.84),
  m2D(BARREL_A.height + HAND_R + 0.001),
  m2D(BARREL_A.at[1] - 0.08),
];

// =========================================================================
// APPRENTICE WALK PLAN (Place C dawn entry f619..f678)
// =========================================================================
const C_FROM = D2(POS_C.apprenticeFrom);
const C_TO = D2(POS_C.apprenticeTo);
const C_HEAD = Math.atan2(C_TO[0] - C_FROM[0], C_TO[1] - C_FROM[1]);
const C_STEPS = 6;
const C_STRIDE = (Math.hypot(C_TO[0] - C_FROM[0], C_TO[1] - C_FROM[1]) - 0.07) / (C_STEPS - 1);
export const APPRENTICE_WALK_C: StepPlan = {
  f0: BEATS.s07Dawn,
  origin: C_FROM,
  heading: C_HEAD,
  L: C_STRIDE,
  width: 0.16,
  steps: C_STEPS,
  height: 1.21,
  drop: 0.12,
};
export const WALK_C_END = BEATS.s07Dawn + Math.ceil(C_STEPS * 10.6);

// =========================================================================
// APPRENTICE POSE (pure function of F)
// =========================================================================
export function apprenticePose(F: number): Pose3 {
  const place = placeAt(F);
  const breathe = 0.014 * Math.sin(F * 0.14);

  // Place A Day (f0..413): stands left of icy water barrel, left hand anchored on barrel rim, right hand dipping blowpipe
  if (place === "shopDay" && F < BEATS.s05Night) {
    const turn = 0.35;
    const dip = ramp(F, 2, 20);
    const wince = ramp(F, BEATS.s03Turn, BEATS.s03Turn + 8) * (1 - ramp(F, BEATS.s04Mock + 45, BEATS.s04Mock + 58));
    let face = faceChange(FACES.appSmug, FACES.appStartled, ramp(F, 20, 28) * (1 - ramp(F, 72, 84)));
    face = faceChange(face, FACES.appWince, wince);
    face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(F, [65, 195, 340])) };
    const handR: V3 = [0.62, 0.54 - 0.08 * dip + breathe, 0.48];
    return stance({
      at: D2(POS_A.apprentice),
      turn,
      weight: -1,
      open: 0.08,
      lean: [0.05 * dip, 0.04],
      head: { turn: mix(0.12, 0.35, ramp(F, BEATS.s02Reveal, BEATS.s02Reveal + 16)), tilt: -0.06 * wince, dy: breathe },
      handR,
      handL: [-0.45, 0.42, 0.15],
      handLAt: BARREL_A_RIM_HAND,
      face,
    });
  }

  // Place A Loop (f1706..1819): apprentice peeks smugly near GLASS SHOP doorway watching humbled smith!
  if (place === "shopDay") {
    const turn = 0.22;
    const face: Face = { ...FACES.appGrin, blink: blinkAt(F, [1755]) };
    return stance({
      at: D2(POS_A.apprenticePeek),
      turn,
      weight: 1,
      lean: [0.08, 0.04],
      head: { turn: 0.18, tilt: 0.06, dy: breathe },
      handR: [0.46, 0.36 + breathe, 0.18],
      handL: [-0.42, 0.44 + breathe, 0.14],
      face,
    });
  }

  // Place B Midnight Furnace (f414..618): melts 3 glowing blobs, startled on pop, smiles on clear teardrop
  if (place === "furnaceNight") {
    const turn = 0.28;
    const popK = ramp(F, BEATS.nightPop, BEATS.nightPop + 5) * (1 - ramp(F, BEATS.nightPop + 20, BEATS.nightPop + 30));
    const smileK = ramp(F, BEATS.nightPop + 28, BEATS.nightPop + 38);
    let face = faceChange(FACES.appFocus, FACES.appStartled, popK);
    face = faceChange(face, FACES.appGrin, smileK);
    face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(F, [450, 565])) };
    const workWave = 0.16 * Math.sin((F - BEATS.s05Night) * 0.11);
    return stance({
      at: D2(POS_B.apprentice),
      turn,
      weight: 1,
      open: 0.10,
      lean: [0.06 - 0.12 * popK, 0.05],
      head: { turn: 0.14, tilt: -0.10 * popK, dy: breathe + 0.04 * popK },
      handR: [0.56, 0.52 + workWave * 0.4, 0.42],
      handL: [-0.42, 0.56 - workWave * 0.5, 0.32],
      face,
    });
  }

  // Place C Dawn Courtyard (f619..1114 and f1442..1705)
  // Sub-phase 1: walks cleanly in from left (f619..WALK_C_END)
  if (F <= WALK_C_END) {
    const w = stepWalk(APPRENTICE_WALK_C, F);
    const turn = mix(C_HEAD, 0.25, ramp(F, WALK_C_END - 6, WALK_C_END));
    const sw = 0.26 * w.forwardR;
    return {
      hips: w.hips,
      turn,
      lean: [0, 0.04 * w.env],
      footR: w.footR,
      footL: w.footL,
      handR: local(w.hips, turn, 0.46, 0.42, 0.24 - sw * 0.4),
      handL: local(w.hips, turn, -0.46, 0.32, 0.14 + sw),
      elbowPoleR: dl(turn, 1, -0.25, -0.35),
      elbowPoleL: dl(turn, -1, -0.25, -0.35),
      kneePoleR: dl(turn, 0.2, 0, 1),
      kneePoleL: dl(turn, -0.2, 0, 1),
      head: { turn: 0.12, dy: 0 },
      face: { ...FACES.appFocus, blink: blinkAt(F, [645]) },
    };
  }

  // Sub-phase 2: standing left of anvil — sets teardrop (S08), stays smug through hammer slam (S10–S13), pinches tail (S18–S19)!
  const turn = 0.34;
  const setReach = ramp(F, BEATS.s08Sets, BEATS.s08Sets + 14) * (1 - ramp(F, BEATS.s08Sets + 28, BEATS.s08Sets + 42));
  const pinchReach = ramp(F, BEATS.s18Pinches, BEATS.s18Pinches + 16) * (1 - ramp(F, BEATS.bigBlast + 4, BEATS.bigBlast + 18));
  const blastReact = ramp(F, BEATS.bigBlast, BEATS.bigBlast + 6) * (1 - ramp(F, BEATS.bigBlast + 36, BEATS.bigBlast + 54));

  const restR: V3 = [0.46, 0.42 + breathe, 0.22];
  const anvilR: V3 = [0.95, 0.68, 0.45];
  const handR = mix3(mix3(restR, anvilR, setReach), [0.92, 0.66, 0.40], pinchReach);
  const handL: V3 = [-0.46, 0.38 + breathe + 0.14 * blastReact, 0.16];

  let face = faceChange(FACES.appSmug, FACES.appGrin, ramp(F, BEATS.s12Bounces, BEATS.s12Bounces + 10));
  face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(F, [735, 895, 1060, 1485])) };

  return stance({
    at: C_TO,
    turn,
    weight: 1,
    open: 0.08,
    lean: [0.16 * (setReach + pinchReach) - 0.12 * blastReact, 0.03],
    head: { turn: mix(0.24, 0.08, pinchReach), tilt: 0.06 * pinchReach - 0.08 * blastReact, dy: breathe },
    handR,
    handL,
    face,
  });
}

// =========================================================================
// MASTER BLACKSMITH POSE (pure function of F)
// =========================================================================
export function smithPose(F: number): Pose3 {
  const place = placeAt(F);
  const breathe = 0.015 * Math.sin(F * 0.13 + 1.1);

  // Place A Day (f0..413): smug rival -> tips hat & laughs loudly -> speaks line 1 ("Your tiny tadpole dies instantly!")
  if (place === "shopDay" && F < BEATS.s05Night) {
    const turn = -0.38;
    const laughOn = ramp(F, BEATS.s04Mock + 12, BEATS.s04Mock + 22) * (1 - ramp(F, BEATS.smithLine1Start - 4, BEATS.smithLine1Start + 2));
    const tipHat = ramp(F, BEATS.s04Mock, BEATS.s04Mock + 10) * (1 - ramp(F, BEATS.s04Mock + 24, BEATS.s04Mock + 34));
    const point = ramp(F, BEATS.smithLine1Start - 6, BEATS.smithLine1Start + 4);
    const laughBob = laughOn * Math.sin(F * 0.95) * 0.08;

    let face = faceChange(SMITH.face, FACES.smithLaugh, laughOn);
    face = speaking(face, F, SMITH_LINE_1);
    face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(F, [140, 260, 390])) };

    const handL = mix3([-0.52, 0.36 + breathe, 0.22], [-0.36, 1.56, 0.26], tipHat);
    const handR = mix3([0.52, 0.42 + breathe, 0.20], [-0.62, 0.92, 0.65], point);
    return stance({
      at: D2(POS_A.smith),
      turn,
      weight: 1,
      open: 0.12,
      lean: [-0.05 * laughOn, -0.06 * laughOn],
      head: { turn: -0.18, tilt: 0.07 * laughOn, dy: laughBob + breathe },
      handR,
      handL,
      face,
    });
  }

  // Place A Loop (f1706..1819): HATLESS humbled smith stands at apprentice's f0 spot holding blowpipe nervously!
  if (place === "shopDay") {
    const turn = 0.35;
    const dip = ramp(F, BEATS.s20Loop + 25, BEATS.s20Loop + 65);
    const tremble = 0.018 * Math.sin(F * 1.4);
    const face: Face = { ...FACES.smithNervous, blink: blinkAt(F, [1740, 1795]) };
    return stance({
      at: D2(POS_A.smithLoop),
      turn,
      weight: -1,
      open: 0.08,
      lean: [0.06 * dip, 0.05],
      head: { turn: 0.14, tilt: -0.05 + tremble, dy: breathe },
      handR: [0.68 + tremble, 0.72 - 0.16 * dip + breathe, 0.45],
      handL: [-0.45, 0.42, 0.15],
      handLAt: BARREL_A_RIM_HAND,
      face,
    });
  }

  // Place C Dawn Courtyard (f619..1114 and f1442..1705)
  const turn = -0.34;
  const hoist = ramp(F, BEATS.s09Hoist, BEATS.s09Hoist + 26);
  const slam = ramp(F, BEATS.s10Slam, BEATS.hammerImpact);
  const rebound = ramp(F, BEATS.s12Bounces - 2, BEATS.s12Bounces + 14);
  const settle = ramp(F, BEATS.s13Question - 6, BEATS.s13Question + 12);
  const blast = ramp(F, BEATS.bigBlast, BEATS.bigBlast + 8);

  const restR: V3 = [0.54, 0.42 + breathe, 0.22];
  const restL: V3 = [-0.52, 0.40 + breathe, 0.24];
  let handR: V3 = restR;
  let handL: V3 = restL;
  let leanX = 0;

  if (F >= BEATS.s09Hoist && F < BEATS.s14Well) {
    const highR: V3 = [0.22, 1.72, 0.25];
    const highL: V3 = [-0.24, 1.66, 0.28];
    const downR: V3 = [-0.42, 0.78, 0.56];
    const downL: V3 = [-0.62, 0.72, 0.52];
    const upBounceR: V3 = [0.42, 1.24, 0.24];
    const upBounceL: V3 = [-0.28, 1.18, 0.28];
    handR = mix3(mix3(mix3(mix3(restR, highR, hoist), downR, slam), upBounceR, rebound), restR, settle);
    handL = mix3(mix3(mix3(mix3(restL, highL, hoist), downL, slam), upBounceL, rebound), restL, settle);
    leanX = 0.12 * hoist - 0.34 * slam + 0.28 * rebound * (1 - settle);
  } else if (F >= BEATS.s17Tail) {
    // Leans in squinting at tail -> blown backward in shock on bigBlast!
    const squint = ramp(F, BEATS.s17Tail, BEATS.s18Pinches + 10) * (1 - blast);
    handR = mix3(restR, [0.82, 1.18, 0.15], blast);
    handL = mix3(restL, [-0.74, 1.22, 0.15], blast);
    leanX = -0.14 * squint + 0.32 * blast;
  }

  // Face progression across Place C
  let face: Face = SMITH.face;
  if (F >= BEATS.s09Hoist && F < BEATS.s10Slam) face = speaking(FACES.smithFury, F, SMITH_LINE_2);
  else if (F >= BEATS.s10Slam && F < BEATS.s11Clears) face = FACES.smithSlam;
  else if (F >= BEATS.s11Clears && F < BEATS.s12Bounces) face = faceChange(FACES.smithSlam, FACES.smithBlank, ramp(F, BEATS.s11Clears, BEATS.s11Clears + 10));
  else if (F >= BEATS.s12Bounces && F < BEATS.s14Well) face = faceChange(FACES.smithBlank, FACES.smithShock, ramp(F, BEATS.s12Bounces, BEATS.s12Bounces + 8));
  else if (F >= BEATS.s17Tail && F < BEATS.bigBlast) face = { ...FACES.appFocus, eyes: "line" };
  else if (F >= BEATS.bigBlast) face = FACES.smithShock;

  const rattle = F >= BEATS.s12Bounces && F < BEATS.s12Bounces + 24 ? Math.sin(F * 2.1) * 0.05 : 0;
  face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(F, [660, 940, 1080, 1480])) };

  return stance({
    at: D2(POS_C.smith),
    turn,
    weight: -1,
    open: 0.12,
    lean: [leanX, 0.03 * blast],
    head: { turn: -0.18, tilt: rattle + 0.14 * blast, dy: breathe + 0.05 * blast },
    handR,
    handL,
    face,
  });
}

// =========================================================================
// COURTYARD SPECTATORS (Place C chain reaction — #3 stays sleepy/unmoved!)
// =========================================================================
export function spectatorPose(idx: number, F: number): Pose3 {
  const member = SPECTATORS[idx];
  const at = D2(POS_C.spectators[idx]);
  const turn = idx === 2 ? -0.18 : 0.16;
  const breathe = 0.012 * Math.sin(F * 0.12 + idx * 1.7);

  // Spectator #3 (idx === 2): the comedy gag — never reacts to the hammer or explosion!
  if (idx === 2) {
    return stance({
      at,
      turn,
      weight: 1,
      head: { turn: -0.05, tilt: 0.04, dy: breathe },
      handR: [0.42, 0.34 + breathe, 0.16],
      handL: [-0.42, 0.34 + breathe, 0.16],
      face: { ...member.face, blink: blinkAt(F, [700, 910, 1590]) },
    });
  }

  // Chain reaction lag (+2 f for #1, +5 f for #2)
  const lag = idx * 3 + 2;
  const shock1 = ramp(F, BEATS.s12Bounces + lag, BEATS.s12Bounces + lag + 7) * (1 - ramp(F, BEATS.s13Question + 30, BEATS.s13Question + 45));
  const shock2 = ramp(F, BEATS.bigBlast + lag, BEATS.bigBlast + lag + 6);
  const shock = Math.max(shock1, shock2);

  const face = faceChange(member.face, FACES.specShock, shock);
  return stance({
    at,
    turn,
    weight: idx === 0 ? 1 : -1,
    lean: [0, -0.12 * shock],
    head: { turn: idx === 0 ? 0.15 : 0.06, tilt: -0.08 * shock, dy: breathe + 0.05 * shock },
    handR: mix3([0.44, 0.38 + breathe, 0.16], [0.68, 1.32, 0.25], shock),
    handL: mix3([-0.44, 0.38 + breathe, 0.16], [-0.68, 1.28, 0.25], shock),
    face: { ...face, blink: Math.max(face.blink ?? 0, blinkAt(F, [680 + idx * 30, 1020 + idx * 25])) },
  });
}

export interface ActiveActor { id: string; pose: Pose3; style: Style3 }

/** Returns all characters visible in the active place at frame F */
export function activeCast(F: number): ActiveActor[] {
  const place = placeAt(F);
  if (place === "cutaway") return [];
  if (place === "furnaceNight") {
    return [{ id: "apprentice", pose: apprenticePose(F), style: APPRENTICE.style }];
  }
  if (place === "shopDay") {
    const isLoop = F >= BEATS.s20Loop;
    return [
      { id: "apprentice", pose: apprenticePose(F), style: APPRENTICE.style },
      { id: "smith", pose: smithPose(F), style: isLoop ? SMITH_HATLESS.style : SMITH.style },
    ];
  }
  // Place C: Dawn Courtyard — smith loses hat right as flyingHatC launches!
  const smithStyle = F >= BEATS.bigBlast + 4 ? SMITH_HATLESS.style : SMITH.style;
  return [
    { id: "apprentice", pose: apprenticePose(F), style: APPRENTICE.style },
    { id: "smith", pose: smithPose(F), style: smithStyle },
    ...SPECTATORS.map((s, i) => ({ id: s.id, pose: spectatorPose(i, F), style: s.style })),
  ];
}
