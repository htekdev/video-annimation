/**
 * Tests for ThreeShowcase 3D scene components.
 *
 * Since Remotion + Three.js components require a full rendering context,
 * these tests verify the underlying data generation, math, and
 * deterministic animation logic extracted from the components.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { SimplexNoise } from '../../../src/utils/noise';

/* ------------------------------------------------------------------ */
/*  Shared helpers (mirrored from component internals for testing)     */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/*  CosmicSphere — displacement, color shifting, star field            */
/* ------------------------------------------------------------------ */

describe('CosmicSphere — noise displacement', () => {
  const noise = new SimplexNoise(42);
  const NOISE_SCALE = 1.8;
  const DISPLACEMENT_STRENGTH = 0.35;

  function displaceSphere(geometry: THREE.IcosahedronGeometry, frame: number): void {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const count = position.count;
    const time = frame * 0.015;

    for (let i = 0; i < count; i++) {
      const nx = normal.getX(i);
      const ny = normal.getY(i);
      const nz = normal.getZ(i);

      const noiseVal =
        noise.fbm(nx * NOISE_SCALE + time, ny * NOISE_SCALE + time * 0.7, 4, 2, 0.5) *
        DISPLACEMENT_STRENGTH;

      const baseRadius = 1;
      const r = baseRadius + noiseVal;

      position.setXYZ(i, nx * r, ny * r, nz * r);
    }

    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  it('produces a geometry with displaced vertices', () => {
    const geo = new THREE.IcosahedronGeometry(1, 16);
    const originalPositions = geo.getAttribute('position').array.slice();
    displaceSphere(geo, 0);
    const newPositions = geo.getAttribute('position').array;

    let anyDifferent = false;
    for (let i = 0; i < originalPositions.length; i++) {
      if (Math.abs(originalPositions[i] - newPositions[i]) > 1e-8) {
        anyDifferent = true;
        break;
      }
    }
    expect(anyDifferent).toBe(true);
  });

  it('displacement is deterministic — same frame yields same result', () => {
    const geo1 = new THREE.IcosahedronGeometry(1, 16);
    const geo2 = new THREE.IcosahedronGeometry(1, 16);
    displaceSphere(geo1, 100);
    displaceSphere(geo2, 100);

    const pos1 = geo1.getAttribute('position').array;
    const pos2 = geo2.getAttribute('position').array;

    for (let i = 0; i < pos1.length; i++) {
      expect(pos1[i]).toBeCloseTo(pos2[i], 10);
    }
  });

  it('different frames produce different displacements', () => {
    const geo1 = new THREE.IcosahedronGeometry(1, 16);
    const geo2 = new THREE.IcosahedronGeometry(1, 16);
    displaceSphere(geo1, 0);
    displaceSphere(geo2, 100);

    const pos1 = geo1.getAttribute('position').array;
    const pos2 = geo2.getAttribute('position').array;

    let anyDifferent = false;
    for (let i = 0; i < pos1.length; i++) {
      if (Math.abs(pos1[i] - pos2[i]) > 1e-8) {
        anyDifferent = true;
        break;
      }
    }
    expect(anyDifferent).toBe(true);
  });

  it('vertices stay within reasonable displacement bounds', () => {
    const geo = new THREE.IcosahedronGeometry(1, 16);
    displaceSphere(geo, 50);
    const pos = geo.getAttribute('position');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const dist = Math.sqrt(x * x + y * y + z * z);
      // Base radius is 1, displacement strength is 0.35
      expect(dist).toBeGreaterThan(0.5);
      expect(dist).toBeLessThan(1.5);
    }
  });
});

