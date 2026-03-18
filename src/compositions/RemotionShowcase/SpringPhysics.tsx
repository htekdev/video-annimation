import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { PALETTES } from '../../utils/colors';
import { clamp } from '../../utils/math';

const BALL_CONFIGS = [
  { mass: 0.4, damping: 8, stiffness: 100, label: 'Light' },
  { mass: 0.8, damping: 10, stiffness: 200, label: 'Snappy' },
  { mass: 1.2, damping: 14, stiffness: 150, label: 'Standard' },
  { mass: 2.0, damping: 8, stiffness: 80, label: 'Heavy' },
  { mass: 0.6, damping: 4, stiffness: 300, label: 'Bouncy' },
];

const colors = PALETTES.neonNight;

export const SpringPhysics: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const springTextProgress = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: { damping: 6, stiffness: 120, mass: 1.5 },
  });

  return (
    <AbsoluteFill>
      {/* Scene label */}
      <div
        style={{
          position: 'absolute',
          top: 40,
          left: 50,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 18,
          color: 'rgba(255,255,255,0.5)',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
          opacity: titleOpacity,
        }}
      >
        Spring Physics
      </div>

      {/* Balls */}
      {BALL_CONFIGS.map((config, i) => {
        const delay = i * 12;
        const s = spring({
          frame: Math.max(0, frame - delay),
          fps,
          config: {
            mass: config.mass,
            damping: config.damping,
            stiffness: config.stiffness,
          },
        });

        const x = 200 + i * 320;
        const startY = -60;
        const endY = 520;
        const y = interpolate(s, [0, 1], [startY, endY]);
        const color = colors[i % colors.length];

        return (
          <React.Fragment key={i}>
            {/* Ball */}
            <div
              style={{
                position: 'absolute',
                left: x - 30,
                top: y - 30,
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: `radial-gradient(circle at 35% 35%, ${color}, ${color}88)`,
                boxShadow: `0 0 30px ${color}66`,
              }}
            />
            {/* Label */}
            <div
              style={{
                position: 'absolute',
                left: x - 60,
                top: endY + 50,
                width: 120,
                textAlign: 'center',
                fontFamily: 'monospace',
                fontSize: 12,
                color: 'rgba(255,255,255,0.4)',
                opacity: clamp((frame - delay - 10) / 15, 0, 1),
              }}
            >
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>
                {config.label}
              </div>
              <div>m:{config.mass} d:{config.damping}</div>
              <div>k:{config.stiffness}</div>
            </div>
          </React.Fragment>
        );
      })}

      {/* Stretchy "SPRING" text */}
      <div
        style={{
          position: 'absolute',
          bottom: 140,
          width: '100%',
          textAlign: 'center',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 120,
          fontWeight: 900,
          color: '#ffffff',
          letterSpacing: '0.05em',
          transform: `translateX(${(1 - springTextProgress) * 400}px) scaleX(${0.3 + springTextProgress * 0.7})`,
          opacity: clamp((frame - 55) / 10, 0, 1),
          textShadow: `0 0 40px ${colors[0]}88, 0 0 80px ${colors[1]}44`,
        }}
      >
        SPRING
      </div>
    </AbsoluteFill>
  );
};
