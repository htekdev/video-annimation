import { describe, it, expect } from 'vitest';
import {
  createRng,
  easeInOutCubic,
  easeOutQuad,
  rgba,
  computeTextConfig,
  generateStarParticles,
  getWaterLevel,
  isInsideText,
  FILL_START,
  FILL_DURATION,
  FILL_CASCADE,
  STAR_COUNT,
} from '../../../src/compositions/NeonWaterLogo/NeonWaterLogo';

// ═══════════════════════════════════════════════════════
//  Seeded RNG
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - createRng', () => {
  it('produces deterministic sequences', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 20 }, () => a());
    const seqB = Array.from({ length: 20 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('values in [0, 1)', () => {
    const rng = createRng(999);
    for (let i = 0; i < 500; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

// ═══════════════════════════════════════════════════════
//  Easing
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - easing', () => {
  it('easeInOutCubic boundaries', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);
  });

  it('easeOutQuad boundaries', () => {
    expect(easeOutQuad(0)).toBe(0);
    expect(easeOutQuad(1)).toBe(1);
  });

  it('easeOutQuad decelerates (higher values early)', () => {
    const mid = easeOutQuad(0.5);
    expect(mid).toBeGreaterThan(0.5);
  });
});

// ═══════════════════════════════════════════════════════
//  Color Utility
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - rgba', () => {
  it('formats correctly', () => {
    expect(rgba([0, 210, 255], 0.7)).toBe('rgba(0,210,255,0.7)');
  });

  it('clamps alpha', () => {
    expect(rgba([0, 0, 0], -1)).toBe('rgba(0,0,0,0)');
    expect(rgba([0, 0, 0], 2)).toBe('rgba(0,0,0,1)');
  });
});

// ═══════════════════════════════════════════════════════
//  Text Config
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - computeTextConfig', () => {
  it('returns valid config for 1920x1080', () => {
    const config = computeTextConfig(1920, 1080);
    expect(config.fontSize).toBe(270);
    expect(config.centerX).toBe(960);
    expect(config.centerY).toBeCloseTo(475.2);
    expect(config.textTop).toBeLessThan(config.textBottom);
    expect(config.textLeft).toBeLessThan(config.textRight);
  });

  it('font includes weight 900', () => {
    const config = computeTextConfig(1920, 1080);
    expect(config.font).toContain('900');
  });
});

// ═══════════════════════════════════════════════════════
//  Water Level
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - getWaterLevel', () => {
  const config = computeTextConfig(1920, 1080);

  it('before fill start: level at textBottom (empty)', () => {
    const level = getWaterLevel(config.centerX, FILL_START - 10, config);
    expect(level).toBeCloseTo(config.textBottom, 0);
  });

  it('well after fill: level near textTop (full)', () => {
    const level = getWaterLevel(
      config.centerX,
      FILL_START + FILL_DURATION + 100,
      config,
    );
    expect(level).toBeCloseTo(config.textTop, 0);
  });

  it('left side fills before right side (cascade)', () => {
    const midFrame = FILL_START + FILL_CASCADE / 2 + 40;
    const leftLevel = getWaterLevel(config.textLeft + 10, midFrame, config);
    const rightLevel = getWaterLevel(config.textRight - 10, midFrame, config);
    // Lower level = more filled (y increases downward)
    expect(leftLevel).toBeLessThan(rightLevel);
  });

  it('is deterministic', () => {
    const a = getWaterLevel(500, 200, config);
    const b = getWaterLevel(500, 200, config);
    expect(a).toBe(b);
  });
});

// ═══════════════════════════════════════════════════════
//  isInsideText
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - isInsideText', () => {
  it('returns true when mask is null (fallback)', () => {
    expect(isInsideText(null, 100, 50, 50)).toBe(true);
  });

  it('returns false for out-of-bounds coordinates', () => {
    const mask = new Uint8Array(100); // 10x10
    expect(isInsideText(mask, 10, -1, 5)).toBe(false);
    expect(isInsideText(mask, 10, 5, -1)).toBe(false);
    expect(isInsideText(mask, 10, 15, 5)).toBe(false);
  });

  it('checks alpha threshold correctly', () => {
    const mask = new Uint8Array(4);
    mask[0] = 255; // pixel (0,0) opaque
    mask[1] = 50; // pixel (1,0) transparent
    expect(isInsideText(mask, 2, 0, 0)).toBe(true);
    expect(isInsideText(mask, 2, 1, 0)).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════
//  Star Particle Generation
// ═══════════════════════════════════════════════════════

describe('NeonWaterLogo - generateStarParticles', () => {
  const config = computeTextConfig(1920, 1080);

  it('generates particles with null mask (fallback mode)', () => {
    const particles = generateStarParticles(null, 1920, config);
    expect(particles.length).toBe(STAR_COUNT);
  });

  it('particles are within text bounds', () => {
    const particles = generateStarParticles(null, 1920, config);
    for (const p of particles) {
      expect(p.x).toBeGreaterThanOrEqual(config.textLeft);
      expect(p.x).toBeLessThanOrEqual(config.textRight);
      expect(p.y).toBeGreaterThanOrEqual(config.textTop);
      expect(p.y).toBeLessThanOrEqual(config.textBottom);
    }
  });

  it('particle sizes are small (user requested)', () => {
    const particles = generateStarParticles(null, 1920, config);
    for (const p of particles) {
      expect(p.size).toBeGreaterThanOrEqual(0.4);
      expect(p.size).toBeLessThanOrEqual(1.4);
    }
  });

  it('is deterministic', () => {
    const a = generateStarParticles(null, 1920, config);
    const b = generateStarParticles(null, 1920, config);
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(a[i].x).toBe(b[i].x);
      expect(a[i].y).toBe(b[i].y);
    }
  });

  it('particles have valid brightness and drift values', () => {
    const particles = generateStarParticles(null, 1920, config);
    for (const p of particles) {
      expect(p.brightness).toBeGreaterThanOrEqual(0.25);
      expect(p.brightness).toBeLessThanOrEqual(1);
      expect(p.driftAmtX).toBeGreaterThan(0);
      expect(p.driftAmtY).toBeGreaterThan(0);
    }
  });
});