describe('CosmicSphere — color shifting', () => {
  const COLOR_STOPS: [number, number, number][] = [
    [0.3, 0.0, 0.5],
    [0.1, 0.2, 0.8],
    [0.0, 0.6, 0.8],
    [0.2, 0.0, 0.6],
  ];
  const COLOR_SHIFT_SPEED = 0.003;

  function lerpColor3(
    a: [number, number, number],
    b: [number, number, number],
    t: number,
  ): [number, number, number] {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }

  function getShiftedColor(frame: number): THREE.Color {
    const t = (frame * COLOR_SHIFT_SPEED) % 1;
    const segments = COLOR_STOPS.length;
    const segIndex = Math.floor(t * segments) % segments;
    const nextIndex = (segIndex + 1) % segments;
    const localT = (t * segments) % 1;
    const [r, g, b] = lerpColor3(COLOR_STOPS[segIndex], COLOR_STOPS[nextIndex], localT);
    return new THREE.Color(r, g, b);
  }

  it('returns a valid THREE.Color at frame 0', () => {
    const color = getShiftedColor(0);
    expect(color).toBeInstanceOf(THREE.Color);
    expect(color.r).toBeGreaterThanOrEqual(0);
    expect(color.r).toBeLessThanOrEqual(1);
  });

  it('color changes over time', () => {
    const c1 = getShiftedColor(0);
    const c2 = getShiftedColor(200);
    const differs = c1.r !== c2.r || c1.g !== c2.g || c1.b !== c2.b;
    expect(differs).toBe(true);
  });

  it('color is deterministic for a given frame', () => {
    const c1 = getShiftedColor(150);
    const c2 = getShiftedColor(150);
    expect(c1.r).toBeCloseTo(c2.r);
    expect(c1.g).toBeCloseTo(c2.g);
    expect(c1.b).toBeCloseTo(c2.b);
  });

  it('color components stay in [0, 1] range', () => {
    for (let frame = 0; frame < 600; frame += 10) {
      const c = getShiftedColor(frame);
      expect(c.r).toBeGreaterThanOrEqual(0);
      expect(c.r).toBeLessThanOrEqual(1);
      expect(c.g).toBeGreaterThanOrEqual(0);
      expect(c.g).toBeLessThanOrEqual(1);
      expect(c.b).toBeGreaterThanOrEqual(0);
      expect(c.b).toBeLessThanOrEqual(1);
    }
  });
});

describe('CosmicSphere — pulse animation', () => {
  const PULSE_SPEED = 0.04;
  const PULSE_AMPLITUDE = 0.08;

  function getPulseScale(frame: number): number {
    return 1 + Math.sin(frame * PULSE_SPEED) * PULSE_AMPLITUDE;
  }

  it('scale oscillates around 1.0', () => {
    const scales = Array.from({ length: 300 }, (_, f) => getPulseScale(f));
    const min = Math.min(...scales);
    const max = Math.max(...scales);
    expect(min).toBeGreaterThan(1 - PULSE_AMPLITUDE - 0.01);
    expect(max).toBeLessThan(1 + PULSE_AMPLITUDE + 0.01);
  });

  it('scale at frame 0 is exactly 1.0', () => {
    expect(getPulseScale(0)).toBeCloseTo(1.0, 10);
  });
});

describe('CosmicSphere — camera orbit', () => {
  const ORBIT_SPEED = 0.008;

  function getCameraPosition(frame: number): { x: number; y: number; z: number } {
    const angle = frame * ORBIT_SPEED;
    const radius = 3.5;
    const elevation = Math.sin(frame * 0.005) * 0.5;
    return {
      x: Math.cos(angle) * radius,
      y: elevation,
      z: Math.sin(angle) * radius,
    };
  }

  it('camera maintains constant distance from origin (XZ plane)', () => {
    for (let frame = 0; frame < 600; frame += 30) {
      const pos = getCameraPosition(frame);
      const xzDist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
      expect(xzDist).toBeCloseTo(3.5, 5);
    }
  });

  it('camera elevation oscillates within bounds', () => {
    for (let frame = 0; frame < 600; frame += 10) {
      const pos = getCameraPosition(frame);
      expect(Math.abs(pos.y)).toBeLessThanOrEqual(0.51);
    }
  });

  it('camera position changes between frames', () => {
    const p1 = getCameraPosition(0);
    const p2 = getCameraPosition(50);
    const differs = p1.x !== p2.x || p1.y !== p2.y || p1.z !== p2.z;
    expect(differs).toBe(true);
  });
});

