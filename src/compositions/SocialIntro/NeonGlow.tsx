import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { clamp } from '../../utils/math';

const ELECTRIC_BLUE = '#00d4ff';
const HOT_PINK = '#ff006e';

interface NeonGlowProps {
  /** Overall opacity of the effect */
  opacity?: number;
}

interface GlowCircle {
  x: number;
  y: number;
  baseSize: number;
  color: string;
  phaseOffset: number;
  speed: number;
}

const GLOW_CIRCLES: GlowCircle[] = [
  { x: 300, y: 400, baseSize: 400, color: ELECTRIC_BLUE, phaseOffset: 0, speed: 0.04 },
  { x: 1620, y: 680, baseSize: 350, color: HOT_PINK, phaseOffset: Math.PI * 0.5, speed: 0.035 },
  { x: 960, y: 200, baseSize: 300, color: ELECTRIC_BLUE, phaseOffset: Math.PI, speed: 0.05 },
  { x: 500, y: 800, baseSize: 280, color: HOT_PINK, phaseOffset: Math.PI * 1.5, speed: 0.045 },
  { x: 1400, y: 300, baseSize: 320, color: ELECTRIC_BLUE, phaseOffset: Math.PI * 0.7, speed: 0.038 },
  { x: 960, y: 900, baseSize: 260, color: HOT_PINK, phaseOffset: Math.PI * 1.2, speed: 0.042 },
];

export const NeonGlow: React.FC<NeonGlowProps> = ({
  opacity = 1,
}) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        opacity: clamp(opacity, 0, 1),
        pointerEvents: 'none',
      }}
    >
      {GLOW_CIRCLES.map((circle, i) => {
        const pulse = (Math.sin(frame * circle.speed + circle.phaseOffset) + 1) / 2;
        const size = circle.baseSize * (0.7 + pulse * 0.6);
        const glowOpacity = 0.08 + pulse * 0.12;

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: circle.x - size / 2,
              top: circle.y - size / 2,
              width: size,
              height: size,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${circle.color}${Math.round(glowOpacity * 255).toString(16).padStart(2, '0')} 0%, transparent 70%)`,
              filter: `blur(${60 + pulse * 40}px)`,
              mixBlendMode: 'screen',
            }}
          />
        );
      })}

      {/* Horizontal neon line accents */}
      <div
        style={{
          position: 'absolute',
          top: 200,
          left: 0,
          width: '100%',
          height: 1,
          background: `linear-gradient(90deg, transparent 10%, ${ELECTRIC_BLUE}40 30%, transparent 50%, ${HOT_PINK}30 70%, transparent 90%)`,
          opacity: 0.3 + Math.sin(frame * 0.06) * 0.2,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 880,
          left: 0,
          width: '100%',
          height: 1,
          background: `linear-gradient(90deg, transparent 5%, ${HOT_PINK}40 25%, transparent 45%, ${ELECTRIC_BLUE}30 75%, transparent 95%)`,
          opacity: 0.3 + Math.sin(frame * 0.06 + 2) * 0.2,
        }}
      />
    </AbsoluteFill>
  );
};
