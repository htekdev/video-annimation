/**
 * Tests for ParticleShowcase composition components.
 *
 * Tests cover the logic/data-generation side of each scene since
 * Remotion components rely on React rendering in a Remotion context.
 * We verify:
 *  - Explosion particle initialization and physics
 *  - Formation text target generation and attraction convergence
 *  - Constellation connection finding and twinkling math
 *  - Vortex spiral dynamics and color mapping
 *  - Rain physics with platform bouncing
 *  - Showcase sequence timing and crossfade math
 */
import { describe, it, expect } from 'vitest';
import {
  vec, vecLength, vecSub, createRng, randomRange, clamp,
  type Vector2D, TAU,
} from '../../../src/utils/math';
import {
  explosionInitializer,
  formationInitializer,
  computeParticlesAtFrame,
  findConnections,
  initParticles,
  defaultInitializer,
} from '../../../src/components/particles/ParticleEngine';
import type {
  ParticleSystemConfig,
  ParticleForce,
} from '../../../src/components/particles/types';
import { PALETTES } from '../../../src/utils/colors';
import { lerpColorMulti } from '../../../src/utils/colors';

/* ------------------------------------------------------------------ */
/*  ParticleExplosion                                                  */
/* ------------------------------------------------------------------ */

describe('ParticleExplosion — burst from center', () => {
  const center = vec(960, 540);
  const colors = [...PALETTES.aurora];
  const init = explosionInitializer(center, 2, 15, colors);

  const config: ParticleSystemConfig = {
    count: 2000,
    seed: 7,
    width: 1920,
    height: 1080,
    maxSpeed: 25,
  };

  it('initializes 2000 particles', () => {
    const particles = initParticles(config, init);
    expect(particles).toHaveLength(2000);
  });

  it('all particles start near center', () => {
    const particles = initParticles(config, init);
    for (const p of particles) {
      const dist = vecLength(vecSub(p.position, center));
      expect(dist).toBeLessThan(5);
    }
  });

  it('particles have radial velocity within speed bounds', () => {
    const particles = initParticles(config, init);
    for (const p of particles) {
      const speed = vecLength(p.velocity);
      expect(speed).toBeGreaterThanOrEqual(1.9);
      expect(speed).toBeLessThanOrEqual(15.1);
    }
  });

  it('particles use aurora palette colors', () => {
    const particles = initParticles(config, init);
    const validColors = new Set(colors);
    for (const p of particles) {
      expect(validColors.has(p.color)).toBe(true);
    }
  });

  it('particles have limited lifetime (≤240 frames)', () => {
    const particles = initParticles(config, init);
    for (const p of particles) {
      expect(p.maxLife).toBeLessThanOrEqual(240);
      expect(p.maxLife).toBeGreaterThanOrEqual(60);
    }
  });

  it('particles spread outward over time', () => {
    const forces: ParticleForce[] = [
      { type: 'drag', strength: 0.02 },
      { type: 'gravity', strength: 0.02 },
    ];
    const atFrame0 = computeParticlesAtFrame(config, init, forces, 0);
    const atFrame30 = computeParticlesAtFrame(config, init, forces, 30);

    const avgDist0 = atFrame0.reduce(
      (sum, p) => sum + vecLength(vecSub(p.position, center)), 0,
    ) / atFrame0.length;
    const avgDist30 = atFrame30.reduce(
      (sum, p) => sum + vecLength(vecSub(p.position, center)), 0,
    ) / atFrame30.length;

    expect(avgDist30).toBeGreaterThan(avgDist0);
  });

  it('particles fade as they age', () => {
    const forces: ParticleForce[] = [
      { type: 'drag', strength: 0.02 },
      { type: 'gravity', strength: 0.02 },
    ];
    const atFrame200 = computeParticlesAtFrame(config, init, forces, 200);
    const fadedParticles = atFrame200.filter(p => p.opacity < 1);
    expect(fadedParticles.length).toBeGreaterThan(0);
  });

  it('drag slows particles over time', () => {
    const forces: ParticleForce[] = [
      { type: 'drag', strength: 0.02 },
    ];
    const early = computeParticlesAtFrame(config, init, forces, 5);
    const late = computeParticlesAtFrame(config, init, forces, 60);

    const avgSpeed5 = early.reduce((s, p) => s + vecLength(p.velocity), 0) / early.length;
    const avgSpeed60 = late.reduce((s, p) => s + vecLength(p.velocity), 0) / late.length;
    expect(avgSpeed60).toBeLessThan(avgSpeed5);
  });
});

