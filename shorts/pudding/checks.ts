// The Pudding Guy · CHECKS WITHOUT RENDERING: every measurable rule of shorts/pudding/RULES.md, on all frames, from the same pure numbers
// the scene draws.   npm run check:pudding   Exit code 0 = all PASS, 1 = something FAILS. It only reports.
// (Near-white and the frame flaws are measured on renders by tools/sheet.py and checkers/flaw_scan.py.)
import * as THREE from "three";
import fs from "node:fs";
import { execSync } from "node:child_process";
import { checkCamera } from "../../checkers/camera_check";
import { FPS, FRAMES, WIDTH, HEIGHT, AUDIO_SECS, SHOTS, SHOT_F0, CUTS, camAt, shotEnd, project, shotIndex, D_SCALE } from "./layout";
import { ACTORS, POSES, jointsOf, GESTURES } from "./acting";
import { DOF } from "./dof";
import { dofAt } from "./lensblur";

const lines: string[] = [], verdicts: boolean[] = [];
const say = (name: string, pass: boolean, text: string) => { verdicts.push(pass); lines.push(`${name.padEnd(12)} ${text} → ${pass ? "PASS" : "FAIL"}`); };
const onAt = (who: string, F: number) => ACTORS.some((a) => a.id === who && F >= a.span[0] && F <= a.span[1]);
const JC = new Map<string, ReturnType<typeof jointsOf>>();
const J = (who: string, F: number) => { const k = `${who}@${F}`; let j = JC.get(k); if (!j) { j = jointsOf(POSES[who], F); JC.set(k, j); } return j; };
const WHO = Object.keys(POSES);

