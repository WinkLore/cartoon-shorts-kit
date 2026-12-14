// test-01 · LAYOUT: single source of truth for world coordinates, prop dimensions, word-anchored beats, and pure camera path.
// Both the 3D scene and checks.ts read the exact same numbers.
import { WORDS_EN } from "./words_data";

export const WIDTH = 1080, HEIGHT = 1920, FPS = 30;
/** Total frames matching prepped voice_en.wav (60.62 s @ 30 fps) */
export const FRAMES = 1819;
/** Character scale: 1 D (head width) = 0.50 m */
export const D_SCALE = 0.5;
export const m2D = (m: number) => m / D_SCALE;
export const D2m = (d: number) => d * D_SCALE;

export type V3 = [number, number, number];
export type PlaceId = "shopDay" | "furnaceNight" | "courtyardDawn" | "cutaway";

/** 4 distinct sets spaced 200 m apart on +X so place transitions are clean cuts/cross-fades */
export const PLACE_X: Record<PlaceId, number> = {
  shopDay: 0,
  furnaceNight: 200,
  courtyardDawn: 400,
  cutaway: 600,
};

/** Exact frame for a word index in WORDS_EN */
export const wf = (idx: number) => Math.round((WORDS_EN[Math.min(WORDS_EN.length - 1, Math.max(0, idx))]?.a ?? 0) * FPS);
export const wfEnd = (idx: number) => Math.round((WORDS_EN[Math.min(WORDS_EN.length - 1, Math.max(0, idx))]?.b ?? 0) * FPS);

/** Word-anchored beats (bound directly to words_en.json) */
export const BEATS = {
  // Place A: Glass Shop Day (S01–S04)
  hookDrop: wf(1),          // "dropped" (f4)
  macroSplash: 24,          // < f40 scale jump!
  s02Reveal: wf(14),        // "You" (f112)
  s03Turn: wf(29),          // "But" (f226)
  s04Mock: wf(37),          // "The" (f295)
  smithLine1Start: wf(45),  // "Your"
  smithLine1End: wfEnd(49), // "instantly"

  // Place B: Midnight Glass Furnace (S05–S06)
  s05Night: wf(51),         // "Still" (f414) — 6 f cross-fade
  s06Melts: wf(61),         // "He" (f500)
  nightPop: wf(67),         // "drops"

  // Place C: Dawn Forge Courtyard (S07–S13)
  s07Dawn: wf(76),          // "At" (f619) — 6 f cross-fade
  s08Sets: wf(83),          // "He" (f683)
  s09Hoist: wf(92),         // "Then" (f755)
  smithLine2Start: wf(100), // "Say"
  smithLine2End: wfEnd(104),// "shop"
  s10Slam: wf(105),         // "Then" (f863)
  hammerImpact: wf(107),    // "slams" (f877)
  s11Clears: wf(112),       // "And" (f920)
  s12Bounces: wf(118),      // "The" (f979)
  s13Question: wf(127),     // "But" (f1054)

  // Place D: Inside the Teardrop X-Ray Cutaway (S14–S16)
  s14Well: wf(134),         // "Well" (f1115)
  s15Cools: wf(148),        // "As" (f1226)
  s16Squeezes: wf(163),     // "That" (f1340)

  // Place C: Tail Macro + Big Exaggeration Climax (S17–S19)
  s17Tail: wf(176),         // "Yet" (f1442)
  s18Pinches: wf(183),      // "So" (f1499)
  stillStart: wf(187),      // "tail" -> 10 f stillness hold right before explosion
  s19Instantly: wf(192),    // "Instantly" (f1569)
  bigBlast: wf(196),        // "blasts" (f1596) — BIG EXAGGERATION peak!
  hatSkyward: wf(209),      // "skyward"

  // Place A: Loop Ending (S20)
  s20Loop: wf(210),         // "Now" (f1706)
} as const;

/** Quoted speech word arrays for mouth animation (only on the 2 blacksmith lines, both < 72%) */
export const SMITH_LINE_1 = WORDS_EN.slice(45, 50).map((w) => ({ t: w.w, f0: Math.round(w.a * FPS), f1: Math.round(w.b * FPS) }));
export const SMITH_LINE_2 = WORDS_EN.slice(100, 105).map((w) => ({ t: w.w, f0: Math.round(w.a * FPS), f1: Math.round(w.b * FPS) }));

/** Shared prop geometry constants (in local metres within each place) */
export const BARREL_A = { at: [0.0, 0.0] as [number, number], radius: 0.42, height: 0.88 };
export const barrelRadiusA = (h: number) => BARREL_A.radius * (0.9 + 0.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, h / BARREL_A.height))));

