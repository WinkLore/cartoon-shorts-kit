// Ol' Ba-Dump · THE COMIC INK PASS: a thick black cel outline over the whole picture (bridges, cliffs, props AND the kit characters, whose own
// line is baked in kit/ and not changed here). After the normal render, the scene is drawn once more into a depth texture only (transparent
// things such as the face cards, shadows and pops are left out); a full-screen pass then finds the silhouettes and hard creases as jumps in
// 1/z (planes are linear in 1/z on screen, so flat roads and decks seen at a grazing angle make no false lines) and lays a dark ink line over
// them, about 5 px wide at 1080x1920 within 10 m (thinner further off), fading out with the fog distance.
//   <InkPass />   inside the <ThreeCanvas>: it takes over the frame's drawing (useFrame priority 1)
import React, { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export const INKPASS = { radiusPx: 2.6, threshold: 0.007, color: "#1a0e14", fadeNear: 140, fadeFar: 520 };

const VERT = "varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const FRAG = `uniform sampler2D tD; uniform vec2 uRes; uniform float uN, uF, uR, uK, uF0, uF1; uniform vec3 uC; varying vec2 vUv;
float W(vec2 uv){ float d = texture2D(tD, uv).x; float z = d * 2.0 - 1.0; return ((uF + uN) - z * (uF - uN)) / (2.0 * uN * uF); }   // 1 / view depth
float L(vec2 uv, vec2 o, float c){ return abs(W(uv + o) + W(uv - o) - 2.0 * c); }
void main(){
  float c = W(vUv); vec2 px = vec2(uR * clamp(10.0 * c, 0.45, 1.0)) / uRes;   // full width up to 10 m away, thinner (to 45 %) further off
  float e = max(max(L(vUv, vec2(px.x, 0.0), c), L(vUv, vec2(0.0, px.y), c)), max(L(vUv, px * 0.7071, c), L(vUv, vec2(px.x, -px.y) * 0.7071, c)));
  e /= max(c, 1e-6);
  float a = smoothstep(uK, uK * 2.2, e) * (1.0 - smoothstep(uF0, uF1, 1.0 / max(c, 1e-6)));
  if (a < 0.01) discard;
  gl_FragColor = vec4(uC, a * 0.92);
}`;

const hideInDepth = (o: THREE.Object3D) => {
  if ((o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) return true;
  const m = o as THREE.Mesh; if (!m.isMesh) return false;
  if (m.userData.isInk) return true;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  return mats.some((x) => x.transparent || x.depthWrite === false || x.side === THREE.BackSide);
};

export const InkPass: React.FC = () => {
  const { gl, scene, camera } = useThree();
  const P = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
    rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tD: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) }, uN: { value: 0.1 }, uF: { value: 4000 }, uR: { value: INKPASS.radiusPx },
        uK: { value: INKPASS.threshold }, uF0: { value: INKPASS.fadeNear }, uF1: { value: INKPASS.fadeFar }, uC: { value: new THREE.Color(INKPASS.color) } } });
    const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const quad = new THREE.Mesh(tri, mat); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad);
    const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    return { rt, mat, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), depthMat, v: new THREE.Vector2() };
  }, []);
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    gl.setRenderTarget(null); gl.render(scene, cam);
    gl.getDrawingBufferSize(P.v); if (P.rt.width !== P.v.x || P.rt.height !== P.v.y) P.rt.setSize(P.v.x, P.v.y);
    const hidden: THREE.Object3D[] = []; scene.traverse((o) => { if (o.visible && hideInDepth(o)) { o.visible = false; hidden.push(o); } });
    const au = gl.shadowMap.autoUpdate, fog = scene.fog; gl.shadowMap.autoUpdate = false; scene.overrideMaterial = P.depthMat; scene.fog = null;
    gl.setRenderTarget(P.rt); gl.clear(true, true, false); gl.render(scene, cam);
    scene.overrideMaterial = null; scene.fog = fog; gl.shadowMap.autoUpdate = au; hidden.forEach((o) => (o.visible = true));
    gl.setRenderTarget(null);
    const u = P.mat.uniforms; u.uRes.value.copy(P.v); u.uN.value = cam.near; u.uF.value = cam.far; u.uR.value = Math.max(1, INKPASS.radiusPx * (P.v.y / 1920));
    const ac = gl.autoClear; gl.autoClear = false; gl.render(P.qs, P.qc); gl.autoClear = ac;
  }, 1);
  return null;
};
