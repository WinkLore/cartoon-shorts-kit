// The Pudding Guy · shared materials: cel-shaded (3-step toon ramp, as in the bridge short) colours, painted canvas textures for the
// illustrated surfaces (grass blades, planks, tiles, asphalt grain, carpet), and the ICONS printed on props. Rule of this short: no letters,
// digits or words anywhere: every label is a picture (cup, swirl, heart, cart, star, barcode stripes).
import * as THREE from "three";

const ramp3 = (() => { let t: THREE.DataTexture | null = null; return () => { if (t) return t;
  const d = new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]); t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }; })();
const cache = new Map<string, THREE.MeshToonMaterial>();
/** cel material; e = emissive share of the colour (0-1) for things that must read in shade */
export const toon = (color: string, o: { e?: number; map?: THREE.Texture; side?: THREE.Side; key?: string } = {}) => {
  const k = `${color}|${o.e ?? 0}|${o.side ?? 0}|${o.key ?? (o.map ? o.map.uuid : "")}`; let m = cache.get(k); if (m) return m;
  m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: ramp3(), map: o.map ?? null, side: o.side ?? THREE.FrontSide });
  if (o.e) { m.emissive = new THREE.Color(color); m.emissiveIntensity = o.e; if (o.map) m.emissiveMap = o.map; }
  cache.set(k, m); return m;
};
/** shiny toon (jets, coins, cans): adds a hard specular band */
export const shiny = (color: string, map?: THREE.Texture) => {
  const m = new THREE.MeshPhongMaterial({ color: new THREE.Color(color), map: map ?? null, shininess: 90, specular: new THREE.Color("#ffffff") });
  return m;
};
/** flat unlit colour (glows, lamps, icons that must not wash out), never tone mapped */
export const glow = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

// ---------- canvas helpers ----------
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
/** seeded noise */
export const hash = (x: number, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const INKC = "#1a0e14";

/** the palette of the short: sunny, saturated, never dark */
export const PAL = {
  sky: "#5fb4ff", grass: "#5cc94a", grassDark: "#3fa83a", asphalt: "#5b6070", concrete: "#e9e2d2", choc: "#6b3a1f", chocLight: "#9a5a2e",
  cream: "#fff1cf", gold: "#ffc824", red: "#ff3a3a", blue: "#1f8cff", teal: "#16c2b8", pink: "#ff7ab8", purple: "#8a5cff", ink: INKC,
};

// ---------- illustrated surfaces ----------
const strokes = (g: CanvasRenderingContext2D, n: number, seed: number, w: number, h: number, col: string, len: number, ang: number, lw: number) => {
  const r = rnd(seed); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round";
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = ang + (r() - 0.5) * 0.6, l = len * (0.6 + 0.8 * r());
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
};
export const TEX = {
  grass: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = PAL.grass; g.fillRect(0, 0, w, h);
    strokes(g, 900, 3, w, h, "rgba(40,140,40,0.55)", 14, -Math.PI / 2, 3); strokes(g, 500, 9, w, h, "rgba(170,240,110,0.55)", 10, -Math.PI / 2, 2.5); }, [8, 8]),
  asphalt: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = PAL.asphalt; g.fillRect(0, 0, w, h); const r = rnd(5);
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.12)"; g.fillRect(r() * w, r() * h, 2.5, 2.5); }
    strokes(g, 14, 17, w, h, "rgba(30,30,45,0.5)", 50, 0.3, 2); }, [6, 6]),
  concrete: () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = PAL.concrete; g.fillRect(0, 0, w, h); const r = rnd(8);
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.25)" : "rgba(120,100,80,0.12)"; g.fillRect(r() * w, r() * h, 3, 3); }
    g.strokeStyle = "rgba(60,40,30,0.55)"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }, [1, 1]),
  planks: (a: string, b: string) => canvasTex(512, 512, (g, w, h) => { const n = 8;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, (i * h) / n, w, h / n); g.fillStyle = INKC; g.globalAlpha = 0.55; g.fillRect(0, (i * h) / n, w, 3); g.globalAlpha = 1;
      const x = ((i * 197) % 5) * (w / 5); g.fillStyle = "rgba(26,14,20,0.5)"; g.fillRect(x, (i * h) / n, 3, h / n); }
    strokes(g, 140, 21, w, h, "rgba(90,50,20,0.25)", 60, 0, 2); }, [3, 3]),
  tiles: (a: string, b: string, n = 8) => canvasTex(512, 512, (g, w, h) => { const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
    g.strokeStyle = "rgba(26,14,20,0.35)"; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } }, [4, 4]),
  carpet: (a: string, b: string) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = (i + 0.5) * w / 6, y = (j + 0.5) * h / 6; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 12 : 30, q = (k / 10) * Math.PI * 2; g.lineTo(x + r * Math.cos(q), y + r * Math.sin(q)); } g.fill(); } }, [5, 5]),
  siding: (a: string) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(26,14,20,0.28)"; g.fillRect(0, i * h / 8, w, 3); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, i * h / 8 + 4, w, 3); } }, [3, 3]),
  bricks: (a: string) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,240,220,0.75)";
    for (let i = 0; i < 8; i++) { g.fillRect(0, i * h / 8, w, 3); for (let j = 0; j < 5; j++) g.fillRect(((j + (i % 2) * 0.5) * w) / 4, i * h / 8, 3, h / 8); } }, [3, 3]),
};

