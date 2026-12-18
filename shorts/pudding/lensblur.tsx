// THE LENS BLUR PASS (house rules, RULES.md §3): thin-lens depth of field for chosen beats, as two fixed-pattern gather passes.
//   blur-disc radius (px at 1080x1920) = cInf · |1 − focus / d|, × nearScale in front of the focus plane, clamped to maxCoC;
//   d and focus are view-axis distances. Every px size × (output height / 1920), so 540x960 tests and 1440x2560 exports match.
// How it runs (one useFrame callback, like inkpass.tsx):
//   1. the finished frame is already on screen (drawn by <InkPass /> at priority 1 when afterInk, else drawn here), and is copied
//      into a texture, so the ink is blurred WITH the picture it belongs to (ink always comes before the blur);
//   2. the scene is drawn once more with its own materials into a depth texture, so alpha-cut and opaque things keep their real
//      depth (a character's head and body write depth; the face layer on top of the head takes the head's depth: faces stay sharp
//      when the focus is on the eyes); things with depthWrite off (sky dome, contact shadows, smoke) read as what is behind them;
//   3. pre pass: a 16-tap gather over 0.29 × the CoC fills the gaps between the main taps (into a half-float target, in linear);
//   4. main pass: a 64-tap Vogel disc over 0.96 × the CoC, plus a 32-tap near-field gather that lets a blurred foreground spread
//      over sharper pixels behind it; written back to the screen.
//   Card characters: the kit draws a character's head, face layer and hat pulled towards the lens (scaled down to keep their size
//   on screen), so their depth buffer says "much nearer than the body" and a thin lens would blur the head as foreground. Mark
//   each built character with markCard(group, eyesWorld): in the depth pass the whole card is then drawn at ONE depth, the true
//   depth of its eyes (it is a 2D card; occlusion against the world stays right). Transparent parts (face layer, contact
//   shadows, smoke) are left out of that pass, as they are of the normal depth.
// Occlusion rules (no halos, no dark rims): a sample counts only if its own CoC reaches this pixel; a sample farther than this
// pixel never spreads wider than this pixel's own CoC (sharp subjects keep clean silhouettes); the sum is renormalised by the
// accepted weights. The sample pattern is fixed (golden-angle disc, one constant rotation): no grain, no frame-to-frame flicker.
// With cInf < 0.25 the pass does nothing at all (no extra draw): wides and establishing shots cost nothing.
//   <InkPass /><LensBlur afterInk cInf={dof.cInf} focus={focusPoint} />    inside the <ThreeCanvas>, after <InkPass />
//   <LensBlur cInf={12} focus={[x, y, z]} />                               without the ink pass (it then draws the frame itself)
// After Mr omi's lensblur.ts (claude-animated-shorts, MIT; see NOTICE.md), rewritten for the kit: no postprocessing package.
import React, { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type V3 = [number, number, number];
export const LENS = { maxCoC: 24, nearScale: 1.2, preSpread: 0.29, mainSpread: 0.96 };

/** cInf per shot type, px at 1080x1920 (RULES.md §3 rule 12) */
export const CINF = { hookCU: 15.5, closeUp: 13, medium: 11, full: 7.5, sway: 5, insert: 12, wide: 0 } as const;

/** one row of a short's DOF table: from frame f, ramp linearly over dur frames (with the camera glide) to cInf; focus = a world
 *  point (the subject's eyes), or none = the caller's default (the camera's look point) */
export type Dof = { f: number; dur?: number; cInf: number; focus?: V3 | ((f: number) => V3) };
export const dofAt = (table: Dof[], f: number): { cInf: number; focus?: V3 } => {
  if (!table.length) return { cInf: 0 };
  let i = 0; while (i + 1 < table.length && f >= table[i + 1].f) i++;
  const d = table[i], p = table[Math.max(0, i - 1)];
  const k = d.dur && f >= d.f ? Math.min(1, (f - d.f) / d.dur) : 1;
  const focus = typeof d.focus === "function" ? d.focus(f) : d.focus;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus };
};

