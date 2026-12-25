// One set of line glyphs, drawn at a single weight on a 24 unit grid.
import type { CSSProperties } from 'react';

const GLYPHS = {
  // The three signals, and controls
  have: 'M12 14V4M7.500 8.500 12 4l4.500 4.500M4.500 15.500v4h15v-4',
  want: 'M12 4v10M7.500 9.500 12 14l4.500-4.500M4.500 15.500v4h15v-4',
  agree: 'M4.500 12.500l4.500 4.500 10.500-10.500',
  play: 'M8 5.500v13l10.500-6.500z',
  pause: 'M8 5v14M16 5v14',
  send: 'M4 12 20 4.500l-5 15.500-3.500-6.500z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
};

export type GlyphName = keyof typeof GLYPHS;

export function Glyph({
  name,
  size = 20,
  stroke = 1.4,
  style,
  className,
}: {
  name: GlyphName;
  size?: number;
  stroke?: number;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
      className={className}
    >
      <path d={GLYPHS[name]} />
    </svg>
  );
}
