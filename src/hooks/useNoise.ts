import { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { SimplexNoise } from '../utils/noise';

interface UseNoiseOptions {
  seed?: number;
  scale?: number;
  speed?: number;
  octaves?: number;
}

export function useNoise({
  seed = 42,
  scale = 1,
  speed = 0.01,
  octaves = 4,
}: UseNoiseOptions = {}) {
  const frame = useCurrentFrame();
  const noise = useMemo(() => new SimplexNoise(seed), [seed]);

  return {
    /** Get noise value at (x, y) for current frame */
    get: (x: number, y: number) =>
      noise.animated(x * scale, y * scale, frame, speed),
    /** Get FBM value at (x, y) for current frame */
    fbm: (x: number, y: number) =>
      noise.fbm(x * scale + frame * speed, y * scale + frame * speed * 0.7, octaves),
    /** Raw 2D noise without animation */
    raw: (x: number, y: number) => noise.noise2D(x, y),
    frame,
  };
}
