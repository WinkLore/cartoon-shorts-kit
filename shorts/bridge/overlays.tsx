// Ol' Ba-Dump · the 2D layer over the 3D frame: word-by-word captions (always on), and the user's comic pieces — two speech bubbles
// anchored to the foreman's head (projected with the shot's camera), the SILENT badge and the 0 IN GAP ✔ badge. Pure functions of the frame.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WORDS, type Word } from "./words";
import { BUBBLES, BADGES, project, mercury, monthAt, degreesAt } from "./layout";
import { speakerHead } from "./acting";

const FONT = "'DejaVu Sans', 'Arial Black', Arial, sans-serif";
/** caption chunks: at most 4 words, broken after punctuation */
const CHUNKS: Word[][] = (() => { const out: Word[][] = []; let cur: Word[] = [];
  for (const w of WORDS) { cur.push(w); if (cur.length >= 4 || /[.,!?:…]$/.test(w.t)) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur); return out; })();
const Captions: React.FC = () => {
  const F = useCurrentFrame(), i = CHUNKS.findIndex((l, k) => F >= l[0].f0 - 2 && F < (CHUNKS[k + 1]?.[0].f0 ?? l[l.length - 1].f1 + 20) - 2);
  if (i < 0) return null; const line = CHUNKS[i];
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 500, pointerEvents: "none" }}>
      <div style={{ maxWidth: 940, textAlign: "center", fontFamily: FONT, fontSize: 74, lineHeight: 1.15, fontWeight: 900, textTransform: "uppercase" }}>
        {line.map((w, k) => { const on = F >= w.f0 && F < w.f1 + 2;
          return <span key={k} style={{ color: on ? "#ffd23a" : "#ffffff", WebkitTextStroke: "11px #141018", paintOrder: "stroke", marginRight: 22, display: "inline-block", transform: `scale(${on ? 1.08 : 1})` }}>{w.t}</span>; })}
      </div>
    </AbsoluteFill>
  );
};

/** pop-in scale: 0 → 1.12 → 1 in 6 f, out over the last 4 f */
const popIn = (F: number, f0: number, f1: number) => { const t = F - f0; if (t < 0 || F >= f1) return 0; const a = t < 4 ? 1.12 * (t / 4) : t < 7 ? 1.12 - 0.12 * ((t - 4) / 3) : 1; return a * Math.min(1, (f1 - F) / 4); };

const Bubble: React.FC<{ lines: string[]; x: number; y: number; k: number; tailX: number; tailY: number; F: number }> = ({ lines, x, y, k, tailX, tailY, F }) => {
  const W = 760, H = 110 + lines.length * 64, wob = 1 + 0.012 * Math.sin(F * 0.5);
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: y - H, width: W, height: H + 120, transform: `scale(${k * wob})`, transformOrigin: `${tailX - (x - W / 2)}px ${tailY - (y - H)}px` }}>
      <svg width={W} height={H + 120} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={`M ${W * 0.38} ${H - 18} L ${tailX - (x - W / 2)} ${tailY - (y - H)} L ${W * 0.56} ${H - 14} Z`} fill="#ffffff" stroke="#141018" strokeWidth={10} strokeLinejoin="round" />
        <ellipse cx={W / 2} cy={H / 2} rx={W / 2 - 8} ry={H / 2 - 8} fill="#ffffff" stroke="#141018" strokeWidth={10} />
        <path d={`M ${W * 0.4} ${H - 24} L ${W * 0.54} ${H - 22}`} stroke="#ffffff" strokeWidth={14} />
      </svg>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", fontFamily: FONT, fontWeight: 900, fontSize: 50, lineHeight: 1.12, color: "#141018", letterSpacing: 1, whiteSpace: "nowrap" }}>
        {lines.map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </div>
  );
};

