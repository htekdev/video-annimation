import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import type { Particle, ParticleSystemConfig, ParticleForce, ParticleInitializer } from './types';
import { computeParticlesAtFrame, findConnections } from './ParticleEngine';

interface ParticleCanvasProps {
  config: ParticleSystemConfig;
  initializer: ParticleInitializer;
  forces: ParticleForce[];
  forceModifier?: (forces: ParticleForce[], frame: number) => ParticleForce[];
  /** Draw connections between nearby particles */
  showConnections?: boolean;
  connectionColor?: string;
  /** Glow effect radius multiplier */
  glowRadius?: number;
  /** Custom render function per particle */
  renderParticle?: (ctx: CanvasRenderingContext2D, particle: Particle) => void;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({
  config,
  initializer,
  forces,
  forceModifier,
  showConnections = false,
  connectionColor = 'rgba(0, 212, 255, 0.3)',
  glowRadius = 0,
  renderParticle,
  width = 1920,
  height = 1080,
  style,
}) => {
  const frame = useCurrentFrame();

  const particles = useMemo(
    () => computeParticlesAtFrame(config, initializer, forces, frame, forceModifier),
    [config, initializer, forces, frame, forceModifier],
  );

  const connections = useMemo(
    () => showConnections ? findConnections(particles, config.connectionDistance ?? 150) : [],
    [showConnections, particles, config.connectionDistance],
  );

  const canvasRef = React.useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, width, height);

      // Draw connections
      if (showConnections && connections.length > 0) {
        for (const conn of connections) {
          const a = particles[conn.a];
          const b = particles[conn.b];
          ctx.beginPath();
          ctx.moveTo(a.position.x, a.position.y);
          ctx.lineTo(b.position.x, b.position.y);
          ctx.strokeStyle = connectionColor.replace(
            /[\d.]+\)$/,
            `${conn.opacity * 0.4})`,
          );
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }

      // Draw particles
      for (const p of particles) {
        if (p.opacity <= 0) continue;

        if (renderParticle) {
          renderParticle(ctx, p);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.position.x, p.position.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;

        if (glowRadius > 0) {
          ctx.shadowBlur = p.size * glowRadius;
          ctx.shadowColor = p.color;
        }

        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      }
    },
    [particles, connections, width, height, showConnections, connectionColor, glowRadius, renderParticle],
  );

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width,
        height,
        ...style,
      }}
    />
  );
};
