import React, { useCallback } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { ParticleCanvas } from '../../components/particles/ParticleCanvas';
import type {
  Particle,
  ParticleSystemConfig,
  ParticleForce,
  ParticleInitializer,
} from '../../components/particles/types';
import { vec, randomRange, TAU } from '../../utils/math';

const WIDTH = 1920;
const HEIGHT = 1080;

const config: ParticleSystemConfig = {
  count: 300,
  seed: 77,
  width: WIDTH,
  height: HEIGHT,
  maxSpeed: 1.5,
  wrapEdges: true,
  connectionDistance: 150,
};

const constellationInitializer: ParticleInitializer = (index, rng, cfg) => {
  const angle = rng() * TAU;
  const speed = randomRange(rng, 0.2, 0.8);
  return {
    id: index,
    position: vec(rng() * cfg.width, rng() * cfg.height),
    velocity: vec(Math.cos(angle) * speed, Math.sin(angle) * speed),
    acceleration: vec(0, 0),
    color: '#ffffff',
    size: randomRange(rng, 1.5, 3.5),
    opacity: 1,
    life: 0,
    maxLife: Infinity,
    data: { phase: rng() * TAU, twinkleSpeed: randomRange(rng, 0.04, 0.12) },
  };
};

const forces: ParticleForce[] = [
  { type: 'drag', strength: 0.001 },
];

export const ConstellationNet: React.FC = () => {
  const frame = useCurrentFrame();

  const renderParticle = useCallback(
    (ctx: CanvasRenderingContext2D, p: Particle) => {
      const phase = p.data?.phase ?? 0;
      const speed = p.data?.twinkleSpeed ?? 0.08;
      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(frame * speed + phase));
      const size = p.size * twinkle;

      ctx.beginPath();
      ctx.arc(p.position.x, p.position.y, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220, 240, 255, ${twinkle * p.opacity})`;
      ctx.shadowBlur = size * 4;
      ctx.shadowColor = 'rgba(180, 220, 255, 0.8)';
      ctx.fill();
      ctx.shadowBlur = 0;
    },
    [frame],
  );

  const rotateY = Math.sin(frame * 0.008) * 6;
  const rotateX = Math.cos(frame * 0.006) * 3;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <div
        style={{
          width: WIDTH,
          height: HEIGHT,
          perspective: 1200,
          perspectiveOrigin: '50% 50%',
        }}
      >
        <div
          style={{
            width: WIDTH,
            height: HEIGHT,
            transform: `rotateY(${rotateY}deg) rotateX(${rotateX}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          <ParticleCanvas
            config={config}
            initializer={constellationInitializer}
            forces={forces}
            showConnections
            connectionColor="rgba(0, 220, 255, 0.5)"
            renderParticle={renderParticle}
            width={WIDTH}
            height={HEIGHT}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
