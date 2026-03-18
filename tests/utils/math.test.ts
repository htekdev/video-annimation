import { describe, it, expect } from 'vitest';
import {
  vec, vecAdd, vecSub, vecScale, vecLength, vecNormalize,
  vecDistance, vecDot, vecRotate, vecLerp,
  lerp, clamp, inverseLerp, remap,
  createRng, randomRange, randomAngle, randomInCircle, randomOnCircle,
  smoothPulse, TAU, HALF_PI,
} from '../../src/utils/math';

describe('Vector operations', () => {
  it('vec creates a Vector2D', () => {
    const v = vec(3, 4);
    expect(v).toEqual({ x: 3, y: 4 });
  });

  it('vecAdd adds two vectors', () => {
    expect(vecAdd(vec(1, 2), vec(3, 4))).toEqual({ x: 4, y: 6 });
  });

  it('vecSub subtracts two vectors', () => {
    expect(vecSub(vec(5, 7), vec(2, 3))).toEqual({ x: 3, y: 4 });
  });

  it('vecScale scales a vector', () => {
    expect(vecScale(vec(3, 4), 2)).toEqual({ x: 6, y: 8 });
  });

  it('vecScale by zero returns zero vector', () => {
    expect(vecScale(vec(3, 4), 0)).toEqual({ x: 0, y: 0 });
  });

  it('vecLength returns correct magnitude', () => {
    expect(vecLength(vec(3, 4))).toBe(5);
    expect(vecLength(vec(0, 0))).toBe(0);
  });

  it('vecNormalize returns unit vector', () => {
    const n = vecNormalize(vec(3, 4));
    expect(n.x).toBeCloseTo(0.6);
    expect(n.y).toBeCloseTo(0.8);
    expect(vecLength(n)).toBeCloseTo(1);
  });

  it('vecNormalize of zero vector returns zero', () => {
    expect(vecNormalize(vec(0, 0))).toEqual({ x: 0, y: 0 });
  });

  it('vecDistance computes distance between points', () => {
    expect(vecDistance(vec(0, 0), vec(3, 4))).toBe(5);
    expect(vecDistance(vec(1, 1), vec(1, 1))).toBe(0);
  });

  it('vecDot computes dot product', () => {
    expect(vecDot(vec(1, 0), vec(0, 1))).toBe(0);
    expect(vecDot(vec(2, 3), vec(4, 5))).toBe(23);
  });

  it('vecRotate rotates by 90 degrees', () => {
    const rotated = vecRotate(vec(1, 0), Math.PI / 2);
    expect(rotated.x).toBeCloseTo(0);
    expect(rotated.y).toBeCloseTo(1);
  });

  it('vecRotate full circle returns original', () => {
    const original = vec(3, 4);
    const rotated = vecRotate(original, TAU);
    expect(rotated.x).toBeCloseTo(original.x);
    expect(rotated.y).toBeCloseTo(original.y);
  });

  it('vecLerp interpolates between vectors', () => {
    const a = vec(0, 0);
    const b = vec(10, 20);
    expect(vecLerp(a, b, 0)).toEqual({ x: 0, y: 0 });
    expect(vecLerp(a, b, 1)).toEqual({ x: 10, y: 20 });
    expect(vecLerp(a, b, 0.5)).toEqual({ x: 5, y: 10 });
  });
});

