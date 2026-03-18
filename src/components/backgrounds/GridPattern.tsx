import React from 'react';
import { useCurrentFrame } from 'remotion';
import { clamp } from '../../utils/math';

interface GridPatternProps {
  spacing?: number;
  dotSize?: number;
  color?: string;
  /** Animated pulse effect */
  pulse?: boolean;
  pulseSpeed?: number;
  /** Perspective tilt angle in degrees */
  perspective?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

export const GridPattern: React.FC<GridPatternProps> = ({
  spacing = 40,
  dotSize = 2,
  color = 'rgba(255, 255, 255, 0.1)',
  pulse = true,
  pulseSpeed = 0.03,
  perspective = 0,
  width = 1920,
  height = 1080,
  style,
}) => {
  const frame = useCurrentFrame();

  const cols = Math.ceil(width / spacing) + 1;
  const rows = Math.ceil(height / spacing) + 1;
  const dots: React.ReactNode[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * spacing;
      const y = row * spacing;
      const dist = Math.sqrt(
        Math.pow(x - width / 2, 2) + Math.pow(y - height / 2, 2),
      );
      const pulseOffset = pulse
        ? Math.sin(dist * 0.005 - frame * pulseSpeed) * 0.5 + 0.5
        : 1;
      const size = dotSize * (0.5 + pulseOffset * 0.5);
      const opacity = clamp(0.1 + pulseOffset * 0.3, 0, 1);

      dots.push(
        <circle
          key={`${row}-${col}`}
          cx={x}
          cy={y}
          r={size}
          fill={color}
          opacity={opacity}
        />,
      );
    }
  }

  return (
    <svg
      width={width}
      height={height}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        transform: perspective ? `perspective(800px) rotateX(${perspective}deg)` : undefined,
        ...style,
      }}
    >
      {dots}
    </svg>
  );
};
