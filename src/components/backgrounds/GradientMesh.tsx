import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { SimplexNoise } from '../../utils/noise';

interface GradientMeshProps {
  colors?: string[];
  speed?: number;
  scale?: number;
  seed?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

export const GradientMesh: React.FC<GradientMeshProps> = ({
  colors = ['#0a0a2e', '#1a0533', '#0d1b3e', '#1a0a2e'],
  speed = 0.003,
  scale = 0.8,
  seed = 42,
  width = 1920,
  height = 1080,
  style,
}) => {
  const frame = useCurrentFrame();
  const noise = useMemo(() => new SimplexNoise(seed), [seed]);

  const stops = useMemo(() => {
    return colors.map((color, i) => {
      const angle = (i / colors.length) * Math.PI * 2;
      const baseX = 50 + Math.cos(angle) * 30;
      const baseY = 50 + Math.sin(angle) * 30;
      const nx = noise.animated(baseX * 0.01, baseY * 0.01, frame, speed) * 20 * scale;
      const ny = noise.animated(baseY * 0.01, baseX * 0.01, frame, speed * 0.7) * 20 * scale;
      return { color, x: baseX + nx, y: baseY + ny };
    });
  }, [colors, frame, noise, speed, scale]);

  const gradients = stops.map(
    (s, i) => `radial-gradient(ellipse at ${s.x}% ${s.y}%, ${s.color} 0%, transparent 70%)`,
  );

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width,
        height,
        background: `${gradients.join(', ')}, #0a0a0f`,
        ...style,
      }}
    />
  );
};
