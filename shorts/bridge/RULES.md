# Rules of this short: Ol' Ba-Dump (every note from the user is a numbered rule; measurable ones are checks in `checks.ts` or `tools/sheet.py`)

Source of the rules: the user's brief of 2026-12-16 (blueprint "Ricks Clips / Segment Zero Standard"), plus the kit's `SKILL.md` rules
where the brief says nothing. **Where the brief and the kit disagree, the brief wins and the line says so.**

## 1. Voice, script, format
1. **The voice is `audio/ bridge.mp3`, untouched** (the file name starts with a space). `voice_prep.py --speed 1.0 --cut 30`: one fixed
   gain to −18 LUFS, no pause cut, no speed-up. 65.47 s = 1965 f. *(check `FORMAT`)*
2. **The script is the user's exact text** (`script.txt`, 141 words). Captions use its spelling (whisper heard "old" for "Ol’" and
   "Ha-ha" for "Aww"; `make_words.py` keeps the script's words with whisper's times). *(check `WORDS`: 141 words, script order)*
3. **1080x1920 at 30 fps; every test and keyframe at half size, 540x960** (`--scale=0.5`). *(check `FORMAT`)*
4. **`audio/harrison.mp3.mp3` is never touched.**

## 2. The hook (0.0-2.5 s)
5. **f0 is an elevated 3/4 bird's-eye over the end of the teal bridge** (user's reference after Stop 4): the teal deck and its
   girder fascia, the clear open half-foot gap at the cliff edge (the concrete ledge's vertical curb face with its yellow stripe, the
   dark drop and the canyon below), and the Rookie standing on the deck end looking at the gap; then a slow push-in while he turns
   to camera with a smirk and points at the gap; all inside 0-55 f.
   *(checks `HOOK`: f0 looks 25-60° down; the gap is in frame and ≥ 16 px across at 1080 wide where the Rookie stands; the Rookie,
   head and feet, is in frame looking at the gap (≤ 20°); he faces the camera by f26 and the point gesture strikes by f32)*

## 3. The set (built complete, once)
6. **Sunlit striped red-orange desert canyon** with flat-topped mesas on the horizon, a bright turquoise river far below, drifting
   clouds, flying birds, construction cranes, and **two parallel bridges with crisp black outlines**:
   Rookie's teal/blue steel ARCH bridge in front (z = 0) with interlocking jagged plates at the cliff edge; the Rival's orange-red steel
   TRUSS behind it (z = −18) bolted flush into the rock on both cliffs. *(see `SET_SPEC.md`)*