// ---------------- FORMAT: the exact audio length (rule 1) ----------------
{
  let secs = AUDIO_SECS, src = "layout value";
  try { secs = Number(execSync("ffprobe -v error -show_entries format=duration -of csv=p=0 audio/Pudding.mp3").toString().trim()); src = "ffprobe"; } catch { /* keep */ }
  const need = Math.ceil(secs * FPS);
  say("FORMAT", WIDTH === 1080 && HEIGHT === 1920 && FPS === 30 && FRAMES === need && Math.abs(secs - AUDIO_SECS) < 1e-3,
    `${WIDTH}x${HEIGHT} @ ${FPS} fps · Pudding.mp3 ${secs.toFixed(6)} s (${src}) → ${need} f, composition ${FRAMES} f (${(FRAMES / FPS).toFixed(3)} s)`);
}
// ---------------- SHOTS: 20 shots, a distinct shot about every 2.5 s, proportional to the audio (rule 3) ----------------
{
  const lens = SHOTS.map((_, i) => shotEnd(i) - SHOT_F0[i] + 1), mn = Math.min(...lens), mx = Math.max(...lens);
  const stagesDistinct = SHOTS.every((s, i) => i === 0 || s.id !== SHOTS[i - 1].id);
  say("SHOTS", SHOTS.length === 20 && mn >= 72 && mx <= 80 && stagesDistinct && SHOT_F0[0] === 0, `${SHOTS.length} shots, ${mn}-${mx} f each (${(mn / FPS).toFixed(2)}-${(mx / FPS).toFixed(2)} s), starts ${SHOT_F0.slice(0, 4).join(", ")}, …`);
}
// ---------------- CAMERA: the kit's checker, with the brief's 19 cuts (rule 3 overrides the kit's 10-12) ----------------
{
  const r = checkCamera({ frames: FRAMES - 1, height: HEIGHT, shot: (F) => { const s = camAt(F); return { pos: s.pos, target: s.target, fov: s.fov, roll: s.roll }; }, cuts: CUTS, limits: { maxCuts: 19 } });
  r.lines.forEach((l) => lines.push("  camera · " + l)); say("CAMERA", r.pass, `kit camera checker over ${FRAMES} f with ${CUTS.length} declared cuts`);
}
// ---------------- HOOK: someone faces the camera on frame 0, shocked, in frame ----------------
{
  const h = J("david", 0).head, p = project([h.x * D_SCALE, h.y * D_SCALE, h.z * D_SCALE], 0), face = POSES.david(0).face;
  say("HOOK", onAt("david", 0) && p.front && p.x > 0.2 && p.x < 0.8 && p.y > 0.15 && p.y < 0.5 && face.eyes === "O", `f0: David's head at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) of the frame, eyes "${face.eyes}" (wide), mouth "${face.mouth}"`);
}
// ---------------- DOF: on ~1/3 of screen time, only CU/MS/INSERT, no change inside a shot (house rules 12-15) ----------------
{
  let on = 0, bad: string[] = [], rack = 0;
  for (let F = 0; F < FRAMES; F++) { const d = dofAt(DOF, F).cInf, s = SHOTS[shotIndex(F)]; if (d >= 0.25) { on++; if (!["CU", "MS", "INSERT"].includes(s.type)) bad.push(s.id); }
    if (F > 0 && shotIndex(F) === shotIndex(F - 1) && Math.abs(d - dofAt(DOF, F - 1).cInf) > 1e-6) rack++; }
  const share = on / FRAMES; bad = [...new Set(bad)];
  say("DOF", share >= 0.25 && share <= 0.42 && !bad.length && rack === 0, `lens blur on ${(100 * share).toFixed(0)} % of frames (target ~33 %), on wide shots: ${bad.length ? bad.join(" ") : "none"}, changes inside a shot: ${rack}`);
}
// ---------------- CAPTION BAND: no eyes or mouths in 67-75 % of the frame height (house rule 3) ----------------
{
  const hits: string[] = [];
  for (let F = 0; F < FRAMES; F++) for (const w of WHO) { if (!onAt(w, F)) continue; const h = J(w, F).head, p = project([h.x * D_SCALE, h.y * D_SCALE - 0.03, h.z * D_SCALE], F);
    if (p.front && p.x > 0 && p.x < 1 && p.y > 0.67 && p.y < 0.75) hits.push(`${w}@f${F}`); }
  say("CAPTIONS", hits.length === 0, `faces in the caption band: ${hits.length}${hits.length ? " (" + hits.slice(0, 6).join(", ") + ")" : ""}`);
}
// ---------------- ALIVE: nobody frozen more than 12 frames (continuous micro-motion) ----------------
{
  let worst = 0, who = "";
  for (const w of WHO) { let run = 0, prev: THREE.Vector3 | null = null;
    for (let F = 0; F < FRAMES; F++) { if (!onAt(w, F)) { prev = null; run = 0; continue; } const h = J(w, F).head.clone().multiplyScalar(D_SCALE);
      if (prev && h.distanceTo(prev) < 0.001) { run++; if (run > worst) { worst = run; who = `${w}@f${F}`; } } else run = 0; prev = h; } }
  say("ALIVE", worst <= 12, `longest head stillness (< 1 mm/f): ${worst} f${who ? " (" + who + ")" : ""}`);
}
// ---------------- FEET: planted feet never under the floor (zero sinking); seated bodies too ----------------
{
  let worst = 0, at = "";
  for (let F = 0; F < FRAMES; F += 1) for (const w of WHO) { if (!onAt(w, F)) continue; const p = POSES[w](F);
    for (const f of [p.footR, p.footL]) { const sink = (0.034 - f.p[1]) * D_SCALE; if (sink > worst) { worst = sink; at = `${w}@f${F}`; } } }
  say("FEET", worst <= 0.001, `deepest ankle below its floor: ${(worst * 100).toFixed(2)} cm${at ? " (" + at + ")" : ""}`);
}
// ---------------- GESTURES: each listed gesture lies inside its actor's time on screen ----------------
{
  const off = GESTURES.filter((g) => !onAt(g.who, Math.max(0, g.t0)));
  say("GESTURES", off.length === 0, `${GESTURES.length} three-beat gestures, ${off.length} outside their actor's span`);
}
// ---------------- NO TEXT: no letters, digits or words drawn anywhere (brief) ----------------
{
  const files = fs.readdirSync("shorts/pudding").filter((f) => /\.(ts|tsx)$/.test(f) && f !== "checks.ts");
  const found = files.flatMap((f) => { const s = fs.readFileSync(`shorts/pudding/${f}`, "utf8"); return /fillText|strokeText|TextGeometry|FontLoader|<span|<div[^>]*>[^<]*\w/.test(s) ? [f] : []; });
  say("NO TEXT", found.length === 0, `text-drawing calls in ${files.length} source files: ${found.length ? found.join(", ") : "none"}`);
}
// ---------------- INK + LENS: the bridge short's passes, byte-identical; every built card marked for the lens ----------------
{
  const same = (f: string) => fs.readFileSync(`shorts/bridge/${f}`).equals(fs.readFileSync(`shorts/pudding/${f}`));
  const src = fs.readFileSync("shorts/pudding/Pudding.tsx", "utf8");
  const wired = /<InkPass \/>/.test(src) && /<LensBlur afterInk/.test(src) && /markCard\((g|card), chars\.localToWorld\((jt\.head\.clone\(\)|T\.toWorld\(jt\.head\))\)\)/.test(src);
  say("INK+LENS", same("inkpass.tsx") && same("lensblur.tsx") && wired, `inkpass.tsx ${same("inkpass.tsx") ? "identical" : "DIFFERS"}, lensblur.tsx ${same("lensblur.tsx") ? "identical" : "DIFFERS"}, InkPass → LensBlur(afterInk) + markCard(eyes): ${wired ? "wired" : "MISSING"}`);
}

lines.forEach((l) => console.log(l));
const pass = verdicts.every(Boolean);
console.log(`RESULT: ${pass ? "PASS" : "FAIL"} (${verdicts.filter(Boolean).length}/${verdicts.length})`);
process.exit(pass ? 0 : 1);
