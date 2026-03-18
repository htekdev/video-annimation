import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { PALETTES } from '../../utils/colors';
import { clamp } from '../../utils/math';

const neonColors = PALETTES.neonNight;

const BAR_DATA = [
  { label: 'Mon', value: 0.6 },
  { label: 'Tue', value: 0.85 },
  { label: 'Wed', value: 0.45 },
  { label: 'Thu', value: 0.95 },
  { label: 'Fri', value: 0.7 },
  { label: 'Sat', value: 0.55 },
  { label: 'Sun', value: 0.8 },
];

const LINE_DATA = [0.2, 0.45, 0.35, 0.7, 0.55, 0.85, 0.6, 0.9, 0.75, 0.95];

const CHART_AREA = {
  bar: { x: 40, y: 120, w: 540, h: 480 },
  line: { x: 640, y: 120, w: 540, h: 480 },
  donut: { x: 1240, y: 120, w: 540, h: 480 },
};

export const DataVizCharts: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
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
        Data Visualization
      </div>

      {/* Bar Chart */}
      <BarChart frame={frame} fps={fps} area={CHART_AREA.bar} />

      {/* Line Chart */}
      <LineChart frame={frame} area={CHART_AREA.line} />

      {/* Donut Chart */}
      <DonutChart frame={frame} fps={fps} area={CHART_AREA.donut} />

      {/* Section labels */}
      {[
        { label: 'Weekly Activity', x: CHART_AREA.bar.x + CHART_AREA.bar.w / 2 },
        { label: 'Growth Trend', x: CHART_AREA.line.x + CHART_AREA.line.w / 2 },
        { label: 'Completion', x: CHART_AREA.donut.x + CHART_AREA.donut.w / 2 },
      ].map(({ label, x }) => (
        <div
          key={label}
          style={{
            position: 'absolute',
            top: 80,
            left: x,
            transform: 'translateX(-50%)',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 16,
            color: 'rgba(255,255,255,0.4)',
            opacity: titleOpacity,
          }}
        >
          {label}
        </div>
      ))}
    </AbsoluteFill>
  );
};

const BarChart: React.FC<{
  frame: number;
  fps: number;
  area: { x: number; y: number; w: number; h: number };
}> = ({ frame, fps, area }) => {
  const barWidth = (area.w - 40) / BAR_DATA.length - 10;
  const chartHeight = area.h - 60;

  return (
    <>
      {BAR_DATA.map((d, i) => {
        const delay = i * 6;
        const s = spring({
          frame: Math.max(0, frame - delay - 10),
          fps,
          config: { damping: 12, stiffness: 100, mass: 0.8 },
        });

        const barH = d.value * chartHeight * s;
        const x = area.x + 20 + i * (barWidth + 10);
        const y = area.y + chartHeight - barH;
        const color = neonColors[i % neonColors.length];

        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: barWidth,
                height: barH,
                background: `linear-gradient(180deg, ${color}, ${color}44)`,
                borderRadius: '4px 4px 0 0',
                boxShadow: `0 0 15px ${color}44`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: x,
                top: area.y + chartHeight + 8,
                width: barWidth,
                textAlign: 'center',
                fontFamily: 'monospace',
                fontSize: 12,
                color: 'rgba(255,255,255,0.4)',
              }}
            >
              {d.label}
            </div>
          </React.Fragment>
        );
      })}
      {/* Axis */}
      <div
        style={{
          position: 'absolute',
          left: area.x + 15,
          top: area.y + chartHeight,
          width: area.w - 30,
          height: 1,
          background: 'rgba(255,255,255,0.15)',
        }}
      />
    </>
  );
};

const LineChart: React.FC<{
  frame: number;
  area: { x: number; y: number; w: number; h: number };
}> = ({ frame, area }) => {
  const chartHeight = area.h - 60;
  const chartWidth = area.w - 40;
  const padding = 20;

  const points = LINE_DATA.map((v, i) => ({
    x: padding + (i / (LINE_DATA.length - 1)) * chartWidth,
    y: chartHeight - v * chartHeight,
  }));

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`)
    .join(' ');

  const totalLength = 2000;
  const drawProgress = clamp(frame / 90, 0, 1);
  const dashOffset = totalLength * (1 - drawProgress);

  return (
    <svg
      width={area.w}
      height={area.h}
      style={{ position: 'absolute', left: area.x, top: area.y }}
    >
      {/* Grid lines */}
      {[0.25, 0.5, 0.75].map((v) => (
        <line
          key={v}
          x1={padding}
          y1={chartHeight - v * chartHeight}
          x2={padding + chartWidth}
          y2={chartHeight - v * chartHeight}
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={1}
        />
      ))}
      {/* Axis */}
      <line
        x1={padding}
        y1={chartHeight}
        x2={padding + chartWidth}
        y2={chartHeight}
        stroke="rgba(255,255,255,0.15)"
        strokeWidth={1}
      />
      {/* Line */}
      <path
        d={pathD}
        fill="none"
        stroke={neonColors[0]}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={totalLength}
        strokeDashoffset={dashOffset}
      />
      {/* Area fill */}
      <path
        d={`${pathD} L${padding + chartWidth},${chartHeight} L${padding},${chartHeight} Z`}
        fill={`${neonColors[0]}15`}
        strokeDasharray={totalLength}
        strokeDashoffset={dashOffset}
      />
      {/* Data points */}
      {points.map((p, i) => {
        const pointOpacity = clamp((frame - 30 - i * 5) / 10, 0, 1);
        return (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={5}
            fill={neonColors[0]}
            opacity={pointOpacity}
            stroke="#0a0a1a"
            strokeWidth={2}
          />
        );
      })}
    </svg>
  );
};

const DonutChart: React.FC<{
  frame: number;
  fps: number;
  area: { x: number; y: number; w: number; h: number };
}> = ({ frame, fps, area }) => {
  const targetPercent = 75;
  const s = spring({
    frame: Math.max(0, frame - 15),
    fps,
    config: { damping: 20, stiffness: 60, mass: 1 },
  });

  const percent = targetPercent * s;
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const dashLength = (percent / 100) * circumference;
  const cx = area.w / 2;
  const cy = (area.h - 30) / 2;
  const displayNumber = Math.round(percent);

  return (
    <svg
      width={area.w}
      height={area.h}
      style={{ position: 'absolute', left: area.x, top: area.y }}
    >
      {/* Background ring */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth={24}
      />
      {/* Progress ring */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke={neonColors[2]}
        strokeWidth={24}
        strokeLinecap="round"
        strokeDasharray={`${dashLength} ${circumference}`}
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ filter: `drop-shadow(0 0 10px ${neonColors[2]}66)` }}
      />
      {/* Center number */}
      <text
        x={cx}
        y={cy + 8}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize={52}
        fontWeight={700}
        fill="#ffffff"
      >
        {displayNumber}%
      </text>
      <text
        x={cx}
        y={cy + 36}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize={14}
        fill="rgba(255,255,255,0.4)"
      >
        complete
      </text>
    </svg>
  );
};
