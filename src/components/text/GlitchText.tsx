import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { createRng } from '../../utils/math';

interface GlitchTextProps {
  text: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  color?: string;
  /** Intensity of the glitch (0–1) */
  intensity?: number;
  /** Seed for deterministic randomness */
  seed?: number;
  style?: React.CSSProperties;
}

export const GlitchText: React.FC<GlitchTextProps> = ({
  text,
  fontSize = 72,
  fontFamily = 'Inter, system-ui, sans-serif',
  fontWeight = 700,
  color = '#ffffff',
  intensity = 0.5,
  seed = 42,
  style,
}) => {
  const frame = useCurrentFrame();

  const glitchData = useMemo(() => {
    const rng = createRng(seed + frame);
    const isGlitching = rng() < intensity * 0.4;

    if (!isGlitching) {
      return { offsetR: { x: 0, y: 0 }, offsetB: { x: 0, y: 0 }, skew: 0, sliceY: 0, sliceH: 0 };
    }

    const maxOffset = intensity * 12;
    return {
      offsetR: { x: (rng() - 0.5) * maxOffset, y: (rng() - 0.5) * maxOffset * 0.3 },
      offsetB: { x: (rng() - 0.5) * maxOffset, y: (rng() - 0.5) * maxOffset * 0.3 },
      skew: (rng() - 0.5) * intensity * 5,
      sliceY: rng() * 100,
      sliceH: rng() * 20 + 5,
    };
  }, [frame, intensity, seed]);

  const baseStyle: React.CSSProperties = {
    fontSize,
    fontFamily,
    fontWeight,
    position: 'relative',
    display: 'inline-block',
    ...style,
  };

  return (
    <div style={baseStyle}>
      {/* Red channel */}
      <span
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          color: 'rgba(255, 0, 0, 0.7)',
          transform: `translate(${glitchData.offsetR.x}px, ${glitchData.offsetR.y}px) skewX(${glitchData.skew}deg)`,
          mixBlendMode: 'screen',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </span>

      {/* Blue channel */}
      <span
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          color: 'rgba(0, 100, 255, 0.7)',
          transform: `translate(${glitchData.offsetB.x}px, ${glitchData.offsetB.y}px) skewX(${-glitchData.skew}deg)`,
          mixBlendMode: 'screen',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </span>

      {/* Main text */}
      <span style={{ color, position: 'relative', whiteSpace: 'nowrap' }}>
        {text}
      </span>
    </div>
  );
};
