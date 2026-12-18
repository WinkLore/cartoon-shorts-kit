# Production sheet: The Pudding Guy

Audio `audio/Pudding.mp3`, 51.330583 s = 1540 f at 30 fps. 20 shots × 77 f (2.57 s), cut at `round(i × 1540 / 20)`.
Shot plan = the user's 20 beats in order, synced proportionally to the voice. Keyframe = the shot's middle frame (`keyframes/`).

| Shot | Frames | Seconds | Stage | Type | DOF (cInf px) | Keyframe | Beat |
|---|---|---|---|---|---|---|---|
| S01 | 0-76 | 0.00-2.53 | drive | CU | 15.5 on eyes | f38 | Shock hook: David wide-eyed to camera among towering pudding stacks, holding one cup up |
| S02 | 77-153 | 2.57-5.10 | kitchen | MS | sharp | f115 | The engineer: sunny kitchen, David reads the back of a pudding box with a gleaming gold seal |
| S03 | 154-230 | 5.13-7.67 | kitchen | CU | 13 on eyes | f192 | The loophole: lightbulb grin as he spots the barcode offer |
| S04 | 231-307 | 7.70-10.23 | drive | WS | sharp | f269 | Barcode-to-plane: paper barcodes fly into the blue mailbox, a jet bursts out and takes off |
| S05 | 308-384 | 10.27-12.80 | store | FS | sharp | f346 | Expensive aisle: giant soup cans and pasta boxes tower over David, he shakes his head |
| S06 | 385-461 | 12.83-15.37 | store | INSERT | 12 on the cup | f423 | The quarter find: spotlight on one pudding cup next to a spinning quarter |
| S07 | 462-538 | 15.40-17.93 | store | MS | sharp | f500 | Clearing shelves: David sweeps rows of cups off the shelf into carts |
| S08 | 539-615 | 17.97-20.50 | fronts | WS | sharp | f577 | Ten stores: fast wipe along sunny storefronts as full carts roll out |
| S09 | 616-692 | 20.53-23.07 | fronts | FS | sharp | f654 | Stuffing the minivan: packed to the roof, the last box barely fits |
| S10 | 693-769 | 23.10-25.63 | store | MS | 11 on cashier eyes | f731 | Shocked cashier: jaw dropped as an endless river of cups rolls down the belt |
| S11 | 770-846 | 25.67-28.20 | living | FS | sharp | f808 | Peeling marathon: living room buried in boxes, David peels labels at the table |
| S12 | 847-923 | 28.23-30.77 | living | CU | 13 on eyes | f885 | Blistered fingers: David winces and blows on red, sore fingertips |
| S13 | 924-1000 | 30.80-33.33 | living | FS | sharp | f962 | Charity idea: David at the sunny window sees the charity truck and smiles |
| S14 | 1001-1077 | 33.37-35.90 | charity | FS | sharp | f1039 | Donating: David hands stacks of boxes to cheerful volunteers |
| S15 | 1078-1154 | 35.93-38.47 | charity | FS | sharp | f1116 | Volunteers peel barcodes happily at a sunny picnic table |
| S16 | 1155-1231 | 38.50-41.03 | charity | INSERT | 12 on the paper | f1193 | Tax break: a green paper with a gold check lands in David's hand, volunteers wave |
| S17 | 1232-1308 | 41.07-43.60 | airport | WS | sharp | f1270 | Million miles: David climbs the airplane stairs as jets soar overhead |
| S18 | 1309-1385 | 43.63-46.17 | globe | WS | sharp | f1347 | Fly free for life: the jet draws glowing golden routes across a bright 3D globe |
| S19 | 1386-1462 | 46.20-48.73 | cinema | WS | sharp | f1424 | Hollywood: a vibrant cinema, the camera pushes into the screen |
| S20 | 1463-1539 | 48.77-51.30 | cinema | MS | 11 on star eyes | f1501 | Inside the movie: a cartoon star in a blue suit hugs towering pudding stacks and winks |

## Stop log
- **Stop 3 (Set Still)**: rigs, props, lighting, ink and lens built; 20 mid-shot keyframes rendered at 540x960; `npm run check:pudding` 11/11 PASS; `tools/sheet.py` near-white PASS. Waiting for the user's approval before the full render.
- **Stop 3 notes (user: "Fix three weak shots")**: S08 is now a fast wipe along the storefronts with five loaded carts rolling out of every store, landing on David pushing his cart out of a door (`arrive` 0.7: the glide lands at 70 % of the shot, then creeps). S13: the charity truck and center moved into the window's view, David to its left side. S14: David and the volunteer stand 1 m apart and the stack (two cartons) passes at waist height, beside their faces. Sheet `keyframes/fixes_S08_S13_S14.jpg`.
- **Bird's-eye transitions (user note after Stop 3, before the full render)**: T1 f593-648 (S08 → S09, no cut at f616), T2 f743-769 + f770-802 (S10 rises to the apex over the belt, match cut at f770 to the same high angle over the living room, then down onto David), T3 f1051-1183 (S14 → S15 → S16, no cuts at f1078 and f1155; S15 is now the top-down glide over the picnic table). Cuts: 16. Sheets `keyframes/transition1_S08-S09.jpg`, `transition2_S10-S11.jpg`, `transition3_S14-S16.jpg`.
- **After the first full render (QA)**: flaw_scan found strobing in the S08 wipe and the swoops. Restaged: S08 lands on David at store 4 (beside the van); T1 f579-678, T2 f713-769 + f770-824, T3 f1033-1201. Camera peaks 47-64 px/f (were 100-190). Re-rendered.

## Delivery (Stop 4)
- `final/pudding_final.mp4` (kept out of git by `.gitignore`): 1080x1920, 30 fps, 1540 frames, 51.333 s, H.264 crf 16 + AAC 192k; voice `audio/Pudding.mp3` muxed untouched with `-map` (no `-shortest`: it dropped the last 4 frames), starts at 0.091 s; integrated loudness −22.6 LUFS (the user's file, not normalised).
- `npm run check:pudding`: 11/11 PASS (16 cuts, caption band clear, no text).
- Frame limits (RULES §7): no black, white or frozen frame, 0 unplanned pops (luma 0.38-0.86, median 0.64).
- `flaw_scan.py` with `flaw_meta.json` (cuts + the camera sweeps as `planned`): 288 local events, 25 above 0.3, all reviewed as intended motion (S03 gesture strike 1.16, the S04 poof and jet shadow, the S01 tremble, steps, the tumbling cup pile, the S12 throb lines, confetti). The sweeps themselves were checked by eye: smooth, no strobing.
- Contact sheet: `final/contact_every_30f.jpg`.

## Re-delivery (quality upgrade)
- Fixes: rigid head (pivots only at the neck), cards tilt toward high cameras (max 0.35 rad), 2048x1024 globe for S18, 2048 face canvas, dpr 1.5, antialias, ACES tone mapping (with a saturation gain to keep the colours bright), 2048 PCF soft shadows. Hair cap pitched to at most 15° from the camera and clipped inside the head's ink circle (`maskHead`).
- `npm run check:pudding`: 11/11 PASS before the render. Render: 82 min at concurrency 3 (about 9 s per frame).
- `final/pudding_final.mp4`: 1080x1920, 30 fps, 1540 frames (decoded count), 51.333 s, H.264 crf 16 + AAC 192k, 91.7 MB. No black or frozen frames (blackdetect, freezedetect); luma avg 106-209 of 255.
- Stills from the final video: `keyframes/final_S10_cashier_f745.jpg`, `keyframes/final_S15_volunteers_f1128.jpg`; contact sheet `final/contact_every_30f.jpg`.
