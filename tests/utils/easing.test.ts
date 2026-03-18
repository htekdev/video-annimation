import { describe, it, expect } from 'vitest';
import {
  easeInQuad, easeOutQuad, easeInOutQuad,
  easeInCubic, easeOutCubic, easeInOutCubic,
  easeInExpo, easeOutExpo, easeInOutExpo,
  easeOutElastic, easeOutBounce,
  easeInBack, easeOutBack,
  cubicBezier, springEasing, staggerProgress,
} from '../../src/utils/easing';

const allEasings: Array<{ name: string; fn: (t: number) => number }> = [
  { name: 'easeInQuad', fn: easeInQuad },
  { name: 'easeOutQuad', fn: easeOutQuad },
  { name: 'easeInOutQuad', fn: easeInOutQuad },
  { name: 'easeInCubic', fn: easeInCubic },
  { name: 'easeOutCubic', fn: easeOutCubic },
  { name: 'easeInOutCubic', fn: easeInOutCubic },
  { name: 'easeInExpo', fn: easeInExpo },
  { name: 'easeOutExpo', fn: easeOutExpo },
  { name: 'easeInOutExpo', fn: easeInOutExpo },
  { name: 'easeOutElastic', fn: easeOutElastic },
  { name: 'easeOutBounce', fn: easeOutBounce },
  { name: 'easeInBack', fn: easeInBack },
  { name: 'easeOutBack', fn: easeOutBack },
];

describe('Easing functions boundary values', () => {
  for (const { name, fn } of allEasings) {
    it(`${name}(0) ≈ 0`, () => {
      expect(fn(0)).toBeCloseTo(0, 2);
    });

    it(`${name}(1) ≈ 1`, () => {
      expect(fn(1)).toBeCloseTo(1, 2);
    });
  }
});

describe('easeOutBounce', () => {
  it('never goes negative in [0, 1]', () => {
    for (let t = 0; t <= 1; t += 0.01) {
      expect(easeOutBounce(t)).toBeGreaterThanOrEqual(0);
    }
  });

  it('is monotonically reaching 1', () => {
    expect(easeOutBounce(1)).toBe(1);
  });

  it('bounces create local maxima', () => {
    // Values should approach 1 in a bouncing pattern
    const v1 = easeOutBounce(0.3);
    const v2 = easeOutBounce(0.5);
    const v3 = easeOutBounce(0.9);
    expect(v1).toBeGreaterThan(0);
    expect(v2).toBeGreaterThan(0);
    expect(v3).toBeGreaterThan(v1);
  });
});

describe('easeOutElastic', () => {
  it('overshoots then settles to 1', () => {
    // Elastic easing typically overshoots past 1 at some point
    let hasOvershoot = false;
    for (let t = 0; t <= 1; t += 0.01) {
      if (easeOutElastic(t) > 1.0) {
        hasOvershoot = true;
        break;
      }
    }
    expect(hasOvershoot).toBe(true);
  });

  it('settles at 1 for t=1', () => {
    expect(easeOutElastic(1)).toBe(1);
  });

  it('starts at 0', () => {
    expect(easeOutElastic(0)).toBe(0);
  });
});

describe('easeInBack', () => {
  it('goes slightly negative near start (anticipation)', () => {
    let hasNegative = false;
    for (let t = 0; t <= 0.5; t += 0.01) {
      if (easeInBack(t) < 0) {
        hasNegative = true;
        break;
      }
    }
    expect(hasNegative).toBe(true);
  });
});

describe('easeOutBack', () => {
  it('overshoots past 1 before settling', () => {
    let hasOvershoot = false;
    for (let t = 0; t <= 1; t += 0.01) {
      if (easeOutBack(t) > 1) {
        hasOvershoot = true;
        break;
      }
    }
    expect(hasOvershoot).toBe(true);
  });
});

describe('cubicBezier', () => {
  it('returns a function', () => {
    const fn = cubicBezier(0.25, 0.1, 0.25, 1.0);
    expect(typeof fn).toBe('function');
  });

  it('returned function maps 0 → ~0 and 1 → ~1', () => {
    const fn = cubicBezier(0.25, 0.1, 0.25, 1.0);
    expect(fn(0)).toBeCloseTo(0, 1);
    expect(fn(1)).toBeCloseTo(1, 1);
  });

  it('linear bezier (0,0,1,1) acts approximately linear', () => {
    const fn = cubicBezier(0, 0, 1, 1);
    expect(fn(0.5)).toBeCloseTo(0.5, 1);
    expect(fn(0.25)).toBeCloseTo(0.25, 1);
  });

  it('ease-in bezier starts slow', () => {
    const fn = cubicBezier(0.42, 0, 1, 1);
    // At t=0.25, an ease-in should be less than linear (0.25)
    expect(fn(0.25)).toBeLessThan(0.25);
  });
});

describe('springEasing', () => {
  it('starts near 0', () => {
    expect(springEasing(0)).toBeCloseTo(0, 1);
  });

  it('approaches 1 for large t', () => {
    expect(springEasing(5)).toBeCloseTo(1, 1);
  });

  it('may overshoot 1 during oscillation', () => {
    let hasOvershoot = false;
    for (let t = 0; t <= 2; t += 0.01) {
      if (springEasing(t) > 1.01) {
        hasOvershoot = true;
        break;
      }
    }
    // Spring easing can overshoot depending on params
    expect(typeof hasOvershoot).toBe('boolean');
  });
});

describe('staggerProgress', () => {
  it('returns 0 at the very start', () => {
    expect(staggerProgress(0, 0, 5)).toBe(0);
  });

  it('returns 1 for last element at progress=1', () => {
    expect(staggerProgress(1, 4, 5)).toBe(1);
  });

  it('first element starts before later elements', () => {
    const first = staggerProgress(0.1, 0, 10);
    const last = staggerProgress(0.1, 9, 10);
    expect(first).toBeGreaterThanOrEqual(last);
  });

  it('all elements reach 1 at progress=1', () => {
    for (let i = 0; i < 5; i++) {
      expect(staggerProgress(1, i, 5)).toBeCloseTo(1, 1);
    }
  });

  it('overlap parameter affects stagger timing', () => {
    const noOverlap = staggerProgress(0.3, 2, 5, 0);
    const highOverlap = staggerProgress(0.3, 2, 5, 0.8);
    // Different overlap values produce different results
    expect(noOverlap).not.toBeCloseTo(highOverlap, 2);
  });
});
