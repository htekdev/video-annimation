import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
  interpolate,
} from 'remotion';

// ═══════════════════════════════════════════════════════
//  CONFIGURATION
// ═══════════════════════════════════════════════════════

const BRAND_NAME = 'htekdev';
const STAR_COUNT = 800;

type RGB = [number, number, number];

// Timeline (frames @ 60fps, 720 total = 12s)
const GLASS_FADE_START = 20;
const GLASS_FADE_END = 80;
const FILL_START = 100;
const FILL_DURATION = 380;
const FILL_CASCADE = 200; // left-to-right stagger
const SHIMMER_START = 510;
const SHIMMER_END = 600;

const PALETTE = {
  bg: [3, 6, 16] as RGB,
  liquidTop: [0, 210, 255] as RGB,
  liquidMid: [0, 110, 210] as RGB,
  liquidDeep: [8, 30, 110] as RGB,
  glass: [100, 170, 220] as RGB,
  star: [220, 245, 255] as RGB,
  surface: [140, 230, 255] as RGB,
  shimmer: [255, 255, 255] as RGB,
};

// ═══════════════════════════════════════════════════════
//  TYPES
// ═══════════════════════════════════════════════════════

interface TextConfig {
  font: string;
  fontSize: number;
  centerX: number;
  centerY: number;
  textTop: number;
  textBottom: number;
  textLeft: number;
  textRight: number;
}

interface StarParticle {
  x: number;
  y: number;
  size: number;
  twinkleFreq: number;
  twinklePhase: number;
  brightness: number;
  driftAmtX: number;
  driftAmtY: number;
  driftFreqX: number;
  driftFreqY: number;
}

// ═══════════════════════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════════════════════

function createRng(seed: number): () => number {
  let s = Math.max(1, seed | 0);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function rgba(c: Readonly<RGB>, a: number): string {
  return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
}

// ═══════════════════════════════════════════════════════
//  TEXT CONFIG & MASK
// ═══════════════════════════════════════════════════════

function computeTextConfig(width: number, height: number): TextConfig {
  const fontSize = Math.round(height * 0.25);
  const font = `900 ${fontSize}px "Arial Black", Impact, Arial, sans-serif`;

  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    ctx.font = font;
    const metrics = ctx.measureText(BRAND_NAME);
    return {
      font,
      fontSize,
      centerX: width / 2,
      centerY: height * 0.44,
      textTop: height * 0.44 - fontSize * 0.48,
      textBottom: height * 0.44 + fontSize * 0.32,
      textLeft: (width - metrics.width) / 2,
      textRight: (width + metrics.width) / 2,
    };
  } catch {
    const approxWidth = fontSize * 0.6 * BRAND_NAME.length;
    return {
      font,
      fontSize,
      centerX: width / 2,
      centerY: height * 0.44,
      textTop: height * 0.44 - fontSize * 0.48,
      textBottom: height * 0.44 + fontSize * 0.32,
      textLeft: (width - approxWidth) / 2,
      textRight: (width + approxWidth) / 2,
    };
  }
}

function createTextMask(
  width: number,
  height: number,
  config: TextConfig,
): Uint8Array | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.font = config.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BRAND_NAME, config.centerX, config.centerY);
    const data = ctx.getImageData(0, 0, width, height);
    const alpha = new Uint8Array(width * height);
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = data.data[i * 4 + 3];
    }
    return alpha;
  } catch {
    return null;
  }
}

function isInsideText(
  mask: Uint8Array | null,
  width: number,
  x: number,
  y: number,
): boolean {
  if (!mask) return true;
  const px = Math.round(x);
  const py = Math.round(y);
  if (px < 0 || px >= width || py < 0) return false;
  const idx = py * width + px;
  if (idx >= mask.length) return false;
  return mask[idx] > 128;
}

// ═══════════════════════════════════════════════════════
//  PARTICLE GENERATION
// ═══════════════════════════════════════════════════════

function generateStarParticles(
  mask: Uint8Array | null,
  maskWidth: number,
  config: TextConfig,
): StarParticle[] {
  const rng = createRng(98765);
  const particles: StarParticle[] = [];
  const { textLeft, textRight, textTop, textBottom } = config;

  let attempts = 0;
  while (particles.length < STAR_COUNT && attempts < STAR_COUNT * 30) {
    attempts++;
    const x = textLeft + rng() * (textRight - textLeft);
    const y = textTop + rng() * (textBottom - textTop);

    if (!isInsideText(mask, maskWidth, x, y)) continue;

    particles.push({
      x,
      y,
      size: 0.4 + rng() * 1.0,
      twinkleFreq: 0.015 + rng() * 0.05,
      twinklePhase: rng() * Math.PI * 2,
      brightness: 0.25 + rng() * 0.75,
      driftAmtX: 2 + rng() * 5,
      driftAmtY: 3 + rng() * 8,
      driftFreqX: 0.004 + rng() * 0.012,
      driftFreqY: 0.003 + rng() * 0.01,
    });
  }

  return particles;
}

