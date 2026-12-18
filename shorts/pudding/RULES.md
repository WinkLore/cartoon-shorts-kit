# Rules of this short: The Pudding Guy (every note from the user is a numbered rule; measurable ones are checks in `checks.ts` or `tools/sheet.py`)

Source: the user's brief of 2026-12-17 (the real 1999 David Phillips "Pudding Guy" story, 20-shot plan, Stop 3 = Set Still),
plus `RULES.md` / `docs/STYLE_BIBLE.md` / `SKILL.md` where the brief says nothing. **Where the brief and the kit disagree, the brief
wins and the line says so.**

## 1. Voice and format
1. **The voice is `audio/Pudding.mp3`, untouched.** ffprobe: 51.330583 s → `FRAMES = ceil(51.330583 × 30) = 1540`. The voice starts at
   0.094 s (f3), inside the kit's f1-4 window, so no trim or pad. Mux with `ffmpeg -map`. *(check `FORMAT`)*
2. **1080x1920 at 30 fps; keyframes and tests at half size, 540x960** (`--scale=0.5`). No grain, crf 16.

## 2. No text, anywhere
3. **No embedded text, captions, numbers or labels** in the video (captions are added later in CapCut). Every sign, carton, barcode,
   document and screen is an icon: cup, cart, heart, star, plane, check mark, bars. *(check `NO TEXT`: no `fillText`/`strokeText`/
   `TextGeometry`/font loading/HTML text anywhere in `shorts/pudding/`)*
4. **The caption band (67-75 % of the frame height) stays free of faces** so CapCut captions never cover an eye. *(check `CAPTIONS`)*

## 3. Look
5. **Bright, sunny, colorful outdoors and vibrant indoors; never dark or gloomy.** Interiors have non-shadow-casting walls and ceilings,
   a strong fill, and a painted sunny world behind every window. *(check `tools/sheet.py` near-white ≤ 35 % per frame; a dark-frame
   look is judged on the sheet)*
6. **Thick black comic ink + toon textures**: `inkpass.tsx` and `lensblur.tsx` are byte-identical copies of `shorts/bridge/`
   (`INKPASS` #1a0e14, 2.6 px at 1080); the kit's character ink for the cast. Ink runs before blur. *(check `INK+LENS`: identical files,
   `<InkPass/>` mounted, `<LensBlur afterInk/>` mounted, `markCard(g, eyesWorld)` called on every character)*
7. **Depth of field**: sharp foreground characters, soft background, thin-lens CoC = cInf·|1 − focus/d|, focus on the eyes (or on the
   prop in an insert), cInf per shot type (`CINF`: hook CU 15.5, CU 13, MS 11, insert 12, wide 0), on ~1/3 of screen time, no rack focus inside a
   shot. *(check `DOF`: 25-42 % of frames, no wide shot blurred, 0 racks)*
8. **No z-fighting**: layered surfaces ≥ 2-4 cm apart or polygon-offset.

## 4. Pace and camera (brief overrides the kit's cut cap)
9. **20 shots, one every ~2.5 s, synced proportionally to the audio**: shot i starts at `round(i × 1540 / 20)` = 77 f each. The kit caps
   cuts at 10-12; the brief asks for 20 shots, so the cap is 19 cuts for this short. Three bird's-eye transitions (rule 18) replace
   the cuts S08→S09, S14→S15 and S15→S16, so 16 cuts remain. *(checks `SHOTS`, `CAMERA`: 16 declared cuts = 16 measured, ≤ 19,
   still ≤ 8 %, roll ≤ 18°, fov ≤ 112°)*
