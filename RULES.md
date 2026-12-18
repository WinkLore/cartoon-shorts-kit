# House rules: every short inherits these

Every new short starts from these rules before its own `shorts/<name>/RULES.md` is written. Order of precedence:
1. the user's brief for that short (`shorts/<name>/RULES.md`; where it overrides a house rule, the line says so);
2. **this file**;
3. the measured targets in `references/*.md` and the working rules in `SKILL.md`.

Where this file and a reference disagree, this file wins (the conflicting reference lines point here).
Sources: the visual upgrades of the Ol' Ba-Dump short (`shorts/bridge/RULES.md` §21, `shorts/bridge/inkpass.tsx`) and the
measured look rules of Mr omi's *Claude Animated Shorts* (MIT, see `NOTICE.md`): `docs/STYLE_BIBLE.md`, its `SKILL.md`
and its `templates/bridge/` (`lensblur.ts`, `story.ts`, `Bridge.tsx`). Only rules and numbers were taken: no frames,
images or video from any channel are in this repository.

Nothing here changes `kit/` (except the opt-in `PAINT_RES` knob of §5, whose default keeps older shorts as they were),
`checkers/` (`flaw_scan.py` included) or `shorts/bridge/inkpass.tsx`. Every pixel size below
is given at 1080x1920 and scales with output height / 1920, so 540x960 tests and 1440x2560 exports look the same.

---

## 1. Clean delivery: no subtitles, no labels
1. **The final video has no burned-in captions or subtitles**, unless the user asks for them for that short. The user adds
   their own captions afterwards (CapCut or similar). Render the `…NoCaptions` composition of the short
   (`PirateShipNoCaptions`, `BridgeNoCaptions`); keep word-by-word subtitles as a switchable layer for tests and other
   languages only.
2. **No on-screen text** except what belongs to the world (signs, labels painted on props) and comic devices the brief asks
   for (speech bubbles, badges). No logo, no watermark, no title card, no intro, no outro, no call to action.
3. **Keep the caption band free anyway:** no eyes or mouths in the 67-75 % band of the frame height, so the user's own
   captions never cover a face.
4. **Voice starts on frame 1-4**, the video ends on the last word (or on its loop frame). No silent head or tail.
5. **Mux, don't re-render:** Remotion writes a silent audio track, so always map explicitly:
   `ffmpeg -y -i silent.mp4 -i mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest final.mp4`.
6. **No film grain** (the reference measures none; 2.5 % grain made a 2K file 3.6x larger and turns to mush after upload).
   Final encode `--crf=16`.
7. **Clean-frame QA on the no-caption render** (captions change every word and read as pops): `checkers/flaw_scan.py`
   as in `SKILL.md` step 7, plus these limits on every frame: no black frame (mean luma < 0.04), no unplanned white frame
   (> 0.93), no frozen span ≥ 12 f, no unplanned pop (frame difference > 3x the local median + 1.0). Planned flashes and
   cross-fades go in the meta file as `planned`.

## 2. Ink (comic outline)
8. **Two lines, never mixed up:**
   - **World ink:** a full-screen depth ink pass, `shorts/bridge/inkpass.tsx` (`<InkPass />` inside the `<ThreeCanvas>`,
     settings in its exported `INKPASS`): silhouettes and hard creases from jumps in 1/z, ~5 px within 10 m (to 45 % further
     off), fading out with the fog (140 → 520 m). Flat floors at a grazing angle make no false lines. Copy it (and
     `lensblur.tsx`) into the new short's folder; do not edit the originals.
   - **Character ink:** the kit's own line, baked in `kit/` (dark plum, thicker on the shadow side). The world ink may
     add a silhouette around a card but never redraws its face.
   - Reference targets: world line near-black `#030303`-`#0b0a0c`, 5.1 px at 6 m → 3.3 px at 90 m, creases from 35°, no line
     on wall/floor joins or on the horizon.
9. **Ink is drawn before any blur.** A blur in the same pass as the ink overwrites it: render → ink → lens blur → bloom →
   tone map → grade.
10. **No z-fighting:** anything laid over a surface sits ≥ 4 cm above it (`SKILL.md` step 7), or ≥ 2 cm with a polygon
    offset; surfaces start where the previous one ends instead of overlapping; the camera's
    near plane follows the shot (3 cm only for macros, up to 30 cm otherwise).

## 3. Lens blur (depth of field)
Sharp is the default. Depth of field is a deliberate choice on chosen beats, never a fixed lens.
11. **Thin-lens blur, not a smoothstep DOF.** Blur-disc radius in px at 1080x1920:
    `CoC(d) = cInf · |1 − focus / d|`, × `nearScale` in front of the focus plane, clamped to `maxCoC`.
    `d` and `focus` are **view-axis** distances (`(point − cam.position) · camForward`), not Euclidean.
    Helper settings: `maxCoC = 24`, `nearScale = 1.2`, off below `cInf < 0.25`, every px × (output height / 1920).
