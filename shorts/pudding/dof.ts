// The Pudding Guy · DEPTH OF FIELD per shot (house rules §3, rules 11-18): sharp by default; thin-lens blur only on chosen CU / MS / insert
// beats (7 of 20 shots = 35 % of screen time), focus on the subject's eyes (inserts: on the object). No rack focus inside a shot: the
// value changes only at the cuts (no ramp, dur omitted).
import { CINF, type Dof, type V3 } from "./lensblur";
import { SHOT_F0, SHOTS, STAGE_X, S06_CUP } from "./layout";
import { headOf, PAPER_REST } from "./acting";

const f0 = (id: string) => SHOT_F0[SHOTS.findIndex((s) => s.id === id)];
const eyes = (who: string) => (f: number): V3 => headOf(who, f);
/** shot id → cInf (px at 1080x1920) and focus; shots not listed are sharp (cInf 0) */
export const DOF_PLAN: Record<string, { cInf: number; focus?: Dof["focus"] }> = {
  S01: { cInf: CINF.hookCU, focus: eyes("david") },                                   // hook close-up: the strongest blur
  S03: { cInf: CINF.closeUp, focus: eyes("david") },
  S06: { cInf: CINF.insert, focus: [STAGE_X.store + S06_CUP[0], S06_CUP[1] + 0.05, S06_CUP[2]] },   // insert: on the cup
  S10: { cInf: CINF.medium, focus: eyes("cashier") },
  S12: { cInf: CINF.closeUp, focus: eyes("david") },
  S16: { cInf: CINF.insert, focus: [STAGE_X.charity + PAPER_REST[0], PAPER_REST[1] + 0.03, PAPER_REST[2]] },
  S20: { cInf: CINF.medium, focus: eyes("star") },
};
export const DOF: Dof[] = SHOTS.map((s) => ({ f: f0(s.id), cInf: DOF_PLAN[s.id]?.cInf ?? 0, focus: DOF_PLAN[s.id]?.focus }));
