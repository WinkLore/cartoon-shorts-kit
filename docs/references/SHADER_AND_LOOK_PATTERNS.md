# Look patterns distilled from the two reference kits

Sources: `mromidev-*` (Mr omi, `claude-animated-shorts`) and `stickman-engine/` (12valor / thuann-vn, `3d-stickman-animation-engine`).
Where a number is ours (PlotBolt standard) it says so. Values are linear unless a hex colour is given.

## 1. Lighting
| Pattern | Value | Source |
|---|---|---|
| Two-tone world shading | `albedo × mix(shadeCol, litCol, sunTerm)`, `sunTerm = shadowMapVisibility × smoothstep(0, term, N·L)`; keep some cosine: `lit × mix(1, N·L, 0.35)`; up-facing faces a little brighter (`sideK` 0.84) | `shade.ts` |
| Day shadows are warm, not grey | shade/lit Y ≈ 0.50 on the same surface, saturation kept. Day preset: lit `[1.58,1.50,1.33]`, shade `[0.30,0.29,0.36]`, lift `[0.05,0.06,0.11]`, sun az 75° / el 48° from the camera axis | `lights.ts`, `lighting.md` §0 |
| Golden hour | backlit: sun az 6° / el 7°; lit `[1.5,0.68,0.24]`, shade violet `[0.15,0.15,0.30]`; sky `#6a4f8c` → `#ffd08a`; fog `#efb489` | `lights.ts` |
| Sun is camera-relative, frozen per shot | no sun swimming; long soft shadows towards the lens at golden | `lighting.md` §2 |
| Shadow map | 2048², bias −0.0011, normalBias 0.042, radius 2.6, extent 12 | `lighting.mjs` `configureShadowLight` |
| HDRI fill | `scene.environment` from a PMREM, intensity 0.60 (heads `envMapIntensity` 0.28, bodies 0.38) | `lighting.mjs`, `characters.mjs` |
| Shadow strength | soften: `light.shadow.intensity × 0.62`, radius ≥ 2.3 | `post.js` |
| Contact | no SSAO look: ink line + soft blob under each character (day), long soft cast shadow (golden) | `lighting.md` §4 |

## 2. Colour grade
- Order: render (HDR half-float) → ink → lens blur → bloom → **tone map (ACES)** → grade → SMAA (`post.js`, `grade.ts`).
- Grade = RGB curve through 7 knots (x = 0, .1, .25, .5, .75, .9, 1) + saturation per zone (shadows / mids / highlights) + zero-luma 3-way tint + vignette.
- Day (gentle S, fitted to the relit world): `ky [0,.1,.28,.6,.835,.945,1]`, sat `[1.0,1.05,1.0]`, shadow tint a hint of violet, vignette 0.12 from r 0.45.
- Golden: `ky [0,.09,.245,.54,.8,.93,1]`, sat `[1.0,1.12,1.15]`, blue-violet shadows, orange highlights, vignette 0.20.
- Stickman chain (simpler): ACES → `c = (c−.5)·uCon+.5` → sat → shadow tint `×(0.82,0.98,1.12)` weighted `(1−luma)·uTeal`, highlight warm `×(1.14,1.0,0.82)` weighted `luma·uWarm`, vignette, `uSat` 1.02.
- Measured targets (reference): deep darks not grey (dark chroma 12, warm hue ~39°), p98 L* ≈ 95, mean saturation 0.38-0.65.
- Take-away for us: grade strength is a dial (`amount`); re-fit after any lighting change, because a grade fitted to flat stills over-brightens a relit scene.

## 3. Camera framing (additions to RULES §4)
- Stickman movement table, tuple = (right, up, away, fov, roll, focus): `dolly-push −0.65·smooth(t)` on z, `dolly-pull +0.75`, `crash-zoom fov −16·snap`, `snap-zoom −9`, `whip-pan 1.2 + roll 0.05·sin`, `tracking 0.65`, `orbit 0.6·sin(t/2)`, `crane 0.8 up`, `parallax 0.45 right / −0.13 z`, `recoil 1.6·t(1−t)⁴`. `smooth = t²(3−2t)`, `snap = smooth(min(1, 3.8t))`.
- `frameSubject`: distance = max(w / (2·tan(fov/2)·aspect), h / (2·tan(fov/2))) / fill, with fill 0.82 for a 9:16 two-shot so faces and key props stay inside the frame.
- `constrainCameraDistance`: clamp the dolly to the first obstruction minus 0.12 m (no walls through the lens).
- Open on a legible frame 0 in motion; a visible change every 1-3 s.
- Framing vocabulary worth keeping: extreme-close-up, medium-close-up, over-the-shoulder, point-of-view, low/high/top-down, macro, **cross-section**, environmental-reveal, reaction.

