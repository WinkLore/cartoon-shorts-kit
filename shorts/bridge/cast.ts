// Ol' Ba-Dump · THE CAST: data only (styles, hard hats, resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character; at most ONE mark on the face (the foreman's mustache).
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";
import type { HatStyle } from "./gear";

export interface CastMember { id: string; style: Style3; face: Face; hat: HatStyle }
const BASE = { stripeA: "#ffffff", stripeB: "#ffffff", bandana: "#ffffff", dots: "#ffffff", skin: "#FFF4E8", skinShade: [0.84, 0.8, 0.94] as [number, number, number] };

/** THE ROOKIE: teal coverall (the colour of his bridge), a brown tool belt, a yellow hard hat with a teal sticker; sly half-moon eyes, smirk */
export const ROOKIE: CastMember = {
  id: "rookie",
  style: { ...BASE, width: 1.0, clothes: [{ t: "plain", color: "#17a6b8" }, { t: "panel", s0: 0.55, s1: 1.0, a: 0.32, color: "#0d8aa0" },
    { t: "buttons", ang: 0, s0: 0.6, s1: 0.92, n: 3, r: 0.035, color: "#ffd23a" }, { t: "band", s0: 0.24, s1: 0.36, color: "#8a4a22" }], hat: null,
    hair: { color: "#5a3420", theta: 0.55, amp: 0.03, spikes: 5 }, seed: 11 },
  face: { eyes: "moon", lid: 0.5, mouth: "smirk", mouthTilt: 0.18, brows: { ang: -0.12, height: 0.02 }, eyesY: 0.03 },
  hat: { color: "#ffd23a", sticker: "#17a6b8" },
};
export const ROOKIE_SMUG: Face = { eyes: "moon", lid: 0.5, mouth: "smirk", mouthTilt: 0.45, mouthScale: 1.45, brows: { ang: -0.2, height: 0.0 }, eyesY: 0.03 };
export const ROOKIE_GRIN: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.7, brows: { ang: 0.14, height: 0.05 }, eyesY: 0.02 };
export const ROOKIE_SHRUG: Face = { eyes: "line", mouth: "smirk", mouthTilt: -0.2, brows: { ang: 0.25, height: 0.08 }, eyesY: 0.02 };

/** THE FOREMAN: orange hi-vis vest open over a sky-blue shirt, silver reflective bands, white hard hat, a big mustache (his one mark) */
export const FOREMAN: CastMember = {
  id: "foreman",
  style: { ...BASE, width: 1.16, size: 1.04, clothes: [{ t: "plain", color: "#ff7a1a" }, { t: "open", s0: 0.0, s1: 1.28, a0: 0.12, a1: 0.24, inner: "#8ec8f0" },
    { t: "band", s0: 0.3, s1: 0.37, color: "#e6edf4" }, { t: "band", s0: 0.62, s1: 0.69, color: "#e6edf4" }], hat: null, mark: { t: "mustache" }, seed: 23 },
  face: { eyes: "O", mouth: "line", brows: { ang: -0.1, height: 0.02 }, eyesY: 0.03 },
  hat: { color: "#f4f1ea", band: "#d9d4c8" },
};
export const FOREMAN_DOUBT: Face = { eyes: "O", mouth: "wavy", mouthScale: 0.9, brows: { ang: 0.28, height: 0.1 }, eyesY: 0.03 };
export const FOREMAN_JOY: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.2, height: 0.08 }, eyesY: 0.03 };
export const FOREMAN_SHOCK: Face = { eyes: "O", mouth: "o", mouthOpen: 0.9, mouthScale: 0.9, brows: { ang: 0.34, height: 0.16 }, eyesY: 0.0 };

/** MR. FLAWLESS (the rival boss): crisp navy jacket open over a white shirt, gold buttons, glossy red hard hat; smug smile */
export const FLAWLESS: CastMember = {
  id: "flawless",
  style: { ...BASE, width: 1.06, size: 1.02, clothes: [{ t: "plain", color: "#1d2a5c" }, { t: "open", s0: 0.3, s1: 1.28, a0: 0.1, a1: 0.26, inner: "#ffffff" },
    { t: "panel", s0: 0.55, s1: 1.05, a: 0.07, color: "#e0182a" }, { t: "buttons", ang: 0.45, s0: 0.45, s1: 0.8, n: 2, r: 0.035, color: "#f2c230" }], hat: null, seed: 37 },
  face: { eyes: "moon", lid: 0.35, mouth: "smile", brows: { ang: -0.16, height: 0.0 }, eyesY: 0.03 },
  hat: { color: "#e0182a", band: "#a8101c" },
};
export const FLAWLESS_SWEAT: Face = { eyes: "O", mouth: "wavy", mouthScale: 0.85, brows: { ang: 0.3, height: 0.1 }, eyesY: 0.02 };
export const FLAWLESS_DOOM: Face = { eyes: "line", mouth: "wavy", mouthScale: 1.1, brows: { ang: 0.32, height: 0.06 }, eyesY: 0.04 };

/** the rival crew's worker: orange-red coverall, dark belt, orange hard hat */
export const WORKER: CastMember = {
  id: "worker",
  style: { ...BASE, width: 1.05, clothes: [{ t: "plain", color: "#e8482a" }, { t: "band", s0: 0.26, s1: 0.36, color: "#3b3d48" }, { t: "buttons", ang: 0, s0: 0.5, s1: 0.9, n: 3, r: 0.03, color: "#f4f1ea" }],
    hat: null, hair: { color: "#2a1a14", theta: 0.6, amp: 0.02, spikes: 0 }, seed: 51 },
  face: { eyes: "O", mouth: "smile", brows: { ang: -0.05, height: 0.02 }, eyesY: 0.03 },
  hat: { color: "#ff9a2a" },
};
export const WORKER_YELP: Face = { eyes: "O", mouth: "o", mouthOpen: 0.8, brows: { ang: 0.3, height: 0.14 }, eyesY: 0.0 };
