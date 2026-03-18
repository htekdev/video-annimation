import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { GlowPulse } from '../../components/effects/GlowPulse';
import { createRng, clamp } from '../../utils/math';

const ELECTRIC_BLUE = '#00d4ff';
const HOT_PINK = '#ff006e';

interface SparkleParticle {
  x: number;
  y: number;
  size: number;
  phaseOffset: number;
  speed: number;
  color: string;
}

interface CallToActionProps {
  startFrame?: number;
  duration?: number;
}

export const CallToAction: React.FC<CallToActionProps> = ({
  startFrame = 0,
  duration = 140,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const relFrame = frame - startFrame;
  const progress = clamp(relFrame / duration, 0, 1);

  // Elastic bounce-in for text
  const bounceIn = relFrame > 0
    ? spring({
        frame: relFrame,
        fps,
        config: { damping: 8, stiffness: 120, mass: 0.6 },
      })
    : 0;

  // Fade out in final 20%
  const fadeOut = clamp((1 - progress) * 5, 0, 1);

  // Sparkle particles around the text
  const sparkles = useMemo((): SparkleParticle[] => {
    const rng = createRng(1234);
    const count = 24;
    const result: SparkleParticle[] = [];
    const colors = [ELECTRIC_BLUE, HOT_PINK, '#ffffff', '#7b2ff7'];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 180 + rng() * 120;
      result.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.4,
        size: 2 + rng() * 4,
        phaseOffset: rng() * Math.PI * 2,
        speed: 0.08 + rng() * 0.06,
        color: colors[Math.floor(rng() * colors.length)],
      });
    }
    return result;
  }, []);

  if (relFrame < 0) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        opacity: fadeOut,
      }}
    >
      {/* Sparkle particles */}
      {sparkles.map((sparkle, i) => {
        const sparkleProgress = clamp((relFrame - 10) / 30, 0, 1);
        const twinkle = (Math.sin(frame * sparkle.speed + sparkle.phaseOffset) + 1) / 2;
        const sparkleOpacity = sparkleProgress * twinkle * fadeOut;

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `calc(50% + ${sparkle.x}px)`,
              top: `calc(50% + ${sparkle.y}px)`,
              width: sparkle.size,
              height: sparkle.size,
              borderRadius: '50%',
              backgroundColor: sparkle.color,
              boxShadow: `0 0 ${sparkle.size * 3}px ${sparkle.color}`,
              opacity: sparkleOpacity,
              transform: `scale(${0.5 + twinkle * 0.5})`,
            }}
          />
        );
      })}

      {/* Subscribe text with glow */}
      <GlowPulse
        color={HOT_PINK}
        baseBlur={12}
        pulseBlur={20}
        speed={0.12}
        baseOpacity={0.8}
      >
        <div
          style={{
            fontSize: 72,
            fontFamily: "'Inter', system-ui, sans-serif",
            fontWeight: 900,
            color: '#ffffff',
            textAlign: 'center',
            letterSpacing: '12px',
            transform: `translateY(${(1 - bounceIn) * 80}px) scale(${0.3 + bounceIn * 0.7})`,
            opacity: clamp(bounceIn * 2, 0, 1),
            textShadow: `0 0 40px ${HOT_PINK}, 0 0 80px ${HOT_PINK}40`,
          }}
        >
          SUBSCRIBE
        </div>
      </GlowPulse>

      {/* Small tagline below */}
      {relFrame > 25 && (
        <div
          style={{
            position: 'absolute',
            top: '58%',
            fontSize: 22,
            fontFamily: "'Inter', system-ui, sans-serif",
            fontWeight: 400,
            color: ELECTRIC_BLUE,
            letterSpacing: '6px',
            opacity: clamp((relFrame - 25) / 20, 0, 0.8) * fadeOut,
            textTransform: 'uppercase',
          }}
        >
          Join the Vision
        </div>
      )}
    </AbsoluteFill>
  );
};
