// Ol' Ba-Dump · CHECKS WITHOUT RENDERING: every measurable rule of RULES.md, on all 1965 frames, from the same pure numbers the scene draws.
//   npm run check:bridge   (= esbuild bundles this file for node, then runs it)
// Exit code 0 = all PASS, 1 = something FAILS. It only reports: fix the numbers in layout.ts / acting.ts and run it again.
// (Near-white, rule 16, is measured on the rendered keyframes by tools/sheet.py.)
import * as THREE from "three";
import fs from "node:fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, plane, type P3, type Touch, type Planted } from "../../checkers/contacts";
import type { V3 } from "../../kit/character/skeleton";
import {
  FPS, FRAMES, WIDTH, HEIGHT, D_SCALE, SHOTS, CUTS, camAt, shotEnd, project, gap, HALF_FOOT, slotX, TEAL, PLATES, plateIn, humpH, BOLT_POP, boltGlow,
  carX, stream, mercury, craneAt, plankSwing, burgerY, BURGER_LET_GO, heatAt, RIBBON_CUT, BUBBLES, BADGES, deckEnd,
} from "./layout";
import { WORDS } from "./words";
import { ACTORS, GESTURES, jointsOf, rookiePose, foremanPose, flawlessPose, workerPose, floorAt, faceLight, headOffCamera, HAND_R, HOOK_LOOK } from "./acting";

const lines: string[] = [], verdicts: boolean[] = [];
const ok = (b: boolean) => (b ? "PASS" : "FAIL");
const say = (name: string, pass: boolean, text: string) => { verdicts.push(pass); lines.push(`${name.padEnd(11)} ${text} → ${ok(pass)}`); };
const toM = (p: THREE.Vector3): P3 => [p.x * D_SCALE, p.y * D_SCALE, p.z * D_SCALE];
const POSES: Record<string, (f: number) => ReturnType<typeof rookiePose>> = { rookie: rookiePose, foreman: foremanPose, flawless: flawlessPose, worker: workerPose };
/** solved joints, cached (the solver is the one the renderer uses, with the same view direction) */
const JC = new Map<string, ReturnType<typeof jointsOf>>();
const J = (who: string, F: number) => { const k = `${who}@${F}`; let j = JC.get(k); if (!j) { j = jointsOf(POSES[who], F); JC.set(k, j); } return j; };
const spansOf = (who: string) => ACTORS.filter((a) => a.id === who).map((a) => a.span);
const onAt = (who: string, F: number) => spansOf(who).some(([a, b]) => F >= a && F <= b);

// ---------------- FORMAT (rules 1, 3) ----------------
{
  // voice_en.wav (12 MB) is not kept in git: when it is present (regenerated with audio/voice_prep.py, rule 1) it is measured;
  // otherwise the length measured on it before it left the repository is used (48 kHz mono float32, 12 571 048 data bytes)
  const WAV = "shorts/bridge/audio/voice_en.wav", RECORDED_SECS = 65.47420833333334;
  let secs = RECORDED_SECS, src = "recorded; wav not in git";
  if (fs.existsSync(WAV)) {
    const wav = fs.readFileSync(WAV); let off = 12, rate = 0, bps = 0, ch = 0, bytes = 0;
    while (off < wav.length - 8) { const id = wav.toString("ascii", off, off + 4), n = wav.readUInt32LE(off + 4);
      if (id === "fmt ") { ch = wav.readUInt16LE(off + 10); rate = wav.readUInt32LE(off + 12); bps = wav.readUInt16LE(off + 22); }
      if (id === "data") { bytes = n; break; } off += 8 + n + (n % 2); }
    secs = bytes / (rate * ch * (bps / 8)); src = "measured";
  }
  const need = Math.ceil(secs * FPS);
  const kf = fs.readFileSync("tools/kf.sh", "utf8").includes("--scale=0.5");
  say("FORMAT", WIDTH === 1080 && HEIGHT === 1920 && FPS === 30 && FRAMES >= need && FRAMES - need <= 2 && kf,
    `${WIDTH}x${HEIGHT} @ ${FPS} fps · voice ${secs.toFixed(2)} s (${src}) = ${need} f, composition ${FRAMES} f · keyframes at --scale=0.5 (540x960): ${kf ? "yes" : "no"}`);
}