export const BARREL_B = { at: [0.75, 0.25] as [number, number], radius: 0.40, height: 0.84 };
export const ANVIL_C = { at: [0.0, 0.0] as [number, number], width: 0.92, height: 0.90, depth: 0.48 };

/** Character stage positions (local XZ in metres inside each place) */
export const POS_A = {
  apprentice: [-0.88, -0.18] as [number, number],
  smith: [1.22, -0.35] as [number, number],
  // S20 loop: hatless smith stands right where the apprentice stood in f0!
  smithLoop: [-0.88, -0.18] as [number, number],
  apprenticePeek: [-2.15, -1.65] as [number, number],
};

export const POS_B = {
  apprentice: [-0.45, 0.10] as [number, number],
};

export const POS_C = {
  apprenticeFrom: [-2.75, -0.25] as [number, number],
  apprenticeTo: [-0.98, -0.10] as [number, number],
  smith: [1.06, -0.12] as [number, number],
  spectators: [
    [-2.45, -2.15] as [number, number],
    [-0.95, -2.35] as [number, number],
    [2.25, -2.10] as [number, number],
  ],
};

/** Active place at frame F */
export function placeAt(F: number): PlaceId {
  if (F < BEATS.s05Night) return "shopDay";
  if (F < BEATS.s07Dawn) return "furnaceNight";
  if (F < BEATS.s14Well) return "courtyardDawn";
  if (F < BEATS.s17Tail) return "cutaway";
  if (F < BEATS.s20Loop) return "courtyardDawn";
  return "shopDay";
}

/** Exact declared camera cuts (11 cuts <= 12 limit) */
export const CUTS: number[] = [
  BEATS.macroSplash,  // 1: f24 macro before f40
  BEATS.s02Reveal,    // 2: f112 reveal pull-back
  BEATS.s04Mock,      // 3: f295 low angle on mocking smith
  BEATS.s05Night,     // 4: f414 cross-fade to midnight furnace (x=200)
  BEATS.s07Dawn,      // 5: f619 cross-fade to dawn courtyard (x=400)
  BEATS.s09Hoist,     // 6: f755 low angle on smith hoisting hammer
  BEATS.s10Slam,      // 7: f863 hammer slam & smoke clear
  BEATS.s12Bounces,   // 8: f979 rebound + tight question close-up
  BEATS.s14Well,      // 9: f1115 cutaway chamber (x=600)
  BEATS.s17Tail,      // 10: f1442 tail macro + big exaggeration climax
  BEATS.s20Loop,      // 11: f1706 loop back to Place A (x=0)
];

export interface Shot { pos: V3; target: V3; fov: number; roll: number }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const off = (p: V3, ox: number): V3 => [p[0] + ox, p[1], p[2]];

/** Exact starting camera frame (used at both F=0 and F=FRAMES for seamless loop) */
const F0_SHOT: Shot = {
  pos: [-0.28, 1.18, 2.38],
  target: [-0.36, 1.04, -0.08],
  fov: 87.7,
  roll: 0,
};

