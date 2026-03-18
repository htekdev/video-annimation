import { clamp } from './math';

export function easeInQuad(t: number): number {
  return t * t;
}

export function easeOutQuad(t: number): number {
  return t * (2 - t);
}

export function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

export function easeInCubic(t: number): number {
  return t * t * t;
}

export function easeOutCubic(t: number): number {
  const t1 = t - 1;
  return t1 * t1 * t1 + 1;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
}

export function easeInExpo(t: number): number {
  return t === 0 ? 0 : Math.pow(2, 10 * (t - 1));
}

export function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function easeInOutExpo(t: number): number {
  if (t === 0) return 0;
  if (t === 1) return 1;
  if (t < 0.5) return Math.pow(2, 20 * t - 10) / 2;
  return (2 - Math.pow(2, -20 * t + 10)) / 2;
}

export function easeOutElastic(t: number): number {
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
}

export function easeOutBounce(t: number): number {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) { const t2 = t - 1.5 / 2.75; return 7.5625 * t2 * t2 + 0.75; }
  if (t < 2.5 / 2.75) { const t2 = t - 2.25 / 2.75; return 7.5625 * t2 * t2 + 0.9375; }
  const t2 = t - 2.625 / 2.75;
  return 7.5625 * t2 * t2 + 0.984375;
}

export function easeInBack(t: number): number {
  const s = 1.70158;
  return t * t * ((s + 1) * t - s);
}

export function easeOutBack(t: number): number {
  const s = 1.70158;
  const t1 = t - 1;
  return t1 * t1 * ((s + 1) * t1 + s) + 1;
}

export function cubicBezier(
  x1: number, y1: number, x2: number, y2: number,
): (t: number) => number {
  return (t: number) => {
    let low = 0;
    let high = 1;
    let mid = 0.5;
    for (let i = 0; i < 20; i++) {
      mid = (low + high) / 2;
      const x = 3 * (1 - mid) * (1 - mid) * mid * x1 +
                3 * (1 - mid) * mid * mid * x2 +
                mid * mid * mid;
      if (Math.abs(x - t) < 0.0001) break;
      if (x < t) low = mid;
      else high = mid;
    }
    mid = (low + high) / 2;
    return 3 * (1 - mid) * (1 - mid) * mid * y1 +
           3 * (1 - mid) * mid * mid * y2 +
           mid * mid * mid;
  };
}

export function springEasing(t: number, stiffness = 100, damping = 10): number {
  const exp = Math.exp(-damping * t * 0.1);
  const omega = Math.sqrt(stiffness) * 0.5;
  return 1 - exp * Math.cos(omega * t);
}

export function staggerProgress(
  progress: number, index: number, total: number, overlap = 0.5,
): number {
  const segmentDuration = 1 / (total * (1 - overlap) + overlap);
  const start = index * segmentDuration * (1 - overlap);
  const end = start + segmentDuration;
  return clamp((progress - start) / (end - start), 0, 1);
}
