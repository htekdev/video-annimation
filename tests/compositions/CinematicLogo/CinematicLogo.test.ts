import { describe, it, expect } from 'vitest';
import {
  createRng,
  easeOutExpo,
  easeInOutCubic,
  easeOutBack,
  generateParticles,
  getParticleState,
  lerpColor,
  rgba,
  VOID_END,
  SWARM_END,
  FORM_END,
  TEXT_PARTICLE_COUNT,
  AMBIENT_PARTICLE_COUNT,
} from '../../../src/compositions/CinematicLogo/CinematicLogo';
import type { Particle, RGB } from '../../../src/compositions/CinematicLogo/CinematicLogo';

// ═══════════════════════════════════════════════════════
//  Seeded RNG
// ═══════════════════════════════════════════════════════

describe('createRng', () => {
  it('produces deterministic sequences', () => {
    const rng1 = createRng(42);
    const rng2 = createRng(42);
    const seq1 = Array.from({ length: 20 }, () => rng1());
    const seq2 = Array.from({ length: 20 }, () => rng2());
    expect(seq1).toEqual(seq2);
  });

  it('produces values in [0, 1)', () => {
    const rng = createRng(12345);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('produces different sequences for different seeds', () => {
    const rng1 = createRng(1);
    const rng2 = createRng(2);
    const seq1 = Array.from({ length: 10 }, () => rng1());
    const seq2 = Array.from({ length: 10 }, () => rng2());
    expect(seq1).not.toEqual(seq2);
  });
});

// ═══════════════════════════════════════════════════════
//  Easing Functions
// ═══════════════════════════════════════════════════════

describe('easing functions', () => {
  describe('easeOutExpo', () => {
    it('starts at 0', () => expect(easeOutExpo(0)).toBeCloseTo(0, 2));
    it('ends at 1', () => expect(easeOutExpo(1)).toBe(1));
    it('returns 1 for values > 1', () => expect(easeOutExpo(1.5)).toBe(1));
    it('is monotonically increasing', () => {
      let prev = 0;
      for (let t = 0; t <= 1; t += 0.05) {
        const v = easeOutExpo(t);
        expect(v).toBeGreaterThanOrEqual(prev - 0.001);
        prev = v;
      }
    });
  });

  describe('easeInOutCubic', () => {
    it('starts at 0', () => expect(easeInOutCubic(0)).toBe(0));
    it('is 0.5 at midpoint', () => expect(easeInOutCubic(0.5)).toBe(0.5));
    it('ends at 1', () => expect(easeInOutCubic(1)).toBe(1));
  });

  describe('easeOutBack', () => {
    it('starts at 0', () => expect(easeOutBack(0)).toBeCloseTo(0, 1));
    it('ends at 1', () => expect(easeOutBack(1)).toBeCloseTo(1, 5));
    it('overshoots past 1 (back effect)', () => {
      const mid = easeOutBack(0.7);
      expect(mid).toBeGreaterThan(1);
    });
  });
});

// ═══════════════════════════════════════════════════════
//  Color Utilities
// ═══════════════════════════════════════════════════════

describe('rgba', () => {
  it('formats RGB with alpha', () => {
    expect(rgba([255, 128, 0], 0.5)).toBe('rgba(255,128,0,0.5)');
  });

  it('clamps alpha to [0, 1]', () => {
    expect(rgba([0, 0, 0], -0.5)).toBe('rgba(0,0,0,0)');
    expect(rgba([0, 0, 0], 1.5)).toBe('rgba(0,0,0,1)');
  });
});

describe('lerpColor', () => {
  it('returns first color at t=0', () => {
    expect(lerpColor([0, 0, 0], [255, 255, 255], 0)).toEqual([0, 0, 0]);
  });

  it('returns second color at t=1', () => {
    expect(lerpColor([0, 0, 0], [255, 255, 255], 1)).toEqual([255, 255, 255]);
  });

  it('interpolates at midpoint', () => {
    const result = lerpColor([0, 0, 0], [200, 100, 50], 0.5);
    expect(result).toEqual([100, 50, 25]);
  });
});

// ═══════════════════════════════════════════════════════
//  Particle Generation
// ═══════════════════════════════════════════════════════

describe('generateParticles', () => {
  const fakePoints = Array.from({ length: 200 }, (_, i) => ({
    x: 400 + (i % 20) * 10,
    y: 480 + Math.floor(i / 20) * 10,
  }));
  const WIDTH = 1920;
  const HEIGHT = 1080;

  it('creates text + ambient particles', () => {
    const particles = generateParticles(fakePoints, WIDTH, HEIGHT);
    const textCount = particles.filter((p) => !p.isAmbient).length;
    const ambientCount = particles.filter((p) => p.isAmbient).length;
    expect(textCount).toBe(Math.min(TEXT_PARTICLE_COUNT, fakePoints.length));
    expect(ambientCount).toBe(AMBIENT_PARTICLE_COUNT);
  });

  it('is deterministic (same output each call)', () => {
    const a = generateParticles(fakePoints, WIDTH, HEIGHT);
    const b = generateParticles(fakePoints, WIDTH, HEIGHT);
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(a[i].startX).toBe(b[i].startX);
      expect(a[i].startY).toBe(b[i].startY);
      expect(a[i].color).toEqual(b[i].color);
    }
  });

  it('text particles have valid delay and duration', () => {
    const particles = generateParticles(fakePoints, WIDTH, HEIGHT);
    for (const p of particles.filter((p) => !p.isAmbient)) {
      expect(p.delay).toBeGreaterThanOrEqual(SWARM_END - 50);
      expect(p.duration).toBeGreaterThanOrEqual(25);
      expect(p.duration).toBeLessThanOrEqual(60);
    }
  });

  it('text particles start far from center', () => {
    const particles = generateParticles(fakePoints, WIDTH, HEIGHT);
    for (const p of particles.filter((p) => !p.isAmbient)) {
      const dist = Math.sqrt(
        (p.startX - WIDTH / 2) ** 2 + (p.startY - HEIGHT / 2) ** 2,
      );
      expect(dist).toBeGreaterThan(WIDTH * 0.5);
    }
  });

  it('assigns colors from palette (valid RGB values)', () => {
    const particles = generateParticles(fakePoints, WIDTH, HEIGHT);
    for (const p of particles) {
      expect(p.color.length).toBe(3);
      for (const c of p.color) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(255);
      }
    }
  });
});

