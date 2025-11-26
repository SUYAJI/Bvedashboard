/**
 * Application-wide constants for consistency and maintainability
 */

// Z-Index Scale
export const Z_INDEX = {
  base: 0,
  dropdown: 40,
  sticky: 50,
  modal: 60,
  popover: 70,
  tooltip: 80,
  toast: 90,
} as const;

// Touch Target Sizes (minimum 44px for accessibility)
export const TOUCH_TARGET = {
  small: 44, // 44px minimum
  medium: 48,
  large: 56,
} as const;

// Breakpoints (matching Tailwind defaults)
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

// Animation Durations
export const DURATION = {
  fast: 150,
  normal: 300,
  slow: 500,
} as const;

// Color Mappings for Dynamic Content
export const COLOR_CLASSES = {
  cyan: {
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
    text: 'text-cyan-400',
    indicator: 'bg-cyan-400',
  },
  blue: {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    text: 'text-blue-400',
    indicator: 'bg-blue-400',
  },
  emerald: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    text: 'text-emerald-400',
    indicator: 'bg-emerald-400',
  },
  purple: {
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
    text: 'text-purple-400',
    indicator: 'bg-purple-400',
  },
  pink: {
    bg: 'bg-pink-500/10',
    border: 'border-pink-500/20',
    text: 'text-pink-400',
    indicator: 'bg-pink-400',
  },
} as const;

export type ColorKey = keyof typeof COLOR_CLASSES;
