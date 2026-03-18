import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
  interpolate,
} from 'remotion';
import { sampleTextPoints } from './TextSampler';

// ═══════════════════════════════════════════════════════
//  CONFIGURATION
// ═══════════════════════════════════════════════════════

const BRAND_NAME = 'htekdev';
const TEXT_PARTICLE_COUNT = 4000;
const AMBIENT_PARTICLE_COUNT = 400;

// Timeline phases (frames @ 60fps, total 720 = 12s)
const VOID_END = 90; // 0–1.5s   Dark void, ambient particles
const SWARM_END = 300; // 1.5–5s   Particle vortex rushing inward
const FORM_END = 450; // 5–7.5s   Text crystallization left→right
const REVEAL_END = 600; // 7.5–10s  Shockwave, lens flare, bloom
// 600–660: Hold with subtitle (10–11s)
// 660–720: Fade to black (11–12s)

type RGB = [number, number, number];

const PALETTE = {
  bg: [4, 8, 18] as RGB,
  cyan: [0, 240, 255] as RGB,
  blue: [51, 102, 255] as RGB,
  magenta: [255, 0, 170] as RGB,
  purple: [136, 51, 255] as RGB,
  white: [255, 255, 255] as RGB,
};

// ═══════════════════════════════════════════════════════
//  TYPES
// ═══════════════════════════════════════════════════════

interface Particle {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  delay: number; // frame when formation snap begins
  duration: number; // frames to reach target
  color: RGB;
  size: number;
  isAmbient: boolean;
  seed: number;
}

interface ParticleState {
  x: number;
  y: number;
  opacity: number;
  size: number;
  settled: boolean;
}

// ═══════════════════════════════════════════════════════
//  PURE UTILITIES
// ═══════════════════════════════════════════════════════

/** Deterministic PRNG (Park-Miller) */
function createRng(seed: number): () => number {
  let s = Math.max(1, seed | 0);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function rgba(c: Readonly<RGB>, a: number): string {
  return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
}

function lerpColor(a: Readonly<RGB>, b: Readonly<RGB>, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

// ═══════════════════════════════════════════════════════
//  PARTICLE GENERATION
// ═══════════════════════════════════════════════════════

function generateParticles(
  textPoints: { x: number; y: number }[],
  width: number,
  height: number,
): Particle[] {
  const rng = createRng(54321);
  const particles: Particle[] = [];
  const count = Math.min(TEXT_PARTICLE_COUNT, textPoints.length);

  // Text horizontal bounds for color gradient
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of textPoints) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
  }
  const textWidth = maxX - minX || 1;

  // Text particles — each assigned a target point on the text
  for (let i = 0; i < count; i++) {
    const target = textPoints[i];

    // Start far from center, distributed around frame edges
    const angle = rng() * Math.PI * 2;
    const distance = Math.max(width, height) * (0.65 + rng() * 0.6);

    // Color: gradient across text (cyan → blue → purple) + white/magenta accents
    const xNorm = (target.x - minX) / textWidth;
    let color: RGB;
    const roll = rng();
    if (roll < 0.08) {
      color = [...PALETTE.white];
    } else if (roll < 0.15) {
      color = [...PALETTE.magenta];
    } else if (xNorm < 0.5) {
      color = lerpColor(PALETTE.cyan, PALETTE.blue, xNorm * 2);
    } else {
      color = lerpColor(PALETTE.blue, PALETTE.purple, (xNorm - 0.5) * 2);
    }

    // Formation cascade: left-to-right with randomness
    const cascade = Math.floor(xNorm * 120 + rng() * 30);
    const delay = SWARM_END - 40 + cascade;
    const duration = 25 + Math.floor(rng() * 35);

    particles.push({
      startX: width / 2 + Math.cos(angle) * distance,
      startY: height / 2 + Math.sin(angle) * distance,
      targetX: target.x,
      targetY: target.y,
      delay,
      duration,
      color,
      size: 1.4 + rng() * 1.6,
      isAmbient: false,
      seed: Math.floor(rng() * 100000),
    });
  }

  // Ambient atmosphere particles (never join text, just float)
  for (let i = 0; i < AMBIENT_PARTICLE_COUNT; i++) {
    particles.push({
      startX: rng() * width,
      startY: rng() * height,
      targetX: 0,
      targetY: 0,
      delay: 0,
      duration: 0,
      color: rng() < 0.6 ? [...PALETTE.cyan] : [...PALETTE.blue],
      size: 0.5 + rng() * 1.2,
      isAmbient: true,
      seed: Math.floor(rng() * 100000),
    });
  }

  return particles;
}

