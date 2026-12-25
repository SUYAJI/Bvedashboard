// One set of line glyphs, drawn at a single weight on a 24 unit grid.
import type { CSSProperties } from 'react';

const c = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const GLYPHS: Record<string, string> = {
  // The eight portals
  learn: 'M3 19.500h4.500v-4h4.500v-4h4.500v-4H21M16.500 4l4.500 3.500-4.500 3.500',
  connections: `${c(6.5, 12, 3)}${c(17.5, 12, 3)}M9.500 12h5`,
  networks: `${c(12, 12, 2)}${c(12, 12, 5.5)}${c(12, 12, 9)}`,
  creator: 'M9.500 4.500h5v8a2.500 2.500 0 0 1-5 0zM6 11.500a6 6 0 0 0 12 0M12 17.500v3M8.500 20.500h7',
  resources: 'M12 21v-9M12 12 6.500 7M12 12l5.500-5M12 15.500 8 12.500M12 15.500l4-3M12 12V3.500',
  projects: 'M3.500 15.500h7.500v5H3.500zM13 15.500h7.500v5H13zM8 9h8v5H8zM12 3.500v4',
  marketplace: 'M4 8.500h14.500M15 5l3.500 3.500L15 12M20 15.500H5.500M9 12l-3.500 3.500L9 19',
  focus: `${c(12, 12, 8.5)}${c(12, 12, 4)}M12 1.500v3.500M12 19v3.500M1.500 12H5M19 12h3.500`,
  // The three signals, and controls
  have: 'M12 14V4M7.500 8.500 12 4l4.500 4.500M4.500 15.500v4h15v-4',
  want: 'M12 4v10M7.500 9.500 12 14l4.500-4.500M4.500 15.500v4h15v-4',
  agree: 'M4.500 12.500l4.500 4.500 10.500-10.500',
  play: 'M8 5.500v13l10.500-6.500z',
  pause: 'M8 5v14M16 5v14',
  send: 'M4 12 20 4.500l-5 15.500-3.500-6.500z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
};

export function Glyph({
  name,
  size = 20,
  stroke = 1.4,
  style,
  className,
}: {
  name: string;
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
      <path d={GLYPHS[name] ?? GLYPHS.networks} />
    </svg>
  );
}
