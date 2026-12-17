// Renders a list of stills from one bundle (much faster than one `remotion still` per frame).
//   node tools/keyframes.mjs <entry> <composition> <outdir> <frames comma-separated> [--scale=0.5] [--gl=swangle]
// The browser: $REMOTION_BROWSER (a Chrome Headless Shell), else Remotion's own.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";

const [entry, compId, outDir, framesArg, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const scale = Number(opt.scale ?? 0.5), gl = opt.gl ?? "swangle", frames = framesArg.split(",").map(Number);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve("public") });
const browserExecutable = process.env.REMOTION_BROWSER || null;
const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions: { gl } });
const composition = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser, browserExecutable, chromiumOptions: { gl } });
for (const f of frames) {
  const t = Date.now(), out = path.join(outDir, `f${String(f).padStart(4, "0")}.png`);
  await renderStill({ composition, serveUrl, output: out, frame: f, scale, puppeteerInstance: browser, browserExecutable, chromiumOptions: { gl }, timeoutInMilliseconds: 240000, overwrite: true, onBrowserLog: (l) => { if (l.type === "error" || process.env.KFLOG) console.log(`  [browser ${l.type}] ${l.text.slice(0, 300)}`); } });
  console.log(`f${f} ${((Date.now() - t) / 1000).toFixed(1)} s → ${out}`);
}
await browser.close({ silent: true });
