// test-01 · CHECKS WITHOUT RENDERING: verifies camera path (cuts, still %, roll, fov, loop) and every contact across all 1,819 frames.
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, lathe, plane, type P3 } from "../../checkers/contacts";
import { solvePose, DIM, type Pose3, type V3 } from "../../kit/character/skeleton";
import {
  ANVIL_C, BARREL_A, BARREL_B, BEATS, CUTS, D_SCALE, FRAMES, HEIGHT, PLACE_X, barrelRadiusA, placeAt, shortCam,
} from "./layout";
import { HAND_R, WALK_C_END, apprenticePose, smithPose, spectatorPose } from "./acting";
import { APPRENTICE, SMITH, SPECTATORS } from "./cast";

const m = (p: V3 | THREE.Vector3): P3 =>
  Array.isArray(p) ? [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE] : [p.x * D_SCALE, p.y * D_SCALE, p.z * D_SCALE];

/** Local-space skeleton solver using the active place's camera offset */
const joints = (pose: Pose3, F: number) => {
  const ox = PLACE_X[placeAt(F)];
  const raw = shortCam(F).pos;
  const c = [(raw[0] - ox) / D_SCALE, raw[1] / D_SCALE, raw[2] / D_SCALE];
  return solvePose(pose, new THREE.Vector3(c[0] - pose.hips[0], c[1] - pose.hips[1] - 1.5, c[2] - pose.hips[2]).normalize());
};

type Cap = { x: number; z: number; y0: number; y1: number; r: number };
const body = (pose: Pose3, width = 1): Cap[] => {
  const x = pose.hips[0] * D_SCALE, z = pose.hips[2] * D_SCALE, y = pose.hips[1];
  const hr = DIM.headR + DIM.inkHead;
  return [
    { x, z, y0: y * D_SCALE, y1: (y + 1.3) * D_SCALE, r: 0.365 * width * D_SCALE },
    { x, z, y0: (y + 1.5) * D_SCALE, y1: (y + 2.2 - hr) * D_SCALE, r: hr * D_SCALE },
  ];
};
const air = (A: Cap | Cap[], B: Cap | Cap[]) => {
  let w = Infinity;
  for (const a of [A].flat()) for (const b of [B].flat()) w = Math.min(w, capsuleAir(a, b));
  return w;
};

const ANKLE = 0.034 * D_SCALE;
const barrelACap: Cap = { x: BARREL_A.at[0], z: BARREL_A.at[1], y0: 0, y1: BARREL_A.height, r: barrelRadiusA(BARREL_A.height / 2) };
const barrelBCap: Cap = { x: BARREL_B.at[0], z: BARREL_B.at[1], y0: 0, y1: BARREL_B.height, r: BARREL_B.radius };
const anvilCap: Cap = { x: ANVIL_C.at[0], z: ANVIL_C.at[1], y0: 0, y1: ANVIL_C.height, r: 0.38 };

// 1. CAMERA CHECK (all 1,819 frames + exact loop closure at F=FRAMES!)
const cam = checkCamera({
  frames: FRAMES,
  height: HEIGHT,
  shot: shortCam,
  cuts: CUTS,
  limits: { maxCuts: 12, maxStillPct: 8, maxRoll: 18, maxFov: 112, loop: true },
});