7. **15+ moving elements** in the set. *(check `MOVING`: counts the animated elements listed in `SET_SPEC.md` §4)*
8. **Physical honesty of the gag:** the gap is half a foot (15.24 cm) all winter, then closes month by month with the heat
   (March: a donut, May: a hot dog, June: a potato chip), is flush on the Fourth, and the rival's flush bridge buckles instead.
   *(check `GAP`: 15.24 cm at f0, monotonic shrink f980-1380, 0 at f1380, donut/hot dog/chip each fit their month's slot)*

## 4. Pace and camera (brief overrides the kit's cut cap)
9. **A new visual every ~2.5 s, no shot longer than 4 s (120 f), continuous smooth camera travel inside every shot.** The kit caps cuts
   at 10-12 per short; the brief's pace needs 27 shots plus 1 insert angle (the burger macro inside S06 at f318), so the cap is raised to
   27 cuts for this short. *(checks `SHOT LENGTH` all < 120 f; `CAMERA` measured
   cuts = the 27 declared, still ≤ 8 %, roll ≤ 18°, fov ≤ 112°)*
10. **Every storyboard line of the brief is seen on its words** (the word-locked table in `PRODUCTION_SHEET.md`). *(check `ANCHORS`:
    each anchor frame lies inside its shot)*

## 5. The 2D comic layer (brief overrides the kit's "no on-screen text" rule)
11. **Two comic speech bubbles** ("Buddy... did you measure blindfolded?" f362-446; "Aww, somebody's hitting a growth spurt!" f1163-1231),
    their tails anchored to the Foreman's head (projected with the shot camera); a **SILENT badge** (f712-761); a **0 IN GAP ✔ badge**
    (f1448-1486); **3D "BA-DUMP!" pops** in the world on the bumps. Word-by-word captions always on, out of the faces' way.

## 6. Strict technical checks (from the brief)
12. **3-beat gestures:** every gesture is anticipation → strike → settle (`beat3()` in `acting.ts`). *(check `GESTURE`: for every
    gesture in `GESTURES` the hand moves back before the strike, overshoots, then settles ≥ 5 f)*
13. **Dynamic face shadow on turns:** the face's light is recomputed every frame from the sun, the head position and the head's real
    turn (`faceLight()`), so the shade crescent moves across the face when the head turns. *(check `FACE LIGHT`)*
14. **Proper Z-offset, zero sinking:** planted feet sit on the real floor (`floorAt()`: deck 0, the jagged plates +3 cm, the cliff ledge and the
    roads +2 cm, the rival deck's hump) and never go under it; hands that touch something touch it within 1 cm and never 3 mm inside. *(checks `FEET`, `TOUCH`)*
15. **Continuous micro-motion: nobody frozen more than 12 frames.** Breathing + head drift move every on-screen head every frame.
    *(check `ALIVE`: no actor's head stays within 1 mm for > 12 consecutive frames)*
16. **Bright frames under 35 % near-white** (L* > 95). *(measured on every keyframe by `tools/sheet.py`; the line prints PASS/FAIL)*

## 7. Delivery (user's notes of Stop 3)
18. **No burned-in voiceover captions in the final video** (the user adds their own in CapCut): the final render is the
    `BridgeNoCaptions` composition. Kept: the two speech bubbles, the SILENT and 0 IN GAP badges, and every 3D sign and BA-DUMP! pop.
19. **S23 (f1575-1650): closer and lower on the RED minivan braking right in front of the buckled orange deck.**

21. **Visual upgrades after Stop 4 (user's list, no rebuild):**
    - the hook of rule 5;
    - **no z-fighting at the seam:** a solid concrete cliff ledge (x 22.0-22.9 m, top +2 cm) with a clean vertical curb face exactly
      at the rim; the roads start where a deck or the ledge ends (no surface overlaps another) and sit 2 cm above the decks with a
      polygon offset; the camera's near plane follows the shot (3 cm only for macros, up to 30 cm), so far surfaces keep apart;
    - no cross struts floating over the orange truss's roadway; the hard hats sit on top of the head card (raised, and drawn in
      front of the face layer from any angle, so high cameras do not slide the hat over the face);
    - the March/May/June food (donut, hot dog, chip) at 1.8x, resting ON TOP of the jagged plates across the slot;
    - illustrated surfaces: ink strata, broken minor strata, crack hatching and a rim line on the canyon walls and mesas; desert
      grain and speckles on the plateaus and canyon floor; white wavy ripple strokes drifting on the river;
    - thick comic ink: heavier inverted-hull outlines on bridges, abutments, ledge, mesas and props, plus a full-screen ink pass
      (`inkpass.tsx`: depth silhouettes and hard creases, ~5 px at 1080x1920 within 10 m) that also outlines the kit characters.

20. **Final audio = `audio/ bridge.mp3` itself**, muxed onto the rendered picture as AAC. The word clock was measured on
    `voice_en.wav`, which `voice_prep.py` made by trimming the mp3's 93 ms of leading silence. So the mp3 starts 0.093 s in, with
    nothing else changed, which keeps every word frame-locked.

## 8. Stops
17. **STOPPING POINT 3 (set still): no MP4 renders until the user approves the keyframes.** (Approved with the 2 fixes of rules 18-19.) Deliverables at this stop: the word-locked
    production table, the complete 3D set, and 540x960 keyframe contact sheets (`tools/sheet.py`).
