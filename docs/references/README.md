# Style reference pack (rules and shader patterns only)

Copied on 2026-12-21 from two public MIT repositories, to feed `docs/STYLE_BIBLE.md` §B and `RULES.md` §6.
Read `SHADER_AND_LOOK_PATTERNS.md` first: it is the distilled version, with the numbers and the GLSL ideas we actually use.
Nothing in `kit/`, `checkers/` or any short imports these files; they are reading material (this folder is outside `tsconfig.json`).
No frames, images, video or audio were copied.

| Folder | Source | What it holds |
|---|---|---|
| `mromidev-reports/` | `mromidev/claude-animated-shorts` `references/reports/` | `lighting.md` (shadow colour, key direction, card shading, rim, recipe 9.x), `grade.md` (fitted colour grade), `characters.md` (head and body shapes), `depth.md` (sky, fog, DOF), `CONTEXT.md` (how the study was done) |
| `mromidev-code/` | same, `templates/bridge/` | `lights.ts` (day/golden presets), `shade.ts` (two-tone world shader, tone-map inversion), `cardshade.ts` (lit character cards, golden inner rim), `grade.ts` (7-knot curve + 3-way tint + vignette), `lensblur.ts` |
| `stickman-engine/` | `12valor/3d-stickman-animation-engine` | `PRODUCTION_STANDARDS.md`, `CHANGELOG.md`, `characters.mjs` (`applyLitStyxShaders` = **litCharacters**), `lighting.mjs` (shadow light, HDRI), `post.js` (ACES grade chain), `camera.mjs` (framings and movements) |

Licences: both MIT, copied unchanged (`mromidev-code/LICENSE-mromidev`, `stickman-engine/LICENSE-stickman-engine`), credited in `NOTICE.md`.
The reports describe a private frame study of a third-party channel: they contain measurements and recipes, not its content.
Do not trace that channel's characters, props or shots.

**Not found:** neither repository contains an X-ray or blueprint shader. The only related items are the `cross-section` framing in
`stickman-engine/camera.mjs` and the depth-ink pass described in `mromidev-reports/depth.md`. `SHADER_AND_LOOK_PATTERNS.md` §6
gives our own recipe built from those parts; it is labelled as ours, not as an extract.