describe('Scalar math utilities', () => {
  it('lerp interpolates between values', () => {
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 1)).toBe(10);
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(-10, 10, 0.5)).toBe(0);
  });

  it('clamp constrains value to range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  it('inverseLerp returns normalized position', () => {
    expect(inverseLerp(0, 10, 0)).toBe(0);
    expect(inverseLerp(0, 10, 10)).toBe(1);
    expect(inverseLerp(0, 10, 5)).toBe(0.5);
  });

  it('inverseLerp clamps to [0, 1]', () => {
    expect(inverseLerp(0, 10, -5)).toBe(0);
    expect(inverseLerp(0, 10, 20)).toBe(1);
  });

  it('inverseLerp with equal bounds returns 0', () => {
    expect(inverseLerp(5, 5, 5)).toBe(0);
  });

  it('remap maps from one range to another', () => {
    expect(remap(5, 0, 10, 0, 100)).toBe(50);
    expect(remap(0, 0, 10, 20, 40)).toBe(20);
    expect(remap(10, 0, 10, 20, 40)).toBe(40);
  });

  it('remap clamps input to source range', () => {
    expect(remap(-5, 0, 10, 0, 100)).toBe(0);
    expect(remap(20, 0, 10, 0, 100)).toBe(100);
  });
});

describe('createRng', () => {
  it('same seed produces same sequence', () => {
    const rng1 = createRng(42);
    const rng2 = createRng(42);
    const seq1 = Array.from({ length: 20 }, () => rng1());
    const seq2 = Array.from({ length: 20 }, () => rng2());
    expect(seq1).toEqual(seq2);
  });

  it('different seeds produce different sequences', () => {
    const rng1 = createRng(1);
    const rng2 = createRng(2);
    const seq1 = Array.from({ length: 10 }, () => rng1());
    const seq2 = Array.from({ length: 10 }, () => rng2());
    expect(seq1).not.toEqual(seq2);
  });

  it('values are in [0, 1)', () => {
    const rng = createRng(123);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('Random utilities', () => {
  it('randomRange returns values within range', () => {
    const rng = createRng(99);
    for (let i = 0; i < 100; i++) {
      const v = randomRange(rng, 5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThanOrEqual(10);
    }
  });

  it('randomAngle returns values in [0, 2π]', () => {
    const rng = createRng(77);
    for (let i = 0; i < 100; i++) {
      const angle = randomAngle(rng);
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThanOrEqual(TAU);
    }
  });

  it('randomInCircle returns points within radius', () => {
    const rng = createRng(55);
    const radius = 50;
    for (let i = 0; i < 100; i++) {
      const p = randomInCircle(rng, radius);
      expect(vecLength(p)).toBeLessThanOrEqual(radius + 0.001);
    }
  });

  it('randomOnCircle returns points on the circle edge', () => {
    const rng = createRng(33);
    const radius = 25;
    for (let i = 0; i < 100; i++) {
      const p = randomOnCircle(rng, radius);
      expect(vecLength(p)).toBeCloseTo(radius, 5);
    }
  });
});

describe('smoothPulse', () => {
  it('returns 0 at t=0', () => {
    expect(smoothPulse(0)).toBe(0);
  });

  it('returns 1 in the middle region', () => {
    expect(smoothPulse(0.5)).toBe(1);
    expect(smoothPulse(0.3)).toBe(1);
    expect(smoothPulse(0.7)).toBe(1);
  });

  it('returns 0 at t=1', () => {
    expect(smoothPulse(1)).toBeCloseTo(0);
  });

  it('fades in during initial phase', () => {
    const v = smoothPulse(0.05, 0.1, 0.1);
    expect(v).toBeCloseTo(0.5);
  });

  it('fades out during final phase', () => {
    const v = smoothPulse(0.95, 0.1, 0.1);
    expect(v).toBeCloseTo(0.5);
  });

  it('respects custom fade parameters', () => {
    expect(smoothPulse(0.1, 0.2, 0.2)).toBeCloseTo(0.5);
    expect(smoothPulse(0.5, 0.2, 0.2)).toBe(1);
    expect(smoothPulse(0.9, 0.2, 0.2)).toBeCloseTo(0.5);
  });
});

describe('Constants', () => {
  it('TAU equals 2π', () => {
    expect(TAU).toBeCloseTo(Math.PI * 2);
  });

  it('HALF_PI equals π/2', () => {
    expect(HALF_PI).toBeCloseTo(Math.PI / 2);
  });
});