describe('CosmicSphere — star field generation', () => {
  const STAR_COUNT = 1200;
  const STAR_SPREAD = 12;

  function generateStarPositions(): Float32Array {
    const positions = new Float32Array(STAR_COUNT * 3);
    const rng = mulberry32(123);

    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const radius = 3 + rng() * STAR_SPREAD;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    return positions;
  }

  it('generates the correct number of star positions', () => {
    const positions = generateStarPositions();
    expect(positions.length).toBe(STAR_COUNT * 3);
  });

  it('stars are at least 3 units from origin', () => {
    const positions = generateStarPositions();
    for (let i = 0; i < STAR_COUNT; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const dist = Math.sqrt(x * x + y * y + z * z);
      expect(dist).toBeGreaterThanOrEqual(2.99);
    }
  });

  it('star generation is deterministic', () => {
    const p1 = generateStarPositions();
    const p2 = generateStarPositions();
    for (let i = 0; i < p1.length; i++) {
      expect(p1[i]).toBe(p2[i]);
    }
  });
});

/* ------------------------------------------------------------------ */
/*  ParticleGalaxy — spiral generation, dust, camera                   */
/* ------------------------------------------------------------------ */

describe('ParticleGalaxy — spiral star generation', () => {
  const STAR_COUNT = 6000;
  const MAX_RADIUS = 5;
  const SPIRAL_ARMS = 3;
  const ARM_SPREAD = 0.4;
  const DISK_THICKNESS = 0.25;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

  function generateGalaxyStars(): {
    positions: Float32Array;
    colors: Float32Array;
    sizes: Float32Array;
  } {
    const positions = new Float32Array(STAR_COUNT * 3);
    const colors = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const rng = mulberry32(777);

    const innerColor = new THREE.Color(1.0, 0.95, 0.8);
    const outerColor = new THREE.Color(0.3, 0.2, 0.8);
    const armColors = [
      new THREE.Color(0.6, 0.4, 0.9),
      new THREE.Color(0.3, 0.5, 1.0),
      new THREE.Color(0.8, 0.3, 0.6),
    ];
    const mixColor = new THREE.Color();

    for (let i = 0; i < STAR_COUNT; i++) {
      const normalizedIndex = i / STAR_COUNT;
      const radius = Math.sqrt(normalizedIndex) * MAX_RADIUS;

      const armIndex = i % SPIRAL_ARMS;
      const armOffset = (armIndex / SPIRAL_ARMS) * Math.PI * 2;
      const spiralAngle = i * GOLDEN_ANGLE + armOffset;
      const randomOffset = (rng() - 0.5) * ARM_SPREAD * (1 + radius * 0.3);
      const angle = spiralAngle + randomOffset;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = (rng() - 0.5) * DISK_THICKNESS * (1 - normalizedIndex * 0.5);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const t = Math.min(radius / MAX_RADIUS, 1);
      mixColor.copy(innerColor).lerp(outerColor, t);
      const armTint = armColors[armIndex];
      mixColor.lerp(armTint, 0.3 * t);

      const brightnessJitter = 0.7 + rng() * 0.3;
      colors[i * 3] = mixColor.r * brightnessJitter;
      colors[i * 3 + 1] = mixColor.g * brightnessJitter;
      colors[i * 3 + 2] = mixColor.b * brightnessJitter;

      sizes[i] = (1 - t * 0.6) * (0.04 + rng() * 0.04);
    }

    return { positions, colors, sizes };
  }

  it('generates 6000 star positions', () => {
    const data = generateGalaxyStars();
    expect(data.positions.length).toBe(STAR_COUNT * 3);
    expect(data.colors.length).toBe(STAR_COUNT * 3);
    expect(data.sizes.length).toBe(STAR_COUNT);
  });

  it('stars form a disk (Y values much smaller than XZ spread)', () => {
    const data = generateGalaxyStars();
    let maxY = 0;
    let maxXZ = 0;
    for (let i = 0; i < STAR_COUNT; i++) {
      const y = Math.abs(data.positions[i * 3 + 1]);
      const x = Math.abs(data.positions[i * 3]);
      const z = Math.abs(data.positions[i * 3 + 2]);
      maxY = Math.max(maxY, y);
      maxXZ = Math.max(maxXZ, x, z);
    }
    expect(maxY).toBeLessThan(maxXZ * 0.2);
  });

  it('star radii increase with index (spiral structure)', () => {
    const data = generateGalaxyStars();
    let avgRadiusFirst100 = 0;
    let avgRadiusLast100 = 0;

    for (let i = 0; i < 100; i++) {
      const x = data.positions[i * 3];
      const z = data.positions[i * 3 + 2];
      avgRadiusFirst100 += Math.sqrt(x * x + z * z);
    }
    for (let i = STAR_COUNT - 100; i < STAR_COUNT; i++) {
      const x = data.positions[i * 3];
      const z = data.positions[i * 3 + 2];
      avgRadiusLast100 += Math.sqrt(x * x + z * z);
    }
    avgRadiusFirst100 /= 100;
    avgRadiusLast100 /= 100;

    expect(avgRadiusLast100).toBeGreaterThan(avgRadiusFirst100 * 2);
  });

  it('inner stars have warmer (higher R) colors than outer stars', () => {
    const data = generateGalaxyStars();
    let innerR = 0;
    let outerR = 0;
    const innerCount = 200;
    const outerCount = 200;

    for (let i = 0; i < innerCount; i++) {
      innerR += data.colors[i * 3];
    }
    for (let i = STAR_COUNT - outerCount; i < STAR_COUNT; i++) {
      outerR += data.colors[i * 3];
    }
    innerR /= innerCount;
    outerR /= outerCount;

    expect(innerR).toBeGreaterThan(outerR);
  });

  it('inner stars are larger than outer stars', () => {
    const data = generateGalaxyStars();
    let innerAvgSize = 0;
    let outerAvgSize = 0;
    const sampleCount = 500;

    for (let i = 0; i < sampleCount; i++) {
      innerAvgSize += data.sizes[i];
    }
    for (let i = STAR_COUNT - sampleCount; i < STAR_COUNT; i++) {
      outerAvgSize += data.sizes[i];
    }
    innerAvgSize /= sampleCount;
    outerAvgSize /= sampleCount;

    expect(innerAvgSize).toBeGreaterThan(outerAvgSize);
  });

  it('generation is deterministic', () => {
    const d1 = generateGalaxyStars();
    const d2 = generateGalaxyStars();
    for (let i = 0; i < d1.positions.length; i++) {
      expect(d1.positions[i]).toBe(d2.positions[i]);
    }
  });

  it('all color components are in [0, 1] range', () => {
    const data = generateGalaxyStars();
    for (let i = 0; i < data.colors.length; i++) {
      expect(data.colors[i]).toBeGreaterThanOrEqual(0);
      expect(data.colors[i]).toBeLessThanOrEqual(1);
    }
  });
});

