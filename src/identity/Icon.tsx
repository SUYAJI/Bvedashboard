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
  academy: (
    <>
      {dot(12, 12, 2)}
      <path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4" />
    </>
  ),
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
  interact: <path d="M13 3l-7 10.5h5.500L10.500 21l7.500-11h-5.500z" />,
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
