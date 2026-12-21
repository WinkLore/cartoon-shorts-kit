// Pirate ship example · THE CAST: data only (styles and resting faces). The shape of the character is the kit's; here goes YOUR theme.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, readable by the hat or the hair and one or two garments; at most ONE mark on the face.
// Invented designs: no names, logos or symbols from any existing series.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF3E3", SHIRT = "#F8EEDF";   // skin warmed by the afternoon light (the site light tints the whole character)
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
const MAROON = "#8E2A2E", GOLD = "#E9A92C";

export interface CastMember { id: string; style: Style3; face: Face }

/** the CAPTAIN: long maroon vest open over a light shirt, gold belt band, brown tricorn with a gold trim, clean-shaven with a sly smirk */
export const CAPTAIN: CastMember = {
  id: "captain",
  style: {
    ...BASE, width: 1.08,
    clothes: [{ t: "plain", color: MAROON }, { t: "open", s0: 0.46, s1: 1.28, a0: 0.12, a1: 0.32, inner: SHIRT }, { t: "band", s0: 0.3, s1: 0.4, color: GOLD }],
    hat: { t: "tricorn", color: "#4A2E24", trim: GOLD },
  },
  face: { eyes: "moon", lid: 0.36, mouth: "smirk", mouthTilt: -0.12, brows: { ang: -0.1, height: 0 }, eyesY: 0.035 },
};

/** the DECKHAND: the kit's standard red-and-white striped shirt, a red polka-dot bandana, round eyes and a smile */
export const DECKHAND: CastMember = {
  id: "deckhand",
  style: { ...BASE },
  face: { eyes: "O", mouth: "smile", eyesY: 0.02 },
};

/** the deckhand's face when he hears the order: a wide grin with raised brows */
export const DECKHAND_GRIN: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 };