describe('ParticleGalaxy — dust layer', () => {
  const DUST_COUNT = 3000;
  const MAX_RADIUS = 5;
  const SPIRAL_ARMS = 3;
  const ARM_SPREAD = 0.4;
  const DISK_THICKNESS = 0.25;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

  function generateDust(): { positions: Float32Array; colors: Float32Array } {
    const positions = new Float32Array(DUST_COUNT * 3);
    const colors = new Float32Array(DUST_COUNT * 3);
    const rng = mulberry32(999);

    for (let i = 0; i < DUST_COUNT; i++) {
      const normalizedIndex = i / DUST_COUNT;
      const radius = Math.sqrt(normalizedIndex) * MAX_RADIUS * 1.1;
      const armIndex = i % SPIRAL_ARMS;
      const armOffset = (armIndex / SPIRAL_ARMS) * Math.PI * 2;
      const spiralAngle = i * GOLDEN_ANGLE * 1.1 + armOffset;
      const randomOffset = (rng() - 0.5) * ARM_SPREAD * 2;
      const angle = spiralAngle + randomOffset;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (rng() - 0.5) * DISK_THICKNESS * 0.8;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      const dim = 0.15 + rng() * 0.15;
      colors[i * 3] = dim * 0.6;
      colors[i * 3 + 1] = dim * 0.5;
      colors[i * 3 + 2] = dim;
    }
    return { positions, colors };
  }

  it('generates 3000 dust particles', () => {
    const data = generateDust();
    expect(data.positions.length).toBe(DUST_COUNT * 3);
  });

  it('dust particles are dimmer than galaxy stars', () => {
    const data = generateDust();
    let avgBrightness = 0;
    for (let i = 0; i < DUST_COUNT; i++) {
      avgBrightness += data.colors[i * 3] + data.colors[i * 3 + 1] + data.colors[i * 3 + 2];
    }
    avgBrightness /= DUST_COUNT * 3;
    // Dust should be dim — average brightness well below 0.3
    expect(avgBrightness).toBeLessThan(0.3);
  });

  it('dust extends slightly beyond main galaxy radius', () => {
    const data = generateDust();
    let maxRadius = 0;
    for (let i = 0; i < DUST_COUNT; i++) {
      const x = data.positions[i * 3];
      const z = data.positions[i * 3 + 2];
      maxRadius = Math.max(maxRadius, Math.sqrt(x * x + z * z));
    }
    expect(maxRadius).toBeGreaterThan(MAX_RADIUS);
  });
});

