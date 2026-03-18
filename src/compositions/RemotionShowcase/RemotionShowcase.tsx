import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from 'remotion';
import { SpringPhysics } from './SpringPhysics';
import { InterpolationGallery } from './InterpolationGallery';
import { SVGMorphing } from './SVGMorphing';
import { Transform3D } from './Transform3D';
import { DataVizCharts } from './DataVizCharts';
import { AudioWaveform } from './AudioWaveform';
import { ProceduralArt } from './ProceduralArt';
import { KineticTypography } from './KineticTypography';

const SCENES = [
  { from: 0, duration: 240, Component: SpringPhysics },
  { from: 240, duration: 240, Component: InterpolationGallery },
  { from: 480, duration: 240, Component: SVGMorphing },
  { from: 720, duration: 240, Component: Transform3D },
  { from: 960, duration: 240, Component: DataVizCharts },
  { from: 1200, duration: 240, Component: AudioWaveform },
  { from: 1440, duration: 240, Component: ProceduralArt },
  { from: 1680, duration: 120, Component: KineticTypography },
];

const CROSSFADE_FRAMES = 15;

const SceneWithTransition: React.FC<{
  children: React.ReactNode;
  duration: number;
}> = ({ children, duration }) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, CROSSFADE_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const fadeOut = interpolate(
    frame,
    [duration - CROSSFADE_FRAMES, duration],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const opacity = Math.min(fadeIn, fadeOut);

  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

export const RemotionShowcase: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #0a0a1a 0%, #1a0a2e 100%)',
      }}
    >
      {SCENES.map(({ from, duration, Component }, i) => (
        <Sequence key={i} from={from} durationInFrames={duration}>
          <SceneWithTransition duration={duration}>
            <Component />
          </SceneWithTransition>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
