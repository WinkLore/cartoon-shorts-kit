// KIT · FETCH MODEL: searches public CC0 3D-model sources by keyword, downloads a clean low-poly .glb into assets/models/<name>.glb
// and verifies it is a valid glTF 2.0 binary. Rule 44: vehicles, airplanes, animals, trees and other complex props come from here
// (render them with kit/glb-prop.tsx), never from stacked BoxGeometry / CylinderGeometry.
//
//   npm run fetch-model -- search "pine tree"                  # list matches, download nothing
//   npm run fetch-model -- get "pine tree" --name pine         # best match -> assets/models/pine.glb
//   npm run fetch-model -- get "rally car" --name car --pick 2 # the 3rd match instead of the first
//   npm run fetch-model -- get "airplane" --source poly        # Poly Pizza only (needs POLY_PIZZA_API_KEY)
//   npm run fetch-model -- verify assets/models/pine.glb       # validate an existing file
//   flags: --max-tris 20000  --max-kb 2048  --force  --source poly|github|all
//
// Sources (ONLY CC0 / public domain is accepted; anything else is skipped and the licence is printed):
//   poly    Poly Pizza public API (https://poly.pizza/docs/api). Free key in POLY_PIZZA_API_KEY. Hosts: api.poly.pizza, static.poly.pizza.
//   github  CC0 GitHub packs (no key): each pack's README table lists its .glb files, fetched from raw.githubusercontent.com. See PACKS.
// Node >= 22.21 does not read HTTPS_PROXY on its own: the npm script sets NODE_USE_ENV_PROXY=1 (behind a proxy run it the same way).
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const MODELS_DIR = join(ROOT, "assets", "models");

// ---------------------------------------------------------------------------------------------------------------- verification
export interface GlbInfo { ok: boolean; errors: string[]; bytes: number; version?: number; meshes: number; materials: number; triangles: number; bbox?: { min: number[]; max: number[]; size: number[] }; generator?: string }

/** Validates a glTF 2.0 binary: header, chunk layout, JSON chunk, BIN chunk, buffer bounds, geometry stats. Never throws. */
export function verifyGlb(buf: Uint8Array): GlbInfo {
  const info: GlbInfo = { ok: false, errors: [], bytes: buf.length, meshes: 0, materials: 0, triangles: 0 };
  const err = (m: string) => { info.errors.push(m); return info; };
  if (buf.length < 28) return err("file shorter than a GLB header + one chunk");
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) return err("bad magic (not 'glTF'): this is not a binary glTF (HTML error page or .gltf?)");
  info.version = dv.getUint32(4, true);
  if (info.version !== 2) err(`glTF container version ${info.version}, expected 2`);
  if (dv.getUint32(8, true) !== buf.length) err(`header length ${dv.getUint32(8, true)} != file size ${buf.length} (truncated download?)`);
  let off = 12, json: any = null, binLen = -1;
  while (off + 8 <= buf.length) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true), start = off + 8;
    if (start + len > buf.length) { err(`chunk at ${off} runs past the end of the file`); break; }
    if (type === 0x4e4f534a && !json) {
      try { json = JSON.parse(new TextDecoder().decode(buf.subarray(start, start + len))); } catch (e) { err("JSON chunk does not parse: " + (e as Error).message); }
    } else if (type === 0x004e4942 && binLen < 0) binLen = len;
    off = start + ((len + 3) & ~3);
  }
  if (!json) return err("no JSON chunk");
  if (json.asset?.version !== "2.0") err(`asset.version is ${json.asset?.version}, expected "2.0"`);
  info.generator = json.asset?.generator;
  const meshes: any[] = json.meshes ?? [], acc: any[] = json.accessors ?? [], views: any[] = json.bufferViews ?? [];
  info.meshes = meshes.length; info.materials = (json.materials ?? []).length;
  if (!meshes.length) err("no meshes");
  const b0 = json.buffers?.[0];
  if (b0 && !b0.uri && binLen < 0) err("buffer 0 has no uri and the file has no BIN chunk");
  if (b0 && !b0.uri && binLen >= 0 && b0.byteLength > binLen) err(`buffer 0 declares ${b0.byteLength} bytes but the BIN chunk has ${binLen}`);
  for (const [i, v] of views.entries()) if (!v.uri && b0 && !b0.uri && v.byteOffset + v.byteLength > binLen && (v.buffer ?? 0) === 0) { err(`bufferView ${i} runs past the BIN chunk`); break; }
  for (const m of meshes) for (const p of m.primitives ?? []) {
    const idx = p.indices !== undefined ? acc[p.indices]?.count : acc[p.attributes?.POSITION]?.count;
    if (idx === undefined) { err("a primitive has no POSITION/indices accessor"); continue; }
    const mode = p.mode ?? 4; info.triangles += mode === 4 ? Math.floor(idx / 3) : mode === 5 || mode === 6 ? Math.max(0, idx - 2) : 0;
  }
  // bbox of the default scene from POSITION min/max, node transforms ignored (good enough for a sanity check; glb-prop.tsx measures the real one)
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (const p of m.primitives ?? []) { const a = acc[p.attributes?.POSITION]; if (a?.min && a?.max) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a.min[k]); mx[k] = Math.max(mx[k], a.max[k]); } }
  if (isFinite(mn[0])) info.bbox = { min: mn, max: mx, size: mx.map((v, k) => v - mn[k]) };
  info.ok = info.errors.length === 0;
  return info;
}

