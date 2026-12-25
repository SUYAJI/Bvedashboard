// The identity's own line icons, on a 24 unit grid at one weight.
import type { ReactNode } from 'react';

const dot = (cx: number, cy: number, r: number) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
);

const ICONS = {
  home: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      {dot(12, 12, 2)}
    </>
  ),
  learn: (
    <>
      {dot(12, 12, 2)}
      <path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4" />
    </>
  ),
  // Eight round windows, drawn as the four that read at this size.
  portals: (
    <>
      <circle cx="7.5" cy="7.5" r="3.75" />
      <circle cx="16.5" cy="7.5" r="3.75" />
      <circle cx="7.5" cy="16.5" r="3.75" />
      <circle cx="16.5" cy="16.5" r="3.75" />
    </>
  ),
  // A world and the path of something round it.
  console: (
    <>
      <circle cx="12" cy="12" r="4.25" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-26 12 12)" />
    </>
  ),
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  minus: <path d="M5.5 12h13" />,
  listen: (
    <>
      <path d="M4.5 14.5v-2.5a7.5 7.5 0 0 1 15 0v2.5" />
      <rect x="3.5" y="13.5" width="4" height="6.5" rx="2" />
      <rect x="16.5" y="13.5" width="4" height="6.5" rx="2" />
    </>
  ),
  watch: (
    <>
      <rect x="3" y="6.5" width="12.5" height="11" rx="3" />
      <path d="M15.5 10.5l5-3v9l-5-3" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: <path d="M8.5 6v12M15.5 6v12" strokeWidth="3" />,
  float: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <rect x="12" y="11.5" width="6" height="4.5" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  expand: <path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />,
  shrink: <path d="M9 4.5V9H4.5M19.5 9H15V4.5M15 19.5V15h4.5M4.5 15H9v4.5" />,
  under: <path d="M12 4.5l8 4-8 4-8-4zM4 12.5l8 4 8-4M4 16.5l8 4 8-4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  // Two strands crossing, with the rungs between them.
  blueprint: (
    <path d="M7.5 3.5c0 5 9 6 9 11.5 0 2-1 3.8-2.5 5.5M16.5 3.5c0 2.2-1.6 3.6-3.6 5M9.6 12.4C8.3 13.5 7.5 14.8 7.5 16.5c0 1.5.4 2.8 1.2 4M9 6.5h6M9.5 17.5h5" />
  ),
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  sound: <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />,
  mute: <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5l5 5M21 9.5l-5 5" />,
  check: <path d="M5 12.5l4.5 4.500L19 7.5" strokeWidth="2.25" />,
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="3" />
      <path d="M8.5 10.500V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  interact: <path d="M13 3l-7 10.5h5.5L10.5 21l7.5-11h-5.5z" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      {ICONS[name]}
    </svg>
  );
}