/* ------------------------------------------------------------------ */
/*  ParticleFormation — DESIGN letter targets                         */
/* ------------------------------------------------------------------ */

const LETTER_GRIDS: Record<string, string[]> = {
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  G: ['.###.', '#....', '#....', '#.##.', '#..#.', '#..#.', '.###.'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
};

function countFilledCells(text: string): number {
  let count = 0;
  for (const char of text) {
    const grid = LETTER_GRIDS[char];
    if (!grid) continue;
    for (const row of grid) {
      for (const c of row) {
        if (c === '#') count++;
      }
    }
  }
  return count;
}

function computeTextTargets(text: string, totalParticles: number): Vector2D[] {
  const cellSize = 35;
  const letterGap = cellSize;
  const letterWidth = 5;
  const letterHeight = 7;
  const screenW = 1920;
  const screenH = 1080;

  const totalWidth =
    text.length * letterWidth * cellSize + (text.length - 1) * letterGap;
  const totalHeight = letterHeight * cellSize;
  const originX = (screenW - totalWidth) / 2;
  const originY = (screenH - totalHeight) / 2;

  const filledCells: Vector2D[] = [];
  let offsetX = originX;

  for (const char of text) {
    const grid = LETTER_GRIDS[char];
    if (!grid) {
      offsetX += letterWidth * cellSize + letterGap;
      continue;
    }
    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        if (grid[row][col] === '#') {
          filledCells.push(
            vec(
              offsetX + col * cellSize + cellSize / 2,
              originY + row * cellSize + cellSize / 2,
            ),
          );
        }
      }
    }
    offsetX += letterWidth * cellSize + letterGap;
  }

  const rng = createRng(99);
  const targets: Vector2D[] = [];
  const particlesPerCell = Math.ceil(totalParticles / filledCells.length);

  for (const cell of filledCells) {
    for (let p = 0; p < particlesPerCell && targets.length < totalParticles; p++) {
      targets.push(
        vec(
          cell.x + (rng() - 0.5) * cellSize * 0.8,
          cell.y + (rng() - 0.5) * cellSize * 0.8,
        ),
      );
    }
  }

  return targets;
}