/** Pure camera function of frame F (world space in metres). Continuous drift, intentional pushes, 11 declared cuts, exact loop at F=FRAMES. */
export function shortCam(F: number): Shot {
  const f = clamp(F, 0, FRAMES);

  // Shot 0 (f0..23): Hook — medium apprentice + glowing rod + icy barrel, moving from f0!
  if (f < BEATS.macroSplash) {
    const t = f / BEATS.macroSplash;
    return {
      pos: lerp3(F0_SHOT.pos, [-0.14, 1.14, 2.02], t),
      target: lerp3(F0_SHOT.target, [-0.22, 1.00, -0.04], t),
      fov: lerp(87.7, 86.2, t),
      roll: 0.4 * Math.sin(Math.PI * t),
    };
  }

  // Shot 1 (f24..111): Scale jump < f40! Close macro on molten drop hitting icy water -> smooth rise to apprentice face
  if (f < BEATS.s02Reveal) {
    const t = (f - BEATS.macroSplash) / (BEATS.s02Reveal - BEATS.macroSplash);
    const rise = smooth((t - 0.25) / 0.75);
    const mac = lerp3([0.82, 1.14, 1.04], [0.64, 1.08, 0.88], clamp(t / 0.25));
    return {
      pos: t < 0.25 ? mac : lerp3([0.64, 1.08, 0.88], [-0.46, 1.38, 1.64], rise),
      target: t < 0.25 ? lerp3([0.0, 0.88, 0.0], [-0.04, 0.84, 0.0], clamp(t / 0.25)) : lerp3([-0.04, 0.84, 0.0], [-0.84, 1.24, -0.18], rise),
      fov: lerp(98.0, 86.0, t),
      roll: -0.6 * Math.sin(Math.PI * t),
    };
  }

  // Shot 2 (f112..294): Context ("You see") reveal pull-back across glass shop & forge alley, then push toward smith & barrel
  if (f < BEATS.s04Mock) {
    const t = (f - BEATS.s02Reveal) / (BEATS.s04Mock - BEATS.s02Reveal);
    const pMid: V3 = [0.45, 1.58, 4.75];
    const pos = t < 0.45 ? lerp3([1.85, 1.38, 3.85], pMid, t / 0.45) : lerp3(pMid, [0.55, 1.26, 2.95], (t - 0.45) / 0.55);
    const target = lerp3([0.22, 1.06, -0.22], [0.52, 1.14, -0.26], t);
    return { pos, target, fov: lerp(89.0, 84.5, t), roll: 0.35 * Math.sin(Math.PI * 2 * t) };
  }

  // Shot 3 (f295..413): Low angle on towering mocking smith tipping hat & laughing
  if (f < BEATS.s05Night) {
    const t = (f - BEATS.s04Mock) / (BEATS.s05Night - BEATS.s04Mock);
    const e = smooth(t);
    return {
      pos: lerp3([1.82, 0.72, 1.68], [1.46, 0.78, 1.24], e),
      target: lerp3([1.18, 1.28, -0.32], [1.20, 1.36, -0.34], e),
      fov: lerp(88.5, 84.0, e),
      roll: 1.4 * Math.sin(Math.PI * t),
    };
  }

  // Shot 4 (f414..618): Place B Midnight Furnace — starts OUTSIDE looking through paned shop window, pushes inside to furnace & barrel!
  if (f < BEATS.s07Dawn) {
    const ox = PLACE_X.furnaceNight;
    const t = (f - BEATS.s05Night) / (BEATS.s07Dawn - BEATS.s05Night);
    const through = smooth(t / 0.48);
    const orbit = smooth((t - 0.48) / 0.52);
    const p0: V3 = [-0.25, 1.28, 3.85];
    const p1: V3 = [-0.10, 1.18, 2.25];
    const p2: V3 = [0.68, 1.14, 1.82];
    const pos = t < 0.48 ? lerp3(p0, p1, through) : lerp3(p1, p2, orbit);
    const target = lerp3([-0.42, 1.12, -0.15], [0.22, 0.98, 0.12], orbit);
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(87.7, 94.0, orbit), roll: -0.5 * Math.sin(Math.PI * t) };
  }

  // Shot 5 (f619..754): Place C Dawn Courtyard — wide establishing with spectators, smoothly gliding in as apprentice sets teardrop on anvil
  if (f < BEATS.s09Hoist) {
    const ox = PLACE_X.courtyardDawn;
    const t = (f - BEATS.s07Dawn) / (BEATS.s09Hoist - BEATS.s07Dawn);
    const e = smooth(t);
    const pos = lerp3([-1.35, 1.55, 4.45], [-0.45, 1.06, 1.72], e);
    const target = lerp3([-0.25, 1.08, -0.45], [-0.08, 0.96, -0.02], e);
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(87.7, 96.0, smooth((t - 0.55) / 0.45)), roll: 0.4 * Math.sin(Math.PI * t) };
  }

  // Shot 6 (f755..862): Low angle on towering smith hoisting giant sledgehammer high
  if (f < BEATS.s10Slam) {
    const ox = PLACE_X.courtyardDawn;
    const t = (f - BEATS.s09Hoist) / (BEATS.s10Slam - BEATS.s09Hoist);
    const pos = lerp3([1.85, 0.68, 2.05], [1.48, 0.72, 1.58], smooth(t));
    const target = lerp3([1.02, 1.32, -0.12], [0.98, 1.52, -0.12], smooth(t));
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(89.0, 84.5, t), roll: 2.2 * Math.sin(Math.PI * t) };
  }

  // Shot 7 (f863..978): Side-3/4 hammer slam + 6 f single-axis physical impact shake + smoke clear reveal
  if (f < BEATS.s12Bounces) {
    const ox = PLACE_X.courtyardDawn;
    const t = (f - BEATS.s10Slam) / (BEATS.s12Bounces - BEATS.s10Slam);
    // Single-axis Y shake ONLY on physical hammer impact (f877..f884), tiny amplitude so never triggers cut
    const df = f - BEATS.hammerImpact;
    const shakeY = df >= 0 && df <= 7 ? Math.sin(df * 2.4) * 0.055 * (1 - df / 8) : 0;
    const zoomHit = smooth((f - (BEATS.hammerImpact - 1)) / 4) * (1 - smooth((f - (BEATS.hammerImpact + 8)) / 10));
    const basePos = lerp3([-0.15, 1.15, 2.55], [0.12, 1.06, 1.98], t);
    const pos: V3 = [basePos[0], basePos[1] + shakeY, basePos[2] - 0.18 * zoomHit];
    const target: V3 = [lerp(0.25, 0.0, smooth(t * 1.4)), 0.94 + shakeY * 0.5, -0.05];
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(90.0, 85.0, t) - 2.5 * zoomHit, roll: 0 };
  }

  // Shot 8 (f979..1114): Rebound shock + tight 74 deg push on baffled smith for "But how can thin glass survive iron?"
  if (f < BEATS.s14Well) {
    const ox = PLACE_X.courtyardDawn;
    const t = (f - BEATS.s12Bounces) / (BEATS.s14Well - BEATS.s12Bounces);
    const pos = lerp3([2.45, 1.24, 1.35], [1.22, 1.26, 1.28], t);
    const target = lerp3([0.88, 1.14, -0.12], [1.04, 1.24, -0.12], t);
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(86.5, 74.5, t), roll: -0.8 * Math.sin(Math.PI * t) };
  }

  // Shot 9 (f1115..1441): Place D X-Ray Cross-Section Cutaway inside giant 3x teardrop
  if (f < BEATS.s17Tail) {
    const ox = PLACE_X.cutaway;
    const t = (f - BEATS.s14Well) / (BEATS.s17Tail - BEATS.s14Well);
    const ang = lerp(-0.34, 0.34, t);
    const dist = lerp(4.05, 3.15, smooth(t));
    const pos: V3 = [Math.sin(ang) * dist, 1.22 + 0.16 * Math.sin(Math.PI * t), Math.cos(ang) * dist];
    const target: V3 = [lerp(0.05, 0.22, t), 1.16, 0];
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(87.7, 83.5, t), roll: 0.6 * Math.sin(Math.PI * 2 * t) };
  }

  // Shot 10 (f1442..1705): Tail macro -> apprentice pinches tail -> BIG EXAGGERATION shockwave + tilt up to flying hat!
  if (f < BEATS.s20Loop) {
    const ox = PLACE_X.courtyardDawn;
    // Sub-phase A (f1442..1505): extreme tail macro -> pull out to medium two-shot
    if (f < BEATS.s18Pinches + 10) {
      const t = (f - BEATS.s17Tail) / (BEATS.s18Pinches + 10 - BEATS.s17Tail);
      const e = smooth(t);
      return {
        pos: off(lerp3([-0.52, 1.06, 0.76], [0.02, 1.12, 3.10], e), ox),
        target: off(lerp3([-0.24, 0.94, 0.0], [0.02, 1.06, -0.10], e), ox),
        fov: lerp(104.0, 88.5, e),
        roll: 0,
      };
    }
    // Sub-phase B (f1509..1705): pinch -> stillness beat -> BIG EXAGGERATION blast + upward tilt following flying hat!
    const t = (f - (BEATS.s18Pinches + 10)) / (BEATS.s20Loop - (BEATS.s18Pinches + 10));
    const creep = clamp((f - (BEATS.s18Pinches + 10)) / (BEATS.bigBlast - 12 - (BEATS.s18Pinches + 10)));
    const blastT = smooth((f - (BEATS.bigBlast - 2)) / 20);
    const tiltUp = clamp((f - (BEATS.bigBlast + 10)) / (BEATS.s20Loop - (BEATS.bigBlast + 10)));
    const df = f - BEATS.bigBlast;
    const shakeY = df >= 0 && df <= 10 ? Math.sin(df * 2.6) * 0.07 * (1 - df / 11) : 0;
    const pCreep = lerp3([0.02, 1.12, 3.10], [0.02, 1.08, 2.75], creep);
    const pBase = lerp3(pCreep, [0.14, 0.86, 3.45], blastT);
    const pos: V3 = [pBase[0] + 0.16 * tiltUp, pBase[1] + shakeY, pBase[2] + 0.35 * tiltUp];
    const target: V3 = [lerp(0.02, 0.58, tiltUp), lerp(1.06, 3.25, tiltUp) + shakeY * 0.4, lerp(-0.10, -0.35, tiltUp)];
    return { pos: off(pos, ox), target: off(target, ox), fov: lerp(87.7, 98.0, blastT) - 2.2 * creep * (1 - blastT), roll: -1.8 * Math.sin(Math.PI * t) };
  }

  // Shot 11 (f1706..1819): Place A Loop Ending — glides cleanly into EXACT F0_SHOT at F = FRAMES!
  const t = (f - BEATS.s20Loop) / (FRAMES - BEATS.s20Loop);
  const e = smooth(t);
  return {
    pos: lerp3([-0.56, 1.26, 2.82], F0_SHOT.pos, e),
    target: lerp3([-0.46, 1.08, -0.14], F0_SHOT.target, e),
    fov: lerp(89.5, F0_SHOT.fov, e),
    roll: lerp(-0.8, F0_SHOT.roll, e),
  };
}
