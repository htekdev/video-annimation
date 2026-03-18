import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { clamp, lerp } from '../../utils/math';

const BAR_COUNT = 64;
const CENTER_X = 960;
const CENTER_Y = 500;
const BAR_WIDTH = 8;
const BAR_GAP = 4;
const MAX_BAR_HEIGHT = 300;
const RING_COUNT = 5;

function simulateFFT(index: number, frame: number, total: number): number {
  const normalizedIndex = index / total;
  const freq1 = Math.sin(normalizedIndex * Math.PI * 3 + frame * 0.08) * 0.5 + 0.5;
  const freq2 = Math.sin(normalizedIndex * Math.PI * 7 - frame * 0.12) * 0.3 + 0.3;
  const freq3 = Math.sin(normalizedIndex * Math.PI * 13 + frame * 0.05) * 0.2 + 0.2;
  const bass = Math.max(0, 1 - normalizedIndex * 3) * (Math.sin(frame * 0.15) * 0.3 + 0.7);
  const combined = (freq1 + freq2 + freq3 + bass) / 2;
  return clamp(combined, 0.05, 1);
}

function heightToColor(height: number): string {
  const r = Math.round(lerp(60, 255, height));
  const g = Math.round(lerp(120, 40, height));
  const b = Math.round(lerp(255, 180, height));
  return `rgb(${r},${g},${b})`;
}

export const AudioWaveform: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const totalWidth = BAR_COUNT * (BAR_WIDTH + BAR_GAP);
  const startX = CENTER_X - totalWidth / 2;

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
          zIndex: 10,
        }}
      >
        Audio Visualization
      </div>

      {/* Pulsing rings */}
      {Array.from({ length: RING_COUNT }).map((_, i) => {
        const ringFrame = (frame + i * 30) % 150;
        const ringProgress = ringFrame / 150;
        const radius = 80 + ringProgress * 400;
        const opacity = (1 - ringProgress) * 0.15;

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: CENTER_X - radius,
              top: CENTER_Y - radius,
              width: radius * 2,
              height: radius * 2,
              borderRadius: '50%',
              border: '1px solid rgba(120, 80, 255, 0.4)',
              opacity,
            }}
          />
        );
      })}

      {/* Frequency bars */}
      {Array.from({ length: BAR_COUNT }).map((_, i) => {
        const height = simulateFFT(i, frame, BAR_COUNT) * MAX_BAR_HEIGHT;
        const x = startX + i * (BAR_WIDTH + BAR_GAP);
        const y = CENTER_Y - height / 2;
        const color = heightToColor(height / MAX_BAR_HEIGHT);

        const barOpacity = clamp((frame - i * 0.5) / 20, 0, 1);

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: BAR_WIDTH,
              height,
              borderRadius: BAR_WIDTH / 2,
              background: `linear-gradient(180deg, ${color}, ${color}44)`,
              opacity: barOpacity,
              boxShadow: `0 0 8px ${color}33`,
            }}
          />
        );
      })}

      {/* Center glow */}
      <div
        style={{
          position: 'absolute',
          left: CENTER_X - 150,
          top: CENTER_Y - 150,
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(120, 80, 255, 0.15), transparent)',
          pointerEvents: 'none',
        }}
      />

      {/* Reflection below */}
      <div
        style={{
          position: 'absolute',
          left: startX,
          top: CENTER_Y + MAX_BAR_HEIGHT / 2 + 20,
          width: totalWidth,
          height: 60,
          background: 'linear-gradient(180deg, rgba(120, 80, 255, 0.08), transparent)',
          borderRadius: '0 0 20px 20px',
        }}
      />
    </AbsoluteFill>
  );
};