12. **How much (`cInf`, px at 1080x1920) per shot type:**

    | Shot | cInf | Notes |
    |---|---|---|
    | Hook close-up / foreground-framed CU | 15-16 | the strongest blur of the short |
    | Close-up | 12-14 | |
    | Medium shot | 10-12 | |
    | Full shot (only when chosen) | 7-8 | |
    | Gentle sway / wide (only when chosen) | 5 | |
    | Establishing, wide, aerial, busy crowd beat | **0** | must stay readable |
    | Insert / object macro | 10-14 | focus on the object |
    | Foreground framing object | 15-24 (falls out of the formula) | |

13. **When:** on about **1/3 of screen time**, mostly CU, MS, inserts and foreground-framed shots. Wides stay sharp.
14. **Focus on the eyes** of the subject (front row of a group); for inserts on the object. Default focus = the camera's look
    point.
15. **No rack focus inside a shot.** `cInf` changes only at shot keys, ramping over the same `dur` as the camera glide
    (a `DOF` table next to the camera keys: `{ f, dur?, cInf, focus? }`, linear ramp from the previous entry).
16. **Clean edges, no flicker:** a sample counts only if its own CoC reaches the pixel; a farther sample never spreads wider
    than the pixel's own CoC (sharp subjects keep clean silhouettes, no halos); renormalise by the accepted weights; a fixed
    sample pattern (Vogel disc, golden angle 2.39996), no per-frame noise. Reference build: a 16-tap pre-pass over 0.29 x
    CoC, then a 64-tap main gather over 0.96 x CoC plus a 32-tap near-field gather for blurred foregrounds.
17. **The sky gets the full `cInf`** (depth = far plane), so clouds are soft in DOF shots.
18. **The pass: `shorts/bridge/lensblur.tsx`** (copy it into the new short next to `inkpass.tsx`; settings in `LENS`,
    per-shot values in `CINF`). Wiring, three lines:
    - `<InkPass /><LensBlur afterInk cInf={d.cInf} focus={() => eyes} />` inside the `<ThreeCanvas>`, after the ink
      (without the ink pass: `<LensBlur cInf={…} focus={…} />`, it then draws the frame itself);
    - `const d = dofAt(DOF, frame)` with the short's `DOF: Dof[]` table (rule 15);
    - **`markCard(g, eyesWorld)` on every built character** (`chars.localToWorld(jt.head.clone())`). The kit draws heads,
      face layers and hats pulled towards the lens, so without the mark the blur sees the head as foreground and softens it.
      Marked cards are seen at one depth, their eyes'.
    With `cInf` below 0.25 the pass draws nothing extra; when on, it costs one more scene draw plus two full-screen passes.
    Measured on Ol' Ba-Dump f125 (CU, cInf 13, focus on the eyes): face 99 % and body 100 % of their edge sharpness kept,
    crane and truss behind blurred to ~0 %. Do not add a library DOF (`DepthOfFieldEffect` caps the disc at `bokehScale`
    px, grains above 8 px and under-blurs foregrounds).
19. **Glow only on emissive sources** (sun, lamps, fire, sparks): bloom threshold 1.0, intensity 0.5, 6 mip levels,
    radius 0.6; emissive HDR ×3 (sparks ×8). White faces, eyes and clouds never glow: their edges stay the crispest.

## 4. Camera framing and movement
20. **Framing targets** (fraction of frame height from the top):

    | Shot | Share | Head top y | Visible character height | Feet y | Foreground object |
    |---|---|---|---|---|---|
    | CU | ~3 % | 0.28 | 0.65 | cut | 39 % |
    | MS | ~27 % | 0.35 | 0.50 | cut at ~0.80 | 38 % |
    | FS | ~28 % | 0.38 | 0.35 | 0.75 | 16 % |
    | WS | ~12 % | 0.50 | 0.15 | 0.64 | 16 % |
    | EWS | ~8 % | 0.51 | 0.10 | 0.59 | 5 % |
    | Inserts | ~22 % | — | — | — | 9 % |

    Horizon at y = 0.45 (0.39-0.50) on level shots. Camera height median **0.79 x** the character's height (0.67-1.00);
    eye level 82 %, high 11 %, low and top-down 3 % each; fewer than 15 % of shots below 0.5 x.
21. **Lens:** the kit's lens rules stay (`references/camera_and_cuts.md` §1, checked by `checkers/camera_check.ts`:
    vertical field ≤ 112°, roll ≤ 18°). A short may choose the reference's tighter 34-46° lens in its own RULES.md;
    the framing targets above hold either way.
