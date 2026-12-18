# Set spec: The Pudding Guy

Nine stages are built once, side by side along x (`STAGE_X` in `layout.ts`); only the stage of the current shot is visible. The painted
sky dome follows the camera. Sun direction `SUN = [-0.36, 0.78, 0.52]`, strength 3, fill 1.45, Neutral tone mapping.

| Stage | Origin x | Shots | What is in it |
|---|---|---|---|
| drive | 0 | S01, S04 | Green lawn, street, sidewalk, driveway; yellow house with red roof; trees, flowers, distant houses; blue mailbox with a flap; towers of pudding cartons and cup pyramids around David (S01); the jet that bursts out of the mailbox and takes off (S04) |
| kitchen | 400 | S02, S03 | Mint cabinets, island counter, fridge, pendant lamps, fruit bowl, sunny window; the hero carton (gold seal, plane icon, barcode on its back); the lightbulb |
| store | 800 | S05, S06, S07, S10 | Tiled floor, ceiling lights; the expensive aisle with giant floor stacks of soup cans and pasta boxes and an icon sign; the pudding wall (pink back panel, cups and cartons); the hero cup and the spinning quarter under a soft spotlight; two carts; the checkout belt with a scrolling texture, the register and the cashier |
| fronts | 1200 | S08, S09 | Parking lot with lines; six colored storefronts with striped awnings and icon signs; lamps, parked cars (out on the front lot, clear of the S08 camera); five loaded carts rolling out of every store; the orange minivan with its hatch up and a 4×4×7 cargo of cartons; the last carton |
| living | 1600 | S11, S12, S13 | Plank floor, rug, curtains, art, sofa, lamp, plant; the ceiling lifts away whenever the camera is above it (T2 dollhouse view); table and chair; towers of cartons, a pile of peeled labels, flying labels; the window framing the charity truck (heart on its side) and the center with its heart behind it |
| charity | 2000 | S14, S15, S16 | Brick center with a 3D heart, awning, the charity truck, folding table, picnic table, bunting, balloons, trees; David's S16 mark is beside the picnic table (10.2, 1.2) so the T3 swoop flies from the table to him; three volunteers in lime vests; donated cartons, a basket of labels; the green paper with the gold check |
| airport | 2400 | S17 | Tarmac with markings; the jet with its door open and gear down; the blue stairs truck; terminal and tower; a parked jet; two jets flying overhead |
| globe | 2800 | S18 | A bright 3D globe (green land, tan tropics, white poles, blue sea) that spins; glowing golden routes drawn over time; a tiny jet flying the newest route; clouds |
| cinema | 3200 | S19, S20 | Magenta walls, purple ceiling with star dots, gold frame with bulbs, red curtains, sconces, 11 rows of seats with a center aisle; the screen is a real opening onto the movie set behind it: tiled floor, painted sunny backdrop, towers of cartons, cup pyramids, a giant open cup, spotlights, confetti; the star |

## Cast (`cast.ts`)
- **David**: sky-blue shirt with white panel and buttons, khaki belt band, brown hair. Faces: shock, read, grin, no, smug, focus,
  ouch, blow, idea, proud.
- **Cashier**: green polo, red apron, ponytail; gasp face.
- **Volunteers 1-3**: lime vests over orange / magenta / blue shirts (ponytail; mustache); cheer face.
- **The star**: royal-blue suit, white shirt, red tie, black tufted hair; wink and hug faces.

## Moving elements
S01 cup tremble; S02 seal gleam; S03 lightbulb pop and twinkles; S04 barcodes flying, mailbox flap, poof, jet takeoff; S06 quarter
spin and breathing spotlight; S07 cups swept in parabolas into the cart; S08 thirty carts rolling out and David pushing his out of the door of store 4, next to the van; S09 the last carton pushed
in and squashed; S10 belt texture and river of cups; S11 flying labels; S12 throbbing fingertips and breath puffs; S13 twinkles;
S14 the two-carton stack passed at waist height from David's hands to the volunteer's; S15 labels into the basket; S16 falling paper; S17 jets overhead; S18 globe spin, route trails, flying
jet, clouds; S20 confetti and wink twinkles; every character breathes, blinks and gestures.