// ---------------------------------------------------------------------------------------------------------------- sources
export interface Hit { source: "poly" | "github"; id: string; title: string; author?: string; license: string; url: string; tris?: number; page?: string; score: number }

const isCC0 = (s: string) => /cc0|public\s*domain|creative commons zero|\bzero\b/i.test(s);
const words = (q: string) => q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const score = (q: string, text: string) => { const t = text.toLowerCase(); let s = 0; for (const w of words(q)) { if (new RegExp(`\\b${w}s?\\b`).test(t)) s += 2; else if (t.includes(w)) s += 1; } return s; };
const get = async (url: string, headers: Record<string, string> = {}) => { const r = await fetch(url, { headers: { "user-agent": "cartoon-shorts-kit-fetch-model", ...headers }, redirect: "follow" }); if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url}`); return r; };

/** CC0 GitHub packs. A pack's README has a table row per model: `... [`file.glb`](models/file.glb) ...`; the row text is what we search. */
export const PACKS = [
  { repo: "kayquer/nature-countryside-low-poly-3d-models", about: "trees, bushes, rocks, farm, village, bridges, railway" },
  { repo: "kayquer/rally-cars-low-poly-3d-models", about: "89 cars: hatchback, sedan, wagon, coupe, pickup, van, minivan, SUV" },
  { repo: "kayquer/retro-town-buildings-low-poly-3d", about: "town buildings" },
];
const packCache = new Map<string, Promise<Hit[]>>();
const loadPack = (p: { repo: string }, branch = "main"): Promise<Hit[]> => {
  if (!packCache.has(p.repo)) packCache.set(p.repo, (async () => {
    const raw = `https://raw.githubusercontent.com/${p.repo}/${branch}`;
    const readme = await (await get(`${raw}/README.md`)).text();
    // the pack's README must state CC0; otherwise skip the whole pack
    const lic = /CC0[ -]?1\.0/i.test(readme) ? "CC0 1.0" : /\bCC0\b/.test(readme) ? "CC0" : "";
    if (!isCC0(lic)) { console.warn(`  skip ${p.repo}: README does not state CC0`); return []; }
    const hits: Hit[] = [];
    for (const line of readme.split("\n")) {
      const m = /\]\(((?:models?\/)?[^)\s]+\.glb)\)/i.exec(line); if (!m) continue;
      const text = line.replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, " $1 ").replace(/!?\[[^\]]*\]\([^)]*\)/g, " ").replace(/<[^>]+>/g, " ").replace(/[|*`]/g, " ").replace(/\s+/g, " ").trim();
      const file = m[1], id = file.replace(/^.*\//, "").replace(/\.glb$/i, "");
      hits.push({ source: "github", id, title: `${id.replace(/_/g, " ")} — ${text.slice(0, 90)}`, author: "Kayque Rotondo (" + p.repo + ")", license: lic.trim(), url: `${raw}/${file}`, page: `https://github.com/${p.repo}`, score: 0 });
    }
    return hits;
  })());
  return packCache.get(p.repo)!;
};
async function searchGithub(q: string): Promise<Hit[]> {
  const out: Hit[] = [];
  for (const p of PACKS) { try { for (const h of await loadPack(p)) { const s = score(q, h.id.replace(/_/g, " ") + " " + h.title); if (s > 0) out.push({ ...h, score: s }); } } catch (e) { console.warn(`  ${p.repo}: ${(e as Error).message}`); } }
  return out;
}

/** Poly Pizza API v1.1: GET /search/{keyword} with header x-auth-token. Results are filtered to CC0 here. */
async function searchPoly(q: string): Promise<Hit[]> {
  const key = process.env.POLY_PIZZA_API_KEY;
  if (!key) { console.warn("  poly: POLY_PIZZA_API_KEY not set (free key: https://poly.pizza/settings/api): skipping Poly Pizza"); return []; }
  const j: any = await (await get(`https://api.poly.pizza/v1.1/search/${encodeURIComponent(q)}?Limit=32`, { "x-auth-token": key })).json();
  const out: Hit[] = [];
  for (const r of j.results ?? []) {
    const lic = String(r.Licence ?? r.License ?? ""); if (!isCC0(lic) || !r.Download) continue;
    out.push({ source: "poly", id: String(r.ID), title: String(r.Title), author: r.Creator?.Username ?? r.Attribution, license: lic, url: r.Download, tris: r.TriCount, page: r.ID ? `https://poly.pizza/m/${r.ID}` : undefined, score: score(q, `${r.Title} ${r.Category ?? ""} ${(r.Tags ?? []).join(" ")}`) + 1 });
  }
  return out;
}

