// The Pudding Guy · THE CAST: data only (styles and faces). Invented designs, no names, logos or symbols from any series or person.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character; at most ONE mark on the face.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

export interface CastMember { id: string; style: Style3; face: Face }
const BASE = { stripeA: "#ffffff", stripeB: "#ffffff", bandana: "#ffffff", dots: "#ffffff", skin: "#FFF4E8", skinShade: [0.84, 0.8, 0.94] as [number, number, number] };

/** DAVID, the engineer: sky-blue short-sleeve shirt with a white pocket and buttons, khaki belt band, tidy brown hair */
export const DAVID: CastMember = {
  id: "david",
  style: { ...BASE, width: 1.0, clothes: [{ t: "plain", color: "#3fa9f5" }, { t: "panel", s0: 0.7, s1: 0.88, a: 0.1, color: "#e8f4ff" },
    { t: "buttons", ang: 0, s0: 0.42, s1: 0.95, n: 4, r: 0.03, color: "#ffffff" }, { t: "band", s0: 0.2, s1: 0.3, color: "#c89a5a" }],
    hat: null, hair: { color: "#6a3d1e", theta: 0.62, amp: 0.025, spikes: 4 }, seed: 7 },
  face: { eyes: "moon", lid: 0.6, mouth: "smile", brows: { ang: -0.06, height: 0.03 }, eyesY: 0.03 },
};
export const DAVID_SHOCK: Face = { eyes: "O", mouth: "o", mouthOpen: 0.85, mouthScale: 0.95, brows: { ang: 0.32, height: 0.16 }, eyesY: 0.0 };
export const DAVID_READ: Face = { eyes: "moon", lid: 0.45, mouth: "line", brows: { ang: -0.14, height: 0.0 }, eyesY: 0.05 };
export const DAVID_GRIN: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.75, brows: { ang: 0.16, height: 0.08 }, eyesY: 0.02 };
export const DAVID_NO: Face = { eyes: "line", mouth: "wavy", mouthScale: 0.9, brows: { ang: 0.22, height: 0.05 }, eyesY: 0.03 };
export const DAVID_SMUG: Face = { eyes: "moon", lid: 0.5, mouth: "smirk", mouthTilt: 0.3, mouthScale: 1.3, brows: { ang: -0.16, height: 0.0 }, eyesY: 0.03 };
export const DAVID_FOCUS: Face = { eyes: "moon", lid: 0.35, mouth: "smirk", mouthTilt: -0.15, brows: { ang: -0.2, height: -0.01 }, eyesY: 0.06 };
export const DAVID_OUCH: Face = { eyes: "chevron", mouth: "teeth", mouthScale: 0.9, brows: { ang: 0.3, height: 0.08 }, eyesY: 0.02 };
export const DAVID_BLOW: Face = { eyes: "line", mouth: "o", mouthOpen: 0.4, mouthScale: 0.55, brows: { ang: 0.28, height: 0.06 }, eyesY: 0.02 };
export const DAVID_IDEA: Face = { eyes: "O", mouth: "smile", mouthScale: 1.2, brows: { ang: 0.12, height: 0.1 }, eyesY: 0.02 };
export const DAVID_PROUD: Face = { eyes: "arc", mouth: "smile", mouthScale: 1.25, brows: { ang: 0.1, height: 0.05 }, eyesY: 0.03 };

/** THE CASHIER: green polo, red store apron, gold name-badge dot (no letters), auburn ponytail */
export const CASHIER: CastMember = {
  id: "cashier",
  style: { ...BASE, width: 1.02, clothes: [{ t: "plain", color: "#2fbf71" }, { t: "panel", s0: 0.0, s1: 0.86, a: 0.42, color: "#ef3b3b" },
    { t: "buttons", ang: 0.5, s0: 0.78, s1: 0.8, n: 1, r: 0.05, color: "#ffd23a" }],
    hat: null, hair: { color: "#b5502a", theta: 0.55, amp: 0.02, spikes: 0 }, ponytail: { color: "#b5502a", band: "#ffd23a", az: 2.6, length: 0.8 }, seed: 19 },
  face: { eyes: "moon", lid: 0.6, mouth: "smile", brows: { ang: -0.05, height: 0.03 }, eyesY: 0.03 },
};
export const CASHIER_GASP: Face = { eyes: "O", mouth: "o", mouthOpen: 1.0, mouthScale: 1.1, brows: { ang: 0.36, height: 0.18 }, eyesY: -0.01 };