## 4. litCharacters (3D-lit character shading)
Stickman `applyLitStyxShaders(root)` swaps flat card materials for `MeshStandardMaterial`, keeping the drawn map and alpha silhouette:
- `alphaTest 0.5`, `alphaToCoverage`, `DoubleSide`, **metalness 0**, **roughness** head 0.86 / feature 0.90 / body 0.82.
- Fake round normals injected after `normal_fragment_begin` from the map UV:
  - head: `h = clamp((uv−.5)·2.15, ±0.92)`, `n = normalize(h.x·.95, h.y·.85, sqrt(max(.08, 1−|h|²)))`, mix 0.90 (a sphere);
  - body/limbs: `cx = clamp((u−.5)·2, ±.9)`, `cy = clamp((v−.5)·.45, ±.25)`, `n = normalize(cx·.85, cy, sqrt(max(.16, 1−cx²·.72)))`, mix 0.86 (a cylinder);
  - face features: gentle flat normal `(f.x, f.y, .9)`, mix 0.70, no shadow casting.
- Cards cast shadows with an alpha-tested `MeshDepthMaterial` (RGBA packing) so the shadow has the silhouette, not the quad; features do not cast.
- Faces stay pure white-based: tint the light, not the albedo.
- Mr omi's version (`cardshade.ts`) instead keeps the card unlit-looking but light-aware: scene tint at 0.55, shadow floor `charShade` 0.86, side gradient towards the sun (head: preset `charGrad` × 5.5, capped at 0.4; torso: `bodyGrad` × 1.6), lavender far side `[0.92,0.90,0.96]`, and a **golden inner rim**: the outermost ~2 px of the sun-facing skin/torso edge gets `+vec3(0.95,0.52,0.16)` (skin and torso only, never hats or thin parts).
- Our reading: use stickman's PBR normals for form, cardshade's side gradient + warm inner rim for the toon finish.

## 5. Sky, fog, depth (from `depth.md` / `lights.ts`)
- Day sky stops (elevation °): `#b8d0ec` 0, `#9cbfea` 3, `#6a9fe0` 8, `#4f8cdb` 16, `#3373cc` 40; fog `#b8d0ec` 25-300 m; clouds lit `#fbf8f1`, shade `#c3cbe9`.
- Sky and fog are written through `untone(target)` so the on-screen colour equals the target after tone mapping (`shade.ts`; for ACES do the same with an ACES inverse or just tune on a render).
- Glow only on emissive sources (bloom threshold 1.0, intensity 0.5); stickman default `bloom 0.05`, threshold 1.45 when ≤ 0.08.

## 6. X-ray / blueprint (our recipe: neither kit ships one)
Built from parts that do exist (depth ink, two-tone shader, cross-section framing). Use for "how it works inside" beats only.
1. **Blueprint mode.** Background `#0b3a6e`; grid at 1 m (fine 0.1 m at 25 % alpha) drawn on the floor/wall plane in the fragment shader with `fwidth` anti-aliasing; every prop switches to `MeshBasicMaterial` `#cfe8ff`, `toneMapped:false`, edges from the depth-ink pass (`inkpass.tsx`, line `#e8f4ff`, 2 px at 1080) so contours come from the same silhouette/crease logic as the world ink. Dimension lines and labels are **world objects** the brief asks for, never baked text.
2. **X-ray mode.** Outer shell: `MeshStandardMaterial`, `transparent`, `opacity 0.18`, `depthWrite:false`, plus a fresnel term `pow(1 − N·V, 2.5)` added to emissive (`#7fd8ff`); inner parts (bones, pipes, mechanism) drawn after with `depthTest` normal so they read through the shell. Keep the key light; do not drop to flat.
3. **Cross-section.** A clip plane (`renderer.localClippingEnabled = true`, `material.clippingPlanes`) cuts the prop; a back-face pass in a flat accent colour caps the cut. Frame it as `cross-section` (static) per `camera.mjs`.
4. Order in the pipeline: ink → lens blur → bloom (emissive only) → tone map → grade. The fresnel glow uses the emissive HDR ×3 rule, not extra bloom.
5. Switch by cut or a 6-8 f dissolve, never mid-shot; the rest of the short stays bright and sunny.
