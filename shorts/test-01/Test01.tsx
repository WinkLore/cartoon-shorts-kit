// test-01 · THE SHORT: "The Glass Teardrop That Beat Iron" (~60.6 s, 1080x1920 @ 30 fps).
// 2D card characters in 4 painted 3D places, word-by-word subtitles from Gemini-aligned words_en.json, manual VO audio.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWorld } from "./world";
import { activeCast } from "./acting";
import { BEATS, FPS, HEIGHT, WIDTH, shortCam } from "./layout";
import { WORDS_EN } from "./words_data";

export type Test01Props = {
  skeleton?: boolean;
  /** false = no captions (for checkers/flaw_scan.py) */
  captions?: boolean;
  /** true = include prepped manual VO audio track */
  audio?: boolean;
};

const Inner: React.FC<{ skeleton: boolean }> = ({ skeleton }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);

  const [handle] = useState(() => delayRender("test-01 skies and textures"));
  useEffect(() => {
    (async () => {
      try {
        await W.load();
      } catch (e) {
        console.error(e);
      }
      advance(performance.now());
      requestAnimationFrame(() => {
        advance(performance.now());
        continueRender(handle);
      });
    })();
  }, [W, handle, advance]);

  // 1) Pure camera placement
  const s = shortCam(F);
  const cp = new THREE.Vector3(...s.pos);
  const tp = new THREE.Vector3(...s.target);
  const fwd = tp.clone().sub(cp).normalize();
  const up = new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll));
  cam.position.copy(cp);
  cam.up.copy(up);
  cam.lookAt(tp);
  cam.fov = s.fov;
  cam.near = 0.05;
  cam.far = 2500;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // 2) Update world sets, lights, props & animations
  const e = W.update(F, cam);

  // 3) Build active 2D card characters in local D space
  const camD = W.chars.worldToLocal(cam.position.clone());
  const qInv = W.chars.getWorldQuaternion(new THREE.Quaternion()).invert();
  const keyD = new THREE.Vector3(...e.character.key.dir).applyQuaternion(qInv);
  const env: Env = {
    cam: [camD.x, camD.y, camD.z],
    light: [keyD.x, keyD.y, keyD.z],
    shadow: e.character.shadow,
    shadowStrength: e.character.shadowStrength,
    shadowLength: e.character.shadowLength,
  };

  useLayoutEffect(() => {
    const actors = activeCast(F);
    const gs = actors.map((c) => {
      const g = buildCharacter(c.pose, c.style, env);
      if (skeleton) addSkeletonOverlay(g);
      return g;
    });
    gs.forEach((g) => W.chars.add(g));
    W.siteLight(W.chars, e, F);
    invalidate();
    return () => {
      gs.forEach((g) => {
        W.chars.remove(g);
        disposeCharacter(g);
      });
    };
  });

  return null;
};

/** WinkLore word-by-word subtitles: 1 white word, thick black outline, centered at y = 1344 (70% height), hard change */
const Captions: React.FC = () => {
  const F = useCurrentFrame();
  const t = F / FPS;
  const word = WORDS_EN.find((w) => t >= w.a && t < w.b + 0.04) ?? WORDS_EN.find((w, i) => t >= w.a && (i === WORDS_EN.length - 1 || t < WORDS_EN[i + 1].a));
  if (!word) return null;
  const clean = word.w.replace(/^["']|["']$/g, "");
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 1344,
          left: 0,
          right: 0,
          transform: "translateY(-50%)",
          textAlign: "center",
          fontFamily: "'Montserrat', 'Arial Black', Arial, sans-serif",
          fontSize: 84,
          fontWeight: 900,
          color: "#ffffff",
          WebkitTextStroke: "14px #181014",
          paintOrder: "stroke",
          letterSpacing: "0.01em",
          lineHeight: 1.05,
        }}
      >
        {clean}
      </div>
    </AbsoluteFill>
  );
};

/** Brief 6 f dark-blue blend across day->night & night->dawn jumps, plus 2 f ignition flash on BIG EXAGGERATION */
const Transitions: React.FC = () => {
  const F = useCurrentFrame();
  // 6 f time-jump blend around f414 (day->night) and f619 (night->dawn)
  let darkAlpha = 0;
  for (const cut of [BEATS.s05Night, BEATS.s07Dawn]) {
    const d = Math.abs(F - cut);
    if (d <= 3) darkAlpha = Math.max(darkAlpha, (1 - d / 3.5) * 0.55);
  }
  // 2 f ignition flash right at bigBlast
  const flashAlpha = F === BEATS.bigBlast || F === BEATS.bigBlast + 1 ? 0.65 : 0;
  return (
    <>
      {darkAlpha > 0.01 && <AbsoluteFill style={{ backgroundColor: `rgba(22, 34, 68, ${darkAlpha.toFixed(3)})`, pointerEvents: "none" }} />}
      {flashAlpha > 0.01 && <AbsoluteFill style={{ backgroundColor: `rgba(255, 255, 255, ${flashAlpha})`, pointerEvents: "none" }} />}
    </>
  );
};

export const Test01: React.FC<Test01Props> = ({ skeleton, captions = true, audio = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#cbe0f2" }}>
    <ThreeCanvas
      width={WIDTH}
      height={HEIGHT}
      shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 87.7, near: 0.05, far: 2500 }}
    >
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} />
    </ThreeCanvas>
    {/* Very soft vignette (corner/centre ~0.95 per look_and_light.md §4) */}
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse 84% 76% at 50% 48%, rgba(0,0,0,0) 68%, rgba(28,22,36,0.16) 100%)",
        pointerEvents: "none",
      }}
    />
    <Transitions />
    {captions && <Captions />}
    {audio && <Audio src={staticFile("test-01_voice_en.mp3")} />}
  </AbsoluteFill>
);
