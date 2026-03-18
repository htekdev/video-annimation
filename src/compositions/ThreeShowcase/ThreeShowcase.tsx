import React from 'react';
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { CosmicSphere } from './CosmicSphere';
import { ParticleGalaxy } from './ParticleGalaxy';
import { GeometricMorphing } from './GeometricMorphing';
import { CrystalLandscape } from './CrystalLandscape';
import { DNAHelix } from './DNAHelix';

interface SceneDefinition {
  id: string;
  label: string;
  from: number;
  durationInFrames: number;
  component: React.FC;
}

const SCENES: SceneDefinition[] = [
  { id: 'cosmic-sphere', label: 'Scene 1/5', from: 0, durationInFrames: 300, component: CosmicSphere },
  { id: 'particle-galaxy', label: 'Scene 2/5', from: 280, durationInFrames: 320, component: ParticleGalaxy },
  { id: 'geometric-morphing', label: 'Scene 3/5', from: 580, durationInFrames: 320, component: GeometricMorphing },
  { id: 'crystal-landscape', label: 'Scene 4/5', from: 880, durationInFrames: 320, component: CrystalLandscape },
  { id: 'dna-helix', label: 'Scene 5/5', from: 1180, durationInFrames: 320, component: DNAHelix },
];

const CROSSFADE_FRAMES = 20;

const CrossfadeWrapper: React.FC<{
  sceneFrom: number;
  sceneDuration: number;
  isFirst: boolean;
  isLast: boolean;
  children: React.ReactNode;
}> = ({ sceneFrom, sceneDuration, isFirst, isLast, children }) => {
  const globalFrame = useCurrentFrame() + sceneFrom;

  const sceneEnd = sceneFrom + sceneDuration;

  const fadeIn = isFirst
    ? 1
    : interpolate(globalFrame, [sceneFrom, sceneFrom + CROSSFADE_FRAMES], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const fadeOut = isLast
    ? 1
    : interpolate(
        globalFrame,
        [sceneEnd - CROSSFADE_FRAMES, sceneEnd],
        [1, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
      );

  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill style={{ opacity }}>
      {children}
    </AbsoluteFill>
  );
};

function getActiveSceneIndex(globalFrame: number): number {
  for (let i = SCENES.length - 1; i >= 0; i--) {
    const scene = SCENES[i];
    if (globalFrame >= scene.from) {
      return i;
    }
  }
  return 0;
}

const SceneLabel: React.FC = () => {
  const frame = useCurrentFrame();
  const idx = getActiveSceneIndex(frame);
  const scene = SCENES[idx];

  const labelOpacity = interpolate(
    frame,
    [scene.from, scene.from + 30, scene.from + scene.durationInFrames - 30, scene.from + scene.durationInFrames],
    [0, 0.6, 0.6, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 30,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        opacity: labelOpacity,
      }}
    >
      <span
        style={{
          fontSize: 18,
          fontFamily: "'Inter', system-ui, sans-serif",
          fontWeight: 400,
          color: 'rgba(255, 255, 255, 0.7)',
          letterSpacing: '3px',
          textTransform: 'uppercase',
        }}
      >
        {scene.label}
      </span>
    </div>
  );
};

export const ThreeShowcase: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {SCENES.map((scene, index) => {
        const SceneComponent = scene.component;
        return (
          <Sequence
            key={scene.id}
            from={scene.from}
            durationInFrames={scene.durationInFrames}
          >
            <CrossfadeWrapper
              sceneFrom={scene.from}
              sceneDuration={scene.durationInFrames}
              isFirst={index === 0}
              isLast={index === SCENES.length - 1}
            >
              <SceneComponent />
            </CrossfadeWrapper>
          </Sequence>
        );
      })}

      <SceneLabel />
    </AbsoluteFill>
  );
};
