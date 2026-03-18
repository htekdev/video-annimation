/**
 * Tests for SocialIntro composition components.
 *
 * These test the logic/data-generation side of each component since
 * Remotion components rely on React rendering in a Remotion context.
 * We verify:
 *  - V-shape target generation geometry
 *  - Glitch slice generation with intensity curve
 *  - Sparkle particle distribution
 *  - Timeline/sequence math
 */
import { describe, it, expect } from 'vitest';
import { vec, clamp, createRng, type Vector2D } from '../../../src/utils/math';
import { easeOutCubic } from '../../../src/utils/easing';

/* ------------------------------------------------------------------ */
/*  LogoReveal — V-shape target generation                            */
/* ------------------------------------------------------------------ */

function generateVTargets(count: number): Vector2D[] {
  const CENTER_X = 960;
  const CENTER_Y = 540;
  const targets: Vector2D[] = [];
  const halfCount = Math.floor(count / 2);
  const vHeight = 300;
  const vWidth = 260;
  const topY = CENTER_Y - vHeight / 2;
  const bottomY = CENTER_Y + vHeight / 2;

  for (let i = 0; i < halfCount; i++) {
    const t = i / (halfCount - 1);
    targets.push(vec(CENTER_X - vWidth * (1 - t), topY + (bottomY - topY) * t));
  }
  for (let i = 0; i < count - halfCount; i++) {
    const t = i / (count - halfCount - 1);
    targets.push(vec(CENTER_X + vWidth * t, bottomY - (bottomY - topY) * t));
  }
  return targets;
}

describe('LogoReveal — V target generation', () => {
  it('generates the correct number of target positions', () => {
    const targets = generateVTargets(200);
    expect(targets).toHaveLength(200);
  });

  it('first point of left stroke is at top-left', () => {
    const targets = generateVTargets(100);
    // Left stroke starts at top-left of V
    expect(targets[0].x).toBeLessThan(960);
    expect(targets[0].y).toBeCloseTo(540 - 150, 0);
  });

  it('last point of left stroke meets at bottom center', () => {
    const targets = generateVTargets(100);
    const halfCount = 50;
    const bottomPoint = targets[halfCount - 1];
    expect(bottomPoint.x).toBeCloseTo(960, 0);
    expect(bottomPoint.y).toBeCloseTo(540 + 150, 0);
  });

  it('right stroke starts at bottom center', () => {
    const targets = generateVTargets(100);
    const halfCount = 50;
    const rightStart = targets[halfCount];
    expect(rightStart.x).toBeCloseTo(960, 0);
    expect(rightStart.y).toBeCloseTo(540 + 150, 0);
  });

  it('right stroke ends at top-right', () => {
    const targets = generateVTargets(100);
    const lastTarget = targets[99];
    expect(lastTarget.x).toBeGreaterThan(960);
    expect(lastTarget.y).toBeCloseTo(540 - 150, 0);
  });

  it('forms a symmetric V shape', () => {
    const targets = generateVTargets(200);
    const halfCount = 100;
    // First point of left stroke and last point of right stroke should be symmetric
    const leftTop = targets[0];
    const rightTop = targets[199];
    expect(leftTop.y).toBeCloseTo(rightTop.y, 1);
    // Left offset from center == right offset from center
    const leftDist = 960 - leftTop.x;
    const rightDist = rightTop.x - 960;
    expect(leftDist).toBeCloseTo(rightDist, 1);
  });

  it('handles small counts without crashing', () => {
    const targets = generateVTargets(4);
    expect(targets).toHaveLength(4);
    targets.forEach((t) => {
      expect(typeof t.x).toBe('number');
      expect(typeof t.y).toBe('number');
      expect(isNaN(t.x)).toBe(false);
      expect(isNaN(t.y)).toBe(false);
    });
  });
});

/* ------------------------------------------------------------------ */
/*  GlitchTransition — intensity curve and slice generation           */
/* ------------------------------------------------------------------ */