10. **Every hold creeps** (45 % linear + 55 % smootherstep glide per shot), so no frame is frozen.
11. **0.0 s hook**: f0 is a camera-facing close-up of David's shocked face among towering pudding stacks, a cup held up, with continuous
    micro-motion (tremble, blink-free wide eyes, breathing), face shading from the sun, Z-offset between face, cup and stacks.
    *(check `HOOK`: head in the frame's upper middle, both eyes open and looking at camera at f0)*

## 5. Acting
12. **Alive**: no character holds a dead-still pose longer than 12 f. *(check `ALIVE`)*
13. **Feet on the ground** (no float, no sink) on every standing frame. *(check `FEET`)*
14. **Gestures read**: every gesture named in the plan strikes inside its shot. *(check `GESTURES`)*
15. **Shot 20's "Adam Sandler-style character" is an invented cartoon star** (royal-blue suit open over a white shirt, red tie, black
    tufted hair): a nod to the film, not anyone's likeness. The kit's face rig has no single-eye wink, so the wink is the arc-eyes smirk
    plus a twinkle at the eye.
16. **Blistered fingers are cartoon**: red, throbbing fingertips and puffs of breath; no blood, no wounds.

18. **Bird's-eye transitions (user note after Stop 3; overrides the kit's "top-down 3 %" framing share).** The camera rises
    smoothly into a high angle, glides over the scene and dives into the next shot, with characters and props kept large:
    T1 S08→S09 (over the sunny lot and its loaded carts, over the packed van trunk, down to David loading the last box);
    T2 S10→S11 (up from the checkout belt to a high angle over the river of cups, match cut to the same high angle over the
    living room, whose ceiling lifts away, a dollhouse cutaway, then down onto David peeling); T3 S14→S15→S16 (over the yard, a
    top-down glide over the picnic table of peeling volunteers, a swoop into David as the green check paper lands in his hand).
    The high angle stops at about 62-70° down: the kit's face decals are built from the head's up axis projected off the view
    axis, which vanishes at 90°. The paths are Catmull-Rom splines through timed keys (`TRANSITIONS` in `layout.ts`), joined
    exactly to each shot's own camera, so the speed stays smooth. No character jumps in view: carts keep one clock across S08-S09;
    David waits by the picnic table through S15, and the volunteers stay seated and wave from the table in S16.
    **Speed:** the first full render strobed (flaw_scan: the S08 wipe and the swoops peaked at 100-190 px/f), so the swoops were
    slowed: each spans 40-60 f, apexes turn about 40-60°, and David leaves the store next to the van. Peaks are 47-64 px/f at
    1080, above the kit's 37 px/f glide guide (rule 23) because a 40-60° turn inside a 2.5 s beat needs it; the S08 wipe peaks
    near 35 px/f. *(checks `CAMERA` (no undeclared jump), `CAPTIONS` (no face crosses the caption band during a swoop); speeds
    measured with the kit's `screenMotion`)*

## 5b. Rigid heads, high angles, crispness (user note before the final render; root `RULES.md` §5 rules 28-30)
19. **Rigid heads**: no `head.dx/dy` anywhere; the head moves only by turn and by a roll about the neck pivot (life = ±0.025 rad roll);
    while the camera swings, heads stay within 0.5 rad of the lens (`cardPose`).
20. **High-angle tilt**: above 20° of camera elevation every card leans back towards the lens about its feet, 0.5·(e − 20°) up to 20°
    (`tiltOf`); hands, held props and the caption-band check use the tilted joints. To keep faces out of the caption band with the
    tilt, the T1 trunk key looks at [20.85, 1.0, 8.3] and the T3 keys at S15+50 / S16−4 were nudged ≈0.3 m (checked by `CAPTIONS`).
21. **Crispness**: `dpr` 1.5, antialias, ACES filmic (exposure 0.9, saturation gain 1.35), 2048² PCF-soft sun shadow, 2048² face
    canvas, and a 2048x1024 per-pixel antialiased globe map (smooth-noise coastlines, dark-green coast stroke, shallow-water rim).

22. **Hair inside the head circle** (user note after the S10/S15/S18 stills): the hair group's view elevation is capped at 15° and the
    cap is clipped to the ink ring's cone from the camera (`maskHead`, root rule 31).

## 6. Process
17. **Stop 3 (Set Still)**: rigs, props, lighting, ink and lens are built first; the 20 mid-shot keyframes are rendered and checked
    (`npm run check:pudding`, `tools/sheet.py`) and shown to the user. **No full video is rendered until the user approves the Set Still.**
