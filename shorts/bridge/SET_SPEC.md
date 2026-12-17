# Ol' Ba-Dump — the 3D set

The whole set is built once (`world.ts` → `canyon.ts`, `bridges.ts`, `props.ts`) and lit by one sun. Every shot is a camera inside it.
All numbers live in `layout.ts`. Units are metres; y is up; the plateaus and both decks are at y = 0.

## 1. The canyon (`canyon.ts`)
| Element | Build |
|---|---|
| Gorge walls | Grid meshes with **red-orange rock bands** in vertex colour (10 band colours, 2–6 m bands, waviness), flat-faceted, with **procedural ink strata** in the shader (`illustrated()` in `mats.ts`): wavy strata lines on the band edges, broken minor strata, crack hatching and a black rim line. Rims at x = ±22, floor 48 m down. Near the bridges the **east wall is a sheer cliff** (`sheer(z)`), so the half-foot slot looks straight down onto the water. |
| River | A **turquoise** ribbon 47.2 m down that follows the bend (`riverCX`) and hugs the east cliff under the bridges. A flow shader draws streaks, foam edges and **white wavy ripple strokes** drifting downstream, clock `uT = F/30`. |
| Plateaus | Sand-coloured with **desert grain and speckles** (shader, also on the canyon floor), on both rims; **two roads** each side (asphalt, yellow centre line, white edges) running to the horizon. The roads start exactly where a deck or the cliff ledge ends (no overlap) and sit 2 cm above the decks. |
| Mesas | **14 flat-topped mesas** on the horizon, banded and ink-strata'd like the walls, with a thick outline. |
| Sky | A painted dome: blue gradient, sun disc with glare, **drifting clouds** (shader clock), and a summer **heat haze** (`uHeat`). The HDRI (kloppenheim) lights the scene only; it is never shown. |
| Birds | **3 flocks** circling over the gorge. |
| Dressing | About 900 sage bushes, cacti and rocks; traffic cones and barriers; boulders on the floor; the crews' site trailers: **ROOKIE CREW** (teal) and **FLAWLESS BRIDGE CO.** (orange). |
| Abutments | Concrete seats under both ends of both bridges; the cap is at rim + 0.15. |
| Cliff ledge | East rim, teal side: a **solid concrete approach slab** x 22.0–22.9 m, top +2 cm, with a clean **vertical curb face exactly at the rim**, a yellow safety stripe along its top and a dark shaded face below: the gap reads as an open drop and the seam never z-fights. |

## 2. The two bridges (`bridges.ts`), thick black cel outlines (inverted-hull ink on every mesh, plus the full-screen ink pass `inkpass.tsx` over the whole picture)
**Rookie's bridge (front, z = 0): teal/blue steel ARCH.**
- 9.2 m deck with two lanes. Twin parabolic arch ribs spring from the walls 22 m down. Hangers, floor beams and teal rails.
- The deck ends **15.24 cm (half a foot) short of the east cliff** (`gap(F)`). The last 0.5 m of the deck is a 12 cm steel lip, so you can see through the slot into the gorge.
- The **jagged expansion plates**: 15 segments per side, each a sawtooth with 30 teeth and tread studs. They are slapped down at f498 and **zip together** from +z to −z over f540–563.
- The deck slides with the heat: it **closes the gap** month by month (March 9.4 cm, May 3.6 cm, June 0.8 cm), is flush on the Fourth, and opens to 3 cm on Labor Day.

**The rival's bridge (behind, z = −18): orange-red steel TRUSS, bolted flush into the rock on both cliffs.**
- An 11-panel Pratt truss 5.2 m high, built from members cut into 0.9 m pieces so the whole truss can bend. No cross struts over the roadway (nothing floats above the deck).
- Anchor plates with **8 bolts** each end.
- Signs: FLAWLESS BRIDGE CO. on a brand board, GRAND OPENING on a banner, the ribbon with its bow.
- In the heat the deck **shivers** (from f1231). Then the bolts **glow red** (f1400–1500) and **burst** with sparks (f1503–1529), and the deck **arches up 2.1 m and bucks** like a rodeo bull (f1563–1620). It stays humped.

## 3. Props (`props.ts`)
- **Cranes**, one per bridge (yellow lattice), with trolley, hook and a swinging teal girder load.
- **Cars**: hatchback, sleek coupe, minivan, taxi and coloured sedans, with turning wheels, body pitch on bumps and a nose-dip when braking.
- **Food**: cheeseburger, pink frosted donut, hot dog, potato chip. The March/May/June food is shown at **1.8x**, resting **on top of the jagged plates** across the slot (`FOOD` in `layout.ts`).
- **Tools**: tape measure, wheelbarrow of cement, ribbon scissors, wrench.
- **Signs**: the I-99 interstate shield with FIRST TO FINISH WINS; the **giant roadside thermometer** with month card and °F dial; the hand-painted **OL' BA-DUMP** plank.
- **Celebration**: bunting, fireworks, confetti.
- **3D "BA-DUMP!" pops**: extruded yellow letters with red sides and an ink shell.

## 4. Moving elements (rule 7; the `MOVING` check counts these: 18, at least 15 needed)
1. River flow
2. Drifting clouds
3. Three bird flocks
4. Teal-side crane: slew, trolley, hook and load swing
5. Rival-side crane, the same moves
6. Teal deck end (thermal expansion of the gap)
7. Jagged plates (slap and zip)
8. Rival deck (shiver, hump, rodeo buck)
9. Rival anchor bolts (glow, burst, sparks)
10. Ribbon (cut, halves falling)
11. Thermometer mercury and °F dial
12. OL' BA-DUMP plank sign swing
13. Hero cars: gliding coupe, bouncing hatchback, braking minivan
14. Traffic streams (rival deck f862–1230; Ol' Ba-Dump from f1869)
15. Falling cheeseburger (real gravity, 0.00545 m/f²)
16. Heat haze and sun colour
17. Fireworks (6 bursts)
18. BA-DUMP! pops (6)

Also always moving: the four characters (breathing, head drift, blinks; rule 15) and the bunting flutter.

## 5. The 2D comic layer (`overlays.tsx`)
- Word-by-word captions, with the current word in yellow.
- **Two speech bubbles**, each tail pointing at the Foreman's projected head.
- The **SILENT** badge.
- The **0 IN GAP ✔** badge.
- A **rising 2D thermometer** (MARCH → MAY → JUNE) during the food montage. It reads the same `mercury()` as the 3D one.

## 6. Cast (`cast.ts`), 2D card characters from `kit/character`, each in a hard hat (`gear.ts`: raised to sit on top of the head card, and drawn in front of the face layer from any angle)
| Character | Outfit | Faces |
|---|---|---|
| Rookie | teal coverall, yellow hat with teal sticker | smug smirk, grin, shrug |
| Foreman | blue shirt, orange safety vest, white hat, mustache | doubt, joy, shock |
| Mr. Flawless | navy suit, red tie, red hat | sweat, doom |
| Rival worker | orange-red coverall, orange hat | yelp |