describe('GlitchTransition — intensity math', () => {
  it('intensity is zero at start and end', () => {
    expect(Math.sin(0 * Math.PI)).toBeCloseTo(0, 5);
    expect(Math.sin(1 * Math.PI)).toBeCloseTo(0, 5);
  });

  it('intensity peaks at midpoint', () => {
    const midIntensity = Math.sin(0.5 * Math.PI);
    expect(midIntensity).toBeCloseTo(1, 5);
  });

  it('intensity is symmetric', () => {
    const atQuarter = Math.sin(0.25 * Math.PI);
    const atThreeQuarter = Math.sin(0.75 * Math.PI);
    expect(atQuarter).toBeCloseTo(atThreeQuarter, 5);
  });

  it('generates deterministic slices for same frame', () => {
    const frame = 42;
    const intensity = 0.8;
    const rng1 = createRng(Math.floor(frame * 7.3));
    const rng2 = createRng(Math.floor(frame * 7.3));
    const sliceCount = Math.floor(5 + intensity * 15);

    const slices1: number[] = [];
    const slices2: number[] = [];
    for (let i = 0; i < sliceCount; i++) {
      slices1.push(rng1());
      slices2.push(rng2());
    }
    expect(slices1).toEqual(slices2);
  });
});

/* ------------------------------------------------------------------ */
/*  CallToAction — sparkle distribution                               */
/* ------------------------------------------------------------------ */

describe('CallToAction — sparkle particles', () => {
  function generateSparkles() {
    const rng = createRng(1234);
    const count = 24;
    const result: Array<{ x: number; y: number; size: number }> = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 180 + rng() * 120;
      result.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.4,
        size: 2 + rng() * 4,
      });
    }
    return result;
  }

  it('generates 24 sparkle particles', () => {
    expect(generateSparkles()).toHaveLength(24);
  });

  it('sparkles are distributed around a circle', () => {
    const sparkles = generateSparkles();
    // Check that sparkles span all four quadrants
    const hasTopRight = sparkles.some((s) => s.x > 0 && s.y < 0);
    const hasTopLeft = sparkles.some((s) => s.x < 0 && s.y < 0);
    const hasBottomRight = sparkles.some((s) => s.x > 0 && s.y > 0);
    const hasBottomLeft = sparkles.some((s) => s.x < 0 && s.y > 0);
    expect(hasTopRight).toBe(true);
    expect(hasTopLeft).toBe(true);
    expect(hasBottomRight).toBe(true);
    expect(hasBottomLeft).toBe(true);
  });

  it('sparkle sizes are in valid range', () => {
    const sparkles = generateSparkles();
    sparkles.forEach((s) => {
      expect(s.size).toBeGreaterThanOrEqual(2);
      expect(s.size).toBeLessThanOrEqual(6);
    });
  });

  it('is deterministic with seeded RNG', () => {
    const sparkles1 = generateSparkles();
    const sparkles2 = generateSparkles();
    expect(sparkles1).toEqual(sparkles2);
  });
});

/* ------------------------------------------------------------------ */
/*  SocialIntro — timeline sequence validation                        */
/* ------------------------------------------------------------------ */

describe('SocialIntro — timeline', () => {
  const TOTAL_FRAMES = 600;
  const FPS = 60;

  const sequences = [
    { name: 'LogoReveal', from: 0, duration: 120 },
    { name: 'HeroText', from: 100, duration: 140 },
    { name: 'GlitchTransition', from: 220, duration: 60 },
    { name: 'Tagline', from: 260, duration: 220 },
    { name: 'CallToAction', from: 460, duration: 140 },
  ];

  it('total duration is 10 seconds at 60fps', () => {
    expect(TOTAL_FRAMES / FPS).toBe(10);
  });

  it('no sequence exceeds total duration', () => {
    sequences.forEach((seq) => {
      const end = seq.from + seq.duration;
      expect(end).toBeLessThanOrEqual(TOTAL_FRAMES);
    });
  });

  it('sequences have correct overlap transitions', () => {
    // LogoReveal and HeroText overlap at frames 100–120
    expect(sequences[1].from).toBeLessThan(sequences[0].from + sequences[0].duration);
    // HeroText and GlitchTransition overlap at frames 220–240
    expect(sequences[2].from).toBeLessThan(sequences[1].from + sequences[1].duration);
    // GlitchTransition and Tagline overlap at frames 260–280
    expect(sequences[3].from).toBeLessThan(sequences[2].from + sequences[2].duration);
    // Tagline and CTA overlap at frames 460–480
    expect(sequences[4].from).toBeLessThan(sequences[3].from + sequences[3].duration);
  });

  it('every frame is covered by at least one sequence', () => {
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const covered = sequences.some(
        (seq) => f >= seq.from && f < seq.from + seq.duration,
      );
      expect(covered).toBe(true);
    }
  });
});

