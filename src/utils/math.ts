export interface Vector2D {
  x: number;
  y: number;
}

export function vec(x: number, y: number): Vector2D {
  return { x, y };
}

export function vecAdd(a: Vector2D, b: Vector2D): Vector2D {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function vecSub(a: Vector2D, b: Vector2D): Vector2D {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function vecScale(v: Vector2D, s: number): Vector2D {
  return { x: v.x * s, y: v.y * s };
}

export function vecLength(v: Vector2D): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

export function vecNormalize(v: Vector2D): Vector2D {
  const len = vecLength(v);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

export function vecDistance(a: Vector2D, b: Vector2D): number {
  return vecLength(vecSub(a, b));
}

export function vecDot(a: Vector2D, b: Vector2D): number {
  return a.x * b.x + a.y * b.y;
}

export function vecRotate(v: Vector2D, angle: number): Vector2D {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos };
}

export function vecLerp(a: Vector2D, b: Vector2D, t: number): Vector2D {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function inverseLerp(a: number, b: number, value: number): number {
  if (a === b) return 0;
  return clamp((value - a) / (b - a), 0, 1);
}

export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const t = inverseLerp(inMin, inMax, value);
  return lerp(outMin, outMax, t);
}

/** Seeded pseudo-random number generator (mulberry32) */
export function createRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded random in range [min, max] */
export function randomRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

/** Seeded random angle in radians [0, 2π] */
export function randomAngle(rng: () => number): number {
  return rng() * Math.PI * 2;
}

/** Seeded random Vector2D in a circle of given radius */
export function randomInCircle(rng: () => number, radius: number): Vector2D {
  const angle = randomAngle(rng);
  const r = Math.sqrt(rng()) * radius;
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
}

/** Seeded random Vector2D on the edge of a circle */
export function randomOnCircle(rng: () => number, radius: number): Vector2D {
  const angle = randomAngle(rng);
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

/** Map a value to a smooth 0→1→0 curve (for lifetime fading) */
export function smoothPulse(t: number, fadeIn = 0.1, fadeOut = 0.1): number {
  if (t < fadeIn) return t / fadeIn;
  if (t > 1 - fadeOut) return (1 - t) / fadeOut;
  return 1;
}

export const TAU = Math.PI * 2;
export const HALF_PI = Math.PI / 2;