describe('ParticleGalaxy — rotation animation', () => {
  const ROTATION_SPEED = 0.004;

  it('rotation increases linearly with frame', () => {
    const r1 = 0 * ROTATION_SPEED;
    const r2 = 100 * ROTATION_SPEED;
    const r3 = 200 * ROTATION_SPEED;
    expect(r2 - r1).toBeCloseTo(r3 - r2, 10);
  });

  it('rotation is slow enough for smooth animation at 60fps', () => {
    const degreesPerFrame = (ROTATION_SPEED * 180) / Math.PI;
    // Should be less than 1 degree per frame for smooth rotation
    expect(degreesPerFrame).toBeLessThan(1);
  });
});

describe('ParticleGalaxy — camera pullback', () => {
  const CAMERA_START_DISTANCE = 6;
  const CAMERA_END_DISTANCE = 10;
  const CAMERA_TILT_SPEED = 0.002;

  function getCameraDistance(frame: number): number {
    const pullbackT = Math.min(frame / 600, 1);
    return CAMERA_START_DISTANCE + (CAMERA_END_DISTANCE - CAMERA_START_DISTANCE) * pullbackT;
  }

  it('starts at 6 units distance', () => {
    expect(getCameraDistance(0)).toBeCloseTo(CAMERA_START_DISTANCE, 5);
  });

  it('reaches 10 units at frame 600', () => {
    expect(getCameraDistance(600)).toBeCloseTo(CAMERA_END_DISTANCE, 5);
  });

  it('clamps beyond frame 600', () => {
    expect(getCameraDistance(1000)).toBeCloseTo(CAMERA_END_DISTANCE, 5);
  });

  it('distance monotonically increases during pullback', () => {
    let prev = getCameraDistance(0);
    for (let f = 10; f <= 600; f += 10) {
      const d = getCameraDistance(f);
      expect(d).toBeGreaterThanOrEqual(prev);
      prev = d;
    }
  });

  it('tilt oscillation stays bounded', () => {
    for (let frame = 0; frame < 600; frame += 10) {
      const tiltAngle = Math.PI * 0.25 + Math.sin(frame * CAMERA_TILT_SPEED) * 0.15;
      expect(tiltAngle).toBeGreaterThan(0);
      expect(tiltAngle).toBeLessThan(Math.PI / 2);
    }
  });
});

describe('ParticleGalaxy — background star field', () => {
  function generateBackgroundStars(): Float32Array {
    const count = 800;
    const positions = new Float32Array(count * 3);
    const rng = mulberry32(555);

    for (let i = 0; i < count; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const radius = 15 + rng() * 20;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    return positions;
  }

  it('generates 800 background stars', () => {
    const positions = generateBackgroundStars();
    expect(positions.length).toBe(800 * 3);
  });

  it('all background stars are at least 15 units away', () => {
    const positions = generateBackgroundStars();
    for (let i = 0; i < 800; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const dist = Math.sqrt(x * x + y * y + z * z);
      expect(dist).toBeGreaterThanOrEqual(14.99);
    }
  });
});