// ═══════════════════════════════════════════════════════
//  WATER LEVEL (pure function of x and frame)
// ═══════════════════════════════════════════════════════

function getWaterLevel(
  x: number,
  frame: number,
  config: TextConfig,
): number {
  const { textLeft, textRight, textTop, textBottom } = config;
  const textWidth = textRight - textLeft;

  const xNorm = Math.max(0, Math.min(1, (x - textLeft) / textWidth));
  const delay = xNorm * FILL_CASCADE;
  const progress = Math.max(
    0,
    Math.min(1, (frame - FILL_START - delay) / (FILL_DURATION - FILL_CASCADE)),
  );
  const eased = easeInOutCubic(progress);

  const baseLevel = textBottom - (textBottom - textTop) * eased;

  // Wave distortion at the surface
  if (eased > 0.02 && eased < 0.98) {
    const w1 = Math.sin(x * 0.022 + frame * 0.055) * 2.2;
    const w2 = Math.sin(x * 0.05 + frame * 0.09) * 1.0;
    const w3 = Math.sin(x * 0.013 - frame * 0.035) * 1.5;
    return baseLevel + w1 + w2 + w3;
  }

  return baseLevel;
}

// ═══════════════════════════════════════════════════════
//  CANVAS RENDERER
// ═══════════════════════════════════════════════════════

function renderFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number,
  config: TextConfig,
  particles: StarParticle[],
  mask: Uint8Array | null,
  tempCanvas: HTMLCanvasElement | null,
) {
  // ── Background ──
  ctx.fillStyle = `rgb(${PALETTE.bg[0]},${PALETTE.bg[1]},${PALETTE.bg[2]})`;
  ctx.fillRect(0, 0, width, height);

  const bgGlow = ctx.createRadialGradient(
    width * 0.5, height * 0.44, 0,
    width * 0.5, height * 0.44, width * 0.35,
  );
  bgGlow.addColorStop(0, 'rgba(8, 20, 50, 0.15)');
  bgGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  // ── Reflection glow below text ──
  drawReflection(ctx, frame, config);

  // ── Liquid inside letter shapes ──
  if (frame >= FILL_START && tempCanvas) {
    drawLiquidInLetters(ctx, frame, width, height, config, tempCanvas);
  }

  // ── Glass letter outlines ──
  const glassOpacity = interpolate(
    frame,
    [GLASS_FADE_START, GLASS_FADE_END],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  if (glassOpacity > 0) {
    ctx.save();
    ctx.font = config.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = rgba(PALETTE.glass, glassOpacity * 0.35);
    ctx.lineWidth = 1.5;
    ctx.strokeText(BRAND_NAME, config.centerX, config.centerY);
    ctx.restore();
  }

  // ── Star particles (trapped in liquid) ──
  drawStars(ctx, frame, width, config, particles, mask);

  // ── Surface highlight line ──
  drawSurfaceHighlight(ctx, frame, config);

  // ── Shimmer sweep ──
  if (frame >= SHIMMER_START && frame <= SHIMMER_END) {
    drawShimmer(ctx, frame, config);
  }
}

function drawReflection(
  ctx: CanvasRenderingContext2D,
  frame: number,
  config: TextConfig,
) {
  const fillProgress = Math.max(
    0,
    Math.min(1, (frame - FILL_START) / FILL_DURATION),
  );
  if (fillProgress <= 0) return;

  const reflTop = config.textBottom + 15;
  const reflHeight = config.fontSize * 0.4;

  const grad = ctx.createLinearGradient(0, reflTop, 0, reflTop + reflHeight);
  grad.addColorStop(0, rgba(PALETTE.liquidMid, 0.06 * fillProgress));
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(
    config.textLeft - 20,
    reflTop,
    config.textRight - config.textLeft + 40,
    reflHeight,
  );
}

function drawLiquidInLetters(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number,
  config: TextConfig,
  tempCanvas: HTMLCanvasElement,
) {
  const tc = tempCanvas.getContext('2d');
  if (!tc) return;

  // Clear temp canvas
  tc.clearRect(0, 0, width, height);

  // Step 1: Draw text shape (defines the mask)
  tc.globalCompositeOperation = 'source-over';
  tc.fillStyle = '#ffffff';
  tc.font = config.font;
  tc.textAlign = 'center';
  tc.textBaseline = 'middle';
  tc.fillText(BRAND_NAME, config.centerX, config.centerY);

  // Step 2: Draw liquid only inside text
  tc.globalCompositeOperation = 'source-in';

  // Build wave-topped fill path
  tc.beginPath();
  tc.moveTo(0, height);
  for (let x = 0; x <= width; x += 2) {
    tc.lineTo(x, getWaterLevel(x, frame, config));
  }
  tc.lineTo(width, height);
  tc.closePath();

  // Liquid gradient (deep blue bottom → bright cyan surface)
  const liqGrad = tc.createLinearGradient(0, config.textTop, 0, config.textBottom);
  liqGrad.addColorStop(0, rgba(PALETTE.liquidTop, 0.85));
  liqGrad.addColorStop(0.4, rgba(PALETTE.liquidMid, 0.7));
  liqGrad.addColorStop(1, rgba(PALETTE.liquidDeep, 0.6));
  tc.fillStyle = liqGrad;
  tc.fill();

  // Step 3: Composite onto main canvas
  ctx.drawImage(tempCanvas, 0, 0);
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  config: TextConfig,
  particles: StarParticle[],
  mask: Uint8Array | null,
) {
  for (const p of particles) {
    // Gentle suspended drift
    const dx = Math.sin(frame * p.driftFreqX + p.twinklePhase) * p.driftAmtX;
    const dy = Math.sin(frame * p.driftFreqY + p.twinklePhase * 1.3) * p.driftAmtY;
    const px = p.x + dx;
    const py = p.y + dy;

    // Must stay inside letter shape
    if (!isInsideText(mask, width, px, py)) continue;

    // Must be submerged (below water level)
    const waterLevel = getWaterLevel(px, frame, config);
    if (py < waterLevel) continue;

    // Twinkle brightness
    const twinkle =
      0.3 + 0.7 * (0.5 + 0.5 * Math.sin(frame * p.twinkleFreq + p.twinklePhase));
    const alpha = p.brightness * twinkle;
    if (alpha < 0.05) continue;

    // Draw star — tiny and subtle
    ctx.fillStyle = rgba(PALETTE.star, alpha * 0.6);
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();

    // Bright center for larger stars
    if (alpha > 0.5 && p.size > 0.7) {
      ctx.fillStyle = rgba(PALETTE.shimmer, alpha * 0.35);
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSurfaceHighlight(
  ctx: CanvasRenderingContext2D,
  frame: number,
  config: TextConfig,
) {
  if (frame < FILL_START + 20) return;

  ctx.save();
  ctx.strokeStyle = rgba(PALETTE.surface, 0.25);
  ctx.lineWidth = 0.8;
  ctx.beginPath();

  let started = false;
  for (let x = Math.floor(config.textLeft); x <= config.textRight; x += 2) {
    const level = getWaterLevel(x, frame, config);
    if (level >= config.textBottom - 2) continue;

    if (!started) {
      ctx.moveTo(x, level);
      started = true;
    } else {
      ctx.lineTo(x, level);
    }
  }

  ctx.stroke();
  ctx.restore();
}

function drawShimmer(
  ctx: CanvasRenderingContext2D,
  frame: number,
  config: TextConfig,
) {
  const progress = (frame - SHIMMER_START) / (SHIMMER_END - SHIMMER_START);
  const shimmerX =
    config.textLeft + progress * (config.textRight - config.textLeft);
  const fadeEdge =
    progress < 0.1
      ? progress * 10
      : progress > 0.9
        ? (1 - progress) * 10
        : 1;

  const grad = ctx.createLinearGradient(shimmerX - 50, 0, shimmerX + 50, 0);
  grad.addColorStop(0, 'transparent');
  grad.addColorStop(0.5, rgba(PALETTE.shimmer, 0.1 * fadeEdge));
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(
    shimmerX - 50,
    config.textTop - 10,
    100,
    config.textBottom - config.textTop + 20,
  );
}

// ═══════════════════════════════════════════════════════
//  COMPONENT
// ═══════════════════════════════════════════════════════

export const NeonWaterLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender('Drawing neon water logo'));

  const config = useMemo(
    () => computeTextConfig(width, height),
    [width, height],
  );

  const textMask = useMemo(
    () => createTextMask(width, height, config),
    [width, height, config],
  );

  const particles = useMemo(
    () => generateStarParticles(textMask, width, config),
    [textMask, width, config],
  );

  // Reusable temp canvas for liquid compositing
  const tempCanvas = useMemo(() => {
    try {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      return c;
    } catch {
      return null;
    }
  }, [width, height]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) {
      continueRender(handle);
      return;
    }
    renderFrame(ctx, frame, width, height, config, particles, textMask, tempCanvas);
    continueRender(handle);
  }, [frame, width, height, config, particles, textMask, tempCanvas, handle]);

  const fadeIn = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(frame, [660, 720], [1, 0], {
    extrapolateLeft: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#030610', opacity: fadeIn * fadeOut }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      />
    </AbsoluteFill>
  );
};

// Exported for testing
export {
  createRng,
  easeInOutCubic,
  easeOutQuad,
  rgba,
  computeTextConfig,
  generateStarParticles,
  getWaterLevel,
  isInsideText,
  FILL_START,
  FILL_DURATION,
  FILL_CASCADE,
  STAR_COUNT,
  GLASS_FADE_START,
  GLASS_FADE_END,
};
export type { TextConfig, StarParticle, RGB };