// 2. CONTACTS CHECK (hands on barrel rim, planted feet, walking feet, zero body/prop collisions!)
const con = checkContacts({
  frames: FRAMES,
  touches: [
    {
      name: "apprentice left hand on barrel A rim (f0-413)",
      from: 0,
      to: BEATS.s05Night - 1,
      point: (F) => m(joints(apprenticePose(F), F).handL),
      radius: HAND_R,
      surface: lathe([BARREL_A.at[0], 0, BARREL_A.at[1]], BARREL_A.height, (h) => barrelRadiusA(h)),
    },
    {
      name: "hatless smith left hand on barrel A rim (loop f1706-1818)",
      from: BEATS.s20Loop,
      to: FRAMES - 1,
      point: (F) => m(joints(smithPose(F), F).handL),
      radius: HAND_R,
      surface: lathe([BARREL_A.at[0], 0, BARREL_A.at[1]], BARREL_A.height, (h) => barrelRadiusA(h)),
    },
    {
      name: "apprentice right toe on ground in Place A (f0-413)",
      from: 0,
      to: BEATS.s05Night - 1,
      point: (F) => m(joints(apprenticePose(F), F).toeR),
      surface: plane(ANKLE),
      maxGap: 0.01,
    },
  ],
  feet: [
    // Place A Day (f0..413)
    { name: "apprentice left support foot (Place A)", from: 0, to: BEATS.s05Night - 1, foot: (F) => m(apprenticePose(F).footL.p), ground: ANKLE },
    { name: "smith right support foot (Place A)", from: 0, to: BEATS.s05Night - 1, foot: (F) => m(smithPose(F).footR.p), ground: ANKLE },
    // Place B Night (f414..618)
    { name: "apprentice right support foot (Place B)", from: BEATS.s05Night, to: BEATS.s07Dawn - 1, foot: (F) => m(apprenticePose(F).footR.p), ground: ANKLE },
    // Place C Dawn: apprentice walking in (f619..WALK_C_END)
    { name: "apprentice right foot walking (Place C)", from: BEATS.s07Dawn, to: WALK_C_END, minOnGround: 0.5, foot: (F) => m(apprenticePose(F).footR.p), ground: ANKLE },
    { name: "apprentice left foot walking (Place C)", from: BEATS.s07Dawn, to: WALK_C_END, minOnGround: 0.5, foot: (F) => m(apprenticePose(F).footL.p), ground: ANKLE },
    // Place C Dawn: apprentice standing by anvil (after walk)
    { name: "apprentice right support foot standing (Place C1)", from: WALK_C_END + 1, to: BEATS.s14Well - 1, foot: (F) => m(apprenticePose(F).footR.p), ground: ANKLE },
    { name: "smith left support foot (Place C1)", from: BEATS.s07Dawn, to: BEATS.s14Well - 1, foot: (F) => m(smithPose(F).footL.p), ground: ANKLE },
    { name: "apprentice right support foot (Place C2 climax)", from: BEATS.s17Tail, to: BEATS.s20Loop - 1, foot: (F) => m(apprenticePose(F).footR.p), ground: ANKLE },
    { name: "smith left support foot (Place C2 climax)", from: BEATS.s17Tail, to: BEATS.s20Loop - 1, foot: (F) => m(smithPose(F).footL.p), ground: ANKLE },
    // Place A Loop (f1706..1818)
    { name: "hatless smith left support foot (Loop)", from: BEATS.s20Loop, to: FRAMES - 1, foot: (F) => m(smithPose(F).footL.p), ground: ANKLE },
    { name: "apprentice peeking right support foot (Loop)", from: BEATS.s20Loop, to: FRAMES - 1, foot: (F) => m(apprenticePose(F).footR.p), ground: ANKLE },
  ],
  clear: [
    // Place A Day clearances
    { name: "Place A: apprentice <-> barrel", from: 0, to: BEATS.s05Night - 1, air: (F) => air(body(apprenticePose(F), APPRENTICE.style.width), barrelACap) },
    { name: "Place A: smith <-> barrel", from: 0, to: BEATS.s05Night - 1, air: (F) => air(body(smithPose(F), SMITH.style.width), barrelACap) },
    { name: "Place A: apprentice <-> smith", from: 0, to: BEATS.s05Night - 1, minAir: 0.1, air: (F) => air(body(apprenticePose(F), APPRENTICE.style.width), body(smithPose(F), SMITH.style.width)) },
    // Place B Night clearances
    { name: "Place B: apprentice <-> barrel", from: BEATS.s05Night, to: BEATS.s07Dawn - 1, air: (F) => air(body(apprenticePose(F), APPRENTICE.style.width), barrelBCap) },
    // Place C Dawn clearances
    { name: "Place C: apprentice <-> anvil", from: BEATS.s07Dawn, to: BEATS.s14Well - 1, air: (F) => air(body(apprenticePose(F), APPRENTICE.style.width), anvilCap) },
    { name: "Place C: smith <-> anvil", from: BEATS.s07Dawn, to: BEATS.s14Well - 1, air: (F) => air(body(smithPose(F), SMITH.style.width), anvilCap) },
    { name: "Place C: apprentice <-> smith", from: BEATS.s07Dawn, to: BEATS.s14Well - 1, minAir: 0.1, air: (F) => air(body(apprenticePose(F), APPRENTICE.style.width), body(smithPose(F), SMITH.style.width)) },
    { name: "Place C: spectators <-> smith", from: BEATS.s07Dawn, to: BEATS.s14Well - 1, minAir: 0.1, air: (F) => Math.min(...SPECTATORS.map((s, i) => air(body(spectatorPose(i, F), s.style.width), body(smithPose(F), SMITH.style.width)))) },
    // Place A Loop clearances
    { name: "Loop: hatless smith <-> barrel", from: BEATS.s20Loop, to: FRAMES - 1, air: (F) => air(body(smithPose(F), SMITH.style.width), barrelACap) },
    { name: "Loop: apprentice peek <-> smith", from: BEATS.s20Loop, to: FRAMES - 1, minAir: 0.1, air: (F) => air(body(apprenticePose(F), APPRENTICE.style.width), body(smithPose(F), SMITH.style.width)) },
  ],
});

console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", `RESULT: ${cam.pass && con.pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass ? 0 : 1);
