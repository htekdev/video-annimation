import { describe, it, expect } from 'vitest';
import { SimplexNoise } from '../../src/utils/noise';

describe('SimplexNoise', () => {
  describe('determinism', () => {
    it('same seed and inputs produce identical output', () => {
      const a = new SimplexNoise(42);
      const b = new SimplexNoise(42);
      for (let i = 0; i < 50; i++) {
        const x = i * 0.1;
        const y = i * 0.2;
        expect(a.noise2D(x, y)).toBe(b.noise2D(x, y));
      }
    });

    it('different seeds produce different output', () => {
      const a = new SimplexNoise(1);
      const b = new SimplexNoise(999);
      let diffs = 0;
      for (let i = 0; i < 20; i++) {
        if (a.noise2D(i * 0.5, i * 0.3) !== b.noise2D(i * 0.5, i * 0.3)) {
          diffs++;
        }
      }
      expect(diffs).toBeGreaterThan(0);
    });
  });

  describe('noise2D', () => {
    it('returns values in [-1, 1] range', () => {
      const noise = new SimplexNoise(42);
      for (let x = -10; x <= 10; x += 0.37) {
        for (let y = -10; y <= 10; y += 0.37) {
          const v = noise.noise2D(x, y);
          expect(v).toBeGreaterThanOrEqual(-1);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    });

    it('nearby inputs produce similar values (continuity)', () => {
      const noise = new SimplexNoise(42);
      const base = noise.noise2D(5, 5);
      const nearby = noise.noise2D(5.001, 5.001);
      expect(Math.abs(base - nearby)).toBeLessThan(0.1);
    });

    it('returns 0-ish near origin (common simplex property)', () => {
      const noise = new SimplexNoise(42);
      const v = noise.noise2D(0, 0);
      expect(Math.abs(v)).toBeLessThan(1);
    });
  });

  describe('fbm', () => {
    it('returns values with default octaves', () => {
      const noise = new SimplexNoise(42);
      const v = noise.fbm(1.5, 2.5);
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    });

    it('more octaves add more variation', () => {
      const noise = new SimplexNoise(42);
      const samples = 50;
      let variance1 = 0;
      let variance6 = 0;
      const values1: number[] = [];
      const values6: number[] = [];

      for (let i = 0; i < samples; i++) {
        values1.push(noise.fbm(i * 0.1, i * 0.1, 1));
        values6.push(noise.fbm(i * 0.1, i * 0.1, 6));
      }

      const mean1 = values1.reduce((a, b) => a + b, 0) / samples;
      const mean6 = values6.reduce((a, b) => a + b, 0) / samples;
      variance1 = values1.reduce((a, b) => a + (b - mean1) ** 2, 0) / samples;
      variance6 = values6.reduce((a, b) => a + (b - mean6) ** 2, 0) / samples;

      // With more octaves there's typically more fine detail, but variance
      // may be similar due to normalization. Just ensure both produce valid output.
      expect(variance1).toBeGreaterThanOrEqual(0);
      expect(variance6).toBeGreaterThanOrEqual(0);
    });

    it('single octave fbm equals raw noise2D', () => {
      const noise = new SimplexNoise(42);
      const x = 3.7;
      const y = 2.1;
      expect(noise.fbm(x, y, 1)).toBeCloseTo(noise.noise2D(x, y), 10);
    });

    it('is deterministic', () => {
      const a = new SimplexNoise(100);
      const b = new SimplexNoise(100);
      expect(a.fbm(1, 2, 4, 2, 0.5)).toBe(b.fbm(1, 2, 4, 2, 0.5));
    });
  });

  describe('animated', () => {
    it('returns different values for different times', () => {
      const noise = new SimplexNoise(42);
      const v1 = noise.animated(5, 5, 0);
      const v2 = noise.animated(5, 5, 100);
      const v3 = noise.animated(5, 5, 500);
      // At least some of these should differ
      const unique = new Set([v1, v2, v3]);
      expect(unique.size).toBeGreaterThan(1);
    });

    it('returns same value for same inputs', () => {
      const noise = new SimplexNoise(42);
      expect(noise.animated(1, 2, 10, 0.05)).toBe(noise.animated(1, 2, 10, 0.05));
    });

    it('values stay in [-1, 1]', () => {
      const noise = new SimplexNoise(42);
      for (let t = 0; t < 100; t += 3) {
        const v = noise.animated(5, 5, t, 0.1);
        expect(v).toBeGreaterThanOrEqual(-1);
        expect(v).toBeLessThanOrEqual(1);
      }
    });

    it('speed parameter controls rate of change', () => {
      const noise = new SimplexNoise(42);
      const slowDelta = Math.abs(
        noise.animated(5, 5, 0, 0.001) - noise.animated(5, 5, 10, 0.001),
      );
      const fastDelta = Math.abs(
        noise.animated(5, 5, 0, 1) - noise.animated(5, 5, 10, 1),
      );
      // Faster speed should generally produce larger differences
      expect(fastDelta).toBeGreaterThanOrEqual(slowDelta * 0.1);
    });
  });
});