export async function search(q: string, source = "all", maxTris = Infinity): Promise<Hit[]> {
  const parts: Promise<Hit[]>[] = [];
  if (source === "all" || source === "poly") parts.push(searchPoly(q).catch((e) => { console.warn(`  poly: ${e.message}`); return []; }));
  if (source === "all" || source === "github") parts.push(searchGithub(q));
  // low poly first among equally good matches (cleaner outline, cheaper shadow pass)
  return (await Promise.all(parts)).flat().filter((h) => !h.tris || h.tris <= maxTris).sort((a, b) => b.score - a.score || (a.tris ?? 1e9) - (b.tris ?? 1e9));
}

// ---------------------------------------------------------------------------------------------------------------- download
const safe = (s: string) => s.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "model";
export async function download(h: Hit, name: string, o: { maxKb?: number; maxTris?: number; force?: boolean } = {}) {
  const dest = join(MODELS_DIR, `${safe(name)}.glb`);
  if (!o.force) { try { if ((await stat(dest)).size > 0) throw new Error(`${dest} exists (use --force to overwrite)`); } catch (e) { if ((e as Error).message.includes("exists")) throw e; } }
  const buf = new Uint8Array(await (await get(h.url)).arrayBuffer());
  const info = verifyGlb(buf);
  if (!info.ok) throw new Error(`invalid glb from ${h.url}: ${info.errors.join("; ")}`);
  if (o.maxKb && buf.length > o.maxKb * 1024) throw new Error(`${(buf.length / 1024).toFixed(0)} KB exceeds --max-kb ${o.maxKb}`);
  if (o.maxTris && info.triangles > o.maxTris) throw new Error(`${info.triangles} triangles exceeds --max-tris ${o.maxTris}`);
  await mkdir(MODELS_DIR, { recursive: true });
  await writeFile(dest, buf);
  // credit file next to the model (CC0 needs no credit, but we keep provenance)
  const credits = join(MODELS_DIR, "CREDITS.md"); let prev = ""; try { prev = await readFile(credits, "utf8"); } catch { /* new */ }
  const line = `- \`${safe(name)}.glb\`: ${h.title} · ${h.license} · ${h.author ?? "unknown"} · ${h.page ?? h.url}\n`;
  const kept = prev.split("\n").filter((l) => l && !l.startsWith(`- \`${safe(name)}.glb\``)).join("\n");
  await writeFile(credits, (kept || "# Model credits (all CC0, fetched by kit/fetch_model.ts)\n") + "\n" + line);
  return { dest, info };
}

// ---------------------------------------------------------------------------------------------------------------- CLI
const fmt = (i: GlbInfo) => `${(i.bytes / 1024).toFixed(1)} KB, ${i.triangles} tris, ${i.meshes} meshes, ${i.materials} materials` + (i.bbox ? `, bbox ${i.bbox.size.map((v) => v.toFixed(2)).join("×")} (model units)` : "");
async function main(argv: string[]) {
  const flags: Record<string, string | true> = {}, pos: string[] = [];
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith("--")) { const nx = argv[i + 1]; if (nx && !nx.startsWith("--")) { flags[a.slice(2)] = nx; i++; } else flags[a.slice(2)] = true; } else pos.push(a); }
  const [cmd, ...rest] = pos, q = rest.join(" ");
  if (!cmd || flags.help) { console.log("usage: fetch-model search <keywords> | get <keywords> [--name n] [--pick i] | verify <file.glb>   flags: --source poly|github|all --max-tris N --max-kb N --force"); return 0; }
  if (cmd === "verify") {
    let bad = 0; for (const f of rest) { const info = verifyGlb(new Uint8Array(await readFile(f))); console.log(`${info.ok ? "VALID  " : "INVALID"} ${f}: ${fmt(info)}${info.errors.length ? "\n   " + info.errors.join("\n   ") : ""}`); if (!info.ok) bad++; }
    return bad ? 1 : 0;
  }
  if (!q) { console.error("give keywords"); return 2; }
  const maxTris = flags["max-tris"] ? Number(flags["max-tris"]) : 20000;
  const hits = await search(q, String(flags.source ?? "all"), maxTris);
  if (!hits.length) { console.error(`no CC0 match for "${q}"`); return 1; }
  if (cmd === "search") { hits.slice(0, 15).forEach((h, i) => console.log(`${i}. [${h.source}] ${h.title}  ${h.license}${h.tris ? `  ${h.tris} tris` : ""}\n     ${h.url}`)); return 0; }
  if (cmd === "get") {
    const h = hits[Number(flags.pick ?? 0)]; if (!h) { console.error("--pick out of range"); return 1; }
    const name = String(flags.name ?? words(q).join("_"));
    const { dest, info } = await download(h, name, { maxKb: flags["max-kb"] ? Number(flags["max-kb"]) : 4096, maxTris, force: !!flags.force });
    console.log(`saved  ${dest}\n  from   [${h.source}] ${h.title} (${h.license})\n  valid  ${fmt(info)}`); return 0;
  }
  console.error(`unknown command ${cmd}`); return 2;
}
if (process.argv[1] && /fetch_model|fetch-model/.test(process.argv[1])) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => { console.error("error: " + (e as Error).message); process.exit(1); });
