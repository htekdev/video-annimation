import { describe, it, expect } from 'vitest';
import {
  hexToRgb, rgbToHex, rgbToCss, hslToCss,
  rgbToHsl, hslToRgb,
  lerpColor, lerpColorMulti, paletteColor,
  PALETTES,
} from '../../src/utils/colors';

describe('hexToRgb / rgbToHex', () => {
  it('converts hex to RGB', () => {
    expect(hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    expect(hexToRgb('#00ff00')).toEqual({ r: 0, g: 255, b: 0 });
    expect(hexToRgb('#0000ff')).toEqual({ r: 0, g: 0, b: 255 });
    expect(hexToRgb('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('handles hex without hash', () => {
    expect(hexToRgb('ff8800')).toEqual({ r: 255, g: 136, b: 0 });
  });

  it('converts RGB to hex', () => {
    expect(rgbToHex({ r: 255, g: 0, b: 0 })).toBe('#ff0000');
    expect(rgbToHex({ r: 0, g: 255, b: 0 })).toBe('#00ff00');
    expect(rgbToHex({ r: 0, g: 0, b: 255 })).toBe('#0000ff');
  });

  it('clamps out-of-range RGB values', () => {
    expect(rgbToHex({ r: 300, g: -10, b: 128 })).toBe('#ff0080');
  });

  it('roundtrips hex → RGB → hex', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#abcdef', '#123456'];
    for (const hex of colors) {
      expect(rgbToHex(hexToRgb(hex))).toBe(hex);
    }
  });
});

describe('rgbToCss / hslToCss', () => {
  it('formats RGB as CSS rgba', () => {
    expect(rgbToCss({ r: 255, g: 128, b: 0 })).toBe('rgba(255, 128, 0, 1)');
    expect(rgbToCss({ r: 100, g: 200, b: 50 }, 0.5)).toBe('rgba(100, 200, 50, 0.5)');
  });

  it('formats HSL as CSS hsla', () => {
    expect(hslToCss({ h: 180, s: 50, l: 60 })).toBe('hsla(180, 50%, 60%, 1)');
    expect(hslToCss({ h: 0, s: 100, l: 50 }, 0.8)).toBe('hsla(0, 100%, 50%, 0.8)');
  });
});

describe('hslToRgb / rgbToHsl', () => {
  it('converts known HSL values to RGB', () => {
    // Pure red: hsl(0, 100%, 50%)
    const red = hslToRgb({ h: 0, s: 100, l: 50 });
    expect(red.r).toBe(255);
    expect(red.g).toBe(0);
    expect(red.b).toBe(0);
  });

  it('converts achromatic (gray) HSL', () => {
    const gray = hslToRgb({ h: 0, s: 0, l: 50 });
    expect(gray.r).toBe(128);
    expect(gray.g).toBe(128);
    expect(gray.b).toBe(128);
  });

  it('roundtrips RGB → HSL → RGB', () => {
    const testCases = [
      { r: 255, g: 0, b: 0 },
      { r: 0, g: 255, b: 0 },
      { r: 0, g: 0, b: 255 },
      { r: 128, g: 128, b: 128 },
      { r: 200, g: 100, b: 50 },
    ];
    for (const rgb of testCases) {
      const hsl = rgbToHsl(rgb);
      const back = hslToRgb(hsl);
      expect(back.r).toBeCloseTo(rgb.r, 0);
      expect(back.g).toBeCloseTo(rgb.g, 0);
      expect(back.b).toBeCloseTo(rgb.b, 0);
    }
  });

  it('converts achromatic RGB to HSL with s=0', () => {
    const hsl = rgbToHsl({ r: 128, g: 128, b: 128 });
    expect(hsl.s).toBe(0);
  });
});

describe('lerpColor', () => {
  it('returns first color at t=0', () => {
    expect(lerpColor('#000000', '#ffffff', 0)).toBe('#000000');
  });

  it('returns second color at t=1', () => {
    expect(lerpColor('#000000', '#ffffff', 1)).toBe('#ffffff');
  });

  it('returns midpoint at t=0.5', () => {
    const mid = lerpColor('#000000', '#ffffff', 0.5);
    const rgb = hexToRgb(mid);
    expect(rgb.r).toBeCloseTo(128, 0);
    expect(rgb.g).toBeCloseTo(128, 0);
    expect(rgb.b).toBeCloseTo(128, 0);
  });

  it('interpolates color channels independently', () => {
    const result = lerpColor('#ff0000', '#0000ff', 0.5);
    const rgb = hexToRgb(result);
    expect(rgb.r).toBeCloseTo(128, 0);
    expect(rgb.g).toBe(0);
    expect(rgb.b).toBeCloseTo(128, 0);
  });
});

describe('lerpColorMulti', () => {
  it('returns first color at t=0', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff'];
    expect(lerpColorMulti(colors, 0)).toBe('#ff0000');
  });

  it('returns last color at t approaching 1', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff'];
    const result = lerpColorMulti(colors, 0.999);
    const rgb = hexToRgb(result);
    expect(rgb.b).toBeGreaterThan(200);
  });

  it('interpolates across segments', () => {
    const colors = ['#000000', '#ffffff', '#000000'];
    const mid = lerpColorMulti(colors, 0.25);
    const rgb = hexToRgb(mid);
    expect(rgb.r).toBeCloseTo(128, 0);
  });
});

describe('paletteColor', () => {
  it('returns a valid hex color', () => {
    const color = paletteColor('neonNight', 0.5);
    expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('returns first palette color at t=0', () => {
    const color = paletteColor('neonNight', 0);
    expect(color).toBe(PALETTES.neonNight[0].toLowerCase());
  });

  it('works for all palette names', () => {
    const names = Object.keys(PALETTES) as Array<keyof typeof PALETTES>;
    for (const name of names) {
      const color = paletteColor(name, 0.5);
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('clamps t to valid range', () => {
    // Should not throw for out-of-range values
    expect(() => paletteColor('fire', -1)).not.toThrow();
    expect(() => paletteColor('fire', 2)).not.toThrow();
  });
});