// ═══════════════════════════════════════════════════════
//  Particle State at Key Frames
// ═══════════════════════════════════════════════════════

describe('getParticleState', () => {
  const WIDTH = 1920;
  const HEIGHT = 1080;

  const textParticle: Particle = {
    startX: 2500,
    startY: -300,
    targetX: 960,
    targetY: 475,
    delay: 320,
    duration: 40,
    color: [0, 240, 255],
    size: 2,
    isAmbient: false,
    seed: 42,
  };

  const ambientParticle: Particle = {
    startX: 500,
    startY: 500,
    targetX: 0,
    targetY: 0,
    delay: 0,
    duration: 0,
    color: [0, 240, 255],
    size: 1,
    isAmbient: true,
    seed: 99,
  };

  it('void phase: very low opacity', () => {
    const state = getParticleState(textParticle, 10, WIDTH, HEIGHT);
    expect(state.opacity).toBeLessThan(0.1);
  });

  it('void phase: particle near start position', () => {
    const state = getParticleState(textParticle, 50, WIDTH, HEIGHT);
    expect(state.x).toBeCloseTo(textParticle.startX, 0);
    expect(state.y).toBeCloseTo(textParticle.startY, 0);
  });

  it('swarm phase: particle moves toward center', () => {
    const state = getParticleState(textParticle, 200, WIDTH, HEIGHT);
    const distFromCenter = Math.sqrt(
      (state.x - WIDTH / 2) ** 2 + (state.y - HEIGHT / 2) ** 2,
    );
    const initialDist = Math.sqrt(
      (textParticle.startX - WIDTH / 2) ** 2 +
        (textParticle.startY - HEIGHT / 2) ** 2,
    );
    expect(distFromCenter).toBeLessThan(initialDist);
  });

  it('swarm phase: opacity increases', () => {
    const early = getParticleState(textParticle, 100, WIDTH, HEIGHT);
    const late = getParticleState(textParticle, 250, WIDTH, HEIGHT);
    expect(late.opacity).toBeGreaterThan(early.opacity);
  });

  it('settled phase: at target position', () => {
    const settledFrame = textParticle.delay + textParticle.duration + 10;
    const state = getParticleState(textParticle, settledFrame, WIDTH, HEIGHT);
    expect(state.x).toBeCloseTo(textParticle.targetX, 0);
    expect(state.y).toBeCloseTo(textParticle.targetY, 0);
    expect(state.settled).toBe(true);
  });

  it('settled phase: high opacity', () => {
    const settledFrame = textParticle.delay + textParticle.duration + 50;
    const state = getParticleState(textParticle, settledFrame, WIDTH, HEIGHT);
    expect(state.opacity).toBeGreaterThan(0.7);
  });

  it('settled phase: pulses (opacity varies over time)', () => {
    const s1 = getParticleState(textParticle, 500, WIDTH, HEIGHT);
    const s2 = getParticleState(textParticle, 530, WIDTH, HEIGHT);
    expect(s1.opacity).not.toBeCloseTo(s2.opacity, 5);
  });

  it('ambient particles float with gentle motion', () => {
    const s1 = getParticleState(ambientParticle, 0, WIDTH, HEIGHT);
    const s2 = getParticleState(ambientParticle, 100, WIDTH, HEIGHT);
    // Should move but stay in general area
    const dist = Math.sqrt((s1.x - s2.x) ** 2 + (s1.y - s2.y) ** 2);
    expect(dist).toBeGreaterThan(0);
    expect(dist).toBeLessThan(300);
  });

  it('ambient particles never settle', () => {
    const state = getParticleState(ambientParticle, 600, WIDTH, HEIGHT);
    expect(state.settled).toBe(false);
  });

  it('is deterministic (same frame → same state)', () => {
    const a = getParticleState(textParticle, 200, WIDTH, HEIGHT);
    const b = getParticleState(textParticle, 200, WIDTH, HEIGHT);
    expect(a).toEqual(b);
  });

  it('formation uses easeOutBack (overshoots target)', () => {
    // Mid-formation: particle may overshoot target slightly
    const midForm = textParticle.delay + Math.floor(textParticle.duration * 0.7);
    const state = getParticleState(textParticle, midForm, WIDTH, HEIGHT);
    // easeOutBack at 0.7 → > 1.0, so position may go past target
    // We just verify it's moving toward target, not stuck at start
    const distToTarget = Math.sqrt(
      (state.x - textParticle.targetX) ** 2 +
        (state.y - textParticle.targetY) ** 2,
    );
    const distStartToTarget = Math.sqrt(
      (textParticle.startX - textParticle.targetX) ** 2 +
        (textParticle.startY - textParticle.targetY) ** 2,
    );
    expect(distToTarget).toBeLessThan(distStartToTarget * 0.5);
  });
});