// ---------- ICONS (pictures only, never letters) ----------
/** the pudding-cup icon: a tapered cup, a chocolate dome with a swirl, a spoon */
export const drawCupIcon = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, cupCol = "#fff7e6") => {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineJoin = "round"; g.lineWidth = 0.06; g.strokeStyle = INKC;
  g.fillStyle = PAL.choc; g.beginPath(); g.ellipse(0, -0.18, 0.5, 0.3, 0, Math.PI, 0); g.fill(); g.stroke();
  g.strokeStyle = PAL.chocLight; g.lineWidth = 0.07; g.beginPath(); g.arc(0.02, -0.26, 0.16, 3.6, 6.0); g.stroke(); g.strokeStyle = INKC; g.lineWidth = 0.06;
  g.fillStyle = cupCol; g.beginPath(); g.moveTo(-0.55, -0.18); g.lineTo(0.55, -0.18); g.lineTo(0.38, 0.55); g.lineTo(-0.38, 0.55); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = PAL.choc; g.fillRect(-0.47, 0.08, 0.94, 0.16); g.strokeRect(-0.47, 0.08, 0.94, 0.16);
  g.fillStyle = "#d9d9e6"; g.beginPath(); g.ellipse(0.42, -0.62, 0.1, 0.16, -0.5, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0.36, -0.5); g.lineTo(0.18, -0.2); g.stroke();
  g.restore();
};
export const drawHeart = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, col = "#ff3a5a") => {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = col; g.strokeStyle = INKC; g.lineWidth = 0.07;
  g.beginPath(); g.moveTo(0, 0.45); g.bezierCurveTo(-0.9, -0.1, -0.45, -0.75, 0, -0.3); g.bezierCurveTo(0.45, -0.75, 0.9, -0.1, 0, 0.45); g.fill(); g.stroke(); g.restore();
};
export const drawStar = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, pts = 5, inner = 0.45) => {
  g.save(); g.fillStyle = col; g.strokeStyle = INKC; g.lineWidth = r * 0.09; g.beginPath();
  for (let k = 0; k < pts * 2; k++) { const q = -Math.PI / 2 + (k / (pts * 2)) * Math.PI * 2, rr = k % 2 ? r * inner : r; g.lineTo(cx + rr * Math.cos(q), cy + rr * Math.sin(q)); }
  g.closePath(); g.fill(); g.stroke(); g.restore();
};
/** barcode: black bars of varied widths on white (pure stripes, no digits) */
export const drawBarcode = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed = 1) => {
  g.fillStyle = "#ffffff"; g.fillRect(x, y, w, h); g.strokeStyle = INKC; g.lineWidth = Math.max(1, w * 0.02); g.strokeRect(x, y, w, h);
  const r = rnd(seed + 11); let px = x + w * 0.08; g.fillStyle = "#111111";
  while (px < x + w * 0.9) { const bw = w * (0.012 + 0.03 * r()); g.fillRect(px, y + h * 0.12, bw, h * 0.76); px += bw + w * (0.012 + 0.025 * r()); }
};
/** cart icon */
export const drawCart = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, col: string) => {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 0.09; g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); g.moveTo(-0.6, -0.45); g.lineTo(-0.42, -0.45); g.lineTo(-0.25, 0.2); g.lineTo(0.48, 0.2); g.lineTo(0.6, -0.25); g.lineTo(-0.33, -0.25); g.stroke();
  g.fillStyle = col; for (const x of [-0.18, 0.4]) { g.beginPath(); g.arc(x, 0.42, 0.1, 0, Math.PI * 2); g.fill(); } g.restore();
};
