export interface TextPoint {
  x: number;
  y: number;
}

/**
 * Samples pixel positions from text rendered on an offscreen canvas.
 * Used to create target positions for the particle swarm effect.
 * Returns array of {x, y} coordinates where the text has filled pixels.
 */
export function sampleTextPoints(
  text: string,
  canvasWidth: number,
  canvasHeight: number,
  options: {
    fontSize?: number;
    fontFamily?: string;
    sampleStep?: number;
    maxPoints?: number;
    yPosition?: number;
  } = {},
): TextPoint[] {
  const {
    fontSize = Math.round(canvasHeight * 0.25),
    fontFamily = '"Arial Black", Impact, Arial, sans-serif',
    sampleStep = 3,
    maxPoints = 4000,
    yPosition = canvasHeight * 0.44,
  } = options;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvasWidth / 2, yPosition);

    const imageData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
    const points: TextPoint[] = [];

    for (let y = 0; y < canvasHeight; y += sampleStep) {
      for (let x = 0; x < canvasWidth; x += sampleStep) {
        const i = (y * canvasWidth + x) * 4;
        if (imageData.data[i + 3] > 128) {
          points.push({ x, y });
        }
      }
    }

    if (points.length <= maxPoints) return points;

    // Deterministic subsampling
    const step = points.length / maxPoints;
    const result: TextPoint[] = [];
    for (let i = 0; i < maxPoints; i++) {
      result.push(points[Math.floor(i * step)]);
    }
    return result;
  } catch {
    return [];
  }
}
