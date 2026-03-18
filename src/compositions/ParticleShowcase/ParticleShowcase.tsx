import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { ParticleExplosion } from './ParticleExplosion';
import { ParticleFormation } from './ParticleFormation';
import { ConstellationNet } from './ConstellationNet';
import { ParticleVortex } from './ParticleVortex';
import { ParticleRain } from './ParticleRain';
import { clamp } from '../../utils/math';

const FADE = 20;

interface FadeSceneProps {
  children: React.ReactNode;
  durationInFrames: number;
  fadeIn?: number;
  fadeOut?: number;
}

const FadeScene: React.FC<FadeSceneProps> = ({
  children,
  durationInFrames,
  fadeIn = 0,
  fadeOut = 0,
}) => {
  const frame = useCurrentFrame();

  let opacity = 1;
  if (fadeIn > 0 && frame < fadeIn) {
    opacity = clamp(frame / fadeIn, 0, 1);
  }
  if (fadeOut > 0 && frame > durationInFrames - fadeOut) {
    opacity = clamp((durationInFrames - frame) / fadeOut, 0, 1);
  }

  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

export const ParticleShowcase: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {/* Scene 1: Big Bang Explosion (0–259, fades out at 240) */}
      <Sequence from={0} durationInFrames={260}>
        <FadeScene durationInFrames={260} fadeOut={FADE}>
          <ParticleExplosion />
        </FadeScene>
      </Sequence>

      {/* Scene 2: Formation (240–499, crossfade in/out) */}
      <Sequence from={240} durationInFrames={260}>
        <FadeScene durationInFrames={260} fadeIn={FADE} fadeOut={FADE}>
          <ParticleFormation />
        </FadeScene>
      </Sequence>

      {/* Scene 3: Constellation Network (480–739, crossfade in/out) */}
      <Sequence from={480} durationInFrames={260}>
        <FadeScene durationInFrames={260} fadeIn={FADE} fadeOut={FADE}>
          <ConstellationNet />
        </FadeScene>
      </Sequence>

      {/* Scene 4: Vortex (720–979, crossfade in/out) */}
      <Sequence from={720} durationInFrames={260}>
        <FadeScene durationInFrames={260} fadeIn={FADE} fadeOut={FADE}>
          <ParticleVortex />
        </FadeScene>
      </Sequence>

      {/* Scene 5: Cascade Rain (960–1199, fades in at 960) */}
      <Sequence from={960} durationInFrames={240}>
        <FadeScene durationInFrames={240} fadeIn={FADE}>
          <ParticleRain />
        </FadeScene>
      </Sequence>
    </AbsoluteFill>
  );
};
