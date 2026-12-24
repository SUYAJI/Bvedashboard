// Colour sets for Blue's sphere and what its sheets do in each of Blue's states.

export type Rgb = [number, number, number];
export interface Tones {
  deep: Rgb;
  mid: Rgb;
  light: Rgb;
}

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Build deep, mid and light tones from one sector colour. */
const fromBase = (hex: string): Tones => {
  const base = hexToRgb(hex);
  return { deep: mix(base, [0.06, 0.05, 0.2], 0.42), mid: base, light: mix(base, [1, 1, 1], 0.4) };
};

export const PALETTES = {
  blue: { deep: hexToRgb('#161BD0'), mid: hexToRgb('#2E7DFF'), light: hexToRgb('#7FE3FF') },
  community: fromBase('#B67FD6'),
  entrepreneurship: fromBase('#7DAFD8'),
  agriculture: fromBase('#7FD683'),
  education: fromBase('#E1E589'),
  health: fromBase('#DBA67D'),
  manufacturing: fromBase('#DD7C7C'),
  technology: fromBase('#7F91D6'),
} satisfies Record<string, Tones>;

export type PaletteId = keyof typeof PALETTES;

export interface Motion {
  speed: number;
  amp: number;
  spread: number;
  wobble: number;
  glow: number;
  /** 0 or 1: whether the sheets pulse with a voice. */
  voice: number;
}

/** What the sheets do in each of Blue's states. */
export const STATES = {
  idle: { speed: 0.55, amp: 0.26, spread: 0.3, wobble: 0.012, glow: 0.55, voice: 0 },
  listening: { speed: 0.3, amp: 0.1, spread: 0.15, wobble: 0.02, glow: 0.85, voice: 0 },
  thinking: { speed: 1.7, amp: 0.34, spread: 0.36, wobble: 0.014, glow: 0.42, voice: 0 },
  speaking: { speed: 0.9, amp: 0.3, spread: 0.3, wobble: 0.02, glow: 0.7, voice: 1 },
} satisfies Record<string, Motion>;

export type OrbState = keyof typeof STATES;
