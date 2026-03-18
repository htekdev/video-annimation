import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { ParticleCanvas } from '../../components/particles/ParticleCanvas';
import {
  formationInitializer,
  explosionInitializer,
  computeParticlesAtFrame,
} from '../../components/particles/ParticleEngine';
import type {
  ParticleSystemConfig,
  ParticleForce,
  ParticleInitializer,
  Particle,
} from '../../components/particles/types';
import { LensFlare } from '../../components/effects/LensFlare';
import { vec, clamp, type Vector2D } from '../../utils/math';
import { easeOutCubic } from '../../utils/easing';

const ELECTRIC_BLUE = '#00d4ff';
const HOT_PINK = '#ff006e';
const COLORS = [ELECTRIC_BLUE, '#7b2ff7', HOT_PINK, '#ffffff'];

const CENTER_X = 960;
const CENTER_Y = 540;

/**
 * Generate target positions forming a stylized "V" logo shape.
 * Points are distributed along two angled lines meeting at the bottom.
 */
function generateVTargets(count: number): Vector2D[] {
  const targets: Vector2D[] = [];
  const halfCount = Math.floor(count / 2);
  const vHeight = 300;
  const vWidth = 260;
  const topY = CENTER_Y - vHeight / 2;
  const bottomY = CENTER_Y + vHeight / 2;

  for (let i = 0; i < halfCount; i++) {
    const t = i / (halfCount - 1);
    // Left stroke of V
    targets.push(vec(
      CENTER_X - vWidth * (1 - t),
      topY + (bottomY - topY) * t,
    ));
  }
  for (let i = 0; i < count - halfCount; i++) {
    const t = i / (count - halfCount - 1);
    // Right stroke of V
    targets.push(vec(
      CENTER_X + vWidth * t,
      bottomY - (bottomY - topY) * t,
    ));
  }

  return targets;
}

interface LogoRevealProps {
  startFrame?: number;
  duration?: number;
}

export const LogoReveal: React.FC<LogoRevealProps> = ({
  startFrame = 0,
  duration = 120,
}) => {
  const frame = useCurrentFrame();
  const relFrame = frame - startFrame;
  const progress = clamp(relFrame / duration, 0, 1);

  const particleCount = 200;
  const vTargets = useMemo(() => generateVTargets(particleCount), []);

  // Phase 1: Explosion (frames 0–40) — particles burst outward
  // Phase 2: Formation (frames 40–100) — particles magnetically reassemble into V
  // Phase 3: Hold (frames 100–120) — logo glows at peak
  const explosionEnd = 0.33;
  const formationEnd = 0.85;

  const isExplosionPhase = progress < explosionEnd;

  const config: ParticleSystemConfig = useMemo(() => ({
    count: particleCount,
    seed: 777,
    width: 1920,
    height: 1080,
    drag: isExplosionPhase ? 0.01 : 0.04,
    attractionStrength: 0,
    attractionDamping: 0.15,
    maxSpeed: isExplosionPhase ? 25 : 12,
    wrapEdges: false,
    connectionDistance: 120,
  }), [isExplosionPhase]);

  const initializer: ParticleInitializer = useMemo(() => {
    if (isExplosionPhase) {
      return explosionInitializer(vec(CENTER_X, CENTER_Y), 3, 18, COLORS);
    }
    return formationInitializer(vTargets, COLORS);
  }, [isExplosionPhase, vTargets]);

  const forces: ParticleForce[] = useMemo(() => {
    if (isExplosionPhase) {
      return [
        { type: 'drag', strength: 0.02 },
      ];
    }
    return [
      { type: 'attraction', strength: 1.8 },
      { type: 'drag', strength: 0.06 },
    ];
  }, [isExplosionPhase]);

  // Glow intensifies as logo forms
  const formationProgress = clamp(
    (progress - explosionEnd) / (formationEnd - explosionEnd),
    0,
    1,
  );
  const glowIntensity = easeOutCubic(formationProgress);
  const glowOpacity = 0.2 + glowIntensity * 0.6;

  // LensFlare sweeps at peak formation
  const flareTriggerFrame = startFrame + Math.floor(duration * 0.7);

  return (
    <AbsoluteFill style={{ backgroundColor: 'transparent' }}>
      {/* Ambient center glow that builds as V forms */}
      <div
        style={{
          position: 'absolute',
          left: CENTER_X - 300,
          top: CENTER_Y - 300,
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${ELECTRIC_BLUE}${Math.round(glowOpacity * 40).toString(16).padStart(2, '0')} 0%, transparent 70%)`,
          filter: `blur(${40 + glowIntensity * 30}px)`,
          opacity: glowOpacity,
          mixBlendMode: 'screen',
        }}
      />

      <ParticleCanvas
        config={config}
        initializer={initializer}
        forces={forces}
        showConnections={!isExplosionPhase}
        connectionColor="rgba(0, 212, 255, 0.25)"
        glowRadius={3 + glowIntensity * 5}
      />

      {/* Logo V outline that fades in as particles settle */}
      {formationProgress > 0.5 && (
        <svg
          width={1920}
          height={1080}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            opacity: clamp((formationProgress - 0.5) * 2, 0, 0.3),
            mixBlendMode: 'screen',
          }}
        >
          <polyline
            points={`${CENTER_X - 260},${CENTER_Y - 150} ${CENTER_X},${CENTER_Y + 150} ${CENTER_X + 260},${CENTER_Y - 150}`}
            fill="none"
            stroke={ELECTRIC_BLUE}
            strokeWidth={2}
            filter="url(#vGlow)"
          />
          <defs>
            <filter id="vGlow">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>
        </svg>
      )}

      <LensFlare
        x={CENTER_X}
        y={CENTER_Y}
        color={ELECTRIC_BLUE}
        size={800}
        startFrame={flareTriggerFrame}
        duration={35}
        sweep
        intensity={1.2}
      />
    </AbsoluteFill>
  );
};
