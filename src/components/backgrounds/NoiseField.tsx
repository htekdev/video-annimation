import React, { useCallback } from 'react';
import { useCurrentFrame } from 'remotion';
import { SimplexNoise } from '../../utils/noise';
import { lerpColorMulti } from '../../utils/colors';

interface NoiseFieldProps {
  seed?: number;
  scale?: number;
  speed?: number;
  resolution?: number;
  colors?: string[];
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

export const NoiseField: React.FC<NoiseFieldProps> = ({
  seed = 42,
  scale = 0.005,
  speed = 0.02,
  resolution = 8,
  colors = ['#0a0a2e', '#1a1a5e', '#5e1a8e', '#0a0a2e'],
  width = 1920,
  height = 1080,
  style,
}) => {
  const frame = useCurrentFrame();
  const noise = new SimplexNoise(seed);

  const canvasRef = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cols = Math.ceil(width / resolution);
      const rows = Math.ceil(height / resolution);

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const nx = x * scale;
          const ny = y * scale;
          const value = (noise.animated(nx, ny, frame, speed) + 1) / 2;
          const color = lerpColorMulti(colors, value);
          ctx.fillStyle = color;
          ctx.fillRect(x * resolution, y * resolution, resolution, resolution);
        }
      }
    },
    [frame, width, height, resolution, scale, speed, colors, noise],
  );

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ position: 'absolute', top: 0, left: 0, width, height, ...style }}
    />
  );
};