/** mark a built card character so the lens sees it at the true depth of its eyes (world point), not at the pulled-in head */
export const markCard = (g: THREE.Object3D, eyesWorld: V3 | THREE.Vector3) => {
  g.userData.lensAt = Array.isArray(eyesWorld) ? new THREE.Vector3(...eyesWorld) : eyesWorld.clone();
  return g;
};
const skipInCardDepth = (o: THREE.Object3D) => {
  const m = o as THREE.Mesh; if (!m.isMesh) return (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  return mats.some((x) => x.transparent || x.depthWrite === false);
};

/** view-axis distance from the camera to a point (what the lens focuses on), never closer than 0.3 m */
const _fw = new THREE.Vector3(), _p = new THREE.Vector3();
export const viewDistance = (cam: THREE.Camera, p: V3) => {
  cam.getWorldDirection(_fw);
  return Math.max(0.3, _p.set(p[0], p[1], p[2]).sub(cam.getWorldPosition(new THREE.Vector3())).dot(_fw));
};

const VERT = "varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const frag = (taps: number, spread: number, near: boolean) => `
uniform sampler2D tC, tD; uniform vec2 uRes; uniform float uN, uF, uFocus, uCInf, uNearK, uMax, uS, uDecode, uEncode;
varying vec2 vUv;
#define TAPS ${taps}
#define NEAR_TAPS 32
#define SPREAD ${spread.toFixed(4)}
#define GOLDEN 2.39996323
#define ROT ${near ? "0.0" : "1.3"}
float dist(vec2 uv){ float z = texture2D(tD, uv).x * 2.0 - 1.0; return (2.0 * uN * uF) / ((uF + uN) - z * (uF - uN)); }   // view depth
vec3 col(vec2 uv){ vec3 c = texture2D(tC, uv).rgb; return uDecode > 0.5 ? pow(max(c, vec3(0.0)), vec3(2.2)) : c; }
float coc(float d){ float c = uCInf * uS * (1.0 - uFocus / max(d, 1e-3)); if (c < 0.0) c *= uNearK; return clamp(c, -uMax * uS, uMax * uS); }
void main(){
  float d0 = dist(vUv), r0 = abs(coc(d0)), R = r0 * SPREAD;
  vec3 acc = col(vUv); float ws = 1.0;
  if (R > 0.5) {
    for (int i = 0; i < TAPS; i++) {
      float rr = sqrt((float(i) + 0.5) / float(TAPS)) * R, a = float(i) * GOLDEN + ROT;
      vec2 suv = vUv + vec2(cos(a), sin(a)) * rr / uRes;
      float ds = dist(suv), rs = abs(coc(ds));
      if (ds > d0) rs = min(rs, r0);                       // the background never bleeds over a nearer pixel
      float w = clamp(rs * SPREAD - rr + 0.5, 0.0, 1.0);   // does the sample's own disc reach this pixel?
      acc += col(suv) * w; ws += w;
    }
  }
  vec3 c = acc / ws;
${near ? `  float M = uMax * uS; vec3 fg = vec3(0.0); float fw = 0.0, cov = 0.0;
  for (int i = 0; i < NEAR_TAPS; i++) {                    // a blurred foreground spreads over sharper pixels behind it
    float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * M;
    if (rr <= R) continue;
    float a = float(i) * GOLDEN + ROT + 1.0;
    vec2 suv = vUv + vec2(cos(a), sin(a)) * rr / uRes;
    float ds = dist(suv);
    if (ds >= d0 * 0.97) continue;                          // only things in front of this pixel
    float rs = abs(coc(ds)), w = clamp(rs - rr + 0.5, 0.0, 1.0);
    fg += col(suv) * w; fw += w; cov += w * (M * M) / max(rs * rs, 1.0);
  }
  if (fw > 0.0) c = mix(c, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));` : ""}
  gl_FragColor = vec4(uEncode > 0.5 ? pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)) : c, 1.0);
}`;

export type LensBlurProps = {
  /** blur-disc radius at infinity, px at 1080x1920; < 0.25 = off */
  cInf: number;
  /** what is sharp: a world point (the subject's eyes; view-axis distance is taken per frame), a distance in metres, or a function
   *  returning either, called at draw time (after the cast of this frame is built) */
  focus: V3 | number | (() => V3 | number);
  /** true when <InkPass /> (priority 1) already drew the frame; false: this pass draws the scene itself */
  afterInk?: boolean;
  maxCoC?: number;
  nearScale?: number;
};

export const LensBlur: React.FC<LensBlurProps> = (props) => {
  const { gl, scene, camera } = useThree();
  const live = useRef(props); live.current = props;   // Remotion re-renders every frame: the callback reads the newest props
  const P = useMemo(() => {
    const depthRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
    depthRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType); depthRT.depthTexture.minFilter = depthRT.depthTexture.magFilter = THREE.NearestFilter;
    const preRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const uni = () => ({ tC: { value: null as THREE.Texture | null }, tD: { value: depthRT.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) },
      uN: { value: 0.1 }, uF: { value: 4000 }, uFocus: { value: 10 }, uCInf: { value: 0 }, uNearK: { value: LENS.nearScale }, uMax: { value: LENS.maxCoC },
      uS: { value: 1 }, uDecode: { value: 0 }, uEncode: { value: 0 } });
    const mk = (fs: string) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: fs, uniforms: uni(), depthTest: false, depthWrite: false, toneMapped: false });
    const pre = mk(frag(16, LENS.preSpread, false)), main = mk(frag(64, LENS.mainSpread, true));
    const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const flat = new THREE.ShaderMaterial({ vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uDepth; void main(){ gl_FragDepth = uDepth; gl_FragColor = vec4(0.0); }", uniforms: { uDepth: { value: 0.5 } }, side: THREE.DoubleSide });
    const quad = new THREE.Mesh(tri, pre); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad);
    return { depthRT, preRT, pre, main, flat, tmp: new THREE.Vector3(), quad, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fb: null as THREE.FramebufferTexture | null, v: new THREE.Vector2() };
  }, []);

  useFrame(() => {
    const opt = live.current, cam = camera as THREE.PerspectiveCamera;
    if (!opt.afterInk) { gl.setRenderTarget(null); gl.render(scene, cam); }
    if (!(opt.cInf >= 0.25)) return;

    gl.getDrawingBufferSize(P.v);
    if (!P.fb || P.fb.image.width !== P.v.x || P.fb.image.height !== P.v.y) {
      P.fb?.dispose(); P.fb = new THREE.FramebufferTexture(P.v.x, P.v.y);
      P.depthRT.setSize(P.v.x, P.v.y); P.preRT.setSize(P.v.x, P.v.y);
    }
    gl.setRenderTarget(null); gl.copyFramebufferToTexture(P.fb);           // 1. the finished frame (with its ink)

    const au = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false;   // 2. depth of the same scene, real materials,
    const cards: THREE.Object3D[] = [];                                     //    without the marked card characters...
    scene.traverse((o) => { if (o.visible && o.userData.lensAt) cards.push(o); });
    cards.forEach((c) => (c.visible = false));
    gl.setRenderTarget(P.depthRT); gl.clear(true, true, false); gl.render(scene, cam);
    cards.forEach((c) => (c.visible = true));
    if (cards.length) {                                                     //    ...then each card flat at its eyes' depth
      const ac0 = gl.autoClear, bg = scene.background, ov = scene.overrideMaterial; gl.autoClear = false; scene.background = null; scene.overrideMaterial = P.flat;
      const hidden: THREE.Object3D[] = []; scene.traverse((o) => { if (o.visible) { o.visible = false; hidden.push(o); } });
      const was = new Set(hidden); scene.visible = true;
      for (const c of cards) {
        P.flat.uniforms.uDepth.value = THREE.MathUtils.clamp(P.tmp.copy(c.userData.lensAt).project(cam).z * 0.5 + 0.5, 0, 1);
        const shown: THREE.Object3D[] = [];
        for (let a: THREE.Object3D | null = c; a; a = a.parent) { a.visible = true; shown.push(a); }   // the card and its ancestors
        c.traverse((o) => { if (was.has(o) && !skipInCardDepth(o)) { o.visible = true; shown.push(o); } });
        gl.render(scene, cam);
        shown.forEach((o) => (o.visible = false));
      }
      hidden.forEach((o) => (o.visible = true)); scene.visible = true;
      scene.overrideMaterial = ov; scene.background = bg; gl.autoClear = ac0;
    }
    gl.shadowMap.autoUpdate = au;

    const fv = typeof opt.focus === "function" ? opt.focus() : opt.focus;
    const s = P.v.y / 1920, focus = typeof fv === "number" ? Math.max(0.3, fv) : viewDistance(cam, fv);
    for (const m of [P.pre, P.main]) {
      const u = m.uniforms; u.uRes.value.copy(P.v); u.uN.value = cam.near; u.uF.value = cam.far; u.uFocus.value = focus; u.uCInf.value = opt.cInf;
      u.uNearK.value = opt.nearScale ?? LENS.nearScale; u.uMax.value = opt.maxCoC ?? LENS.maxCoC; u.uS.value = s;
    }
    P.pre.uniforms.tC.value = P.fb; P.pre.uniforms.uDecode.value = 1; P.pre.uniforms.uEncode.value = 0;   // 3. pre: screen → linear
    P.main.uniforms.tC.value = P.preRT.texture; P.main.uniforms.uDecode.value = 0; P.main.uniforms.uEncode.value = 1; // 4. main → screen
    const ac = gl.autoClear; gl.autoClear = false;
    P.quad.material = P.pre; gl.setRenderTarget(P.preRT); gl.render(P.qs, P.qc);
    P.quad.material = P.main; gl.setRenderTarget(null); gl.render(P.qs, P.qc);
    gl.autoClear = ac;
  }, live.current.afterInk ? 2 : 1);
  return null;
};
