import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import {
  easeInQuad,
  easeOutCubic,
  easeInOutExpo,
  easeOutElastic,
  easeOutBounce,
} from '../../utils/easing';
import { PALETTES } from '../../utils/colors';
import { clamp } from '../../utils/math';

type EasingFn = (t: number) => number;

const EASINGS: { name: string; fn: EasingFn }[] = [
  { name: 'linear', fn: (t: number) => t },
  { name: 'easeInQuad', fn: easeInQuad },
  { name: 'easeOutCubic', fn: easeOutCubic },
  { name: 'easeInOutExpo', fn: easeInOutExpo },
  { name: 'easeOutElastic', fn: easeOutElastic },
  { name: 'easeOutBounce', fn: easeOutBounce },
];

const auroraColors = PALETTES.aurora;

const ROW_HEIGHT = 130;
const TOP_OFFSET = 120;
const DOT_AREA_LEFT = 300;
const DOT_AREA_RIGHT = 1520;
const GRAPH_RIGHT_MARGIN = 1580;
const GRAPH_WIDTH = 280;
const GRAPH_HEIGHT = 60;

function buildCurvePath(fn: EasingFn, width: number, height: number): string {
  const steps = 50;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const val = clamp(fn(t), -0.2, 1.3);
    const x = t * width;
    const y = height - val * height;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points.join(' ');
}

export const InterpolationGallery: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const cycleLength = 180;
  const rawT = (frame % cycleLength) / cycleLength;
  const t = rawT < 0.5 ? rawT * 2 : 2 - rawT * 2;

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
        Interpolation
      </div>

      {EASINGS.map((easing, i) => {
        const y = TOP_OFFSET + i * ROW_HEIGHT;
        const easedT = clamp(easing.fn(t), -0.2, 1.3);
        const dotX = DOT_AREA_LEFT + easedT * (DOT_AREA_RIGHT - DOT_AREA_LEFT);
        const color = auroraColors[i % auroraColors.length];
        const rowOpacity = clamp((frame - i * 8) / 15, 0, 1);

        return (
          <React.Fragment key={easing.name}>
            {/* Track line */}
            <div
              style={{
                position: 'absolute',
                left: DOT_AREA_LEFT,
                top: y + 25,
                width: DOT_AREA_RIGHT - DOT_AREA_LEFT,
                height: 2,
                background: 'rgba(255,255,255,0.08)',
                opacity: rowOpacity,
              }}
            />

            {/* Easing name */}
            <div
              style={{
                position: 'absolute',
                left: 50,
                top: y + 10,
                fontFamily: 'monospace',
                fontSize: 16,
                color: 'rgba(255,255,255,0.6)',
                opacity: rowOpacity,
                width: 230,
              }}
            >
              {easing.name}
            </div>

            {/* Dot */}
            <div
              style={{
                position: 'absolute',
                left: dotX - 12,
                top: y + 14,
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: color,
                boxShadow: `0 0 16px ${color}88`,
                opacity: rowOpacity,
              }}
            />

            {/* Mini graph */}
            <svg
              width={GRAPH_WIDTH}
              height={GRAPH_HEIGHT}
              style={{
                position: 'absolute',
                left: GRAPH_RIGHT_MARGIN,
                top: y + 2,
                opacity: rowOpacity * 0.7,
              }}
            >
              {/* Baseline */}
              <line
                x1={0}
                y1={GRAPH_HEIGHT}
                x2={GRAPH_WIDTH}
                y2={GRAPH_HEIGHT}
                stroke="rgba(255,255,255,0.1)"
                strokeWidth={1}
              />
              <line
                x1={0}
                y1={0}
                x2={GRAPH_WIDTH}
                y2={0}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth={1}
              />
              {/* Curve */}
              <path
                d={buildCurvePath(easing.fn, GRAPH_WIDTH, GRAPH_HEIGHT)}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
              />
              {/* Current position dot */}
              <circle
                cx={t * GRAPH_WIDTH}
                cy={GRAPH_HEIGHT - clamp(easing.fn(t), -0.2, 1.3) * GRAPH_HEIGHT}
                r={4}
                fill={color}
              />
            </svg>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
