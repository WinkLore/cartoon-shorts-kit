// Ol' Ba-Dump · LAYOUT: every WHERE and WHEN of the short as plain numbers and pure functions (no three.js, no browser).
// The scene, the acting and the checkers read the SAME numbers.
// World in metres. x = along the bridges (west −, east +), y = up (the plateau and both decks at y = 0), z = across the gorge's length
// (the rookie's teal bridge at z = 0 in front, the rival's orange truss at z = −18 behind it, seen from +z).
// The characters hang from ONE group at the world origin, scaled to D_SCALE (1 D = 0.5 m).

export const FPS = 30, FRAMES = 1965, WIDTH = 1080, HEIGHT = 1920;
export const D_SCALE = 0.5;
export type V3n = [number, number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const ramp = (f: number, a: number, b: number) => smooth((f - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3n, b: V3n, t: number): V3n => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ======================= THE GORGE =======================
/** the rims are at x = ±RIM (top), the walls lean in to ±FLOOR_X at the river; river surface at RIVER_Y */
export const GORGE = { rim: 22, floorX: 9.5, depth: 48, riverY: -47.2, riverHalf: 6.5 };
/** wall x at height y (east wall; the west wall is its mirror): sheer for the top 6 m under the bridges, then leaning in */
export const wallX = (y: number) => { const d = clamp(-y / GORGE.depth); return GORGE.rim - (GORGE.rim - GORGE.floorX) * Math.pow(d, 1.15); };
/** the river cuts against the EAST wall near the bridges (outside of a bend): there the east wall is a sheer cliff straight down to the water,
 *  so the half-foot slot looks straight down onto the river. sheer(z) = 1 at the bridges, 0 far along the gorge */
export const sheer = (z: number) => Math.exp(-(((z + 6) / 36) ** 2));
export const riverCX = (z: number) => 15.2 * sheer(z);

// ======================= THE ROOKIE'S TEAL ARCH BRIDGE (z = 0) =======================
/** deck from the west abutment (x = −XE) to XE − gap; the east abutment's face is at x = XE */
export const XE = GORGE.rim;
export const TEAL = { z0: -4.6, z1: 4.6, deckT: 0.42, laneZ: [2.15, -2.15] as [number, number], railH: 1.05 };
/** half a foot */
export const HALF_FOOT = 0.1524;
/** THE GAP (m) between the deck end and the cliff: half a foot all winter, then the summer closes it month by month (rows 15-20),
 *  flush on the Fourth, and Labor Day's first cool night opens it a little again (row 27). */
export const gap = (F: number) => {
  if (F < 980) return HALF_FOOT;
  if (F < 1016) return lerp(HALF_FOOT, 0.094, ramp(F, 980, 992));      // March: a donut on its edge
  if (F < 1062) return lerp(0.094, 0.036, ramp(F, 1016, 1028));        // May: a hot dog
  if (F < 1121) return lerp(0.036, 0.008, ramp(F, 1062, 1074));        // June: a potato chip
  if (F < 1869) return lerp(0.008, 0.0, ramp(F, 1340, 1380));          // the Fourth: flush
  return lerp(0.0, 0.03, ramp(F, 1869, 1900));                          // Labor Day: wiggle room again
};
/** where the deck ends (x) and the middle of the slot */
export const deckEnd = (F: number) => XE - gap(F);
export const slotX = (F: number) => XE - gap(F) / 2;
/** the jagged plates: slapped down f498-506, then the teeth zip shut along the joint from z = +4.6 to −4.6 between f540 and f563 */
/** the March/May/June food: 1.8× size, resting ON TOP of the plates (plate top y = 0.03 m), centred on the slot at z 0.6133 · y = centre height (m) */
export const FOOD = { scale: 1.8, donutY: 0.03 + 0.017 * 1.8, hotdogY: 0.03 + 0.017 * 1.8, chipY: 0.03 + 0.0105 * 1.8 + 0.002, top: [0.03 + 0.0315 * 1.8, 0.03 + 0.0335 * 1.8, 0.03 + 0.012 * 1.8] as const };
export const PLATES = { slap: 498, zip0: 540, zip1: 563, tooth: 0.3, depth: 0.13, plateW: 0.55 };
/** 0 = not there, 1 = in place: the plate segment at z (the zipper runs from +z to −z) */
export const plateIn = (F: number, z: number) => { if (F < PLATES.slap) return 0; const u = (TEAL.z1 - z) / (TEAL.z1 - TEAL.z0);
  if (u < 0.08) return ramp(F, PLATES.slap, PLATES.slap + 5);           // the first segment: slapped down by the rookie's hand
  return ramp(F, PLATES.zip0 + u * (PLATES.zip1 - PLATES.zip0) - 3, PLATES.zip0 + u * (PLATES.zip1 - PLATES.zip0) + 2); };

// ======================= THE RIVAL'S ORANGE TRUSS (z = −18) =======================
export const RIVAL = { z: -18, half: 4.4, laneZ: [-16.0, -20.0] as [number, number], trussH: 5.2, panels: 11 };
/** its deck buckles on "bucks" (f1573): a hump at x = 8 that rises, bucks twice like a bull and stays (it has no wiggle room) */
export const HUMP = { x: 8.5, half: 6.5 };
export const humpH = (F: number) => {
  const shiver = F >= 1231 && F < 1560 ? 0.035 * Math.sin(F * 1.9) * ramp(F, 1231, 1260) : 0;   // groaning in the heat
  if (F < 1560) return Math.max(0, shiver);
  const up = 2.1 * ramp(F, 1563, 1580), buck = 0.55 * Math.sin((F - 1580) * 0.42) * Math.exp(-(F - 1580) / 22) * (F > 1580 ? 1 : 0);
  return up + buck;
};
/** the deck's height at x on the rival bridge */
export const rivalDeckY = (x: number, F: number) => { const u = (x - HUMP.x) / HUMP.half; return Math.abs(u) >= 1 ? 0 : humpH(F) * Math.pow(Math.cos(u * Math.PI / 2), 2); };
/** the 8 anchor bolts on the east anchor plate: they glow from f1440 and burst out one after another from f1500 */
export const BOLT_POP = [1503, 1507, 1510, 1514, 1517, 1521, 1525, 1529];
export const boltGlow = (F: number) => ramp(F, 1400, 1500);

// ======================= PROPS AND MARKS =======================
/** the interstate shield sign on the east plateau, by the road into the teal bridge */
export const SIGN_AT: V3n = [29.5, 0, 6.6];
/** the giant roadside thermometer at the east end of the teal bridge (row 14): base at y 0 */
export const THERMO_AT: V3n = [23.2, 0, 5.4];
/** mercury level 0-1 */
export const mercury = (F: number) => F < 922 ? 0.28 : F < 1340 ? lerp(0.28, 0.82, ramp(F, 922, 1121)) : F < 1869 ? lerp(0.82, 0.98, ramp(F, 1340, 1370)) : lerp(0.98, 0.7, ramp(F, 1869, 1900));
/** the calendar card under the thermometer */
export const monthAt = (F: number) => F < 980 ? "FEB" : F < 1016 ? "MARCH" : F < 1062 ? "MAY" : F < 1340 ? "JUNE" : F < 1869 ? "JULY 4" : "LABOR DAY";
/** °F shown on the thermometer's dial */
export const degreesAt = (F: number) => Math.round(lerp(40, 118, mercury(F)));
/** the "OL' BA-DUMP" plank sign hung on the teal bridge's east end post by the locals (row 15) */
export const PLANK_AT: V3n = [21.15, 1.55, 4.95];
/** the ribbon across the rival deck (row 11) */
export const RIBBON_X = 19.2, RIBBON_CUT = 652;
/** the cranes (construction, rows 4-5): one per bridge, on the west rim, lowering the last deck segment */
export const CRANES = [{ at: [-27, 0, 8] as V3n, bridge: "teal" as const }, { at: [-27, 0, -27] as V3n, bridge: "rival" as const }];
/** crane i at frame F: jib yaw (rad), trolley out (m), hook drop (m), carrying a girder?, load swing (rad); they work until the ribbon, then park */
export const craneAt = (i: number, F: number) => { const work = F < 694 ? 1 : 0.25;
  return { yaw: (i ? 2.6 : -0.5) + work * 0.35 * Math.sin(F * 0.012 + i * 2), trolley: 14 + 6 * Math.sin(F * 0.01 + i), drop: 10 + (F < 694 ? 6 * Math.sin(F * 0.02 + i) : -4),
    load: F < 694, swing: 0.05 * Math.sin(F * 0.07 + i) }; };
/** the OL' BA-DUMP plank sign's swing (rad): hung at f821, swings out and settles, then a breeze */
export const plankSwing = (F: number) => F < 821 ? 0 : 0.32 * Math.exp(-(F - 821) / 70) * Math.sin((F - 821) * 0.16) + 0.03 * Math.sin(F * 0.05);
/** the cheeseburger let go over the slot at f337 falls at g (9.81 m/s² = 0.00545 m/f²) through the slot into the gorge: its y (m) */
export const BURGER_LET_GO = 337;
export const burgerY = (F: number) => { const t = F - BURGER_LET_GO; return 0.38 - 0.00545 * t * t; };
/** the summer: 0 → 1 heat (sun colour, haze, the rival's groaning), easing off on Labor Day */
export const heatAt = (F: number) => F < 922 ? 0 : F < 1869 ? ramp(F, 922, 1360) : 1 - 0.5 * ramp(F, 1869, 1900);

// ======================= CARS =======================
export type CarId = "sedan" | "pickup" | "bug" | "minivan" | "taxi" | "wagon";
/** the bump of a wheel crossing the joint: 0 → +26 cm lift over 3 f (the "Ba-DUMP") while the slot is open; tiny once flush */
export const bumpAt = (wheelX: number, F: number) => { const g = gap(F), d = Math.abs(wheelX - slotX(F)); return d > 0.35 ? 0 : (0.03 + 1.5 * g) * Math.cos((d / 0.35) * Math.PI / 2) ** 2; };   // cartoon-sized: a 26 cm hop at half a foot

// ======================= THE SHOT LIST =======================
export type Shot = { pos: V3n; target: V3n; fov: number; roll: number };
type Key = { pos: V3n; target: V3n; fov: number };
/** a glide from a to b over [f0, f1] that never stops (eased in, moving out), plus a slow sway */
const move = (F: number, f0: number, f1: number, a: Key, b: Key, roll = 0, sway = 0.02): Shot => {
  const k = clamp((F - f0) / (f1 - f0)), e = k * (1.3 - 0.3 * k), pos = lerp3(a.pos, b.pos, e), target = lerp3(a.target, b.target, e);
  pos[0] += sway * Math.sin(F * 0.09); pos[1] += sway * 0.6 * Math.sin(F * 0.13 + 1);
  return { pos, target, fov: lerp(a.fov, b.fov, e), roll };
};
/** impact shake on one axis (camera_and_cuts §2: physical impacts only) */
const shake = (F: number, f0: number, n: number, amp: number) => F < f0 || F > f0 + n ? 0 : amp * Math.sin((F - f0) * 2.4) * (1 - (F - f0) / n);

/** `inserts`: hard cuts INSIDE a shot (an insert angle on the same words), declared so the camera check counts them as cuts */
export type ShotDef = { f0: number; id: string; words: string; cam: (F: number) => Shot; inserts?: number[] };
/** the opening frame (rule 5): elevated 3/4 bird's-eye, ~30° down */
export const HOOK_CAM = { pos: [21.66, 3.35, -6.95] as V3n, target: [21.84, 0.0, -2.5] as V3n, fov: 62 };
export const SHOTS: ShotDef[] = [
  // the hook: f0 the lens hangs 22 cm over the half-foot slot and looks straight DOWN through it, past the 12 cm steel lip, along the sheer cliff
  // onto the river 48 m below; it tilts up and backs off east over the abutment to find the rookie two steps from the joint: he turns to
  // camera with a smirk and points at the gap at his feet (one continuous move, no cut)
  // the hook: an elevated 3/4 bird's-eye from the north-east, from the north end of the slot — the teal deck and its girder fascia, the open
  // half-foot gap at the cliff edge (curb face, yellow stripe, the drop below), the rookie on the deck end looking at it; a slow push-in
  { f0: 0, id: "S01", words: "This rookie's span misses the cliff", cam: (F) => move(F, 0, 55,
      { pos: HOOK_CAM.pos, target: HOOK_CAM.target, fov: HOOK_CAM.fov }, { pos: [21.62, 2.85, -6.25], target: [21.8, 0.2, -2.7], fov: 58 }, 0, 0.004) },
  // macro: the tape measure across the slot, the river far down through it
  { f0: 55, id: "S02", words: "by half a foot.", cam: (F) => move(F, 55, 109,
      { pos: [21.985, 0.34, -2.5], target: [21.87, -10, -2.95], fov: 80 }, { pos: [21.98, 0.27, -2.55], target: [21.87, -10, -2.95], fov: 76 }, 0, 0.001) },
  { f0: 109, id: "S03", words: "Deliberately.", cam: (F) => move(F, 109, 146,
      { pos: [22.5, 1.36, -2.5], target: [21.4, 1.3, -3.45], fov: 72 }, { pos: [22.28, 1.38, -2.72], target: [21.4, 1.34, -3.45], fov: 66 }, 0, 0.005) },
  { f0: 146, id: "S04", words: "Two crews, one gorge.", cam: (F) => move(F, 146, 206,
      { pos: [36, 44, 46], target: [0, -14, -12], fov: 87.7 }, { pos: [22, 38, 40], target: [-4, -16, -12], fov: 87.7 }, -3, 0.15) },
  { f0: 206, id: "S05", words: "First to finish gets the interstate.", cam: (F) => move(F, 206, 280,
      { pos: [33.5, 1.25, 13.2], target: [12, 4.5, -6], fov: 87.7 }, { pos: [32.2, 1.15, 11.6], target: [12, 3.8, -6.5], fov: 84 }, 0, 0.03) },
  { f0: 280, id: "S06", words: "Foreman spots a slot that'd swallow a cheeseburger.", inserts: [318], cam: (F) => F < 318
      ? move(F, 280, 318, { pos: [23.7, 1.3, 3.4], target: [21.2, 0.95, 2.1], fov: 84 }, { pos: [23.0, 1.0, 2.4], target: [21.7, 0.55, 1.3], fov: 80 }, 0, 0.01)
      : move(F, 318, 358, { pos: [22.03, 0.9, 1.1], target: [21.9, -10, 0.85], fov: 80 }, { pos: [22.0, 0.72, 1.08], target: [21.9, -10, 0.86], fov: 74 }, 0, 0.002) },
  { f0: 358, id: "S07", words: "Buddy... did you measure blindfolded?", cam: (F) => move(F, 358, 446,
      { pos: [18.4, 1.35, 3.3], target: [21.3, 1.25, 0.2], fov: 87.7 }, { pos: [18.9, 1.32, 2.7], target: [21.3, 1.25, 0.2], fov: 84 }, 0, 0.015) },
  { f0: 446, id: "S08", words: "Rookie shrugs.", cam: (F) => move(F, 446, 498,
      { pos: [22.75, 1.32, -0.35], target: [21.38, 1.28, -1.3], fov: 76 }, { pos: [22.5, 1.34, -0.55], target: [21.38, 1.3, -1.3], fov: 72 }, 0, 0.006) },
  { f0: 498, id: "S09", words: "Slaps on jagged plates that zip together.", cam: (F) => F < 530
      ? move(F, 498, 530, { pos: [23.1, 1.65, 2.5], target: [21.45, 0.15, 4.0], fov: 80 }, { pos: [23.0, 1.6, 2.6], target: [21.45, 0.15, 4.0], fov: 78 }, 0, 0.006)
      : move(F, 530, 587, { pos: [23.0, 1.6, 2.6], target: [21.45, 0.15, 4.0], fov: 78 }, { pos: [22.7, 0.95, 0.4], target: [21.9, 0.0, -2.6], fov: 80 }, 0, 0.006) },
  { f0: 587, id: "S10", words: "Rivals anchor theirs wall to wall, and cut the ribbon first.", cam: (F) => F < 640
      ? move(F, 587, 640, { pos: [24.2, 1.1, -12.4], target: [22.0, 0.3, -15.2], fov: 80 }, { pos: [23.6, 1.6, -9.6], target: [19.5, 1.0, -16.6], fov: 87.7 }, 0, 0.01)
      : move(F, 640, 694, { pos: [23.6, 1.6, -9.6], target: [19.5, 1.0, -16.6], fov: 87.7 }, { pos: [22.4, 1.45, -11.2], target: [19.3, 1.2, -17.1], fov: 82 }, 0, 0.012) },
  { f0: 694, id: "S11", words: "Theirs? Whisper-quiet.", cam: (F) => { const x = carX("glide", F);
      return move(F, 694, 761, { pos: [x + 5.5, 0.9, -11.6], target: [x + 0.5, 0.75, -16.0], fov: 84 }, { pos: [x + 4.6, 0.85, -11.9], target: [x + 0.3, 0.75, -16.0], fov: 80 }, 0, 0.01); } },
  { f0: 761, id: "S12", words: "His? Ba-DUMP!", cam: (F) => { const s = move(F, 761, 821, { pos: [17.9, 0.95, -3.3], target: [21.9, 1.5, 2.0], fov: 80 }, { pos: [18.4, 0.9, -2.9], target: [22.1, 1.55, 2.0], fov: 76 }, 0, 0.008);
      s.pos[1] += shake(F, 787, 8, 0.04) + shake(F, 797, 6, 0.025); return s; } },
  { f0: 821, id: "S13", words: "Locals dub it Ol' Ba-Dump, and drive next door.", cam: (F) => F < 862
      ? move(F, 821, 862, { pos: [19.4, 1.75, 7.9], target: [21.15, 1.4, 4.95], fov: 74 }, { pos: [19.0, 1.95, 8.5], target: [21.0, 1.35, 4.6], fov: 80 }, 0, 0.008)
      : move(F, 862, 922, { pos: [19.0, 1.95, 8.5], target: [21.0, 1.35, 4.6], fov: 80 }, { pos: [34, 13, 20], target: [8, -1, -10], fov: 87.7 }, 0, 0.05) },
  { f0: 922, id: "S14", words: "Then the mercury climbs.", cam: (F) => move(F, 922, 980,
      { pos: [25.4, 0.7, 9.8], target: [23.2, 3.6, 5.4], fov: 87.7 }, { pos: [24.9, 0.9, 8.9], target: [23.2, 4.1, 5.4], fov: 84 }, 0, 0.01) },
  { f0: 980, id: "S15", words: "March: donut.", cam: (F) => move(F, 980, 1016,
      { pos: [22.3, 0.24, 0.12], target: [21.92, 0.07, 0.62], fov: 62 }, { pos: [22.24, 0.21, 0.2], target: [21.92, 0.07, 0.62], fov: 58 }, 0, 0.002) },
  { f0: 1016, id: "S16", words: "May: hot dog.", cam: (F) => move(F, 1016, 1062,
      { pos: [22.32, 0.3, 1.12], target: [21.95, 0.04, 0.6], fov: 60 }, { pos: [22.25, 0.26, 1.02], target: [21.95, 0.04, 0.6], fov: 56 }, 0, 0.002) },
  { f0: 1062, id: "S17", words: "June: potato chip.", cam: (F) => move(F, 1062, 1121,
      { pos: [22.14, 0.42, 0.3], target: [21.985, 0.03, 0.62], fov: 58 }, { pos: [22.1, 0.34, 0.38], target: [21.985, 0.03, 0.62], fov: 54 }, 0, 0.002) },
  { f0: 1121, id: "S18", words: "Foreman's thrilled. Aww, somebody's hitting a growth spurt!", cam: (F) => move(F, 1121, 1231,
      { pos: [23.8, 1.25, 3.6], target: [21.4, 1.0, 1.2], fov: 87.7 }, { pos: [23.2, 1.22, 2.9], target: [21.4, 1.05, 1.2], fov: 84 }, 0, 0.012) },
  { f0: 1231, id: "S19", words: "Mr. Flawless next door? Groaning.", cam: (F) => move(F, 1231, 1340,
      { pos: [16.4, 1.55, -14.3], target: [12.5, 1.3, -16.5], fov: 84 }, { pos: [15.6, 1.45, -14.7], target: [12.5, 1.3, -16.5], fov: 78 }, 0, 0.012) },
  { f0: 1340, id: "S20", words: "Hottest Fourth ever.", cam: (F) => move(F, 1340, 1404,
      { pos: [25.4, 0.9, 9.9], target: [23.2, 4.6, 5.4], fov: 87.7 }, { pos: [25.0, 1.0, 9.2], target: [23.0, 5.2, 5.0], fov: 84 }, 0, 0.012) },
  { f0: 1404, id: "S21", words: "Foreman brings cement. Nothing left to plug.", cam: (F) => move(F, 1404, 1486,
      { pos: [20.9, 1.25, 3.7], target: [23.2, 0.8, 1.2], fov: 84 }, { pos: [21.15, 1.0, 3.0], target: [22.3, 0.5, 1.2], fov: 78 }, 0, 0.01) },
  { f0: 1486, id: "S22", words: "Their bolts burst like fireworks!", cam: (F) => { const s = move(F, 1486, 1559,
      { pos: [22.7, 0.75, -13.4], target: [21.45, 0.25, -15.0], fov: 80 }, { pos: [23.6, 1.4, -12.3], target: [21.3, 0.6, -15.2], fov: 87.7 }, 0, 0.008);
      s.pos[0] += shake(F, 1503, 10, 0.05) + shake(F, 1517, 10, 0.04); return s; } },
  // one continuous low move inside the rival deck (from the empty eastbound lane): the hump rises and bucks ahead, then the lens sinks and
  // closes in as the red minivan brakes in the westbound lane and stops with its nose a hand's width from the hump's foot (f1646)
  { f0: 1559, id: "S23", words: "The deck bucks like a rodeo bull, inches from a minivan.", cam: (F) => { const s = move(F, 1559, 1676,
      { pos: [23.4, 1.9, -15.3], target: [9.5, 1.6, -18.6], fov: 87.7 }, { pos: [20.9, 0.75, -16.3], target: [14.6, 1.0, -20.4], fov: 78 }, 0, 0.012);
      s.pos[1] += shake(F, 1573, 12, 0.07) + shake(F, 1592, 10, 0.05); return s; } },
  { f0: 1676, id: "S24", words: "Heat stretches metal.", cam: (F) => move(F, 1676, 1726,
      { pos: [22.0, 4.4, 3.4], target: [21.98, 0, 0.6], fov: 80 }, { pos: [22.0, 3.6, 1.6], target: [21.98, 0, -0.9], fov: 78 }, 0, 0.01) },
  { f0: 1726, id: "S25", words: "This span? Half a foot. He left wiggle room.", cam: (F) => move(F, 1726, 1821,
      { pos: [23.4, 1.4, 2.4], target: [21.2, 1.0, -0.4], fov: 87.7 }, { pos: [22.9, 1.35, 1.7], target: [21.2, 1.05, -0.5], fov: 82 }, 0, 0.012) },
  { f0: 1821, id: "S26", words: "They hit a wall.", cam: (F) => move(F, 1821, 1869,
      { pos: [18.9, 1.35, -14.6], target: [13.0, 1.6, -17.4], fov: 80 }, { pos: [18.6, 1.3, -14.9], target: [13.0, 1.55, -17.4], fov: 76 }, 0, 0.008) },
  { f0: 1869, id: "S27", words: "Labor Day? The whole state's going... Ba-DUMP!", cam: (F) => F < 1925
      ? move(F, 1869, 1925, { pos: [34, 10, 14], target: [14, -1, -2], fov: 87.7 }, { pos: [27, 5.5, 8.5], target: [19, 0, -0.5], fov: 87.7 }, 0, 0.04)
      : move(F, 1925, 1965, { pos: [27, 5.5, 8.5], target: [19, 0, -0.5], fov: 87.7 }, { pos: [25.6, 3.6, 1.0], target: [21.4, -0.3, -0.8], fov: 88 }, 0, 0.02) },
];
export const CUTS = SHOTS.flatMap((s, i) => [...(i ? [s.f0] : []), ...(s.inserts ?? [])]);
export const shotIndex = (F: number) => { let i = 0; while (i + 1 < SHOTS.length && F >= SHOTS[i + 1].f0) i++; return i; };
export const shotAt = (F: number) => SHOTS[shotIndex(F)];
export const camAt = (F: number): Shot => shotAt(F).cam(F);
export const shotEnd = (i: number) => (SHOTS[i + 1]?.f0 ?? FRAMES) - 1;

// ======================= CAR PATHS (x of the car's centre, m) =======================
/** the hero cars. "bump": its FRONT wheel crosses the slot on "Ba-DUMP" (f787), rear wheel 2.5 m later. "van": westbound, brakes and stops
 *  with its nose 25 cm short of the hump's foot ("inches from a minivan", f1646). */
export const WHEELBASE = { bump: 2.5, glide: 2.8, van: 3.0 };
export const carX = (id: "glide" | "bump" | "van", F: number) => {
  if (id === "glide") return -14 + (F - 694) * 0.26;
  if (id === "bump") return XE - 0.08 - WHEELBASE.bump / 2 + (F - 787) * 0.24;
  const stop = HUMP.x + HUMP.half + 0.25 + 2.45, v0 = 0.3, tb = 1646, d = 26;   // decelerates over d frames to stop exactly at f1646
  if (F >= tb) return stop;
  if (F >= tb - d) { const t = tb - F; return stop + (v0 / (2 * d)) * t * t; }
  return stop + (v0 * d) / 2 + v0 * (tb - d - F);
};
/** background traffic: cars on a lane, every `gapM` metres, speed v m/f (sign = direction) */
export const stream = (F: number, n: number, gapM: number, v: number, x0: number) => Array.from({ length: n }, (_, i) => x0 + v * F - Math.sign(v) * i * gapM);

/** projects a world point to the frame (0-1 from the left / from the top) with the shot's camera: pure maths, for the 2D comic layer */
export const project = (p: V3n, F: number): { x: number; y: number; front: boolean } => {
  const s = camAt(F), f = norm3(sub3(s.target, s.pos)), r = norm3(cross3(f, [0, 1, 0])), u = cross3(r, f), d = sub3(p, s.pos);
  const z = dot3(d, f), t = Math.tan((s.fov * Math.PI) / 360), a = WIDTH / HEIGHT;
  return { x: 0.5 + dot3(d, r) / (z * t * a) / 2, y: 0.5 - dot3(d, u) / (z * t) / 2, front: z > 0 };
};
const sub3 = (a: V3n, b: V3n): V3n => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3n, b: V3n) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: V3n, b: V3n): V3n => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: V3n): V3n => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ======================= THE 2D COMIC LAYER (user's blueprint: speech bubbles and badges) =======================
export const BUBBLES = [
  { f0: 362, f1: 446, who: "foreman", lines: ["BUDDY...", "DID YOU MEASURE", "BLINDFOLDED?"] },
  { f0: 1163, f1: 1231, who: "foreman", lines: ["AWW, SOMEBODY'S", "HITTING A", "GROWTH SPURT!"] },
];
export const BADGES = [
  { f0: 712, f1: 761, kind: "silent" as const },
  { f0: 1448, f1: 1486, kind: "zero" as const },
];
