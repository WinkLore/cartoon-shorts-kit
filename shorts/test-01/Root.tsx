import React from "react";
import { Composition } from "remotion";
import { Test01 } from "./Test01";
import { FPS, FRAMES, HEIGHT, WIDTH } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="Test01" component={Test01} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true, audio: true }} />
    <Composition id="Test01NoCaptions" component={Test01} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false, audio: false }} />
    <Composition id="Test01Skeleton" component={Test01} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false, audio: false }} />
  </>
);
