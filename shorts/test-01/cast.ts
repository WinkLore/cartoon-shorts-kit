// test-01 · CAST: pure character data (invented designs, 2-4 big saturated shapes, at most one facial mark).
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF9F6"; // pure daylight white with cool lilac shade (character_sheet.md §8)
const LILAC: [number, number, number] = [0.84, 0.80, 0.94];
const BASE = {
  stripeA: "#0A97A3",
  stripeB: "#F9F0E7",
  bandana: "#E54826",
  dots: "#FFF8F0",
  skin: SKIN,
  skinShade: LILAC,
};

export interface CastMember { id: string; style: Style3; face: Face }

/** THE APPRENTICE (Lead "he"): bright turquoise tunic + warm leather apron + dark aubergine spiky hair */
export const APPRENTICE: CastMember = {
  id: "apprentice",
  style: {
    ...BASE,
    width: 0.92,
    clothes: [
      { t: "plain", color: "#0A97A3" },
      { t: "band", s0: 0.08, s1: 0.72, color: "#A56941" },
      { t: "band", s0: 0.68, s1: 0.76, color: "#6E4226" },
      { t: "buttons", ang: 0.0, s0: 0.80, s1: 1.08, n: 2, r: 0.035, color: "#F2B92E" },
    ],
    hat: null,
    hair: { color: "#321D26", theta: 0.82, spikes: 7, amp: 0.14, tufts: 3 },
  },
  face: { eyes: "moon", lid: 0.56, mouth: "smirk", mouthTilt: 0.08, brows: { ang: 0.06, height: 0.02 }, eyesY: 0.02 },
};

/** THE MASTER BLACKSMITH (Mocker/Rival): dark crimson coat, charcoal belt, brass buttons, mustache, tall dark-navy hat */
const SMITH_STYLE_BASE: Style3 = {
  ...BASE,
  width: 1.16,
  clothes: [
    { t: "plain", color: "#8B2338" },
    { t: "open", s0: 0.45, s1: 1.26, a0: 0.12, a1: 0.28, inner: "#F7EFE6" },
    { t: "band", s0: 0.28, s1: 0.44, color: "#2A3042" },
    { t: "buttons", ang: 0.48, s0: 0.62, s1: 0.96, n: 3, r: 0.04, color: "#F2B92E" },
    { t: "buttons", ang: -0.48, s0: 0.62, s1: 0.96, n: 3, r: 0.04, color: "#F2B92E" },
  ],
  hair: { color: "#2D1E26", theta: 0.78, spikes: 5, amp: 0.12 },
  mark: { t: "mustache" },
  coatTail: { color: "#8B2338", lining: "#5A1525", length: 0.65 },
};

export const SMITH: CastMember = {
  id: "smith",
  style: {
    ...SMITH_STYLE_BASE,
    hat: { t: "tricorn", color: "#263258", trim: "#E8A638" },
  },
  face: { eyes: "moon", lid: 0.42, mouth: "teeth", mouthTilt: -0.10, brows: { ang: -0.16, height: 0 }, eyesY: 0.03 },
};

/** HATLESS BLACKSMITH (after big exaggeration blasts his hat skyward in S19, through S20 loop!) */
export const SMITH_HATLESS: CastMember = {
  id: "smith",
  style: {
    ...SMITH_STYLE_BASE,
    hat: null,
    hair: { color: "#2D1E26", theta: 0.92, spikes: 7, amp: 0.18, tufts: 4 },
  },
  face: { eyes: "O", mouth: "wavy", brows: { ang: 0.22, height: 0.07 }, eyesY: 0.02 },
};

/** THREE COURTYARD SPECTATORS (Extras in Place C — distinct saturated primaries) */
export const SPECTATORS: CastMember[] = [
  {
    id: "spec1",
    style: {
      ...BASE,
      width: 0.96,
      clothes: [{ t: "plain", color: "#164BA8" }, { t: "band", s0: 0.34, s1: 0.48, color: "#E54826" }],
      hat: null,
      hair: { color: "#4A2E20", theta: 0.76, spikes: 4, amp: 0.09 },
    },
    face: { eyes: "moon", lid: 0.55, mouth: "line", eyesY: 0.02 },
  },
  {
    id: "spec2",
    style: {
      ...BASE,
      width: 0.94,
      clothes: [{ t: "plain", color: "#D98C2B" }, { t: "band", s0: 0.14, s1: 0.56, color: "#384786" }],
      hat: { t: "straw", color: "#E6C262", band: "#C83E2B" },
    },
    face: { eyes: "moon", lid: 0.52, mouth: "smile", eyesY: 0.02 },
  },
  {
    // Spectator #3: the sleepy unbothered villager (never reacts to the chaos — Gag #4!)
    id: "spec3",
    style: {
      ...BASE,
      width: 1.0,
      clothes: [{ t: "plain", color: "#0E857F" }, { t: "band", s0: 0.25, s1: 0.42, color: "#F2B92E" }],
      hat: null,
      hair: { color: "#362632", theta: 0.70, spikes: 3, amp: 0.07 },
    },
    face: { eyes: "moon", lid: 0.26, mouth: "line", eyesY: 0.04 },
  },
];

/** Expressive face presets (all kit-native Eyes & Mouth values) */
export const FACES = {
  appSmug: { eyes: "moon", lid: 0.56, mouth: "smirk", mouthTilt: 0.10, brows: { ang: 0.08, height: 0.03 }, eyesY: 0.02 } as Face,
  appFocus: { eyes: "moon", lid: 0.42, mouth: "line", brows: { ang: -0.10, height: -0.01 }, eyesY: 0.025 } as Face,
  appStartled: { eyes: "O", mouth: "o", brows: { ang: 0.18, height: 0.07 }, eyesY: 0.015 } as Face,
  appWince: { eyes: "chevron", mouth: "wavy", brows: { ang: -0.14, height: 0.02 }, eyesY: 0.025 } as Face,
  appGrin: { eyes: "arc", mouth: "smile", brows: { ang: 0.14, height: 0.05 }, eyesY: 0.02 } as Face,

  smithLaugh: { eyes: "arc", mouth: "laugh", mouthOpen: 0.85, brows: { ang: 0.14, height: 0.05 }, eyesY: 0.02 } as Face,
  smithFury: { eyes: "ring", mouth: "teeth", mouthTilt: -0.12, brows: { ang: -0.28, height: -0.02 }, eyesY: 0.02 } as Face,
  smithSlam: { eyes: "chevron", mouth: "teeth", brows: { ang: -0.30, height: -0.02 }, eyesY: 0.03 } as Face,
  smithBlank: { eyes: "blank", mouth: "o", brows: { ang: 0.12, height: 0.06 }, eyesY: 0.02 } as Face,
  smithShock: { eyes: "O", mouth: "o", brows: { ang: 0.24, height: 0.08 }, eyesY: 0.015 } as Face,
  smithNervous: { eyes: "O", mouth: "wavy", brows: { ang: 0.20, height: 0.07 }, eyesY: 0.02 } as Face,

  specShock: { eyes: "O", mouth: "o", brows: { ang: 0.22, height: 0.07 }, eyesY: 0.015 } as Face,
};
