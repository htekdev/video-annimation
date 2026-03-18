import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { createRng, randomRange, vec, clamp, type Vector2D } from '../../utils/math';
import { paletteColor } from '../../utils/colors';

const WIDTH = 1920;
const HEIGHT = 1080;
const PARTICLE_COUNT = 600;
const GRAVITY = 0.15;
const TERMINAL_VELOCITY = 5;
const BOUNCE_DAMPING = -0.6;
const PLATFORMS = [600, 750, 900];
const SEED = 33;

interface RainDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  colorT: number;
  opacity: number;
}

interface RainInit {
  startX: number;
  windX: number;
  size: number;
  colorT: number;
  spawnDelay: number;
  cycleLength: number;
}

function buildInits(): RainInit[] {
  const rng = createRng(SEED);
  return Array.from({ length: PARTICLE_COUNT }, () => ({
    startX: rng() * WIDTH,
    windX: (rng() - 0.5) * 0.3,
    size: randomRange(rng, 1.5, 4),
    colorT: rng(),
    spawnDelay: Math.floor(rng() * 180),
    cycleLength: Math.floor(randomRange(rng, 200, 350)),
  }));
}

const inits = buildInits();

function simulateDrop(init: RainInit, age: number): RainDrop {
  let x = init.startX;
  let y = -10;
  let vx = init.windX;
  let vy = 0;

  for (let f = 0; f < age; f++) {
    vy = Math.min(vy + GRAVITY, TERMINAL_VELOCITY);
    y += vy;
    x += vx;

    for (const py of PLATFORMS) {
      if (y >= py && vy > 0) {
        y = py - (y - py);
        vy *= BOUNCE_DAMPING;
        vx *= 0.9;
        break;
      }
    }
  }

  const fadeStart = 0.75;
  const lifeRatio = clamp(age / 300, 0, 1);
  const opacity = lifeRatio > fadeStart
    ? 1 - (lifeRatio - fadeStart) / (1 - fadeStart)
    : clamp(age / 10, 0, 1);

  return { x, y, vx, vy, size: init.size, colorT: init.colorT, opacity };
}

function computeRainAtFrame(frame: number): RainDrop[] {
  const drops: RainDrop[] = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const init = inits[i];
    const elapsed = frame - init.spawnDelay;
    if (elapsed < 0) continue;

    const age = elapsed % init.cycleLength;
    const drop = simulateDrop(init, age);

    if (drop.y > HEIGHT + 50 || drop.opacity <= 0) continue;
    drops.push(drop);
  }

  return drops;
}

export const ParticleRain: React.FC = () => {
  const frame = useCurrentFrame();
  const drops = useMemo(() => computeRainAtFrame(frame), [frame]);

  const canvasRef = React.useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      for (const d of drops) {
        const color = paletteColor('fire', d.colorT);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = clamp(d.opacity, 0, 1);
        ctx.shadowBlur = d.size * 3;
        ctx.shadowColor = color;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    },
    [drops],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: WIDTH,
          height: HEIGHT,
        }}
      />
    </AbsoluteFill>
  );
};
