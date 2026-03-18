/**
 * Simplex noise implementation for deterministic procedural effects.
 * Based on Stefan Gustavson's simplex noise algorithm.
 */

const GRAD3: [number, number][] = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

function buildPermutation(seed: number): Uint8Array {
  const perm = new Uint8Array(512);
  const source = new Uint8Array(256);
  for (let i = 0; i < 256; i++) source[i] = i;

  let s = seed;
  for (let i = 255; i >= 0; i--) {
    s = (s * 16807 + 0) % 2147483647;
    const j = ((s & 0x7fffffff) % (i + 1));
    perm[i] = perm[i + 256] = source[j];
    source[j] = source[i];
  }
  return perm;
}

export class SimplexNoise {
  private perm: Uint8Array;

  constructor(seed = 42) {
    this.perm = buildPermutation(seed);
  }

  private grad2(hash: number, x: number, y: number): number {
    const g = GRAD3[hash & 7];
    return g[0] * x + g[1] * y;
  }

  /** 2D simplex noise, returns value in [-1, 1] */
  noise2D(x: number, y: number): number {
    const F2 = 0.5 * (Math.sqrt(3) - 1);
    const G2 = (3 - Math.sqrt(3)) / 6;

    const s = (x + y) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const t = (i + j) * G2;

    const X0 = i - t;
    const Y0 = j - t;
    const x0 = x - X0;
    const y0 = y - Y0;

    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;

    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;

    const ii = i & 255;
    const jj = j & 255;

    let n0 = 0, n1 = 0, n2 = 0;

    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 >= 0) {
      t0 *= t0;
      n0 = t0 * t0 * this.grad2(this.perm[ii + this.perm[jj]], x0, y0);
    }

    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 >= 0) {
      t1 *= t1;
      n1 = t1 * t1 * this.grad2(this.perm[ii + i1 + this.perm[jj + j1]], x1, y1);
    }

    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 >= 0) {
      t2 *= t2;
      n2 = t2 * t2 * this.grad2(this.perm[ii + 1 + this.perm[jj + 1]], x2, y2);
    }

    return 70 * (n0 + n1 + n2);
  }

  /** Fractional Brownian Motion — layered noise for richer detail */
  fbm(x: number, y: number, octaves = 4, lacunarity = 2, gain = 0.5): number {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      value += amplitude * this.noise2D(x * frequency, y * frequency);
      maxValue += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }

    return value / maxValue;
  }

  /** Animated noise — pass frame as time-like component */
  animated(x: number, y: number, time: number, speed = 0.01): number {
    return this.noise2D(x + time * speed, y + time * speed * 0.7);
  }
}