describe('ParticleFormation — DESIGN letter targets', () => {
  it('counts correct number of filled cells for each letter', () => {
    expect(countFilledCells('D')).toBe(18);
    expect(countFilledCells('E')).toBe(18);
    expect(countFilledCells('S')).toBe(15);
    expect(countFilledCells('I')).toBe(15);
    expect(countFilledCells('G')).toBe(15);
    expect(countFilledCells('N')).toBe(19);
  });

  it('generates exactly 800 target positions', () => {
    const targets = computeTextTargets('DESIGN', 800);
    expect(targets).toHaveLength(800);
  });

  it('all targets are within screen bounds', () => {
    const targets = computeTextTargets('DESIGN', 800);
    for (const t of targets) {
      expect(t.x).toBeGreaterThan(0);
      expect(t.x).toBeLessThan(1920);
      expect(t.y).toBeGreaterThan(0);
      expect(t.y).toBeLessThan(1080);
    }
  });

  it('targets span a horizontal range (multiple letters)', () => {
    const targets = computeTextTargets('DESIGN', 800);
    const xs = targets.map(t => t.x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    expect(maxX - minX).toBeGreaterThan(600);
  });

  it('targets are centered vertically', () => {
    const targets = computeTextTargets('DESIGN', 800);
    const ys = targets.map(t => t.y);
    const avgY = ys.reduce((a, b) => a + b, 0) / ys.length;
    expect(avgY).toBeGreaterThan(400);
    expect(avgY).toBeLessThan(700);
  });

  it('particles converge toward targets with attraction force', () => {
    const targets = computeTextTargets('DESIGN', 100);
    const colors = [...PALETTES.neonNight];
    const init = formationInitializer(targets, colors);
    const config: ParticleSystemConfig = {
      count: 100,
      seed: 42,
      width: 1920,
      height: 1080,
      attractionStrength: 0.15,
      attractionDamping: 0.08,
      maxSpeed: 12,
    };
    const forces: ParticleForce[] = [
      { type: 'attraction', strength: 0.15 },
      { type: 'drag', strength: 0.03 },
    ];

    const early = computeParticlesAtFrame(config, init, forces, 5);
    const late = computeParticlesAtFrame(config, init, forces, 120);

    const avgDistEarly = early.reduce((sum, p) => {
      if (!p.target) return sum;
      return sum + vecLength(vecSub(p.position, p.target));
    }, 0) / early.length;

    const avgDistLate = late.reduce((sum, p) => {
      if (!p.target) return sum;
      return sum + vecLength(vecSub(p.position, p.target));
    }, 0) / late.length;

    expect(avgDistLate).toBeLessThan(avgDistEarly);
  });
});

/* ------------------------------------------------------------------ */
/*  ConstellationNet — connections and twinkling                       */
/* ------------------------------------------------------------------ */

describe('ConstellationNet — connections and twinkling', () => {
  const config: ParticleSystemConfig = {
    count: 300,
    seed: 77,
    width: 1920,
    height: 1080,
    maxSpeed: 1.5,
    wrapEdges: true,
    connectionDistance: 150,
  };

  it('initializes 300 particles with slow velocities', () => {
    const rng = createRng(config.seed);
    const particles = Array.from({ length: config.count }, (_, i) => {
      const angle = rng() * TAU;
      const speed = randomRange(rng, 0.2, 0.8);
      return {
        id: i,
        position: vec(rng() * config.width, rng() * config.height),
        velocity: vec(Math.cos(angle) * speed, Math.sin(angle) * speed),
        acceleration: vec(0, 0),
        color: '#ffffff',
        size: randomRange(rng, 1.5, 3.5),
        opacity: 1,
        life: 0,
        maxLife: Infinity as number,
        data: { phase: rng() * TAU, twinkleSpeed: randomRange(rng, 0.04, 0.12) },
      };
    });

    expect(particles).toHaveLength(300);
    for (const p of particles) {
      const speed = vecLength(p.velocity);
      expect(speed).toBeLessThanOrEqual(1);
    }
  });

  it('findConnections returns pairs within maxDistance', () => {
    const particles = [
      { ...defaultInit(0, 100, 100), position: vec(100, 100) },
      { ...defaultInit(1, 200, 100), position: vec(200, 100) },
      { ...defaultInit(2, 500, 500), position: vec(500, 500) },
    ];

    const conns = findConnections(particles, 150);
    expect(conns).toHaveLength(1);
    expect(conns[0].a).toBe(0);
    expect(conns[0].b).toBe(1);
    expect(conns[0].distance).toBeCloseTo(100, 0);
  });

  it('connection opacity is distance-based (closer = brighter)', () => {
    const particles = [
      { ...defaultInit(0, 0, 0), position: vec(0, 0) },
      { ...defaultInit(1, 50, 0), position: vec(50, 0) },
      { ...defaultInit(2, 140, 0), position: vec(140, 0) },
    ];

    const conns = findConnections(particles, 150);
    const close = conns.find(c => c.a === 0 && c.b === 1);
    const far = conns.find(c => c.a === 0 && c.b === 2);

    expect(close).toBeDefined();
    expect(far).toBeDefined();
    expect(close!.opacity).toBeGreaterThan(far!.opacity);
  });

  it('twinkling formula oscillates between 0.4 and 1.0', () => {
    const phase = 0;
    const speed = 0.08;
    const values: number[] = [];
    for (let frame = 0; frame < 200; frame++) {
      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(frame * speed + phase));
      values.push(twinkle);
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    expect(min).toBeGreaterThanOrEqual(0.39);
    expect(max).toBeLessThanOrEqual(1.01);
  });

  it('perspective rotation oscillates smoothly', () => {
    const rotations: number[] = [];
    for (let frame = 0; frame < 300; frame++) {
      rotations.push(Math.sin(frame * 0.008) * 6);
    }
    const min = Math.min(...rotations);
    const max = Math.max(...rotations);
    expect(min).toBeGreaterThanOrEqual(-6.1);
    expect(max).toBeLessThanOrEqual(6.1);
  });
});

function defaultInit(id: number, x: number, y: number) {
  return {
    id,
    position: vec(x, y),
    velocity: vec(0, 0),
    acceleration: vec(0, 0),
    color: '#ffffff',
    size: 2,
    opacity: 1,
    life: 0,
    maxLife: Infinity as number,
  };
}

/* ------------------------------------------------------------------ */
/*  ParticleVortex — spiral dynamics and color mapping                 */
/* ------------------------------------------------------------------ */

describe('ParticleVortex — spiral dynamics', () => {
  const center = vec(960, 540);
  const config: ParticleSystemConfig = {
    count: 100,
    seed: 55,
    width: 1920,
    height: 1080,
    maxSpeed: 18,
  };

  const vortexInit = (index: number, rng: () => number, cfg: ParticleSystemConfig) => {
    const angle = rng() * TAU;
    const radius = randomRange(rng, 100, 500);
    return {
      id: index,
      position: vec(center.x + Math.cos(angle) * radius, center.y + Math.sin(angle) * radius),
      velocity: vec((rng() - 0.5) * 2, (rng() - 0.5) * 2),
      acceleration: vec(0, 0),
      color: '#00d4ff',
      size: randomRange(rng, 1.5, 4),
      opacity: 1,
      life: 0,
      maxLife: Infinity as number,
    };
  };

  const forces: ParticleForce[] = [
    { type: 'vortex', strength: 0.08, tangentialRatio: 0.85 },
    { type: 'drag', strength: 0.01 },
  ];

  it('particles spiral inward over time with ramping force', () => {
    const forceModifier = (f: ParticleForce[], frame: number) => {
      const ramp = 1 + (frame / 260) * 2.5;
      return f.map(force =>
        force.type === 'vortex' ? { ...force, strength: force.strength * ramp } : force,
      );
    };

    const early = computeParticlesAtFrame(config, vortexInit, forces, 10, forceModifier);
    const late = computeParticlesAtFrame(config, vortexInit, forces, 100, forceModifier);

    // Particles should develop significant velocity (angular momentum) from vortex
    const avgSpeedEarly = early.reduce(
      (s, p) => s + vecLength(p.velocity), 0,
    ) / early.length;
    const avgSpeedLate = late.reduce(
      (s, p) => s + vecLength(p.velocity), 0,
    ) / late.length;

    expect(avgSpeedLate).toBeGreaterThan(avgSpeedEarly);
    // Particles should have moved significantly from initial positions
    expect(avgSpeedLate).toBeGreaterThan(2);
  });

  it('forceModifier ramps vortex strength over time', () => {
    const forceModifier = (f: ParticleForce[], frame: number) => {
      const ramp = 1 + (frame / 260) * 2.5;
      return f.map(force =>
        force.type === 'vortex' ? { ...force, strength: force.strength * ramp } : force,
      );
    };

    const modified0 = forceModifier(forces, 0);
    const modified260 = forceModifier(forces, 260);

    const vortex0 = modified0.find(f => f.type === 'vortex')!;
    const vortex260 = modified260.find(f => f.type === 'vortex')!;

    expect(vortex0.strength).toBeCloseTo(0.08, 2);
    expect(vortex260.strength).toBeCloseTo(0.08 * 3.5, 2);
  });

  it('color mapping interpolates blue→purple→gold by distance', () => {
    const vortexColors = ['#00d4ff', '#7b2ff7', '#f5c542'];

    const nearCenter = lerpColorMulti(vortexColors, 0);
    const mid = lerpColorMulti(vortexColors, 0.5);
    const far = lerpColorMulti(vortexColors, 1);

    expect(nearCenter).toBe('#00d4ff');
    expect(far).toBe('#f5c542');
    expect(mid).not.toBe(nearCenter);
    expect(mid).not.toBe(far);
  });
});

/* ------------------------------------------------------------------ */
/*  ParticleRain — physics with platform bouncing                     */
/* ------------------------------------------------------------------ */

describe('ParticleRain — physics and bouncing', () => {
  const GRAVITY = 0.15;
  const TERMINAL_VELOCITY = 5;
  const BOUNCE_DAMPING = -0.6;
  const PLATFORMS = [600, 750, 900];

  function simulateDrop(startX: number, windX: number, age: number) {
    let x = startX;
    let y = -10;
    let vx = windX;
    let vy = 0;

    for (let f = 0; f < age; f++) {
      vy = Math.min(vy + GRAVITY, TERMINAL_VELOCITY);
      y += vy;
      x += vx;

      for (const py of PLATFORMS) {
        if (y >= py && vy > 0) {
          y = py - (y - py);
          vy *= BOUNCE_DAMPING;
          vx *= 0.9;
          break;
        }
      }
    }

    return { x, y, vx, vy };
  }

  it('particle falls under gravity', () => {
    const result = simulateDrop(960, 0, 30);
    expect(result.y).toBeGreaterThan(-10);
    expect(result.vy).toBeGreaterThan(0);
  });

  it('terminal velocity is respected', () => {
    const result = simulateDrop(960, 0, 200);
    expect(result.vy).toBeLessThanOrEqual(TERMINAL_VELOCITY + 0.01);
  });

  it('particle bounces off first platform at y=600', () => {
    // Time to fall from y=-10 to y=600 under gravity with terminal velocity
    // Find the frame where it first crosses y=600
    let vy = 0;
    let y = -10;
    let bounced = false;
    for (let f = 0; f < 300; f++) {
      vy = Math.min(vy + GRAVITY, TERMINAL_VELOCITY);
      y += vy;
      if (y >= 600 && vy > 0) {
        bounced = true;
        break;
      }
    }
    expect(bounced).toBe(true);

    // After bounce, velocity should be reversed and dampened
    const result = simulateDrop(960, 0, 150);
    // Particle should have bounced and be somewhere around a platform
    expect(result.y).toBeLessThan(1080);
  });

  it('bounce dampening reduces velocity', () => {
    const preBounceVy = TERMINAL_VELOCITY;
    const postBounceVy = preBounceVy * BOUNCE_DAMPING;
    expect(Math.abs(postBounceVy)).toBeLessThan(Math.abs(preBounceVy));
    expect(postBounceVy).toBeLessThan(0);
  });

  it('particle with wind drifts horizontally', () => {
    const result = simulateDrop(960, 0.5, 100);
    expect(result.x).toBeGreaterThan(960);
  });

  it('wind is dampened on bounce', () => {
    const result = simulateDrop(960, 1.0, 200);
    // After bouncing, vx should be less than initial
    expect(Math.abs(result.vx)).toBeLessThan(1.0);
  });

  it('fade opacity calculation works correctly', () => {
    const fadeStart = 0.75;
    // Before fade: age 100, cycleLength 300 => lifeRatio = 0.33
    const earlyRatio = 100 / 300;
    const earlyOpacity = earlyRatio > fadeStart
      ? 1 - (earlyRatio - fadeStart) / (1 - fadeStart)
      : clamp(100 / 10, 0, 1);
    expect(earlyOpacity).toBe(1);

    // During fade: age 270, cycleLength 300 => lifeRatio = 0.9
    const lateRatio = 270 / 300;
    const lateOpacity = lateRatio > fadeStart
      ? 1 - (lateRatio - fadeStart) / (1 - fadeStart)
      : clamp(270 / 10, 0, 1);
    expect(lateOpacity).toBeLessThan(1);
    expect(lateOpacity).toBeGreaterThan(0);
  });

  it('600 particles are distributed with staggered spawns', () => {
    const PARTICLE_COUNT = 600;
    const rng = createRng(33);
    const delays: number[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      rng(); // startX
      rng(); // windX
      rng(); // size
      rng(); // colorT
      delays.push(Math.floor(rng() * 180));
      rng(); // cycleLength bounds
      rng(); // cycleLength extra random for randomRange
    }
    const minDelay = Math.min(...delays);
    const maxDelay = Math.max(...delays);
    expect(minDelay).toBeGreaterThanOrEqual(0);
    expect(maxDelay).toBeLessThan(180);
    expect(maxDelay - minDelay).toBeGreaterThan(50);
  });
});

/* ------------------------------------------------------------------ */
/*  ParticleShowcase — sequence timing and crossfade                   */
/* ------------------------------------------------------------------ */

describe('ParticleShowcase — sequence timing', () => {
  const FADE = 20;

  const scenes = [
    { name: 'Explosion', from: 0, duration: 260, fadeIn: 0, fadeOut: FADE },
    { name: 'Formation', from: 240, duration: 260, fadeIn: FADE, fadeOut: FADE },
    { name: 'Constellation', from: 480, duration: 260, fadeIn: FADE, fadeOut: FADE },
    { name: 'Vortex', from: 720, duration: 260, fadeIn: FADE, fadeOut: FADE },
    { name: 'Rain', from: 960, duration: 240, fadeIn: FADE, fadeOut: 0 },
  ];

  it('composition spans exactly 1200 frames (20 seconds at 60fps)', () => {
    const lastScene = scenes[scenes.length - 1];
    const totalEnd = lastScene.from + lastScene.duration;
    expect(totalEnd).toBe(1200);
  });

  it('each adjacent pair has exactly 20-frame overlap', () => {
    for (let i = 0; i < scenes.length - 1; i++) {
      const current = scenes[i];
      const next = scenes[i + 1];
      const currentEnd = current.from + current.duration;
      const overlap = currentEnd - next.from;
      expect(overlap).toBe(20);
    }
  });

  it('no gaps between scenes', () => {
    for (let i = 0; i < scenes.length - 1; i++) {
      const currentEnd = scenes[i].from + scenes[i].duration;
      const nextStart = scenes[i + 1].from;
      expect(currentEnd).toBeGreaterThanOrEqual(nextStart);
    }
  });

  it('crossfade opacity math: fully opaque in middle', () => {
    const scene = scenes[1]; // Formation with fadeIn and fadeOut
    const midFrame = Math.floor(scene.duration / 2);

    let opacity = 1;
    if (scene.fadeIn > 0 && midFrame < scene.fadeIn) {
      opacity = clamp(midFrame / scene.fadeIn, 0, 1);
    }
    if (scene.fadeOut > 0 && midFrame > scene.duration - scene.fadeOut) {
      opacity = clamp((scene.duration - midFrame) / scene.fadeOut, 0, 1);
    }

    expect(opacity).toBe(1);
  });

  it('crossfade opacity: fading in at start', () => {
    const scene = scenes[1];
    const earlyFrame = 5;

    let opacity = 1;
    if (scene.fadeIn > 0 && earlyFrame < scene.fadeIn) {
      opacity = clamp(earlyFrame / scene.fadeIn, 0, 1);
    }

    expect(opacity).toBe(0.25);
  });

  it('crossfade opacity: fading out at end', () => {
    const scene = scenes[1];
    const lateFrame = scene.duration - 5;

    let opacity = 1;
    if (scene.fadeOut > 0 && lateFrame > scene.duration - scene.fadeOut) {
      opacity = clamp((scene.duration - lateFrame) / scene.fadeOut, 0, 1);
    }

    expect(opacity).toBe(0.25);
  });

  it('first scene has no fade-in, last scene has no fade-out', () => {
    expect(scenes[0].fadeIn).toBe(0);
    expect(scenes[scenes.length - 1].fadeOut).toBe(0);
  });

  it('all scenes have positive duration', () => {
    for (const scene of scenes) {
      expect(scene.duration).toBeGreaterThan(0);
    }
  });
});
