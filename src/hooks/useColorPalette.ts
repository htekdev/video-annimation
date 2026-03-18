import { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { lerpColorMulti, PALETTES, type PaletteName } from '../utils/colors';
import { clamp } from '../utils/math';

interface UseColorPaletteOptions {
  palette?: PaletteName;
  customColors?: string[];
  /** Speed of color cycling (0 = static) */
  cycleSpeed?: number;
}

export function useColorPalette({
  palette = 'neonNight',
  customColors,
  cycleSpeed = 0.005,
}: UseColorPaletteOptions = {}) {
  const frame = useCurrentFrame();
  const colors = customColors ?? (PALETTES[palette] as unknown as string[]);

  return {
    /** Get color at position t (0–1) */
    at: (t: number) => lerpColorMulti(colors, clamp(t, 0, 0.999)),
    /** Get animated color that cycles over time */
    animated: (offset = 0) => {
      const t = ((frame * cycleSpeed + offset) % 1 + 1) % 1;
      return lerpColorMulti(colors, t);
    },
    /** Get all colors in the palette */
    colors,
  };
}
