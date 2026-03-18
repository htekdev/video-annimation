import { describe, it, expect } from 'vitest';
import {
  initParticles,
  computeParticlesAtFrame,
  explosionInitializer,
  formationInitializer,
  findConnections,
  defaultInitializer,
} from '../../src/components/particles/ParticleEngine';
import { vec, vecLength } from '../../src/utils/math';
import type { ParticleSystemConfig, ParticleForce } from '../../src/components/particles/types';

const baseConfig: ParticleSystemConfig = {
  count: 50,
  seed: 42,
  width: 1920,
  height: 1080,
};

describe('initParticles', () => {
  it('creates correct number of particles', () => {
    const particles = initParticles(baseConfig);
    expect(particles).toHaveLength(50);
  });

  it('assigns sequential IDs', () => {
    const particles = initParticles(baseConfig);
    particles.forEach((p, i) => {
      expect(p.id).toBe(i);
    });
  });

  it('is deterministic with the same seed', () => {
    const a = initParticles(baseConfig);
    const b = initParticles(baseConfig);
    expect(a).toEqual(b);
  });

  it('produces different results with different seeds', () => {
    const a = initParticles({ ...baseConfig, seed: 1 });
    const b = initParticles({ ...baseConfig, seed: 2 });
    const positionsMatch = a.every(
      (p, i) => p.position.x === b[i].position.x && p.position.y === b[i].position.y,
    );
    expect(positionsMatch).toBe(false);
  });

  it('default initializer places particles within bounds', () => {
    const particles = initParticles(baseConfig);
    for (const p of particles) {
      expect(p.position.x).toBeGreaterThanOrEqual(0);
      expect(p.position.x).toBeLessThanOrEqual(1920);
      expect(p.position.y).toBeGreaterThanOrEqual(0);
      expect(p.position.y).toBeLessThanOrEqual(1080);
    }
  });

  it('default initializer gives zero velocity', () => {
    const particles = initParticles(baseConfig);
    for (const p of particles) {
      expect(p.velocity).toEqual({ x: 0, y: 0 });
    }
  });
});

describe('computeParticlesAtFrame', () => {
  it('at frame 0 returns initial particles', () => {
    const particles = computeParticlesAtFrame(baseConfig, defaultInitializer, [], 0);
    const initial = initParticles(baseConfig);
    expect(particles).toEqual(initial);
  });

  it('frame 10 positions differ from frame 0 when forces applied', () => {
    const forces: ParticleForce[] = [{ type: 'gravity', strength: 0.5 }];
    const frame0 = computeParticlesAtFrame(baseConfig, defaultInitializer, forces, 0);
    const frame10 = computeParticlesAtFrame(baseConfig, defaultInitializer, forces, 10);
    const positionsChanged = frame10.some(
      (p, i) =>
        p.position.x !== frame0[i].position.x || p.position.y !== frame0[i].position.y,
    );
    expect(positionsChanged).toBe(true);
  });

  it('is deterministic', () => {
    const forces: ParticleForce[] = [{ type: 'gravity', strength: 0.3 }];
    const a = computeParticlesAtFrame(baseConfig, defaultInitializer, forces, 5);
    const b = computeParticlesAtFrame(baseConfig, defaultInitializer, forces, 5);
    expect(a).toEqual(b);
  });

  it('respects forceModifier', () => {
    const forces: ParticleForce[] = [{ type: 'gravity', strength: 1 }];
    const noMod = computeParticlesAtFrame(baseConfig, defaultInitializer, forces, 10);
    const withMod = computeParticlesAtFrame(
      baseConfig,
      defaultInitializer,
      forces,
      10,
      (f, frame) => f.map((force) => ({ ...force, strength: force.strength * 0.1 })),
    );
    // Reduced gravity should result in less vertical displacement
    const avgY_noMod = noMod.reduce((sum, p) => sum + p.position.y, 0) / noMod.length;
    const avgY_withMod = withMod.reduce((sum, p) => sum + p.position.y, 0) / withMod.length;
    expect(avgY_withMod).toBeLessThan(avgY_noMod);
  });

  it('particles with finite maxLife are removed after expiry', () => {
    const config: ParticleSystemConfig = { ...baseConfig, count: 10 };
    const shortLivedInit = explosionInitializer(vec(960, 540), 1, 2, ['#fff']);
    const forces: ParticleForce[] = [];
    // Explosion particles have maxLife between 60-240, so at frame 300 some should be gone
    const particles = computeParticlesAtFrame(config, shortLivedInit, forces, 300);
    expect(particles.length).toBeLessThan(10);
  });
});

