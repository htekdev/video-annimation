import {
  type Vector2D, vec, vecAdd, vecScale, vecSub, vecLength, vecNormalize,
  createRng, randomRange, randomAngle, clamp, TAU,
} from '../../utils/math';
import type {
  Particle, ParticleSystemConfig, ParticleForce, ParticleInitializer,
} from './types';

const DEFAULT_CONFIG: Required<ParticleSystemConfig> = {
  count: 500,
  seed: 42,
  width: 1920,
  height: 1080,
  gravity: 0,
  drag: 0.02,
  attractionStrength: 0,
  attractionDamping: 0.1,
  maxSpeed: 20,
  wrapEdges: false,
  connectionDistance: 150,
};

function resolveConfig(config: ParticleSystemConfig): Required<ParticleSystemConfig> {
  return { ...DEFAULT_CONFIG, ...config };
}

/** Default initializer: random positions with zero velocity */
export function defaultInitializer(
  index: number,
  rng: () => number,
  config: ParticleSystemConfig,
): Particle {
  return {
    id: index,
    position: vec(rng() * config.width, rng() * config.height),
    velocity: vec(0, 0),
    acceleration: vec(0, 0),
    color: '#ffffff',
    size: randomRange(rng, 2, 6),
    opacity: 1,
    life: 0,
    maxLife: Infinity,
  };
}

/** Explosion initializer: all from center with radial velocity */
export function explosionInitializer(
  center: Vector2D,
  minSpeed: number,
  maxSpeed: number,
  colors: string[],
): ParticleInitializer {
  return (index, rng, config) => {
    const angle = randomAngle(rng);
    const speed = randomRange(rng, minSpeed, maxSpeed);
    return {
      id: index,
      position: vec(center.x + (rng() - 0.5) * 4, center.y + (rng() - 0.5) * 4),
      velocity: vec(Math.cos(angle) * speed, Math.sin(angle) * speed),
      acceleration: vec(0, 0),
      color: colors[Math.floor(rng() * colors.length)],
      size: randomRange(rng, 1.5, 5),
      opacity: 1,
      life: 0,
      maxLife: randomRange(rng, 60, 240),
    };
  };
}

/** Formation initializer: random start, with target positions */
export function formationInitializer(
  targets: Vector2D[],
  colors: string[],
): ParticleInitializer {
  return (index, rng, config) => {
    const target = targets[index % targets.length];
    return {
      id: index,
      position: vec(rng() * config.width, rng() * config.height),
      velocity: vec((rng() - 0.5) * 3, (rng() - 0.5) * 3),
      acceleration: vec(0, 0),
      color: colors[Math.floor(rng() * colors.length)],
      size: randomRange(rng, 2, 5),
      opacity: 1,
      life: 0,
      maxLife: Infinity,
      target,
    };
  };
}

/** Initialize a particle system at frame 0 */
export function initParticles(
  config: ParticleSystemConfig,
  initializer: ParticleInitializer = defaultInitializer,
): Particle[] {
  const rng = createRng(config.seed);
  const particles: Particle[] = [];
  for (let i = 0; i < config.count; i++) {
    particles.push(initializer(i, rng, config));
  }
  return particles;
}

