import React, { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { ParticleCanvas } from '../../components/particles/ParticleCanvas';
import { formationInitializer } from '../../components/particles/ParticleEngine';
import type { ParticleSystemConfig, ParticleForce } from '../../components/particles/types';
import { vec, createRng, type Vector2D } from '../../utils/math';
import { PALETTES } from '../../utils/colors';

const WIDTH = 1920;
const HEIGHT = 1080;

const LETTER_GRIDS: Record<string, string[]> = {
  D: [
    '####.',
    '#...#',
    '#...#',
    '#...#',
    '#...#',
    '#...#',
    '####.',
  ],
  E: [
    '#####',
    '#....',
    '#....',
    '####.',
    '#....',
    '#....',
    '#####',
  ],
  S: [
    '.####',
    '#....',
    '#....',
    '.###.',
    '....#',
    '....#',
    '####.',
  ],
  I: [
    '#####',
    '..#..',
    '..#..',
    '..#..',
    '..#..',
    '..#..',
    '#####',
  ],
  G: [
    '.###.',
    '#....',
    '#....',
    '#.##.',
    '#..#.',
    '#..#.',
    '.###.',
  ],
  N: [
    '#...#',
    '##..#',
    '##..#',
    '#.#.#',
    '#..##',
    '#..##',
    '#...#',
  ],
};

function computeTextTargets(text: string, totalParticles: number): Vector2D[] {
  const cellSize = 35;
  const letterGap = cellSize;
  const letterWidth = 5;
  const letterHeight = 7;

  const totalWidth =
    text.length * letterWidth * cellSize + (text.length - 1) * letterGap;
  const totalHeight = letterHeight * cellSize;
  const originX = (WIDTH - totalWidth) / 2;
  const originY = (HEIGHT - totalHeight) / 2;

  const filledCells: Vector2D[] = [];
  let offsetX = originX;

  for (const char of text) {
    const grid = LETTER_GRIDS[char];
    if (!grid) {
      offsetX += letterWidth * cellSize + letterGap;
      continue;
    }
    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        if (grid[row][col] === '#') {
          filledCells.push(
            vec(
              offsetX + col * cellSize + cellSize / 2,
              originY + row * cellSize + cellSize / 2,
            ),
          );
        }
      }
    }
    offsetX += letterWidth * cellSize + letterGap;
  }

  const rng = createRng(99);
  const targets: Vector2D[] = [];
  const particlesPerCell = Math.ceil(totalParticles / filledCells.length);

  for (const cell of filledCells) {
    for (let p = 0; p < particlesPerCell && targets.length < totalParticles; p++) {
      targets.push(
        vec(
          cell.x + (rng() - 0.5) * cellSize * 0.8,
          cell.y + (rng() - 0.5) * cellSize * 0.8,
        ),
      );
    }
  }

  return targets;
}

const PARTICLE_COUNT = 800;
const targets = computeTextTargets('DESIGN', PARTICLE_COUNT);
const colors = [...PALETTES.neonNight];
const initializer = formationInitializer(targets, colors);

const config: ParticleSystemConfig = {
  count: PARTICLE_COUNT,
  seed: 42,
  width: WIDTH,
  height: HEIGHT,
  attractionStrength: 0.15,
  attractionDamping: 0.08,
  maxSpeed: 12,
};

const forces: ParticleForce[] = [
  { type: 'attraction', strength: 0.15 },
  { type: 'drag', strength: 0.03 },
];

export const ParticleFormation: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <ParticleCanvas
        config={config}
        initializer={initializer}
        forces={forces}
        glowRadius={2}
        width={WIDTH}
        height={HEIGHT}
      />
    </AbsoluteFill>
  );
};
