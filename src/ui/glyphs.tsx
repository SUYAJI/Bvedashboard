// One set of line glyphs, drawn at a single weight on a 24 unit grid.
import type { CSSProperties } from 'react';

const c = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

export const GLYPHS: Record<string, string> = {
  // The nine Blueprint DNA roles
  Builder: 'M3.5 20.5h17M6 20.5V11l6-5.5 6 5.5v9.5M10 20.5v-5h4v5',
  Developer: 'M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15',
  Designer: `M4 4h9.5v9.5H4z${c(14.5, 14.5, 5.5)}`,
  Storyteller: 'M3 6.5c3-1.6 6-1.6 9 0 3-1.6 6-1.6 9 0v11.5c-3-1.6-6-1.6-9 0-3-1.6-6-1.6-9 0zM12 6.5V18',
  Communicator: 'M3.5 5h11.5v8H9l-3 3v-3H3.5zM17.5 9.5h3v8h-2v3l-3-3h-4.5',
  Connector: `${c(6, 6.5, 2.3)}${c(18, 6.5, 2.3)}${c(12, 18, 2.3)}M8.3 6.5h7.4M7.1 8.6l3.8 7.3M16.9 8.6l-3.8 7.3`,
  'Creative Orchestrator': `${c(12, 12, 2.6)}M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M18.4 5.6l-2.9 2.9M8.5 15.5l-2.9 2.9`,
  Visionary: `M2.5 12c2.8-4.7 6-7 9.5-7s6.700 2.300 9.500 7c-2.800 4.700-6 7-9.500 7s-6.700-2.300-9.500-7z${c(12, 12, 2.8)}`,
  Perfector: 'M12 3l9 9-9 9-9-9zM8.3 12.2l2.600 2.600 4.800-5.200',
  // The four kinds of hub
  kitchen:
    'M5 10.500h14v5.500a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM2.500 10.500h19M9.500 7c0-1.300 1.200-1.300 1.200-2.600M14 7c0-1.300 1.200-1.300 1.200-2.600',
  cohouse: 'M3 11.500l9-7 9 7M5.500 10v10.500h13V10M9 20.500v-5h2.300v5M12.700 20.500v-5H15v5',
  studios: 'M3.500 10v4M7.500 7v10M12 3.500v17M16.500 7v10M20.500 10v4',
  village: `M2 19.500l5.500-7.500 5.500 7.500M11 19.500l5.500-9.500 5.500 9.500M1 19.500h22${c(8, 5.5, 1.6)}`,
  // The eight areas of the hub
  learn: 'M3 19.500h4.500v-4h4.500v-4h4.500v-4H21M16.500 4l4.500 3.500-4.500 3.500',
  connections: `${c(6.5, 12, 3)}${c(17.5, 12, 3)}M9.500 12h5`,
  networks: `${c(12, 12, 2)}${c(12, 12, 5.5)}${c(12, 12, 9)}`,
  creator: 'M9.500 4.500h5v8a2.500 2.500 0 0 1-5 0zM6 11.500a6 6 0 0 0 12 0M12 17.500v3M8.500 20.500h7',
  resources: 'M12 21v-9M12 12 6.500 7M12 12l5.500-5M12 15.500 8 12.500M12 15.500l4-3M12 12V3.500',
  projects: 'M3.500 15.500h7.500v5H3.500zM13 15.500h7.500v5H13zM8 9h8v5H8zM12 3.500v4',
  marketplace: 'M4 8.500h14.500M15 5l3.500 3.500L15 12M20 15.500H5.500M9 12l-3.500 3.500L9 19',
  focus: `${c(12, 12, 8.5)}${c(12, 12, 4)}M12 1.500v3.500M12 19v3.500M1.500 12H5M19 12h3.500`,
  // Dock stops and small marks
  you: `${c(12, 8.5, 3.5)}M5 20.500c.800-4 3.500-6 7-6s6.200 2 7 6`,
  pod: `${c(12, 5.5, 2)}${c(5.5, 17, 2)}${c(18.5, 17, 2)}M10.900 7.300 6.600 15.200M13.100 7.300l4.300 7.900M7.500 17h9`,
  match: 'M3 12h6l3-5 3 10 2-5h4',
  episode: `${c(12, 12, 2.5)}M7.500 7.500a6.400 6.400 0 0 0 0 9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15`,
  dna: 'M7 3c0 5 10 4 10 9s-10 4-10 9M17 3c0 5-10 4-10 9s10 4 10 9M8.500 7.500h7M8.500 16.500h7',
  simulator: 'M4 5h16v11H4zM9 20h6M12 16v4M10 8.500l4.500 2.500L10 13.500z',
  economics: 'M4 20V10M9.500 20V4M15 20v-7M20.500 20V8',
  map: 'M3.500 6.500 9 4l6 2.500L20.500 4v13.500L15 20l-6-2.500L3.500 20zM9 4v13.500M15 6.500V20',
  inside: `${c(12, 12, 9)}M12 11v5.500M12 7.500v.500`,
  // The show's rail, the three signals, and controls
  home: 'M3.500 11.500 12 4.500l8.500 7M5.500 10v10h13V10',
  have: 'M12 14V4M7.500 8.500 12 4l4.500 4.500M4.500 15.500v4h15v-4',
  want: 'M12 4v10M7.500 9.500 12 14l4.500-4.500M4.500 15.500v4h15v-4',
  agree: 'M4.500 12.500l4.500 4.500 10.500-10.500',
  play: 'M8 5.500v13l10.500-6.500z',
  pause: 'M8 5v14M16 5v14',
  send: 'M4 12 20 4.500l-5 15.500-3.500-6.500z',
  close: 'M6 6l12 12M18 6 6 18',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  sound:
    'M4 9.500v5h3.500l4.500 4V5.500l-4.500 4zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500l4.500 4V5.500l-4.500 4zM16 9.500l5 5M21 9.500l-5 5',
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
