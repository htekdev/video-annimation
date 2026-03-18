import type { Vector2D } from '../../utils/math';

export interface Particle {
  id: number;
  position: Vector2D;
  velocity: Vector2D;
  acceleration: Vector2D;
  color: string;
  size: number;
  opacity: number;
  life: number;
  maxLife: number;
  /** Optional target position for formation effects */
  target?: Vector2D;
  /** Custom data per particle */
  data?: Record<string, number>;
}

export interface ParticleSystemConfig {
  count: number;
  seed: number;
  width: number;
  height: number;
  /** Gravity force (positive = downward) */
  gravity?: number;
  /** Air drag coefficient (0–1, higher = more drag) */
  drag?: number;
  /** Attraction strength toward target positions */
  attractionStrength?: number;
  /** Attraction damping */
  attractionDamping?: number;
  /** Maximum particle speed */
  maxSpeed?: number;
  /** Whether particles wrap around edges */
  wrapEdges?: boolean;
  /** Connection distance for constellation mode */
  connectionDistance?: number;
}

export interface ParticleForce {
  type: 'gravity' | 'drag' | 'attraction' | 'radial' | 'vortex' | 'noise';
  strength: number;
  center?: Vector2D;
  /** Only for vortex: tangential vs radial ratio */
  tangentialRatio?: number;
}

export type ParticleInitializer = (
  index: number,
  rng: () => number,
  config: ParticleSystemConfig,
) => Particle;

export type ParticleUpdater = (
  particle: Particle,
  frame: number,
  config: ParticleSystemConfig,
) => Particle;