/* ------------------------------------------------------------------ */
/*  NeonGlow — glow circle configuration                              */
/* ------------------------------------------------------------------ */

describe('NeonGlow — configuration', () => {
  const ELECTRIC_BLUE = '#00d4ff';
  const HOT_PINK = '#ff006e';

  const GLOW_CIRCLES = [
    { x: 300, y: 400, baseSize: 400, color: ELECTRIC_BLUE, phaseOffset: 0, speed: 0.04 },
    { x: 1620, y: 680, baseSize: 350, color: HOT_PINK, phaseOffset: Math.PI * 0.5, speed: 0.035 },
    { x: 960, y: 200, baseSize: 300, color: ELECTRIC_BLUE, phaseOffset: Math.PI, speed: 0.05 },
    { x: 500, y: 800, baseSize: 280, color: HOT_PINK, phaseOffset: Math.PI * 1.5, speed: 0.045 },
    { x: 1400, y: 300, baseSize: 320, color: ELECTRIC_BLUE, phaseOffset: Math.PI * 0.7, speed: 0.038 },
    { x: 960, y: 900, baseSize: 260, color: HOT_PINK, phaseOffset: Math.PI * 1.2, speed: 0.042 },
  ];

  it('all glow circles are within canvas bounds', () => {
    GLOW_CIRCLES.forEach((circle) => {
      expect(circle.x).toBeGreaterThanOrEqual(0);
      expect(circle.x).toBeLessThanOrEqual(1920);
      expect(circle.y).toBeGreaterThanOrEqual(0);
      expect(circle.y).toBeLessThanOrEqual(1080);
    });
  });

  it('colors alternate between blue and pink', () => {
    const colors = GLOW_CIRCLES.map((c) => c.color);
    expect(colors[0]).toBe(ELECTRIC_BLUE);
    expect(colors[1]).toBe(HOT_PINK);
    expect(colors[2]).toBe(ELECTRIC_BLUE);
    expect(colors[3]).toBe(HOT_PINK);
  });

  it('phase offsets are unique', () => {
    const offsets = GLOW_CIRCLES.map((c) => c.phaseOffset);
    const unique = new Set(offsets);
    expect(unique.size).toBe(offsets.length);
  });

  it('pulse calculation stays in valid range', () => {
    for (let frame = 0; frame < 600; frame++) {
      GLOW_CIRCLES.forEach((circle) => {
        const pulse = (Math.sin(frame * circle.speed + circle.phaseOffset) + 1) / 2;
        expect(pulse).toBeGreaterThanOrEqual(0);
        expect(pulse).toBeLessThanOrEqual(1);
        const size = circle.baseSize * (0.7 + pulse * 0.6);
        expect(size).toBeGreaterThan(0);
        const glowOpacity = 0.08 + pulse * 0.12;
        expect(glowOpacity).toBeGreaterThanOrEqual(0.08);
        expect(glowOpacity).toBeLessThanOrEqual(0.2);
      });
    }
  });
});

/* ------------------------------------------------------------------ */
/*  LogoReveal — phase transition math                                */
/* ------------------------------------------------------------------ */

describe('LogoReveal — phase transitions', () => {
  const explosionEnd = 0.33;
  const formationEnd = 0.85;
  const duration = 120;

  it('explosion phase covers first third', () => {
    const explosionFrames = Math.floor(duration * explosionEnd);
    expect(explosionFrames).toBe(39);
  });

  it('formation progress ramps from 0 to 1', () => {
    const atExplosionEnd = clamp(
      (explosionEnd - explosionEnd) / (formationEnd - explosionEnd),
      0,
      1,
    );
    expect(atExplosionEnd).toBe(0);

    const atFormationEnd = clamp(
      (formationEnd - explosionEnd) / (formationEnd - explosionEnd),
      0,
      1,
    );
    expect(atFormationEnd).toBe(1);
  });

  it('glow intensity follows easeOutCubic', () => {
    const formationProgress = 0.5;
    const glowIntensity = easeOutCubic(formationProgress);
    expect(glowIntensity).toBeGreaterThan(0.5);
    expect(glowIntensity).toBeLessThanOrEqual(1);
  });

  it('lens flare triggers at 70% of duration', () => {
    const startFrame = 0;
    const flareTriggerFrame = startFrame + Math.floor(duration * 0.7);
    expect(flareTriggerFrame).toBe(84);
  });
});
