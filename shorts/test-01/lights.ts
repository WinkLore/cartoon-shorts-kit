// test-01 · LIGHTS: four high-contrast painted-world presets (Glass Shop Day, Midnight Furnace, Dawn Courtyard, X-Ray Cutaway).
// Reuses kit/light.ts directly with CC0 Poly Haven HDRIs downloaded by scripts/fetch_assets.mjs.
import * as THREE from "three";
import { palette, mountLight, skyBlend, paintedSky, type Light, type SkyBlend, type Preset } from "../../kit/light";
import type { PlaceId } from "./layout";

export type LightingPreset = Preset & {
  skyTint: string;
  skyCol: string;
  groundCol: string;
  expo: number;
  painted: { top: string; hor: string; paint: number; halo: number };
  character: { shadow: string; strength: number; length: number; color: string; ambient: string };
  night: number;
};

export const PRESETS: Record<PlaceId, LightingPreset> = {
  // Bright warm sun + crisp cool sky shadows (#4a293b) — warm furnace vs icy blue water contrast!
  shopDay: {
    hdr: "sky/kloppenheim_06_puresky_2k.hdr",
    light: { sun: [0.68, 0.72, 0.56], strength: 3.3, fill: 1.45, warm: "#fff1d8", soft: 1.6 },
    env: 0.30, bg: 1.0, blur: 0, fog: [45, 190], fogColor: "#cbe0f2", shadow: "#3a4c94", satur: 0.14,
    skyTint: "#ffffff", skyCol: "#d4e6fc", groundCol: "#ecd5be", expo: 1.0,
    character: { shadow: "#4a293b", strength: 0.48, length: 1.4, color: "#fff4e6", ambient: "#b6c8e8" },
    painted: { top: "#3484de", hor: "#ffe2be", paint: 1, halo: 0.85 },
    night: 0,
  },
  // Slate-blue moonlit night (#2c2d3e, never black or purple) + strong warm furnace point light
  furnaceNight: {
    hdr: "sky/rogland_moonlit_night_2k.hdr",
    light: { sun: [-0.82, 0.48, 0.52], strength: 1.25, fill: 1.05, warm: "#8cb0ff", soft: 2.0 },
    env: 0.25, bg: 0.55, blur: 0, fog: [35, 160], fogColor: "#263f80", shadow: "#1a284e", satur: 0.12,
    skyTint: "#c8dcff", skyCol: "#4874e6", groundCol: "#263878", expo: 1.0,
    character: { shadow: "#2c2d3e", strength: 0.54, length: 1.1, color: "#cad8f8", ambient: "#768cc8" },
    painted: { top: "#152a78", hor: "#4a78d4", paint: 1, halo: 0 },
    night: 1,
  },
  // Golden-peach dawn sun from left + cool slate morning shadows across courtyard
  courtyardDawn: {
    hdr: "sky/spruit_sunrise_2k.hdr",
    light: { sun: [-0.45, 0.44, 0.82], strength: 3.45, fill: 1.38, warm: "#ffe4c4", soft: 1.8 },
    env: 0.26, bg: 1.0, blur: 0, fog: [55, 210], fogColor: "#dfe9f6", shadow: "#43529c", satur: 0.24,
    skyTint: "#ffffff", skyCol: "#d8e4fb", groundCol: "#f2dccb", expo: 1.0,
    character: { shadow: "#4a293b", strength: 0.50, length: 1.85, color: "#fff1e4", ambient: "#b2bfe2" },
    painted: { top: "#4892e4", hor: "#ffd5c4", paint: 1, halo: 0.78 },
    night: 0,
  },
  // Deep indigo optical cutaway chamber: bright cyan compression vs molten orange core
  cutaway: {
    hdr: "sky/rogland_moonlit_night_2k.hdr",
    light: { sun: [0.42, 0.65, 0.85], strength: 2.1, fill: 1.2, warm: "#e2f4ff", soft: 1.5 },
    env: 0.35, bg: 0.35, blur: 0, fog: [25, 95], fogColor: "#1a284c", shadow: "#141d38", satur: 0.18,
    skyTint: "#b2d4ff", skyCol: "#345eb0", groundCol: "#1c2848", expo: 1.02,
    character: { shadow: "#1e2744", strength: 0.45, length: 1.0, color: "#e6f2ff", ambient: "#7c98d4" },
    painted: { top: "#122048", hor: "#264886", paint: 1, halo: 0 },
    night: 0.6,
  },
};

