import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { ChromaticAberration } from '../../components/effects/ChromaticAberration';
import { createRng, clamp } from '../../utils/math';

interface GlitchTransitionProps {
  startFrame: number;
  duration: number;
}

interface GlitchSlice {
  top: number;
  height: number;
  offsetX: number;
  color: string;
}

export const GlitchTransition: React.FC<GlitchTransitionProps> = ({
  startFrame,
  duration,
}) => {
  const frame = useCurrentFrame();
  const relFrame = frame - startFrame;
  const progress = clamp(relFrame / duration, 0, 1);

  // Intensity ramps up then down (bell curve)
  const intensity = Math.sin(progress * Math.PI);

  const slices = useMemo((): GlitchSlice[] => {
    if (intensity < 0.05) return [];
    const rng = createRng(Math.floor(frame * 7.3));
    const sliceCount = Math.floor(5 + intensity * 15);
    const result: GlitchSlice[] = [];

    for (let i = 0; i < sliceCount; i++) {
      const sliceColors = ['rgba(0, 212, 255, 0.3)', 'rgba(255, 0, 110, 0.3)', 'rgba(123, 47, 247, 0.3)'];
      result.push({
        top: rng() * 1080,
        height: 2 + rng() * 40 * intensity,
        offsetX: (rng() - 0.5) * 80 * intensity,
        color: sliceColors[Math.floor(rng() * sliceColors.length)],
      });
    }
    return result;
  }, [frame, intensity]);

  if (progress <= 0 || progress >= 1) return null;

  const aberrationIntensity = intensity * 20;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <ChromaticAberration
        intensity={aberrationIntensity}
        jitter
        seed={frame * 3}
        style={{ width: '100%', height: '100%' }}
      >
        <AbsoluteFill>
          {/* Horizontal glitch slices */}
          {slices.map((slice, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: slice.top,
                left: slice.offsetX,
                width: '100%',
                height: slice.height,
                backgroundColor: slice.color,
                mixBlendMode: 'screen',
              }}
            />
          ))}

          {/* Scan lines */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundImage: `repeating-linear-gradient(
                0deg,
                transparent,
                transparent 2px,
                rgba(0, 0, 0, ${0.1 * intensity}) 2px,
                rgba(0, 0, 0, ${0.1 * intensity}) 4px
              )`,
              opacity: intensity,
            }}
          />

          {/* White flash at peak */}
          {intensity > 0.8 && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: `rgba(255, 255, 255, ${(intensity - 0.8) * 0.5})`,
              }}
            />
          )}
        </AbsoluteFill>
      </ChromaticAberration>
    </AbsoluteFill>
  );
};
