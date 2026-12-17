// Ol' Ba-Dump · the compositions: the short (with captions and overlays), its no-caption twin for the checkers, and the skeleton view.
import React from "react";
import { Composition } from "remotion";
import { BridgeShort } from "./Bridge";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="Bridge" component={BridgeShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="BridgeNoCaptions" component={BridgeShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="BridgeSkeleton" component={BridgeShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
