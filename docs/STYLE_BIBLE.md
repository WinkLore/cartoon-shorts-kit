# the reference channel style bible (study of latest 20 shorts, 2026-10-30)
Private study only. Videos: vids/ (720p, original EN audio), transcripts: tx/, per-video measurements: measure/summary.json,
30 fps contact sheets: measure/<video>_sheets/ (each sheet = 2 s, 60 frames).

## Format
- Vertical 1080x1920, 30 fps, 31-78 s (median ~60 s), voice starts at frame 1-4 (no intro, no logo, no outro, no CTA).
- Voice: one male narrator, fast and steady: 3.5-4.1 words/s (median 3.7), almost no pauses (word gaps >0.25 s total <1 s per video).
- Loudness -14 LUFS integrated, LRA ~2.4 LU (heavily compressed). Music/SFX bed under voice only ~5-10 dB below speech.
- Captions: one word (sometimes 2-3) at a time, white bold sans, thin black outline, lower-middle, hard swaps on each word.
  (OUR RULE: no captions unless the user asks.)

## Script formula (20/20 follow it)
1. **Hook = paradox stated as fact, sentence 1, no setup.** A person did something that sounds dumb/impossible with stakes,
   or "If you X, you'd Y", or "X is illegal, yet ...". ~10-16 words.
2. **Setting in 1-2 lines**, present tense, concrete details (time of day, a named everyman, numbers).
3. **Escalation, 3-6 beats**: others laugh / doubt / mock (short in-character dialogue lines), stakes climb.
   1-2 exaggeration jokes per video (claim vs reality, "so slow X, and X was ...").
4. **Mystery beat**: a question or "Wait, ...?" (~1 per video).
5. **Pivot word "You see,"** (14 of 20 videos) → the real mechanism. Often an everyday analogy
   ("Ever ...?", "think about the last time ...", "picture your body as ...").
6. **Ironic payoff** in the last 1-2 sentences, short, lands the twist. Video ends on the last word.
- Two modes: story mode (third person "he", named everyman, present tense) and "Imagine you're..." second person.
- Sentences ~13.5 words median, plain spoken English, contractions, no jargon unless explained in the next clause.

## Picture
- 2D flat cartoon characters (simple outlined faces, thin black outline, flat colors) standing in **3D toon environments**.
- 3D environments: hand-painted textures, saturated colors, **thin black ink outlines on 3D geometry** (edges + creases),
  soft depth of field on backgrounds, warm key light + blue/purple shadows, light pools (window light) that also tint the characters.
- Characters receive scene light/shadow (they are lit, not pure emission), cast ground shadows.
- Color stats (per video median): lum mean 0.43-0.54, lum std 0.21-0.29, p2 0.03-0.11 (deep darks), p98 0.9-1.0,
  saturation 0.38-0.65 (very saturated). Lighting changes with story beats (noon -> sunset -> night-blue for the explanation).
- Every sentence is illustrated literally; props carry the joke (beers, frogs, milk cart).

## Camera / editing (measured)
- **Hard cuts almost never**: 0-1 per video in 12/20 videos; most "cuts" detected are 4-frame flash effects.
- Camera holds ~80% of frames (moves < 0.5 px/frame); moves are **ease-out bursts**: peak speed at the first frame of the move,
  decaying over ~8-10 frames (720p px/frame e.g. 6, 26, 12, 14, 6, 5, 2, 1).
- Transitions = continuous camera moves: follow an object (bullet, oil stream, ball) from one subject to the next,
  whip pans with motion blur, fly-through (window/porthole), or a 6-8 frame crossfade dissolve when changing place.
- Slow push-ins during holds; low camera heights; frequent dutch tilts for drama/falls.

## Effects
- Muzzle fire, glow/aura bursts, sparkles on impact, splash sprites, speed lines, dust puffs, music notes, stars,
  light shafts; all flat 2D cartoon sprites composited into the 3D scene.

---

# B. Upgrades from the two reference kits (added 2026-12-21)
Sources: `mromidev/claude-animated-shorts` (reports + `templates/bridge/`) and `12valor/3d-stickman-animation-engine`, both MIT.
Copies and the distilled numbers live in `docs/references/` (start with `SHADER_AND_LOOK_PATTERNS.md`). Section A above is the
measured look of the reference channel; this section is how we reproduce it **with PlotBolt standards on top**.
PlotBolt standards win on conflict: 2048 px face canvas, neck-pivot head lock, 20 % forehead hair mask, `ExtrudeGeometry` props,
golden rim light, roughness/metalness materials, `ACESFilmicToneMapping`, 2048 px `PCFSoftShadowMap`, no baked-in text,
bright sunny scenes. The matching rules are `RULES.md` §6.

## B1. Lighting
- Day: warm key from the side (az 75°, el 48° from the camera axis), frozen per shot. Shadows are warm violet-blue, not grey:
  shade/lit luminance ≈ 0.50, saturation kept (shade `[0.30,0.29,0.36]`, lift `[0.05,0.06,0.11]` against lit `[1.58,1.50,1.33]`).
- Golden hour: backlight (az ≈ 6°, el ≈ 7°), long soft shadows toward the lens, violet shade, sky `#6a4f8c` → `#ffd08a`.
  Golden is a story beat, not the default: PlotBolt scenes stay bright and sunny.
- Heads are the brightest, cleanest thing in frame (V ≈ 0.97 in every light), tinted by the scene at ~55 %, with a 5-15 % side
  gradient toward the key and a lavender far side; torsos 10-25 %.
- Rim: the sun-facing 2 px edge of skin and torso gets a warm gold (`≈ #f28429`, `[0.95,0.52,0.16]`); hats and thin parts do not.
  PlotBolt keeps this golden rim in sunny scenes too, at lower strength.

## B2. Colour grade
Tone map first (ACES), grade second: 7-knot curve with gentle S (mid knot 0.60 day / 0.54 golden), saturation 1.05 mids,
shadow tint a touch violet, highlights a touch warm, vignette ≤ 0.12 day / 0.20 golden. Darks stay colourful and warm
(not grey): reference dark chroma ≈ 12. Re-fit the grade whenever lighting changes.

## B3. Camera framing
Keep section A's glide-and-hold behaviour; add the stickman vocabulary: dolly-push/pull, crash/snap zoom (fov −9 to −16),
whip-pan with roll 0.05, orbit, crane, parallax, recoil, **cross-section** for "inside" beats, over-the-shoulder, reaction.
`frameSubject` with fill 0.82 keeps vertical two-shots inside the frame; the dolly is clamped to the first obstruction − 0.12 m.

## B4. Character shading (litCharacters)
Heads are shaded as a sphere, bodies and limbs as a cylinder (fake round normals from the drawing's UV), as PBR materials with
roughness 0.82-0.90, metalness 0, alpha-tested silhouette shadows. Features (eyes, mouth) neither cast nor get round normals.
Faces stay white-based: tint the light, never the albedo.

## B5. X-ray / blueprint
Neither kit has one; our recipe (blueprint grid + depth-ink edges, fresnel X-ray shell, clip-plane cross-section) is in
`docs/references/SHADER_AND_LOOK_PATTERNS.md` §6. Used only for explanation beats, bright and clean, labels as world objects.
