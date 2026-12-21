// KIT · RENDER PIPELINE: defaults so 1.5x pixelRatio renders finish instead of timing out.
// Cost of a frame grows with pixelRatio² (1.5 → 2.25x the pixels) and every Chrome tab holds its own GL context + textures, so --concurrency is
// capped by memory and by the GPU, not just by CPU count. Timeout (ms, per delayRender) scales with the pixel count, the texture cache
// (kit/texture_cache.ts) removes the per-frame canvas redraws.
//   import { recommendConcurrency, remotionArgs } from "../kit/render";
//   npm run render:plan -- examples/pirate_ship/index.ts PirateShip out/pirate_ship.mp4        (prints the command)
//   npm run render:plan -- examples/pirate_ship/index.ts PirateShip out/pirate_ship.mp4 --run   (runs it)
import * as os from "node:os";
import { spawnSync } from "node:child_process";

export interface RenderOpts { pixelRatio?: number; gl?: "angle" | "swangle" | "egl"; width?: number; height?: number; cpus?: number; freeMemGB?: number; crf?: number; extra?: string[] }
export const RENDER_DEFAULTS = { pixelRatio: 1.5, gl: "angle" as const, width: 1080, height: 1920, crf: 16, baseTimeoutMs: 120000, gbPerTab: 1.4, gbPerTabAtRatio1: 0.9, maxConcurrency: 6 };

/** Tabs that fit: min(cpus/2, free memory / per-tab memory, cap). one tab per 2 cores (the GL work shares them); always at least 1. */
export function recommendConcurrency(o: RenderOpts = {}): number {
  const R = RENDER_DEFAULTS, pr = o.pixelRatio ?? R.pixelRatio, cpus = o.cpus ?? os.cpus().length, mem = o.freeMemGB ?? os.freemem() / 2 ** 30;
  const perTab = Math.max(R.gbPerTabAtRatio1, R.gbPerTab * (pr * pr) / 2.25);   // ≈ 1.4 GB per Chrome tab at 1.5x, 0.9 GB at 1x
  const byCpu = Math.floor(cpus / 2), byMem = Math.floor((mem - 1.5) / perTab);   // 1.5 GB kept for the OS + bundler
  return Math.max(1, Math.min(R.maxConcurrency, byCpu, byMem));
}
/** delayRender timeout: base 120 s, ×pixelRatio², ×2 on software GL. Capped at 10 min. */
export function recommendTimeout(o: RenderOpts = {}): number { const pr = o.pixelRatio ?? RENDER_DEFAULTS.pixelRatio; return Math.min(600000, Math.round(RENDER_DEFAULTS.baseTimeoutMs * pr * pr * (o.gl === "swangle" ? 2 : 1) / 1000) * 1000); }

/** CLI flags for `remotion render`; `--scale` is Remotion's pixelRatio (output stays width×height × scale unless the short renders at 1x and scales later). */
export function remotionArgs(o: RenderOpts = {}): string[] {
  const R = RENDER_DEFAULTS, pr = o.pixelRatio ?? R.pixelRatio, gl = o.gl ?? R.gl;
  return [`--gl=${gl}`, `--scale=${pr}`, `--concurrency=${recommendConcurrency(o)}`, `--timeout=${recommendTimeout(o)}`, `--crf=${o.crf ?? R.crf}`, ...(o.extra ?? [])];
}

// CLI: node out/render.cjs <entry> <composition> <out> [--run] [--ratio=1.5] [--gl=swangle]
const isMain = typeof process !== "undefined" && /render(\.cjs|_plan)?\.(cjs|js|ts)$/.test(process.argv[1] ?? "") && process.argv.length > 4;
if (isMain) {
  const [entry, comp, out, ...rest] = process.argv.slice(2), flag = (n: string) => rest.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
  const args = remotionArgs({ pixelRatio: flag("ratio") ? +flag("ratio")! : undefined, gl: flag("gl") as RenderOpts["gl"] });
  const cmd = ["npx", "remotion", "render", entry, comp, out, ...args];
  console.log(cmd.join(" "));
  if (rest.includes("--run")) process.exit(spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit" }).status ?? 1);
}
