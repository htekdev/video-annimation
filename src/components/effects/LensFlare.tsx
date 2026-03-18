import React from 'react';
import { useCurrentFrame } from 'remotion';
import { clamp } from '../../utils/math';
import { easeOutExpo } from '../../utils/easing';

interface LensFlareProps {
  x?: number;
  y?: number;
  color?: string;
  size?: number;
  /** Frame when flare starts */
  startFrame?: number;
  /** Duration of the sweep in frames */
  duration?: number;
  /** Sweep from left to right */
  sweep?: boolean;
  intensity?: number;
  style?: React.CSSProperties;
}

export const LensFlare: React.FC<LensFlareProps> = ({
  x = 960,
  y = 540,
  color = '#00d4ff',
  size = 600,
  startFrame = 0,
  duration = 40,
  sweep = true,
  intensity = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const progress = clamp((frame - startFrame) / duration, 0, 1);

  if (progress <= 0 || progress >= 1) return null;

  const eased = easeOutExpo(progress);
  const sweepX = sweep ? -200 + eased * 2320 : x;
  const fadeIn = clamp(progress * 5, 0, 1);
  const fadeOut = clamp((1 - progress) * 3, 0, 1);
  const opacity = fadeIn * fadeOut * intensity;

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', ...style }}>
      {/* Main flare */}
      <div
        style={{
          position: 'absolute',
          left: sweepX - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${color}${Math.round(opacity * 80).toString(16).padStart(2, '0')} 0%, transparent 70%)`,
          filter: `blur(${size * 0.1}px)`,
          mixBlendMode: 'screen',
        }}
      />
      {/* Anamorphic streak */}
      <div
        style={{
          position: 'absolute',
          left: sweepX - size * 2,
          top: y - 4,
          width: size * 4,
          height: 8,
          background: `linear-gradient(90deg, transparent, ${color}${Math.round(opacity * 120).toString(16).padStart(2, '0')}, transparent)`,
          filter: `blur(3px)`,
          mixBlendMode: 'screen',
        }}
      />
      {/* Secondary orbs */}
      {[0.3, 0.5, 0.7].map((offset, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: sweepX + (sweepX - 960) * offset - 20,
            top: y + (y - 540) * offset - 20,
            width: 40 - i * 10,
            height: 40 - i * 10,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${color}${Math.round(opacity * 40).toString(16).padStart(2, '0')} 0%, transparent 70%)`,
            mixBlendMode: 'screen',
          }}
        />
      ))}
    </div>
  );
};
