import { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import type { Particle, ParticleSystemConfig, ParticleForce, ParticleInitializer } from '../components/particles/types';
import { computeParticlesAtFrame, findConnections } from '../components/particles/ParticleEngine';

interface UseParticlesOptions {
  config: ParticleSystemConfig;
  initializer: ParticleInitializer;
  forces: ParticleForce[];
  forceModifier?: (forces: ParticleForce[], frame: number) => ParticleForce[];
  connectionDistance?: number;
}

interface UseParticlesResult {
  particles: Particle[];
  connections: Array<{ a: number; b: number; distance: number; opacity: number }>;
  frame: number;
}

export function useParticles({
  config,
  initializer,
  forces,
  forceModifier,
  connectionDistance,
}: UseParticlesOptions): UseParticlesResult {
  const frame = useCurrentFrame();

  const particles = useMemo(
    () => computeParticlesAtFrame(config, initializer, forces, frame, forceModifier),
    [config, initializer, forces, frame, forceModifier],
  );

  const connections = useMemo(
    () => connectionDistance ? findConnections(particles, connectionDistance) : [],
    [particles, connectionDistance],
  );

  return { particles, connections, frame };
}
