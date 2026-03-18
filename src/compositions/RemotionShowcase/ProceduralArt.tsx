import React, { useMemo, useRef, useEffect } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { useNoise } from '../../hooks/useNoise';
import { paletteColor } from '../../utils/colors';
import { clamp, TAU } from '../../utils/math';
import { createRng, randomRange } from '../../utils/math';

const PARTICLE_COUNT = 500;
const WIDTH = 1920;
const HEIGHT = 1080;
const FIELD_SCALE = 0.003;

interface Particle {
  x: number;
  y: number;
}

function initParticles(count: number): Particle[] {
  const rng = createRng(123);
  return Array.from({ length: count }, () => ({
    x: randomRange(rng, 0, WIDTH),
    y: randomRange(rng, 0, HEIGHT),
  }));
}

export const ProceduralArt: React.FC = () => {
  const frame = useCurrentFrame();
  const noise = useNoise({ seed: 77, scale: FIELD_SCALE, speed: 0.008 });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const initialParticles = useMemo(() => initParticles(PARTICLE_COUNT), []);

  const particles = useMemo(() => {
    const ps = initialParticles.map((p) => ({ ...p }));
    const steps = Math.min(frame, 300);
    const speed = 3;

    for (let step = 0; step < steps; step++) {
      for (const p of ps) {
        const n = noise.raw(p.x * FIELD_SCALE + step * 0.008, p.y * FIELD_SCALE + step * 0.006);
        const angle = n * TAU * 2;
        p.x += Math.cos(angle) * speed;
        p.y += Math.sin(angle) * speed;

        if (p.x < 0) p.x += WIDTH;
        if (p.x > WIDTH) p.x -= WIDTH;
        if (p.y < 0) p.y += HEIGHT;
        if (p.y > HEIGHT) p.y -= HEIGHT;
      }
    }
    return ps;
  }, [frame, initialParticles, noise]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = 'rgba(10, 10, 26, 0.15)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (const p of particles) {
      const n = noise.raw(p.x * FIELD_SCALE, p.y * FIELD_SCALE);
      const angle = n * TAU * 2;
      const normalizedAngle = ((angle % TAU) + TAU) % TAU;
      const colorT = normalizedAngle / TAU;
      const color = paletteColor('aurora', colorT);

      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5, 0, TAU);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.7;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }, [frame, particles, noise]);

  return (
    <AbsoluteFill>
      {/* Dark base */}
      <div
        style={{
          position: 'absolute',
          width: WIDTH,
          height: HEIGHT,
          background: '#0a0a1a',
        }}
      />

      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />

      {/* Flow field grid overlay (subtle) */}
      <svg
        width={WIDTH}
        height={HEIGHT}
        style={{ position: 'absolute', top: 0, left: 0, opacity: 0.06 }}
      >
        {Array.from({ length: 20 }).map((_, row) =>
          Array.from({ length: 35 }).map((_, col) => {
            const x = col * 56 + 28;
            const y = row * 56 + 28;
            const n = noise.raw(x * FIELD_SCALE, y * FIELD_SCALE);
            const angle = n * TAU * 2;
            const len = 18;
            const x2 = x + Math.cos(angle) * len;
            const y2 = y + Math.sin(angle) * len;

            return (
              <line
                key={`${row}-${col}`}
                x1={x}
                y1={y}
                x2={x2}
                y2={y2}
                stroke="white"
                strokeWidth={1}
                opacity={clamp(frame / 60, 0, 1)}
              />
            );
          }),
        )}
      </svg>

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
        Procedural Generation
      </div>
    </AbsoluteFill>
  );
};
