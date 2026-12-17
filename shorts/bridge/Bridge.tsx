// Ol' Ba-Dump · THE SHORT: one canyon set mounted once; every frame: camera (layout SHOTS) → the world → the cast (2D cards, face light
// recomputed from the head's real turn) → their hard hats. Over it: the word-by-word captions and the user's 2D comic layer
// (two speech bubbles, the SILENT badge, the 0 IN GAP badge).
//   npx remotion studio shorts/bridge/index.ts
//   npx remotion still shorts/bridge/index.ts Bridge out/b.png --frame=20 --scale=0.5 --gl=swangle --browser-executable=<headless shell>
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { solvePose, type V3 } from "../../kit/character/skeleton";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { applySiteLight } from "../../kit/character/paint";
import { mountWorld, heatAt } from "./world";
import { actorsAt, handsAt, faceLight } from "./acting";
import { hardHat } from "./gear";
import { SUN_DIR } from "./canyon";
import { camAt, WIDTH, HEIGHT, D_SCALE } from "./layout";
import { Overlays } from "./overlays";
import { InkPass } from "./inkpass";

export type BridgeProps = { skeleton?: boolean; captions?: boolean };

const Inner: React.FC<{ skeleton: boolean }> = ({ skeleton }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, invalidate, advance } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);
  const chars = useMemo(() => { const g = new THREE.Group(); g.scale.setScalar(D_SCALE); scene.add(g); return g; }, [scene]);
  const [handle] = useState(() => delayRender("sky, font and textures"));
  const [ready, setReady] = useState(false);
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); } setReady(true); })(); }, [W]);
  // release the frame only after React has re-rendered with everything load() made (the BA-DUMP pops) and three has drawn it
  // (while rendering, R3F's frameloop is "never": it draws only on frame change, so draw once more here by hand)
  useEffect(() => { if (!ready) return; requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); }, [ready, handle, advance]);

  const s = camAt(F), fwd = new THREE.Vector3(...s.target).sub(new THREE.Vector3(...s.pos)).normalize();
  cam.position.set(...s.pos); cam.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll))); cam.lookAt(...s.target);
  // near plane per frame: small only for the macro shots (lens a few cm above the deck), else up to 0.3 m, so the depth buffer
  // has the precision to keep the road, plateau, ledge and deck surfaces apart far away (no shimmering seams)
  const dist = Math.hypot(s.target[0] - s.pos[0], s.target[1] - s.pos[1], s.target[2] - s.pos[2]);
  cam.fov = s.fov; cam.near = Math.min(0.3, Math.max(0.03, 0.25 * Math.min(Math.abs(s.pos[1]), dist))); cam.far = 4000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.userData.camera = cam;
  W.update(F, cam, handsAt(F));

  useLayoutEffect(() => {
    const camD: V3 = [cam.position.x / D_SCALE, cam.position.y / D_SCALE, cam.position.z / D_SCALE], heat = heatAt(F);
    const built = actorsAt(F).map((a) => {
      const pose = a.pose(F), toCam = new THREE.Vector3(camD[0] - pose.hips[0], camD[1] - pose.hips[1] - 1.5, camD[2] - pose.hips[2]).normalize(), jt = solvePose(pose, toCam);
      const head: V3 = [jt.head.x, jt.head.y, jt.head.z], sunP: V3 = [head[0] + SUN_DIR.x * 200, head[1] + SUN_DIR.y * 200, head[2] + SUN_DIR.z * 200];
      const light = faceLight(pose.head?.turn ?? pose.turn, head, camD, sunP);   // rule 3: the face shade follows the head's turn
      const env: Env = { cam: camD, light, shadow: "#4a293b", shadowStrength: 0.5, shadowLength: 1.2 };
      const g = buildCharacter(pose, a.style, env);
      if (a.hat) hardHat(g, jt, toCam, light, a.hat, camD);
      if (skeleton) addSkeletonOverlay(g);
      chars.add(g); g.updateMatrixWorld(true); return g;
    });
    applySiteLight(chars, { color: heat > 0.5 ? "#fff0d8" : "#fff6ea", ambient: "#bcc8e8", lamps: [] });
    invalidate();
    return () => built.forEach((g) => { chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const BridgeShort: React.FC<BridgeProps> = ({ skeleton, captions = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#9fd0f4" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 87.7, near: 0.03, far: 4000 }}>
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} />
      <InkPass />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0) 64%, rgba(60,20,30,0.22) 100%)", pointerEvents: "none" }} />
    <Overlays captions={captions} />
  </AbsoluteFill>
);
