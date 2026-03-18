import React from 'react';
import { AbsoluteFill } from 'remotion';
import { ParticleCanvas } from '../../components/particles/ParticleCanvas';
import { explosionInitializer } from '../../components/particles/ParticleEngine';
import type { ParticleSystemConfig, ParticleForce } from '../../components/particles/types';
import { vec } from '../../utils/math';
import { PALETTES } from '../../utils/colors';

const WIDTH = 1920;
const HEIGHT = 1080;

const config: ParticleSystemConfig = {
  count: 2000,
  seed: 7,
  width: WIDTH,
  height: HEIGHT,
  maxSpeed: 25,
};

const center = vec(WIDTH / 2, HEIGHT / 2);
const colors = [...PALETTES.aurora];

const initializer = explosionInitializer(center, 2, 15, colors);

const forces: ParticleForce[] = [
  { type: 'drag', strength: 0.02 },
  { type: 'gravity', strength: 0.02 },
];

export const ParticleExplosion: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <ParticleCanvas
        config={config}
        initializer={initializer}
        forces={forces}
        glowRadius={3}
        width={WIDTH}
        height={HEIGHT}
      />
    </AbsoluteFill>
  );
};
