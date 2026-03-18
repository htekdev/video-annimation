import React from 'react';
import { useCurrentFrame } from 'remotion';

interface GlowPulseProps {
  children: React.ReactNode;
  color?: string;
  /** Base glow blur radius */
  baseBlur?: number;
  /** Additional pulse blur radius */
  pulseBlur?: number;
  /** Pulse speed (higher = faster) */
  speed?: number;
  /** Base opacity of glow */
  baseOpacity?: number;
  style?: React.CSSProperties;
}

export const GlowPulse: React.FC<GlowPulseProps> = ({
  children,
  color = '#00d4ff',
  baseBlur = 10,
  pulseBlur = 20,
  speed = 0.08,
  baseOpacity = 0.6,
  style,
}) => {
  const frame = useCurrentFrame();
  const pulse = (Math.sin(frame * speed) + 1) / 2;
  const blur = baseBlur + pulse * pulseBlur;
  const opacity = baseOpacity + pulse * (1 - baseOpacity) * 0.5;

  return (
    <div style={{ position: 'relative', ...style }}>
      {/* Glow layer */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          filter: `blur(${blur}px)`,
          opacity,
          color,
          WebkitTextFillColor: color,
        }}
      >
        {children}
      </div>
      {/* Main content */}
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
};
