import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { createRng } from '../../utils/math';

interface ChromaticAberrationProps {
  children: React.ReactNode;
  /** Intensity of the RGB split in pixels */
  intensity?: number;
  /** Whether to apply random jitter */
  jitter?: boolean;
  seed?: number;
  style?: React.CSSProperties;
}

export const ChromaticAberration: React.FC<ChromaticAberrationProps> = ({
  children,
  intensity = 4,
  jitter = true,
  seed = 42,
  style,
}) => {
  const frame = useCurrentFrame();

  const offset = useMemo(() => {
    if (!jitter) return { r: intensity, b: -intensity };
    const rng = createRng(seed + frame);
    const jitterAmount = rng() * intensity * 0.5;
    return {
      r: intensity + (rng() - 0.5) * jitterAmount,
      b: -intensity + (rng() - 0.5) * jitterAmount,
    };
  }, [frame, intensity, jitter, seed]);

  return (
    <div style={{ position: 'relative', ...style }}>
      {/* Red channel */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: offset.r,
          right: -offset.r,
          bottom: 0,
          filter: 'url(#red-channel)',
          mixBlendMode: 'screen',
          opacity: 0.7,
        }}
      >
        {children}
      </div>

      {/* Blue channel */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: offset.b,
          right: -offset.b,
          bottom: 0,
          filter: 'url(#blue-channel)',
          mixBlendMode: 'screen',
          opacity: 0.7,
        }}
      >
        {children}
      </div>

      {/* Main content */}
      <div style={{ position: 'relative' }}>{children}</div>

      {/* SVG filters for channel isolation */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="red-channel">
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            />
          </filter>
          <filter id="blue-channel">
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            />
          </filter>
        </defs>
      </svg>
    </div>
  );
};