/** Apply forces to a single particle, returning updated acceleration */
function applyForces(
  particle: Particle,
  forces: ParticleForce[],
  cfg: Required<ParticleSystemConfig>,
): Vector2D {
  let acc = vec(0, 0);

  for (const force of forces) {
    switch (force.type) {
      case 'gravity':
        acc = vecAdd(acc, vec(0, force.strength));
        break;

      case 'drag': {
        const dragForce = vecScale(particle.velocity, -force.strength);
        acc = vecAdd(acc, dragForce);
        break;
      }

      case 'attraction': {
        if (particle.target) {
          const toTarget = vecSub(particle.target, particle.position);
          const dist = vecLength(toTarget);
          if (dist > 0.5) {
            const attractForce = vecScale(vecNormalize(toTarget), force.strength);
            const dampForce = vecScale(particle.velocity, -(cfg.attractionDamping));
            acc = vecAdd(acc, vecAdd(attractForce, dampForce));
          }
        }
        break;
      }

      case 'radial': {
        const center = force.center ?? vec(cfg.width / 2, cfg.height / 2);
        const toCenter = vecSub(center, particle.position);
        const dist = vecLength(toCenter);
        if (dist > 1) {
          const radial = vecScale(vecNormalize(toCenter), force.strength);
          acc = vecAdd(acc, radial);
        }
        break;
      }

      case 'vortex': {
        const center = force.center ?? vec(cfg.width / 2, cfg.height / 2);
        const toCenter = vecSub(center, particle.position);
        const dist = vecLength(toCenter);
        if (dist > 1) {
          const norm = vecNormalize(toCenter);
          const tangential = vec(-norm.y, norm.x);
          const ratio = force.tangentialRatio ?? 0.8;
          const vortexForce = vecAdd(
            vecScale(tangential, force.strength * ratio),
            vecScale(norm, force.strength * (1 - ratio)),
          );
          acc = vecAdd(acc, vortexForce);
        }
        break;
      }

      default:
        break;
    }
  }

  return acc;
}

/** Step a single particle forward by one frame */
function stepParticle(
  particle: Particle,
  forces: ParticleForce[],
  cfg: Required<ParticleSystemConfig>,
): Particle {
  const acc = applyForces(particle, forces, cfg);
  let vel = vecAdd(particle.velocity, acc);

  // Clamp speed
  const speed = vecLength(vel);
  if (speed > cfg.maxSpeed) {
    vel = vecScale(vecNormalize(vel), cfg.maxSpeed);
  }

  let pos = vecAdd(particle.position, vel);

  // Edge wrapping or clamping
  if (cfg.wrapEdges) {
    if (pos.x < 0) pos.x += cfg.width;
    if (pos.x > cfg.width) pos.x -= cfg.width;
    if (pos.y < 0) pos.y += cfg.height;
    if (pos.y > cfg.height) pos.y -= cfg.height;
  }

  const life = particle.life + 1;
  const lifeRatio = particle.maxLife === Infinity ? 1 : life / particle.maxLife;
  const opacity = particle.maxLife === Infinity
    ? particle.opacity
    : clamp(1 - lifeRatio, 0, 1);

  return {
    ...particle,
    position: pos,
    velocity: vel,
    acceleration: acc,
    life,
    opacity,
  };
}

/**
 * Compute particles at a given frame, deterministically.
 * Simulates from frame 0 forward for exact reproducibility.
 */
export function computeParticlesAtFrame(
  config: ParticleSystemConfig,
  initializer: ParticleInitializer,
  forces: ParticleForce[],
  frame: number,
  /** Optional per-frame force modifier (e.g., ramp up vortex over time) */
  forceModifier?: (forces: ParticleForce[], frame: number) => ParticleForce[],
): Particle[] {
  const cfg = resolveConfig(config);
  let particles = initParticles(config, initializer);

  for (let f = 0; f < frame; f++) {
    const currentForces = forceModifier ? forceModifier(forces, f) : forces;
    particles = particles
      .filter(p => p.maxLife === Infinity || p.life < p.maxLife)
      .map(p => stepParticle(p, currentForces, cfg));
  }

  return particles;
}

/** Find connections between nearby particles (for constellation effect) */
export function findConnections(
  particles: Particle[],
  maxDistance: number,
): Array<{ a: number; b: number; distance: number; opacity: number }> {
  const connections: Array<{ a: number; b: number; distance: number; opacity: number }> = [];

  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].position.x - particles[j].position.x;
      const dy = particles[i].position.y - particles[j].position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < maxDistance) {
        connections.push({
          a: i,
          b: j,
          distance: dist,
          opacity: 1 - dist / maxDistance,
        });
      }
    }
  }

  return connections;
}