// ═══════════════════════════════════════════════════════
//  PARTICLE STATE CALCULATOR (pure function of frame)
// ═══════════════════════════════════════════════════════

function getParticleState(
  p: Particle,
  frame: number,
  width: number,
  height: number,
): ParticleState {
  // Ambient: gentle floating with oscillation
  if (p.isAmbient) {
    const t = frame * 0.007;
    const x =
      p.startX +
      Math.sin(t + p.seed) * 80 +
      Math.cos(t * 0.6 + p.seed * 0.3) * 50;
    const y =
      p.startY + Math.cos(t * 0.8 + p.seed * 0.7) * 60;
    const opacity = 0.12 + 0.08 * Math.sin(frame * 0.025 + p.seed);
    return { x, y, opacity, size: p.size, settled: false };
  }

  // ── Phase 1: The Void ──
  if (frame < VOID_END) {
    const fade = Math.max(0, (frame - 40) / (VOID_END - 40));
    return {
      x: p.startX,
      y: p.startY,
      opacity: fade * 0.06,
      size: p.size * 0.4,
      settled: false,
    };
  }

  // ── Phase 2: The Swarm — spiral vortex inward ──
  if (frame < p.delay) {
    const swarmDuration = Math.max(1, p.delay - VOID_END);
    const progress = Math.min(1, (frame - VOID_END) / swarmDuration);
    const eased = easeInOutCubic(progress);

    const initAngle = Math.atan2(
      p.startY - height / 2,
      p.startX - width / 2,
    );
    const initDist = Math.sqrt(
      (p.startX - width / 2) ** 2 + (p.startY - height / 2) ** 2,
    );

    // Spiral: rotate while shrinking radius (1.5–2.4 rotations)
    const rotations = 1.5 + (p.seed % 10) * 0.1;
    const angle = initAngle + eased * Math.PI * 2 * rotations;
    const dist = initDist * (1 - eased * 0.72);

    return {
      x: width / 2 + Math.cos(angle) * dist,
      y: height / 2 + Math.sin(angle) * dist,
      opacity: 0.08 + eased * 0.55,
      size: p.size * (0.5 + eased * 0.5),
      settled: false,
    };
  }

  // ── Phase 3: Formation — snap to target with overshoot ──
  const formFrame = frame - p.delay;
  if (formFrame < p.duration) {
    const progress = Math.min(1, formFrame / p.duration);
    const eased = easeOutBack(progress);

    // Pre-formation position (end of spiral)
    const initAngle = Math.atan2(
      p.startY - height / 2,
      p.startX - width / 2,
    );
    const initDist = Math.sqrt(
      (p.startX - width / 2) ** 2 + (p.startY - height / 2) ** 2,
    );
    const rotations = 1.5 + (p.seed % 10) * 0.1;
    const preAngle = initAngle + Math.PI * 2 * rotations;
    const preDist = initDist * 0.28;
    const preX = width / 2 + Math.cos(preAngle) * preDist;
    const preY = height / 2 + Math.sin(preAngle) * preDist;

    return {
      x: preX + (p.targetX - preX) * eased,
      y: preY + (p.targetY - preY) * eased,
      opacity: 0.5 + 0.5 * progress,
      size: p.size,
      settled: false,
    };
  }

  // ── Phase 4+: Settled — gentle breathing pulse at target ──
  const settleTime = frame - (p.delay + p.duration);
  const pulse = 0.82 + 0.18 * Math.sin(settleTime * 0.05 + p.seed * 0.1);
  const sizePulse = 1 + 0.08 * Math.sin(settleTime * 0.04 + p.seed * 0.15);

  return {
    x: p.targetX,
    y: p.targetY,
    opacity: pulse,
    size: p.size * sizePulse,
    settled: true,
  };
}

// ═══════════════════════════════════════════════════════
//  CANVAS RENDERER
// ═══════════════════════════════════════════════════════

function renderCanvasFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number,
  particles: Particle[],
) {
  // ── Background ──
  ctx.fillStyle = `rgb(${PALETTE.bg[0]},${PALETTE.bg[1]},${PALETTE.bg[2]})`;
  ctx.fillRect(0, 0, width, height);

  // ── Nebula glow ──
  const nebPulse = 0.015 + 0.008 * Math.sin(frame * 0.01);

  const neb1 = ctx.createRadialGradient(
    width * 0.42, height * 0.45, 0,
    width * 0.42, height * 0.45, width * 0.45,
  );
  neb1.addColorStop(0, rgba(PALETTE.blue, nebPulse));
  neb1.addColorStop(0.5, rgba(PALETTE.purple, nebPulse * 0.3));
  neb1.addColorStop(1, 'transparent');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, width, height);

  const neb2 = ctx.createRadialGradient(
    width * 0.58, height * 0.42, 0,
    width * 0.58, height * 0.42, width * 0.3,
  );
  neb2.addColorStop(0, rgba(PALETTE.cyan, nebPulse * 0.4));
  neb2.addColorStop(1, 'transparent');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, width, height);

  // ── Formation sweep light (vertical bar sweeping left→right) ──
  if (frame >= SWARM_END - 20 && frame <= FORM_END + 20) {
    const sweepProg = (frame - (SWARM_END - 20)) / (FORM_END - SWARM_END + 40);
    const sweepX = width * 0.12 + sweepProg * width * 0.76;
    const edgeFade =
      sweepProg < 0.05
        ? sweepProg * 20
        : sweepProg > 0.95
          ? (1 - sweepProg) * 20
          : 1;
    const sg = ctx.createLinearGradient(sweepX - 100, 0, sweepX + 100, 0);
    sg.addColorStop(0, 'transparent');
    sg.addColorStop(0.5, rgba(PALETTE.cyan, 0.07 * edgeFade));
    sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg;
    ctx.fillRect(sweepX - 100, 0, 200, height);
  }

  // ── Text bloom (blurred glow beneath particles after formation) ──
  if (frame >= FORM_END) {
    const bloomIntensity = interpolate(
      frame,
      [FORM_END, FORM_END + 40],
      [0, 1],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    );
    const fontSize = Math.round(height * 0.25);
    const fontStr = `900 ${fontSize}px "Arial Black", Impact, Arial, sans-serif`;

    // Outer glow (heavy blur)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(25px)';
    ctx.fillStyle = rgba(PALETTE.cyan, 0.14 * bloomIntensity);
    ctx.font = fontStr;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BRAND_NAME, width / 2, height * 0.44);
    ctx.restore();

    // Inner glow (lighter blur)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(8px)';
    ctx.fillStyle = rgba(PALETTE.blue, 0.1 * bloomIntensity);
    ctx.font = fontStr;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BRAND_NAME, width / 2, height * 0.44);
    ctx.restore();
  }

  // ── Particles (additive blending for natural glow) ──
  ctx.globalCompositeOperation = 'lighter';

  for (const p of particles) {
    const state = getParticleState(p, frame, width, height);
    if (state.opacity < 0.01) continue;

    // Cull off-screen
    if (
      state.x < -60 ||
      state.x > width + 60 ||
      state.y < -60 ||
      state.y > height + 60
    )
      continue;

    // Motion trail (velocity-based line) for moving particles
    if (!p.isAmbient && frame > VOID_END && !state.settled) {
      const prev = getParticleState(p, Math.max(0, frame - 4), width, height);
      const dx = state.x - prev.x;
      const dy = state.y - prev.y;
      const speed = Math.sqrt(dx * dx + dy * dy);

      if (speed > 2) {
        const trailLen = Math.min(speed * 1.5, 45);
        const ang = Math.atan2(dy, dx);
        ctx.strokeStyle = rgba(p.color, state.opacity * 0.25);
        ctx.lineWidth = state.size * 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(state.x, state.y);
        ctx.lineTo(
          state.x - Math.cos(ang) * trailLen,
          state.y - Math.sin(ang) * trailLen,
        );
        ctx.stroke();
      }
    }

    // Glow halo (settled particles only — creates text bloom effect)
    if (state.settled && frame >= FORM_END) {
      ctx.fillStyle = rgba(p.color, state.opacity * 0.1);
      ctx.beginPath();
      ctx.arc(state.x, state.y, state.size * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core particle
    ctx.fillStyle = rgba(p.color, state.opacity * 0.85);
    ctx.beginPath();
    ctx.arc(state.x, state.y, state.size, 0, Math.PI * 2);
    ctx.fill();

    // Bright center highlight
    ctx.fillStyle = rgba(PALETTE.white, state.opacity * 0.45);
    ctx.beginPath();
    ctx.arc(state.x, state.y, state.size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'source-over';
}

// ═══════════════════════════════════════════════════════
//  COMPOSITION COMPONENT
// ═══════════════════════════════════════════════════════

export const CinematicLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender('Drawing cinematic logo'));

  // Sample text → point cloud (once)
  const textPoints = useMemo(
    () =>
      sampleTextPoints(BRAND_NAME, width, height, {
        fontSize: Math.round(height * 0.25),
        maxPoints: TEXT_PARTICLE_COUNT,
        yPosition: height * 0.44,
      }),
    [width, height],
  );

  // Generate deterministic particle array (once)
  const particles = useMemo(
    () => generateParticles(textPoints, width, height),
    [textPoints, width, height],
  );

  // Render canvas per frame
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) {
      continueRender(handle);
      return;
    }
    renderCanvasFrame(ctx, frame, width, height, particles);
    continueRender(handle);
  }, [frame, width, height, particles, handle]);

  // ── Overlay effects ──

  const fadeIn = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(frame, [660, 720], [1, 0], {
    extrapolateLeft: 'clamp',
  });
  const globalOpacity = fadeIn * fadeOut;

  // Center flash on formation complete
  const flash = interpolate(
    frame,
    [FORM_END, FORM_END + 6, FORM_END + 35],
    [0, 0.5, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Screen shake during flash
  const shakeIntensity = flash * 6;
  const shakeX = shakeIntensity * Math.sin(frame * 29.3);
  const shakeY = shakeIntensity * Math.cos(frame * 43.7);
  const shakeTransform =
    shakeIntensity > 0.01
      ? `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px)`
      : undefined;

  // Shockwave 1 (cyan)
  const sw1 = interpolate(frame, [FORM_END + 2, FORM_END + 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Shockwave 2 (magenta, delayed)
  const sw2 = interpolate(frame, [FORM_END + 12, FORM_END + 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Lens flare sweep
  const flareActive = frame >= FORM_END + 15 && frame <= REVEAL_END - 20;
  const flareX = interpolate(
    frame,
    [FORM_END + 15, REVEAL_END - 20],
    [-200, width + 200],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const flareOpacity = flareActive
    ? interpolate(
        frame,
        [FORM_END + 15, FORM_END + 50, REVEAL_END - 60, REVEAL_END - 20],
        [0, 0.85, 0.85, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
      )
    : 0;

  // Subtitle
  const subOpacity = interpolate(
    frame,
    [REVEAL_END - 20, REVEAL_END + 20, 655, 685],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#040812',
        opacity: globalOpacity,
        transform: shakeTransform,
      }}
    >
      {/* Canvas layer — all particle rendering */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      />

      {/* Center flash burst */}
      {flash > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 44%, rgba(0,240,255,1) 0%, rgba(51,102,255,0.3) 30%, transparent 60%)',
            opacity: flash,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Shockwave 1 — expanding cyan ring */}
      {sw1 > 0 && sw1 < 1 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '44%',
            transform: 'translate(-50%, -50%)',
            width: sw1 * width * 1.3,
            height: sw1 * width * 1.3,
            borderRadius: '50%',
            border: `2px solid ${rgba(PALETTE.cyan, 0.6 * (1 - sw1))}`,
            boxShadow: `0 0 30px ${rgba(PALETTE.cyan, 0.3 * (1 - sw1))}`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Shockwave 2 — expanding magenta ring */}
      {sw2 > 0 && sw2 < 1 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '44%',
            transform: 'translate(-50%, -50%)',
            width: sw2 * width * 0.9,
            height: sw2 * width * 0.9,
            borderRadius: '50%',
            border: `1.5px solid ${rgba(PALETTE.magenta, 0.45 * (1 - sw2))}`,
            boxShadow: `0 0 20px ${rgba(PALETTE.magenta, 0.2 * (1 - sw2))}`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Lens flare — horizontal light streak */}
      {flareOpacity > 0 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: flareX - 200,
              top: '41%',
              width: 400,
              height: 3,
              background:
                'linear-gradient(90deg, transparent, rgba(255,255,255,0.9) 30%, rgba(255,255,255,1) 50%, rgba(255,255,255,0.9) 70%, transparent)',
              filter: 'blur(1.5px)',
              opacity: flareOpacity,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: flareX - 100,
              top: '39%',
              width: 200,
              height: 80,
              background:
                'radial-gradient(ellipse, rgba(0,240,255,0.3), transparent 70%)',
              opacity: flareOpacity * 0.6,
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {/* Subtitle */}
      {subOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '58%',
            transform: 'translateX(-50%)',
            fontFamily: '"Courier New", "Fira Code", monospace',
            fontSize: 26,
            fontWeight: 400,
            color: rgba(PALETTE.cyan, subOpacity * 0.65),
            letterSpacing: 3,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {'// building the impossible'}
        </div>
      )}

      {/* Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 50%, transparent 35%, rgba(0,0,0,0.65) 100%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

// Exported for testing
export {
  createRng,
  easeOutExpo,
  easeInOutCubic,
  easeOutBack,
  generateParticles,
  getParticleState,
  lerpColor,
  rgba,
  VOID_END,
  SWARM_END,
  FORM_END,
  REVEAL_END,
  TEXT_PARTICLE_COUNT,
  AMBIENT_PARTICLE_COUNT,
};
export type { Particle, ParticleState, RGB };
