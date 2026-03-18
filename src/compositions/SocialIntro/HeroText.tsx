import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { AnimatedText } from '../../components/text/AnimatedText';
import { GlowPulse } from '../../components/effects/GlowPulse';
import { clamp } from '../../utils/math';

const ELECTRIC_BLUE = '#00d4ff';

interface HeroTextProps {
  startFrame?: number;
  duration?: number;
}

export const HeroText: React.FC<HeroTextProps> = ({
  startFrame = 0,
  duration = 140,
}) => {
  const frame = useCurrentFrame();
  const relFrame = frame - startFrame;
  const progress = clamp(relFrame / duration, 0, 1);

  // Fade out at end
  const fadeOut = clamp((1 - progress) * 5, 0, 1);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        opacity: fadeOut,
      }}
    >
      <GlowPulse
        color={ELECTRIC_BLUE}
        baseBlur={15}
        pulseBlur={25}
        speed={0.1}
        baseOpacity={0.7}
      >
        <AnimatedText
          text="VISIONFORGE"
          animation="spring"
          stagger={0.4}
          fontSize={100}
          fontFamily="'Inter', system-ui, sans-serif"
          fontWeight={900}
          color="#ffffff"
          textAlign="center"
          startFrame={startFrame}
          duration={45}
          style={{ letterSpacing: '8px' }}
        />
      </GlowPulse>

      {/* Subtle underline that slides in */}
      {relFrame > 30 && (
        <div
          style={{
            position: 'absolute',
            top: '58%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: `${clamp((relFrame - 30) / 20, 0, 1) * 500}px`,
            height: 2,
            background: `linear-gradient(90deg, transparent, ${ELECTRIC_BLUE}, transparent)`,
            opacity: 0.8,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
