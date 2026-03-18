import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { GridPattern } from '../../components/backgrounds/GridPattern';
import { GlowPulse } from '../../components/effects/GlowPulse';
import { clamp } from '../../utils/math';

const WORDS = ['BUILT', 'WITH', 'REMOTION'];

const WORD_CONFIGS = [
  { enterFrom: 'left' as const, color: '#00d4ff' },
  { enterFrom: 'right' as const, color: '#7b2ff7' },
  { enterFrom: 'center' as const, color: '#ff006e' },
];

const WORD_DELAY = 15;

export const KineticTypography: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const allLanded = frame > WORD_DELAY * (WORDS.length - 1) + 30;

  return (
    <AbsoluteFill>
      {/* Subtle grid background */}
      <GridPattern
        spacing={50}
        dotSize={1.5}
        color="rgba(255,255,255,0.06)"
        pulse
        pulseSpeed={0.04}
      />

      {/* Words container */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 30,
        }}
      >
        {WORDS.map((word, i) => {
          const wordFrame = Math.max(0, frame - i * WORD_DELAY);
          const config = WORD_CONFIGS[i];

          const s = spring({
            frame: wordFrame,
            fps,
            config: { damping: 10, stiffness: 120, mass: 0.8 },
          });

          let transform = '';
          const opacity = clamp(wordFrame / 8, 0, 1);

          switch (config.enterFrom) {
            case 'left':
              transform = `translateX(${(1 - s) * -500}px)`;
              break;
            case 'right':
              transform = `translateX(${(1 - s) * 500}px)`;
              break;
            case 'center':
              transform = `scale(${s})`;
              break;
          }

          const wordElement = (
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 110,
                fontWeight: 900,
                color: config.color,
                transform,
                opacity,
                letterSpacing: '0.02em',
                textShadow: `0 0 30px ${config.color}44`,
              }}
            >
              {word}
            </div>
          );

          if (allLanded) {
            return (
              <GlowPulse
                key={i}
                color={config.color}
                baseBlur={8}
                pulseBlur={15}
                speed={0.12}
                baseOpacity={0.4}
              >
                {wordElement}
              </GlowPulse>
            );
          }

          return <React.Fragment key={i}>{wordElement}</React.Fragment>;
        })}
      </div>

      {/* Subtitle fade in */}
      <div
        style={{
          position: 'absolute',
          bottom: 180,
          width: '100%',
          textAlign: 'center',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 22,
          color: 'rgba(255,255,255,0.4)',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          opacity: interpolate(frame, [50, 70], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        Programmatic Video Generation
      </div>
    </AbsoluteFill>
  );
};