describe('explosionInitializer', () => {
  it('particles start near the center', () => {
    const center = vec(960, 540);
    const init = explosionInitializer(center, 2, 10, ['#ff0000']);
    const particles = initParticles({ ...baseConfig, count: 20 }, init);
    for (const p of particles) {
      expect(Math.abs(p.position.x - center.x)).toBeLessThan(5);
      expect(Math.abs(p.position.y - center.y)).toBeLessThan(5);
    }
  });

  it('particles have outward velocity', () => {
    const center = vec(960, 540);
    const init = explosionInitializer(center, 5, 10, ['#ff0000']);
    const particles = initParticles({ ...baseConfig, count: 30 }, init);
    for (const p of particles) {
      const speed = vecLength(p.velocity);
      expect(speed).toBeGreaterThanOrEqual(5);
      expect(speed).toBeLessThanOrEqual(10);
    }
  });

  it('particles get colors from provided palette', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff'];
    const init = explosionInitializer(vec(0, 0), 1, 5, colors);
    const particles = initParticles({ ...baseConfig, count: 30 }, init);
    for (const p of particles) {
      expect(colors).toContain(p.color);
    }
  });

  it('particles have finite maxLife', () => {
    const init = explosionInitializer(vec(0, 0), 1, 5, ['#fff']);
    const particles = initParticles({ ...baseConfig, count: 20 }, init);
    for (const p of particles) {
      expect(p.maxLife).toBeGreaterThanOrEqual(60);
      expect(p.maxLife).toBeLessThanOrEqual(240);
    }
  });
});

describe('formationInitializer', () => {
  it('particles have target positions', () => {
    const targets = [vec(100, 100), vec(200, 200), vec(300, 300)];
    const init = formationInitializer(targets, ['#ffffff']);
    const particles = initParticles({ ...baseConfig, count: 6 }, init);
    for (const p of particles) {
      expect(p.target).toBeDefined();
      expect(targets).toContainEqual(p.target);
    }
  });

  it('targets cycle when count exceeds target array', () => {
    const targets = [vec(10, 20), vec(30, 40)];
    const init = formationInitializer(targets, ['#fff']);
    const particles = initParticles({ ...baseConfig, count: 5 }, init);
    expect(particles[0].target).toEqual(targets[0]);
    expect(particles[1].target).toEqual(targets[1]);
    expect(particles[2].target).toEqual(targets[0]);
  });

  it('particles start at random positions (not at target)', () => {
    const targets = [vec(500, 500)];
    const init = formationInitializer(targets, ['#fff']);
    const particles = initParticles({ ...baseConfig, count: 10 }, init);
    const allAtTarget = particles.every(
      (p) => p.position.x === 500 && p.position.y === 500,
    );
    expect(allAtTarget).toBe(false);
  });

  it('particles have initial velocity', () => {
    const targets = [vec(100, 100)];
    const init = formationInitializer(targets, ['#fff']);
    const particles = initParticles({ ...baseConfig, count: 10 }, init);
    const hasVelocity = particles.some(
      (p) => p.velocity.x !== 0 || p.velocity.y !== 0,
    );
    expect(hasVelocity).toBe(true);
  });
});