export interface CharacterLight {
  key: { dir: [number, number, number]; color: string; strength: number };
  shadow: string;
  shadowStrength: number;
  shadowLength: number;
  color: string;
  ambient: string;
}

export interface Lights {
  light: Light;
  sky: SkyBlend | null;
  load: (url: (p: string) => string) => Promise<void>;
  apply: (place: PlaceId, focus: THREE.Vector3) => { sun: THREE.Vector3; sunCol: THREE.Color; character: CharacterLight; expo: number; night: number };
}

export const mountLights = (scene: THREE.Scene, gl: THREE.WebGLRenderer): Lights => {
  const P = palette("#efe2c4", "#1fb3bd", "#ffb050");
  const A0 = PRESETS.shopDay;
  const light = mountLight(scene, gl, P, { ...A0.light, map: 2048, skyCol: A0.skyCol, groundCol: A0.groundCol });
  scene.fog = new THREE.Fog(new THREE.Color(A0.fogColor), A0.fog[0], A0.fog[1]);

  const PP = palette("#efe2c4", "#1fb3bd", "#ffb050");
  PP.skyTop = new THREE.Color(A0.painted.top);
  PP.horizon = new THREE.Color(A0.painted.hor);
  const paint = paintedSky(scene, PP, light.sunDir, { halo: A0.painted.halo });
  paint.renderOrder = -9;

  const pm = paint.material as THREE.ShaderMaterial;
  pm.transparent = true;
  pm.fragmentShader = pm.fragmentShader
    .replace("gl_FragColor = vec4(c, 1.0); }", "gl_FragColor = vec4(c, uPaint); }")
    .replace("uniform float uK;", "uniform float uK; uniform float uPaint; uniform float uNight;");
  pm.uniforms.uPaint = { value: 1 };
  pm.uniforms.uNight = { value: 0 };
  pm.needsUpdate = true;

  let urlOf: (p: string) => string = (p) => p;
  let lastHdr = "";
  const L: Lights = {
    light,
    sky: null,
    load: async (url) => {
      urlOf = url;
      const uniq = [...new Set(Object.values(PRESETS).map((p) => url(p.hdr)))];
      L.sky = await skyBlend(scene, gl, uniq, { envCap: 0.7 });
      if (L.sky) L.sky.dome.renderOrder = -10;
    },
    apply: (place, focus) => {
      const A = PRESETS[place];
      const sun = new THREE.Vector3(...A.light.sun).normalize();
      light.sunDir.copy(sun);
      light.sun.intensity = A.light.strength;
      light.sun.color.set(A.light.warm);
      light.sky.intensity = A.light.fill;
      light.sky.color.set(A.skyCol);
      light.sky.groundColor.set(A.groundCol);
      light.follow(focus, 14);

      const fg = scene.fog as THREE.Fog;
      fg.color.set(A.fogColor);
      fg.near = A.fog[0];
      fg.far = A.fog[1];

      if (L.sky) {
        const u = urlOf(A.hdr);
        if (u !== lastHdr) {
          lastHdr = u;
          L.sky.set({ url: u, sunDir: sun, bg: A.bg, tint: new THREE.Color(A.skyTint) }, { url: u, sunDir: sun, bg: A.bg }, 0);
        }
        scene.environmentIntensity = A.env;
      }

      PP.skyTop.set(A.painted.top);
      PP.horizon.set(A.painted.hor);
      pm.uniforms.uK.value = A.painted.halo;
      pm.uniforms.uPaint.value = A.painted.paint;
      pm.uniforms.uNight.value = A.night;
      paint.visible = A.painted.paint > 0.01;
      paint.position.copy(focus);

      const sunCol = light.sun.color.clone();
      const character: CharacterLight = {
        key: { dir: [sun.x, sun.y, sun.z], color: `#${sunCol.getHexString()}`, strength: light.sun.intensity },
        shadow: A.character.shadow,
        shadowStrength: A.character.strength,
        shadowLength: A.character.length,
        color: A.character.color,
        ambient: A.character.ambient,
      };
      return { sun, sunCol, character, expo: A.expo, night: A.night };
    },
  };
  return L;
};
