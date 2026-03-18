import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { paletteColor } from '../../utils/colors';
import { clamp } from '../../utils/math';

const SHAPES = [
  {
    name: 'Circle',
    path: 'M 200,50 A 150,150 0 1,1 199.99,50 Z',
    viewBox: '0 0 400 400',
    center: { cx: 200, cy: 200 },
  },
  {
    name: 'Star',
    path: 'M 200,20 L 244,150 L 380,150 L 270,230 L 310,370 L 200,280 L 90,370 L 130,230 L 20,150 L 156,150 Z',
    viewBox: '0 0 400 400',
    center: { cx: 200, cy: 200 },
  },
  {
    name: 'Heart',
    path: 'M 200,360 C 60,260 0,180 0,120 C 0,40 60,0 120,0 C 160,0 190,20 200,60 C 210,20 240,0 280,0 C 340,0 400,40 400,120 C 400,180 340,260 200,360 Z',
    viewBox: '0 0 400 400',
    center: { cx: 200, cy: 180 },
  },
  {
    name: 'Infinity',
    path: 'M 200,200 C 200,120 280,80 320,120 C 360,160 360,240 320,280 C 280,320 200,280 200,200 C 200,120 120,80 80,120 C 40,160 40,240 80,280 C 120,320 200,280 200,200 Z',
    viewBox: '0 0 400 400',
    center: { cx: 200, cy: 200 },
  },
];

const SHAPE_DURATION = 60;
const TRANSITION_FRAMES = 15;

export const SVGMorphing: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const totalCycle = SHAPES.length * SHAPE_DURATION;
  const cycleFrame = frame % totalCycle;
  const currentIndex = Math.floor(cycleFrame / SHAPE_DURATION);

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
        SVG Animation
      </div>

      {/* Shape name */}
      <div
        style={{
          position: 'absolute',
          bottom: 100,
          width: '100%',
          textAlign: 'center',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 28,
          color: 'rgba(255,255,255,0.5)',
          letterSpacing: '0.1em',
        }}
      >
        {SHAPES[currentIndex].name}
      </div>

      {/* SVG shapes with crossfade and stroke animation */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 400,
          height: 400,
        }}
      >
        {SHAPES.map((shape, i) => {
          const shapeStart = i * SHAPE_DURATION;
          const shapeEnd = shapeStart + SHAPE_DURATION;
          const localFrame = cycleFrame - shapeStart;

          const fadeIn = interpolate(localFrame, [0, TRANSITION_FRAMES], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const fadeOut = interpolate(
            localFrame,
            [SHAPE_DURATION - TRANSITION_FRAMES, SHAPE_DURATION],
            [1, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
          );
          const opacity = Math.min(fadeIn, fadeOut);
          if (opacity <= 0) return null;

          const color = paletteColor('galaxy', i / SHAPES.length);

          const drawProgress = clamp(localFrame / (SHAPE_DURATION * 0.6), 0, 1);
          const totalLength = 2000;
          const dashOffset = totalLength * (1 - drawProgress);

          const fillOpacity = clamp((localFrame - SHAPE_DURATION * 0.4) / 30, 0, 0.3);

          const rotation = interpolate(localFrame, [0, SHAPE_DURATION], [0, 360], {
            extrapolateRight: 'clamp',
          });

          return (
            <svg
              key={i}
              viewBox={shape.viewBox}
              width={400}
              height={400}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                opacity,
                transform: `rotate(${rotation * 0.05}deg)`,
              }}
            >
              {/* Fill */}
              <path d={shape.path} fill={color} opacity={fillOpacity} />
              {/* Stroke draw-on */}
              <path
                d={shape.path}
                fill="none"
                stroke={color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={totalLength}
                strokeDashoffset={dashOffset}
              />
            </svg>
          );
        })}
      </div>

      {/* Small shape indicators at bottom */}
      <div
        style={{
          position: 'absolute',
          bottom: 50,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          gap: 20,
        }}
      >
        {SHAPES.map((_, i) => (
          <div
            key={i}
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background:
                i === currentIndex
                  ? paletteColor('galaxy', i / SHAPES.length)
                  : 'rgba(255,255,255,0.2)',
              transition: 'background 0.2s',
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
