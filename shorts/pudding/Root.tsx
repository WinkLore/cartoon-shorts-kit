// The Pudding Guy · the compositions: the clean short (no captions, no text: the delivered render) and the skeleton view.
import React from "react";
import { Composition } from "remotion";
import { PuddingShort } from "./Pudding";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="PuddingNoCaptions" component={PuddingShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, lens: true }} />
    <Composition id="PuddingNoLens" component={PuddingShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, lens: false }} />
    <Composition id="PuddingSkeleton" component={PuddingShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, lens: false }} />
  </>
);
