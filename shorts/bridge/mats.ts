// Ol' Ba-Dump · shared materials: cel-shaded (3-step toon ramp) colours for the steel, cars and props, painted signs, small noise helpers.
// The crisp black outline comes from kit/ink.ts (inverted hull) and is added once per built group.
import * as THREE from "three";

/** 3-step ramp: shadow, mid, lit (a cel look that still takes the sun's shadow map) */
const ramp3 = (() => { let t: THREE.DataTexture | null = null; return () => { if (t) return t;
  const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]); t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }; })();
const cache = new Map<string, THREE.MeshToonMaterial>();
/** cel material; e = emissive share of the colour (0-1) for things that must read in shade */
export const toon = (color: string, o: { e?: number; vc?: boolean; side?: THREE.Side } = {}) => {
  const k = `${color}|${o.e ?? 0}|${o.vc ?? false}|${o.side ?? 0}`; let m = cache.get(k); if (m) return m;
  m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: ramp3(), vertexColors: !!o.vc, side: o.side ?? THREE.FrontSide });
  if (o.e) { m.emissive = new THREE.Color(color); m.emissiveIntensity = o.e; }
  cache.set(k, m); return m;
};
/** flat unlit colour (signs, glows), never tone mapped */
export const glow = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });

/** a painted sign texture drawn on a canvas: bold lettering (signs are emissive so the sun does not wash them) */
export const signTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const signMat = (t: THREE.Texture, k = 0.92) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false });
export const FONT = "'DejaVu Sans', 'Arial Black', Arial, sans-serif";

/** seeded noise */
export const hash = (x: number, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; };
export const fbm = (x: number, y: number, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };

/** the palette of the short */
export const PAL = {
  teal: "#17a6b8", tealDark: "#0d6f86", orange: "#e8482a", orangeDark: "#a92a1c", steel: "#9fb2c2", asphalt: "#4a4c5a", concrete: "#d9cdb8",
  rockA: "#d8643a", rockB: "#f0a868", rockC: "#b8442c", rockD: "#f6d2a0", rockE: "#c9563a", sand: "#eebc82", river: "#1cc7c9", ink: "#141018",
};

// ---------- ILLUSTRATED SURFACES: procedural ink drawn in the toon shader (world-space, constant pixel width, fading where too dense) ----------
const GLSL_INK = /* glsl */ `
float ihs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ins(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ihs(i), ihs(i + vec2(1, 0)), f.x), mix(ihs(i + vec2(0, 1)), ihs(i + vec2(1, 1)), f.x), f.y); }
// a line every 1 unit of c, wPx pixels wide, faded out when the lines come closer than ~5 px on screen
float inkLine(float c, float wPx){ float fw = max(fwidth(c), 1e-5), d = abs(fract(c + 0.5) - 0.5);
  return (1.0 - smoothstep(wPx * 0.5 * fw, (wPx * 0.5 + 1.0) * fw, d)) * (1.0 - smoothstep(0.12, 0.3, fw)); }
`;
/** a toon material with procedural ink: "strata" (canyon walls, mesas: wavy strata lines, broken minor lines, crack hatching, the rim line),
 *  "grain" (plateaus, canyon floor: desert grain and speckles). Not cached: each call is its own program. */
export const illustrated = (kind: "strata" | "mesa" | "grain", color = "#ffffff", vc = true) => {
  const m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: ramp3(), vertexColors: vc });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    const body = kind === "grain" ? /* glsl */ `
      { vec2 q = vWP.xz; float fw = length(fwidth(q));
        // fine grain: a light value noise on the sand
        diffuseColor.rgb *= 0.95 + 0.09 * ins(q * 2.7) - 0.05 * ins(q * 11.0) * (1.0 - smoothstep(0.03, 0.12, fw));
        // speckles: one in ~4 cells is a dark grain, one in ~10 a light one (cells of 0.4 m near, 3 m far)
        for (int k = 0; k < 2; k++) { float s = k == 0 ? 2.5 : 0.33, sz = k == 0 ? 0.045 : 0.32;
          vec2 g = q * s, id = floor(g), o = vec2(ihs(id + 3.1), ihs(id + 7.7)) * 0.6 + 0.2; float r = ihs(id), d = length(fract(g) - o) / s;
          float vis = 1.0 - smoothstep(sz * 0.4, sz * 1.4, fw * 1.2);
          float dot_ = (1.0 - smoothstep(sz * (0.5 + 0.6 * ihs(id + 1.3)), sz * (0.5 + 0.6 * ihs(id + 1.3)) + fw * 0.8, d)) * vis;
          if (r > 0.74) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.27, 0.16), dot_ * (k == 0 ? 0.75 : 0.4));
          else if (r < 0.1 && k == 0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.8), dot_ * 0.7); } }` : /* glsl */ `
      { float y = vWP.y, al = ${kind === "mesa" ? "vWP.x * 0.7 + vWP.z * 0.7" : "vWP.z"};
        float major = inkLine((y + 1.2 * sin(al * 0.045) + 0.7 * ins(vec2(al * 0.05, y * 0.1))) / 4.3, 2.2);
        float mc = (y + 0.5 * sin(al * 0.11 + 1.7) + 0.35 * ins(vec2(al * 0.2, y * 0.3))) / 1.075;
        float minor = inkLine(mc, 1.2) * step(0.42, ins(vec2(al * 0.35, floor(mc) * 1.7)));
        float cc = al * 0.55 + 0.9 * ins(vec2(y * 0.12, al * 0.04));
        float crack = inkLine(cc, 1.1) * step(0.7, ins(vec2(floor(cc) * 2.3, y * 0.16)));
        float rim = ${kind === "mesa" ? "0.0" : "(1.0 - smoothstep(2.0, 3.2, abs(y) / max(fwidth(y), 1e-5)))"};
        float ink = max(max(major, rim), max(minor * 0.75, crack * 0.6));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.08, 0.05), ink * 0.85);
        diffuseColor.rgb *= 0.96 + 0.08 * ins(vec2(al, y) * 1.3); }`;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n" + GLSL_INK)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + body);
  };
  m.customProgramCacheKey = () => "illustrated-" + kind;
  return m;
};