22. **Foreground framing** in about 1/3 of MS/CU: a recognisable object (rail post, chain, flag, shoulder, hat, bush) at
    0.3-0.5 x the focus distance, covering 10-25 % of one frame edge, never a face, never closer than ~2 m to the lens when
    it is large (huge cut-off blobs). An unrecognisable cut-off blob is removed, not kept.
23. **Moves are smootherstep glides** of 18-40 f: `glide(u) = u³(u(6u − 15) + 10)`, peak speed 1.875 x distance / dur,
    peak ≤ 25 px/f at 720p (≈ 37 px/f at 1080). A reframe bigger than about half a frame width or 40 % zoom is a hard cut.
    A glide is centred on its word: the key starts dur/2 earlier.
24. **Every hold creeps:** no static hold of 4 f or more. Push in 0.15-0.35 %/f, ~0.6 %/f for ~35 f on punch words,
    with 8 f soft edges: `pushK(f, f0, rate, punch, n)` scales the camera-to-look distance by `exp(−Σ rate)`; near walls zoom
    `tan(fov/2)` instead of dollying. No hand-held float.
25. **Rolls** of 4-5° (up to 8°) over ≥ 18 f on emphasis beats; a held tilt ≤ 0.07 rad (4°). Dutch angles ≤ 2 % of frames.
26. **Impact kicks:** the image offset flips sign every frame, ~3 px at 720p per unit (×1.5 at 1080), roll ±0.23° per unit,
    decaying to 0 over 7 f as `(1 − n/7)^1.5`, starting on the first frame at or after the hit.
27. **The kit's checks still rule:** `npm run check` (cuts, still frames, roll, field, pace, contacts) must say PASS after
    any camera change; the creep of rule 24 is what keeps the still-time line green.

## 5. Character cards and crispness (from the Pudding Guy short; every new short applies them by default)
28. **Rigid head on the neck pivot.** A head is one rigid circular disc: it moves only by `head.turn` and `head.tilt` (the
    kit's tilt is a roll of the head axis about the chin, i.e. the neck pivot). **Never set `head.dx` / `head.dy`**: they slide
    the head off the neck and out of its hair cap / shadow. Life on the head ("micro-motion") is a small roll, ±0.02-0.03 rad.
    While the camera swings round a card, the head turns to keep within **0.5 rad of the lens** (the 2.5D face layer squashes
    its features `1 − 0.5·sin(off)`, so ≤ 0.5 rad keeps that ≥ 0.76 and steady); a deliberate back-to-camera look is left
    alone. Reference: `shorts/pudding/acting.ts` `cardPose`.
29. **High-angle tilt.** Above **20° of camera elevation** (seen from the head) the whole card leans back towards the lens about
    the floor between its feet, `0.5·(e − 20°)` up to **20°**; the card is built for the camera brought into its own tilted frame,
    so the face, ring and skin still face the real lens, and the flat contact shadows stay on the floor. A high or top-down
    camera never sees a flattened head, and props held in a hand follow the tilted joints. Keep the camera ≤ 62° down (the face
    layer's basis breaks at 90°). Reference: `shorts/pudding/acting.ts` `tiltOf`, `shorts/pudding/Pudding.tsx`.
30. **Crispness (zero-timeout settings):**
    - render supersampling **`dpr = 1.5`** on the `ThreeCanvas` (1620x2880 drawn, 1080x1920 out), `antialias: true`; the ink
      width and the lens CoC already scale with the drawing buffer (`P.v.y / 1920`), so nothing else changes;
    - **`ACESFilmicToneMapping`**, exposure ~0.9, with a luma-preserving saturation gain (~1.35) at the end of three's ACES chunk
      so sunny toon colours keep the approved saturation (measure mean HSV saturation against the last approved render);
    - sun shadow **2048x2048 `PCFSoftShadowMap`** (set after `mountLight`, before the first compile);
    - character face canvas **2048x2048**: `PAINT_RES.face = 2048` (`kit/character/paint.ts`) before the first frame;
    - procedural maps that fill the frame (globes, signs, posters) at **≥ 2048 px** on their long side, computed per pixel with
      analytic antialiasing (coverage across one texel), no canvas blur, mipmapped with 16x anisotropy.
    Before a full render, time a few lens-blur frames at full size (they dominate the render time on `--gl=swangle`).
31. **Hair stays inside the head circle.** The face layer, skin ball and ink ring face the lens, but the kit's hair cap is 3D and
    follows the head axis, so from a high camera its crown slid down over the face and the skin ball poked through it. On every
    built card: (a) the head group pitches back about the head centre so the lens never sees it more than **15° above its
    equator** (no change below that); (b) the cap, its ink hull and its hairline ink are **clipped to a cone from the camera through
    the head's ink ring** (32 clipping planes, 0.016 D inside the ring's outer edge; `gl.localClippingEnabled = true`). Ponytails,
    loose hairs and crown tufts keep their silhouettes. Reference: `shorts/pudding/Pudding.tsx` `maskHead`.