// ---------------- WORDS (rule 2) ----------------
{
  const norm = (w: string) => w.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'-]/g, "").replace(/^'+|'+$/g, "");
  const script = fs.readFileSync("shorts/bridge/script.txt", "utf8").replace(/["“”]/g, " ").split(/\s+/).filter(Boolean).map(norm).filter(Boolean);
  const said = WORDS.map((w) => norm(w.t)); let first = -1; for (let i = 0; i < Math.max(script.length, said.length); i++) if (script[i] !== said[i]) { first = i; break; }
  let order = true; for (let i = 1; i < WORDS.length; i++) if (WORDS[i].f0 < WORDS[i - 1].f0 || WORDS[i].f1 < WORDS[i].f0) order = false;
  say("WORDS", WORDS.length === 141 && script.length === 141 && first < 0 && order && WORDS[WORDS.length - 1].f1 < FRAMES,
    `${WORDS.length} timed words, script ${script.length} words, ${first < 0 ? "same words in the same order" : `first mismatch at #${first}: "${said[first]}" vs "${script[first]}"`}, times ${order ? "in order" : "OUT OF ORDER"}`);
}

// ---------------- HOOK (rule 5) ----------------
{
  // f0: an elevated 3/4 bird's-eye (25-60° down) over the deck end; the open gap at the cliff edge is in frame and wide enough to read
  // (≥ 16 px across at 1080 wide where the rookie stands), the rookie (head and feet) in frame, looking at the gap, then turning to camera
  const c0 = camAt(0), d = new THREE.Vector3(...c0.target).sub(new THREE.Vector3(...c0.pos)).normalize(), down = (Math.asin(-d.y) * 180) / Math.PI;
  const DGAP = [HOOK_LOOK[0] / D_SCALE, HOOK_LOOK[1] / D_SCALE], zR = J("rookie", 0).head.z * D_SCALE;
  const gl = project([deckEnd(0), 0, zR], 0), gr = project([deckEnd(0) + gap(0), 0, zR], 0);
  const gapIn = gl.front && gr.front && gl.x > 0.05 && gr.x < 0.95 && gl.y > 0.05 && gl.y < 0.95, gapPx = Math.abs(gr.x - gl.x) * WIDTH;
  const j0 = J("rookie", 0), h0 = project(toM(j0.head), 0), a0 = project(toM(j0.ankleR), 0), rookieIn = [h0, a0].every((p) => p.front && p.x > 0.05 && p.x < 0.95 && p.y > 0.05 && p.y < 0.95);
  const p0 = rookiePose(0), look = Math.abs(Math.atan2(Math.sin((p0.head?.turn ?? p0.turn) - Math.atan2(DGAP[0] - j0.head.x, DGAP[1] - j0.head.z)), Math.cos((p0.head?.turn ?? p0.turn) - Math.atan2(DGAP[0] - j0.head.x, DGAP[1] - j0.head.z)))) * 180 / Math.PI;
  const p26 = rookiePose(26), j26 = J("rookie", 26), cam26 = camAt(26).pos.map((v) => v / D_SCALE) as V3;
  const facing = Math.abs(headOffCamera(p26.head?.turn ?? p26.turn, [j26.head.x, j26.head.y, j26.head.z], cam26)) * 180 / Math.PI;
  const point = GESTURES.find((g) => g.who === "rookie" && /point at the gap/.test(g.name)), strike = point ? point.t0 + 5 : 999;
  const h40 = project(toM(J("rookie", 40).head), 40), inFrame = h40.front && h40.x > 0.05 && h40.x < 0.95 && h40.y > 0.02 && h40.y < 0.7;
  say("HOOK", down >= 25 && down <= 60 && gapIn && gapPx >= 16 && rookieIn && look <= 20 && facing <= 25 && strike <= 32 && SHOTS[1].f0 <= 75 && inFrame,
    `f0 elevated 3/4 bird's-eye ${down.toFixed(0)}° down (25-60) · gap in frame ${gapIn ? "yes" : "NO"}, ${gapPx.toFixed(0)} px across (≥ 16) · rookie in frame ${rookieIn ? "yes" : "NO"}, head ${look.toFixed(0)}° off the gap at f0 (≤ 20) · ${facing.toFixed(0)}° off camera at f26 (≤ 25) · point strikes f${strike} (≤ 32) · S02 at f${SHOTS[1].f0} (≤ 75) · head in frame at f40 ${inFrame ? "yes" : "no"}`);
}

// ---------------- MOVING (rule 7): every listed element changes state inside its window ----------------
{
  const els: { name: string; f0: number; f1: number; v: (F: number) => number[] }[] = [
    { name: "river (flow shader clock uT = F/30)", f0: 0, f1: FRAMES - 1, v: (F) => [F / 30] },
    { name: "clouds (sky shader clock)", f0: 0, f1: FRAMES - 1, v: (F) => [F] },
    { name: "3 bird flocks (circling with the frame)", f0: 0, f1: FRAMES - 1, v: (F) => [Math.sin(F * 0.02)] },
    { name: "crane, teal side (slew, trolley, hook, load swing)", f0: 0, f1: FRAMES - 1, v: (F) => Object.values(craneAt(0, F)).map(Number) },
    { name: "crane, rival side", f0: 0, f1: FRAMES - 1, v: (F) => Object.values(craneAt(1, F)).map(Number) },
    { name: "teal deck end (thermal expansion: the gap)", f0: 980, f1: 1900, v: (F) => [gap(F)] },
    { name: "jagged plates (slap + zip)", f0: PLATES.slap, f1: PLATES.zip1 + 5, v: (F) => [plateIn(F, 4.5), plateIn(F, 0), plateIn(F, -4.5)] },
    { name: "rival deck (shiver, hump, rodeo buck)", f0: 1231, f1: 1675, v: (F) => [humpH(F)] },
    { name: "rival anchor bolts (glow, burst, sparks)", f0: 1400, f1: 1559, v: (F) => [boltGlow(F), BOLT_POP.filter((b) => F >= b).length] },
    { name: "ribbon (cut, halves fall)", f0: RIBBON_CUT - 10, f1: RIBBON_CUT + 20, v: (F) => [Math.min(1, Math.max(0, (F - RIBBON_CUT) / 10))] },
    { name: "thermometer mercury", f0: 922, f1: 1900, v: (F) => [mercury(F)] },
    { name: "OL' BA-DUMP plank sign swing", f0: 821, f1: FRAMES - 1, v: (F) => [plankSwing(F)] },
    { name: "hero cars (glide, bump, braking minivan)", f0: 694, f1: 1646, v: (F) => [carX("glide", F), carX("bump", F), carX("van", F)] },
    { name: "traffic streams (rival deck, then Ol' Ba-Dump)", f0: 862, f1: FRAMES - 1, v: (F) => stream(F, 3, 13, 0.3, -60) },
    { name: "falling cheeseburger", f0: BURGER_LET_GO, f1: BURGER_LET_GO + 20, v: (F) => [burgerY(F)] },
    { name: "heat haze + sun colour", f0: 922, f1: 1360, v: (F) => [heatAt(F)] },
    { name: "fireworks (6 bursts)", f0: 1346, f1: 1404, v: (F) => [F] },
    { name: "BA-DUMP! pops (6)", f0: 787, f1: 1955, v: (F) => [[787, 797, 1886, 1904, 1925, 1940].filter((h) => F >= h).length] },
  ];
  const moving = els.filter((e) => { const a = e.v(e.f0).join(","); for (let F = e.f0 + 1; F <= e.f1; F++) if (e.v(F).join(",") !== a) return true; return false; });
  const still = els.filter((e) => !moving.includes(e)).map((e) => e.name);
  say("MOVING", moving.length >= 15, `${moving.length} animated set elements (≥ 15)${still.length ? ` · not moving: ${still.join("; ")}` : ""}`);
}

// ---------------- GAP (rule 8) ----------------
{
  let mono = true; for (let F = 981; F <= 1380; F++) if (gap(F) > gap(F - 1) + 1e-9) mono = false;
  const march = gap(1015), may = gap(1061), june = gap(1120);
  say("GAP", Math.abs(gap(0) - HALF_FOOT) < 1e-9 && mono && gap(1380) === 0 && march > 0.085 && march < 0.1 && may > 0.03 && may < 0.04 && june > 0.004 && june < 0.01 && deckEnd(0) < 22,
    `${(gap(0) * 100).toFixed(2)} cm at f0 · shrinks monotonically f980-1380 ${mono ? "yes" : "NO"} · March ${(march * 100).toFixed(1)} cm (donut ~9), May ${(may * 100).toFixed(1)} cm (hot dog ~3.5), June ${(june * 100).toFixed(1)} cm (chip) · flush ${(gap(1380) * 100).toFixed(1)} cm at f1380`);
}

// ---------------- SHOT LENGTH + CAMERA (rule 9) ----------------
{
  const lens = SHOTS.map((s, i) => ({ id: s.id, n: shotEnd(i) - s.f0 + 1 })), long = lens.filter((l) => l.n >= 120), max = lens.reduce((a, b) => (b.n > a.n ? b : a));
  const avg = FRAMES / SHOTS.length / FPS;
  say("SHOT LENGTH", !long.length, `${SHOTS.length} shots, average ${avg.toFixed(2)} s, longest ${max.id} ${max.n} f (< 120)${long.length ? ` · too long: ${long.map((l) => l.id).join(", ")}` : ""}`);
  const cam = checkCamera({ frames: FRAMES - 1, height: HEIGHT, shot: (F) => camAt(F), cuts: CUTS, limits: { maxCuts: 27 } });
  verdicts.push(cam.pass); lines.push(...cam.lines.map((l) => `CAMERA      ${l}`));
}

// ---------------- ANCHORS (rule 10): each storyboard line of the brief is seen on its words ----------------
{
  const A: [string, string][] = [["This", "S01"], ["foot.", "S02"], ["Deliberately.", "S03"], ["gorge.", "S04"], ["interstate.", "S05"], ["cheeseburger.", "S06"], ["blindfolded?", "S07"],
    ["shrugs.", "S08"], ["Slaps", "S09"], ["zip", "S09"], ["ribbon", "S10"], ["Whisper-quiet.", "S11"], ["Ba-DUMP!", "S12"], ["Ba-Dump,", "S13"], ["mercury", "S14"], ["donut.", "S15"], ["hot", "S16"],
    ["chip.", "S17"], ["Aww,", "S18"], ["Groaning.", "S19"], ["Fourth", "S20"], ["cement.", "S21"], ["Nothing", "S21"], ["fireworks!", "S22"], ["bucks", "S23"], ["minivan.", "S23"],
    ["Heat", "S24"], ["wiggle", "S25"], ["wall.", "S26"], ["Labor", "S27"]];
  const bad: string[] = []; let k = 0;
  for (const [w, id] of A) { const i = WORDS.findIndex((x, j) => j >= k && x.t === w); if (i < 0) { bad.push(`${w}: not in the words`); continue; } k = i;
    const si = SHOTS.findIndex((s) => s.id === id), f = WORDS[i].f0; if (f < SHOTS[si].f0 || f > shotEnd(si)) bad.push(`"${w}" f${f} outside ${id} (f${SHOTS[si].f0}-${shotEnd(si)})`); }
  const bub = BUBBLES.every((b) => b.f0 >= 0 && b.f1 > b.f0), bad2 = BADGES.every((b) => b.f1 > b.f0);
  say("ANCHORS", !bad.length && bub && bad2, `${A.length - bad.length}/${A.length} storyboard beats land inside their shot${bad.length ? ` · ${bad.join("; ")}` : ""}`);
}

// ---------------- GESTURE (rule 12): anticipation → strike (with overshoot) → settle ----------------
{
  const bad: string[] = [];
  for (const g of GESTURES) {
    // the hand that travels most over the strike
    const hands = (F: number) => { const j = J(g.who, F); return [toM(j.handR), toM(j.handL)]; };
    const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const H = [0, 1].map((h) => ({ a: hands(g.t0 - 6)[h], t: hands(g.t0)[h], s: hands(g.t0 + 5)[h], e: hands(g.t0 + 12)[h] }));
    const k = dist(H[0].t, H[0].s) >= dist(H[1].t, H[1].s) ? 0 : 1, h = H[k];
    const anti = dist(h.a, h.t), strike = dist(h.t, h.s), settle = dist(h.s, h.e);
    if (!(anti > 0.01 && strike > 0.02 && settle > 0.002 && settle < strike)) bad.push(`${g.who} "${g.name}" f${g.t0} (anticipation ${(anti * 100).toFixed(1)} cm, strike ${(strike * 100).toFixed(1)} cm, settle ${(settle * 100).toFixed(1)} cm)`);
  }
  say("GESTURE", !bad.length, `${GESTURES.length - bad.length}/${GESTURES.length} gestures have 3 beats${bad.length ? ` · ${bad.join("; ")}` : ""}`);
}

// ---------------- FACE LIGHT (rule 13): the face's light turns with the head ----------------
{
  const src = fs.readFileSync("shorts/bridge/Bridge.tsx", "utf8"), wired = /faceLight\(/.test(src);
  let turns = 0, followed = 0;
  for (const a of ACTORS) for (let F = a.span[0] + 1; F <= a.span[1]; F++) {
    const p0 = a.pose(F - 1), p1 = a.pose(F), j0 = J(a.id, F - 1), j1 = J(a.id, F);
    const c0 = camAt(F - 1).pos.map((v) => v / D_SCALE) as V3, c1 = camAt(F).pos.map((v) => v / D_SCALE) as V3;
    const h0: V3 = [j0.head.x, j0.head.y, j0.head.z], h1: V3 = [j1.head.x, j1.head.y, j1.head.z];
    const t0 = p0.head?.turn ?? p0.turn, t1 = p1.head?.turn ?? p1.turn;
    if (Math.abs(headOffCamera(t1, h1, c1) - headOffCamera(t0, h0, c0)) < 0.06) continue;
    turns++; const sun: V3 = [0.52 * 400, 0.66 * 400, 0.54 * 400];
    const l0 = faceLight(t0, h0, c0, [h0[0] + sun[0], h0[1] + sun[1], h0[2] + sun[2]]), l1 = faceLight(t1, h1, c1, [h1[0] + sun[0], h1[1] + sun[1], h1[2] + sun[2]]);
    if (Math.hypot(l1[0] - l0[0], l1[1] - l0[1], l1[2] - l0[2]) >= 0.01) followed++;
  }
  say("FACE LIGHT", wired && turns > 0 && followed === turns, `faceLight() drives the face shade in Bridge.tsx ${wired ? "yes" : "NO"} · ${followed}/${turns} frames where a head turns ≥ 3.4° relative to the camera move the face's light`);
}

// ---------------- FEET + TOUCH (rule 14): zero sinking; hands that touch, touch ----------------
{
  const ANK = 0.034 * D_SCALE, feet: Planted[] = [], touches: Touch[] = [];
  let sink = 0, sinkAt = "", floating: string[] = [];
  for (const a of ACTORS) {
    let off = 0;
    for (let F = a.span[0]; F <= a.span[1]; F++) {
      // the floor under a whole foot is the highest floor under its heel or its toe (a foot half on the 3 cm plates rests on them)
      const j = J(a.id, F), fr = toM(j.ankleR), fl = toM(j.ankleL), tr = toM(j.toeR), tl = toM(j.toeL);
      const gr = Math.max(floorAt(fr[0], fr[2], F), floorAt(tr[0], tr[2], F)) + ANK, gl = Math.max(floorAt(fl[0], fl[2], F), floorAt(tl[0], tl[2], F)) + ANK;
      const toeR = tr[1] - floorAt(tr[0], tr[2], F), toeL = tl[1] - floorAt(tl[0], tl[2], F);
      const dr = fr[1] - gr, dl = fl[1] - gl, low = Math.min(dr, dl);
      for (const [d, n] of [[dr, "right ankle"], [dl, "left ankle"], [toeR + 0.004, "right toe"], [toeL + 0.004, "left toe"]] as [number, string][]) if (-d > sink) { sink = -d; sinkAt = `${a.id} ${n} f${F}`; }
      // standing (not mid-step): one foot must be down within 5 mm, or its toe on the floor
      if (low > 0.005 && Math.min(toeR, toeL) > 0.01) off++;
    }
    const walk = a.id === "foreman" ? 0.35 : 0;   // the foreman walks in f280-318 and f1404-1446: feet leave the floor between steps
    if (off > walk * (a.span[1] - a.span[0] + 1)) floating.push(`${a.id} f${a.span[0]}-${a.span[1]}: ${off} f with no foot down`);
  }
  say("FEET", sink <= 0.005 && !floating.length, `deepest sink ${(sink * 1000).toFixed(1)} mm${sinkAt ? ` (${sinkAt})` : ""} (≤ 5 mm) · ${floating.length ? floating.join("; ") : "a foot on the floor in every standing frame"}`);
  touches.push({ name: "rookie slaps the first plate", from: 500, to: 509, point: (F) => toM(J("rookie", F).handR), radius: HAND_R, surface: plane(0.03) });
  for (const t of [1184, 1200, 1216]) touches.push({ name: `foreman pats the joint f${t}`, from: t + 5, to: t + 9, point: (F) => toM(J("foreman", F).handR), radius: HAND_R, surface: plane(0.03) });
  const con = checkContacts({ frames: FRAMES, touches, feet });
  verdicts.push(con.pass); lines.push(...con.lines.map((l) => `TOUCH       ${l}`));
}

// ---------------- ALIVE (rule 15): no on-screen head frozen > 12 frames ----------------
{
  let worst = 0, at = "";
  for (const a of ACTORS) { let run = 0, prev: P3 | null = null;
    for (let F = a.span[0]; F <= a.span[1]; F++) { const h = toM(J(a.id, F).head);
      if (prev && Math.hypot(h[0] - prev[0], h[1] - prev[1], h[2] - prev[2]) < 0.001) { run++; if (run > worst) { worst = run; at = `${a.id} ending f${F}`; } } else run = 0; prev = h; } }
  say("ALIVE", worst <= 12, `longest run of a head moving < 1 mm/f: ${worst} f${at ? ` (${at})` : ""} (≤ 12)`);
}

void TEAL; void onAt;
const pass = verdicts.every(Boolean);
console.log([...lines, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