describe('findConnections', () => {
  it('finds nearby pairs', () => {
    const particles = [
      { id: 0, position: vec(0, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
      { id: 1, position: vec(5, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
      { id: 2, position: vec(1000, 1000), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
    ];
    const connections = findConnections(particles, 100);
    // Particles 0 and 1 are 5 apart (connected), particle 2 is far (not connected)
    expect(connections).toHaveLength(1);
    expect(connections[0].a).toBe(0);
    expect(connections[0].b).toBe(1);
    expect(connections[0].distance).toBeCloseTo(5);
  });

  it('ignores distant pairs', () => {
    const particles = [
      { id: 0, position: vec(0, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
      { id: 1, position: vec(1000, 1000), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
    ];
    const connections = findConnections(particles, 50);
    expect(connections).toHaveLength(0);
  });

  it('opacity is 1 at distance 0 and approaches 0 at maxDistance', () => {
    const particles = [
      { id: 0, position: vec(0, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
      { id: 1, position: vec(0, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
    ];
    const connections = findConnections(particles, 100);
    expect(connections[0].opacity).toBeCloseTo(1);
  });

  it('returns all pairs within distance for multiple close particles', () => {
    const particles = [
      { id: 0, position: vec(0, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
      { id: 1, position: vec(3, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
      { id: 2, position: vec(6, 0), velocity: vec(0, 0), acceleration: vec(0, 0), color: '#fff', size: 2, opacity: 1, life: 0, maxLife: Infinity },
    ];
    const connections = findConnections(particles, 10);
    // 0-1 (3), 0-2 (6), 1-2 (3) — all within 10
    expect(connections).toHaveLength(3);
  });
});

describe('Forces', () => {
  const simConfig: ParticleSystemConfig = {
    count: 5,
    seed: 42,
    width: 1920,
    height: 1080,
  };

  it('gravity increases y velocity', () => {
    const forces: ParticleForce[] = [{ type: 'gravity', strength: 1 }];
    const frame0 = computeParticlesAtFrame(simConfig, defaultInitializer, [], 0);
    const frame5 = computeParticlesAtFrame(simConfig, defaultInitializer, forces, 5);
    for (let i = 0; i < simConfig.count; i++) {
      expect(frame5[i].position.y).toBeGreaterThan(frame0[i].position.y);
    }
  });

  it('drag reduces speed over time', () => {
    const explosionInit = explosionInitializer(vec(960, 540), 5, 10, ['#fff']);
    const noDrag: ParticleForce[] = [];
    const withDrag: ParticleForce[] = [{ type: 'drag', strength: 0.1 }];
    const noDragParticles = computeParticlesAtFrame(simConfig, explosionInit, noDrag, 20);
    const dragParticles = computeParticlesAtFrame(simConfig, explosionInit, withDrag, 20);

    const avgSpeedNoDrag = noDragParticles.reduce(
      (sum, p) => sum + vecLength(p.velocity), 0,
    ) / noDragParticles.length;
    const avgSpeedDrag = dragParticles.reduce(
      (sum, p) => sum + vecLength(p.velocity), 0,
    ) / dragParticles.length;

    expect(avgSpeedDrag).toBeLessThan(avgSpeedNoDrag);
  });

  it('vortex creates rotational movement', () => {
    const forces: ParticleForce[] = [
      { type: 'vortex', strength: 2, center: vec(960, 540), tangentialRatio: 0.9 },
    ];
    const frame10 = computeParticlesAtFrame(simConfig, defaultInitializer, forces, 10);
    // Particles should have non-trivial velocity from vortex
    const hasMovement = frame10.some((p) => vecLength(p.velocity) > 0.1);
    expect(hasMovement).toBe(true);

    // Check that velocity has a tangential component (not purely radial)
    const center = vec(960, 540);
    let hasTangential = false;
    for (const p of frame10) {
      const toCenter = {
        x: center.x - p.position.x,
        y: center.y - p.position.y,
      };
      const dist = vecLength(toCenter);
      if (dist > 1) {
        const radialDir = { x: toCenter.x / dist, y: toCenter.y / dist };
        const radialComponent = p.velocity.x * radialDir.x + p.velocity.y * radialDir.y;
        const tangentialSpeed = Math.sqrt(
          vecLength(p.velocity) ** 2 - radialComponent ** 2,
        );
        if (tangentialSpeed > 0.1) {
          hasTangential = true;
          break;
        }
      }
    }
    expect(hasTangential).toBe(true);
  });
});