/** THE VOLUNTEERS: lime safety vests (one shared uniform) over three bright shirts; a heart-red dot badge (no letters) */
const vest = (shirt: string, seed: number, hair: string, spikes: number): Style3 => ({ ...BASE, width: 1.0,
  clothes: [{ t: "plain", color: shirt }, { t: "open", s0: 0.12, s1: 1.2, a0: 0.12, a1: 0.22, inner: shirt }, { t: "band", s0: 0.5, s1: 0.56, color: "#f4ffd8" },
    { t: "buttons", ang: 0.45, s0: 0.82, s1: 0.84, n: 1, r: 0.05, color: "#ff3a5a" }],
  hat: null, hair: { color: hair, theta: 0.58, amp: 0.03, spikes }, seed });
const VEST = "#b6f02a";
export const VOL1: CastMember = { id: "vol1", style: { ...vest("#ff7a1a", 31, "#2a1a14", 3), clothes: [{ t: "plain", color: VEST }, { t: "open", s0: 0.12, s1: 1.2, a0: 0.12, a1: 0.22, inner: "#ff7a1a" }, { t: "band", s0: 0.5, s1: 0.56, color: "#f4ffd8" }, { t: "buttons", ang: 0.45, s0: 0.82, s1: 0.84, n: 1, r: 0.05, color: "#ff3a5a" }] },
  face: { eyes: "arc", mouth: "laugh", mouthOpen: 0.6, brows: { ang: 0.1, height: 0.05 }, eyesY: 0.03 } };
export const VOL2: CastMember = { id: "vol2", style: { ...vest("#d63af0", 43, "#f2c230", 0), clothes: [{ t: "plain", color: VEST }, { t: "open", s0: 0.12, s1: 1.2, a0: 0.12, a1: 0.22, inner: "#d63af0" }, { t: "band", s0: 0.5, s1: 0.56, color: "#f4ffd8" }, { t: "buttons", ang: 0.45, s0: 0.82, s1: 0.84, n: 1, r: 0.05, color: "#ff3a5a" }],
  ponytail: { color: "#f2c230", band: "#ff3a5a", az: 2.8, length: 0.7 } }, face: { eyes: "moon", lid: 0.7, mouth: "smile", mouthScale: 1.2, brows: { ang: 0.0, height: 0.04 }, eyesY: 0.03 } };
export const VOL3: CastMember = { id: "vol3", style: { ...vest("#1f6bff", 57, "#121014", 6), width: 1.1, clothes: [{ t: "plain", color: VEST }, { t: "open", s0: 0.12, s1: 1.2, a0: 0.12, a1: 0.22, inner: "#1f6bff" }, { t: "band", s0: 0.5, s1: 0.56, color: "#f4ffd8" }, { t: "buttons", ang: 0.45, s0: 0.82, s1: 0.84, n: 1, r: 0.05, color: "#ff3a5a" }], mark: { t: "mustache" } },
  face: { eyes: "O", mouth: "smile", brows: { ang: -0.04, height: 0.03 }, eyesY: 0.03 } };
export const VOL_CHEER: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.18, height: 0.08 }, eyesY: 0.02 };

/** THE MOVIE STAR (a nod to the film the story inspired, not anyone's likeness): bright royal-blue suit open over a white shirt,
 *  a red tie, messy black hair with tufts */
export const STAR: CastMember = {
  id: "star",
  style: { ...BASE, width: 1.08, size: 1.03, clothes: [{ t: "plain", color: "#1f4fe0" }, { t: "open", s0: 0.28, s1: 1.28, a0: 0.1, a1: 0.24, inner: "#ffffff" },
    { t: "panel", s0: 0.45, s1: 1.1, a: 0.05, color: "#e0182a" }, { t: "buttons", ang: 0.4, s0: 0.42, s1: 0.6, n: 2, r: 0.03, color: "#0d2a8a" }],
    hat: null, hair: { color: "#1a1216", theta: 0.66, amp: 0.05, spikes: 7, tufts: 3 }, seed: 71 },
  face: { eyes: "moon", lid: 0.5, mouth: "smile", mouthScale: 1.2, brows: { ang: -0.08, height: 0.03 }, eyesY: 0.03 },
};
/** the kit draws no single-eye wink: a cheeky squint + crooked smirk + a sparkle by the eye reads as the wink (no kit change) */
export const STAR_WINK: Face = { eyes: "arc", mouth: "smirk", mouthTilt: 0.4, mouthScale: 1.5, brows: { ang: -0.2, height: 0.0 }, eyesY: 0.03 };
export const STAR_HUG: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.7, brows: { ang: 0.16, height: 0.08 }, eyesY: 0.02 };