const Badge: React.FC<{ kind: "silent" | "zero"; k: number }> = ({ kind, k }) => {
  const silent = kind === "silent";
  return (
    <div style={{ position: "absolute", left: silent ? 90 : 300, top: silent ? 300 : 330, transform: `scale(${k}) rotate(${silent ? -6 : 5}deg)`, transformOrigin: "50% 50%",
      background: silent ? "#2a52c8" : "#1f9a4e", border: "10px solid #141018", borderRadius: 40, padding: "18px 40px", display: "flex", alignItems: "center", gap: 22, boxShadow: "10px 12px 0 rgba(20,16,24,0.85)" }}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        {silent ? (<g><path d="M10 30 h16 l20 -16 v56 l-20 -16 h-16 z" fill="#fff" stroke="#141018" strokeWidth="5" strokeLinejoin="round" />
          <path d="M56 28 l20 28 M76 28 l-20 28" stroke="#fff" strokeWidth="9" strokeLinecap="round" /></g>)
          : (<g><circle cx="42" cy="42" r="36" fill="#fff" stroke="#141018" strokeWidth="5" /><path d="M24 44 l12 12 l24 -28" stroke="#1f9a4e" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>)}
      </svg>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 78, color: "#ffffff", WebkitTextStroke: "6px #141018", paintOrder: "stroke", letterSpacing: 2 }}>{silent ? "SILENT" : "0 IN GAP"}</div>
    </div>
  );
};

/** the rising thermometer of the month montage (rows 15-17, the user's blueprint): a 2D gauge at the left edge, the same numbers as the 3D one */
export const THERMO_2D = { f0: 980, f1: 1121 };
const Thermo2D: React.FC<{ F: number; k: number }> = ({ F, k }) => {
  const lv = mercury(F), H = 560, tube = 70, fillH = (H - 40) * lv, hot = `hsl(${Math.round(20 - 20 * lv)}, 90%, ${Math.round(52 - 6 * lv)}%)`;
  return (
    <div style={{ position: "absolute", left: 46, top: 250, width: 230, height: H + 260, transform: `scale(${k}) rotate(-4deg)`, transformOrigin: "50% 100%" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 230, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 52, color: "#ffd23a", WebkitTextStroke: "9px #141018", paintOrder: "stroke" }}>{monthAt(F)}</div>
      <svg width={230} height={H + 200} style={{ position: "absolute", left: 0, top: 70 }}>
        <rect x={115 - tube / 2 - 8} y={10} width={tube + 16} height={H} rx={(tube + 16) / 2} fill="#ffffff" stroke="#141018" strokeWidth={10} />
        <circle cx={115} cy={H + 40} r={62} fill={hot} stroke="#141018" strokeWidth={10} />
        <rect x={115 - tube / 2 + 8} y={10 + H - 20 - fillH} width={tube - 16} height={fillH + 40} rx={(tube - 16) / 2} fill={hot} />
        {[0.2, 0.4, 0.6, 0.8].map((t) => <line key={t} x1={115 + tube / 2 - 4} x2={115 + tube / 2 + 22} y1={10 + (H - 20) * (1 - t)} y2={10 + (H - 20) * (1 - t)} stroke="#141018" strokeWidth={7} />)}
        <text x={115} y={H + 58} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill="#ffffff" stroke="#141018" strokeWidth={8} paintOrder="stroke">{degreesAt(F)}°</text>
      </svg>
    </div>
  );
};

export const Overlays: React.FC<{ captions: boolean }> = ({ captions }) => {
  const F = useCurrentFrame();
  return (<>
    {BUBBLES.map((b, i) => { const k = popIn(F, b.f0, b.f1); if (k <= 0) return null; const h = speakerHead(b.who, F); if (!h) return null;
      const p = project(h, F), hx = p.x * 1080, hy = p.y * 1920, x = Math.min(680, Math.max(400, hx + (hx < 540 ? 170 : -170))), y = Math.max(320, Math.min(hy - 230, 700));
      return <Bubble key={i} lines={b.lines} x={x} y={y} k={k} tailX={hx} tailY={hy - 110} F={F} />; })}
    {BADGES.map((b, i) => { const k = popIn(F, b.f0, b.f1); return k > 0 ? <Badge key={i} kind={b.kind} k={k} /> : null; })}
    {(() => { const k = popIn(F, THERMO_2D.f0, THERMO_2D.f1); return k > 0 ? <Thermo2D F={F} k={k} /> : null; })()}
    {captions && <Captions />}
  </>);
};
