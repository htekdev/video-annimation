import React, { useCallback, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { ParticleCanvas } from '../../components/particles/ParticleCanvas';
import type {
  Particle,
  ParticleSystemConfig,
  ParticleForce,
  ParticleInitializer,
} from '../../components/particles/types';
import { vec, vecSub, vecLength, randomRange, TAU, clamp } from '../../utils/math';
import { lerpColorMulti } from '../../utils/colors';

const WIDTH = 1920;
const HEIGHT = 1080;
const CENTER = vec(WIDTH / 2, HEIGHT / 2);

const VORTEX_COLORS = ['#00d4ff', '#7b2ff7', '#f5c542'];

const config: ParticleSystemConfig = {
  count: 1500,
  seed: 55,
  width: WIDTH,
  height: HEIGHT,
  maxSpeed: 18,
};

const vortexInitializer: ParticleInitializer = (index, rng, cfg) => {
  const angle = rng() * TAU;
  const radius = randomRange(rng, 100, 500);
  return {
    id: index,
    position: vec(
      CENTER.x + Math.cos(angle) * radius,
      CENTER.y + Math.sin(angle) * radius,
    ),
    velocity: vec((rng() - 0.5) * 2, (rng() - 0.5) * 2),
    acceleration: vec(0, 0),
    color: '#00d4ff',
    size: randomRange(rng, 1.5, 4),
    opacity: 1,
    life: 0,
    maxLife: Infinity,
  };
};

const baseForcesTemplate: ParticleForce[] = [
  { type: 'vortex', strength: 0.08, tangentialRatio: 0.85 },
  { type: 'drag', strength: 0.01 },
];

const forceModifier = (
  forces: ParticleForce[],
  frame: number,
): ParticleForce[] => {
  const ramp = 1 + (frame / 260) * 2.5;
  return forces.map((f) => {
    if (f.type === 'vortex') {
      return { ...f, strength: f.strength * ramp };
    }
    return f;
  });
};

export const ParticleVortex: React.FC = () => {
  const frame = useCurrentFrame();

  const maxDist = 600;

  const renderParticle = useCallback(
    (ctx: CanvasRenderingContext2D, p: Particle) => {
      const toCenter = vecSub(CENTER, p.position);
      const dist = vecLength(toCenter);
      const t = clamp(dist / maxDist, 0, 1);
      const color = lerpColorMulti(VORTEX_COLORS, t);

      ctx.beginPath();
      ctx.arc(p.position.x, p.position.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = p.opacity;
      ctx.shadowBlur = p.size * 3;
      ctx.shadowColor = color;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    },
    [],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <ParticleCanvas
        config={config}
        initializer={vortexInitializer}
        forces={baseForcesTemplate}
        forceModifier={forceModifier}
        renderParticle={renderParticle}
        glowRadius={0}
        width={WIDTH}
        height={HEIGHT}
      />
    </AbsoluteFill>
  );
};
