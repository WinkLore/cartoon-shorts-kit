// KIT · TEXTURE CACHE: every canvas texture (face 2048 px, clothes, bandana, noise) is drawn once per key and reused across frames and characters.
// Remotion renders every frame in the same browser tab, so a texture drawn for frame 0 is still valid at frame 1800; redrawing a 2048 px face
// canvas per frame was the main cost of 1.5x pixelRatio renders. LRU with a byte budget; entries in use (acquired) are never evicted.
//   const t = cachedTexture("face|pirate|0.2", () => faceCanvas());   // draws once
//   releaseTexture("face|pirate|0.2");                                // optional: allow eviction when over budget
import * as THREE from "three";

interface Entry { tex: THREE.Texture; bytes: number; refs: number; last: number }
const cache = new Map<string, Entry>();
let tick = 0, budget = 512 * 1024 * 1024;   // 512 MB of canvas pixels (2048² RGBA = 16 MB, so ~30 faces)

export const setTextureBudget = (mb: number) => { budget = mb * 1024 * 1024; evict(); };
const sizeOf = (t: THREE.Texture) => { const i = t.image as { width?: number; height?: number } | undefined; return (i?.width ?? 1) * (i?.height ?? 1) * 4 * 1.34; };   // +mipmaps

function evict() {
  let total = 0; cache.forEach((e) => { total += e.bytes; });
  if (total <= budget) return;
  [...cache.entries()].filter(([, e]) => e.refs <= 0).sort((a, b) => a[1].last - b[1].last).forEach(([k, e]) => { if (total > budget) { e.tex.dispose(); cache.delete(k); total -= e.bytes; } });
}

/** Texture for `key`, drawn by `make` the first time only. `make` returns a canvas/image or a ready texture. Counts as one acquisition. */
export function cachedTexture(key: string, make: () => HTMLCanvasElement | THREE.Texture, o: { srgb?: boolean; anisotropy?: number } = {}): THREE.Texture {
  let e = cache.get(key);
  if (!e) {
    const m = make(), tex = (m as THREE.Texture).isTexture ? (m as THREE.Texture) : new THREE.CanvasTexture(m as HTMLCanvasElement);
    if (o.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = o.anisotropy ?? 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    e = { tex, bytes: sizeOf(tex), refs: 0, last: 0 }; cache.set(key, e); evict();
  }
  e.refs++; e.last = ++tick; return e.tex;
}
export const releaseTexture = (key: string) => { const e = cache.get(key); if (e) { e.refs = Math.max(0, e.refs - 1); e.last = ++tick; } };
export const textureCacheStats = () => { let b = 0; cache.forEach((e) => { b += e.bytes; }); return { entries: cache.size, mb: Math.round(b / 1048576) }; };
export function clearTextureCache() { cache.forEach((e) => e.tex.dispose()); cache.clear(); }
