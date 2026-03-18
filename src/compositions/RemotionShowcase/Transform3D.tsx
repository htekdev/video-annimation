import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { clamp } from '../../utils/math';

const FACE_COLORS = [
  'linear-gradient(135deg, #00d4ff, #0080ff)',
  'linear-gradient(135deg, #7b2ff7, #5000b8)',
  'linear-gradient(135deg, #ff006e, #cc0058)',
  'linear-gradient(135deg, #ff8c00, #cc7000)',
  'linear-gradient(135deg, #00ff87, #00cc6b)',
  'linear-gradient(135deg, #f5c542, #c09a30)',
];

const CUBE_SIZE = 200;
const HALF = CUBE_SIZE / 2;

interface FaceStyle {
  transform: string;
  background: string;
}

function getCubeFaces(rotX: number, rotY: number): FaceStyle[] {
  return [
    {
      transform: `rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(${HALF}px)`,
      background: FACE_COLORS[0],
    },
    {
      transform: `rotateX(${rotX}deg) rotateY(${rotY + 180}deg) translateZ(${HALF}px)`,
      background: FACE_COLORS[1],
    },
    {
      transform: `rotateX(${rotX + 90}deg) rotateY(${rotY}deg) translateZ(${HALF}px)`,
      background: FACE_COLORS[2],
    },
    {
      transform: `rotateX(${rotX - 90}deg) rotateY(${rotY}deg) translateZ(${HALF}px)`,
      background: FACE_COLORS[3],
    },
    {
      transform: `rotateX(${rotX}deg) rotateY(${rotY + 90}deg) translateZ(${HALF}px)`,
      background: FACE_COLORS[4],
    },
    {
      transform: `rotateX(${rotX}deg) rotateY(${rotY - 90}deg) translateZ(${HALF}px)`,
      background: FACE_COLORS[5],
    },
  ];
}

const CARD_COUNT = 4;

export const Transform3D: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const rotX = frame * 1.2;
  const rotY = frame * 1.8;
  const faces = getCubeFaces(rotX, rotY);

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
        3D Transforms
      </div>

      {/* Flipping cards behind the cube */}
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
          gap: 80,
          perspective: 1200,
        }}
      >
        {Array.from({ length: CARD_COUNT }).map((_, i) => {
          const delay = i * 30;
          const cardFrame = Math.max(0, frame - delay);
          const flipDeg = (cardFrame * 2.5) % 360;
          const x = -450 + i * 300;
          const color = FACE_COLORS[i % FACE_COLORS.length];

          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `calc(50% + ${x}px)`,
                top: '50%',
                width: 160,
                height: 220,
                marginLeft: -80,
                marginTop: -110,
                borderRadius: 16,
                background: color,
                opacity: 0.25,
                transform: `rotateY(${flipDeg}deg)`,
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'visible',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            />
          );
        })}
      </div>

      {/* 3D Cube */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: CUBE_SIZE,
          height: CUBE_SIZE,
          marginLeft: -HALF,
          marginTop: -HALF,
          perspective: 800,
          perspectiveOrigin: '50% 50%',
        }}
      >
        <div
          style={{
            width: CUBE_SIZE,
            height: CUBE_SIZE,
            position: 'relative',
            transformStyle: 'preserve-3d',
          }}
        >
          {faces.map((face, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                width: CUBE_SIZE,
                height: CUBE_SIZE,
                background: face.background,
                transform: face.transform,
                border: '2px solid rgba(255,255,255,0.2)',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 24,
                fontWeight: 700,
                color: 'rgba(255,255,255,0.8)',
                backfaceVisibility: 'visible',
                boxShadow: 'inset 0 0 40px rgba(0,0,0,0.3)',
              }}
            >
              {i + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Subtle shadow under cube */}
      <div
        style={{
          position: 'absolute',
          top: 'calc(50% + 130px)',
          left: '50%',
          width: 200,
          height: 40,
          marginLeft: -100,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.4), transparent)',
          opacity: clamp(0.3 + Math.sin(frame * 0.05) * 0.2, 0, 1),
        }}
      />
    </AbsoluteFill>
  );
};
