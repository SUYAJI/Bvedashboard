// What stands at each place in town, at the identity's own line weight.
import type { ReactNode } from 'react';

const MARKS: Record<string, ReactNode> = {
  you: (
    <>
      <circle cx="12" cy="8.2" r="3.6" />
      <path d="M4.8 19.5c.8-4 3.6-6 7.2-6s6.4 2 7.2 6" />
    </>
  ),
  chain: <path d="M3.5 20V9l5 3V9l5 3V9l7 4.200V20zM7.5 16h2M12 16h2M16.5 16h1.5" />,
  market: (
    <path d="M4 9.5 5.5 5h13L20 9.500M4 9.500a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12.500V19h13v-6.500M10 19v-3.500h4V19" />
  ),
  farm: (
    <path d="M12 20v-8M12 13c0-3.6 2.4-6 6.5-6 0 3.8-2.3 6-6.5 6zM12 16c0-2.8-2-4.7-5.5-4.7 0 3 2 4.7 5.5 4.700zM5 20h14" />
  ),
  kitchen: (
    <path d="M5 10.500h14v4.500a4.5 4.5 0 0 1-4.5 4.500h-5A4.5 4.5 0 0 1 5 15zM3 10.500h18M9 7.500c-.8-1.2.8-1.8 0-3M13 7.500c-.8-1.2.8-1.8 0-3" />
  ),
  // A bicycle wheel, for the place that mends them.
  repair: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="1.8" />
      <path d="M12 10.2V4M13.6 11.200l5.3-3.100M13.6 12.800l5.3 3.100M12 13.800V20M10.4 12.800l-5.3 3.100M10.4 11.2 5.1 8.1" />
    </>
  ),
  homes: <path d="M3.5 11 9 6l5.5 5M5 10v9h8v-9M13 9l2.5-2.300L20.5 11M19 10v9h-6M8 19v-4h2v4" />,
};

export function Mark({ name }: { name: string }) {
  return (
    <svg
      width="1.7em"
      height="1.7em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {MARKS[name]}
    </svg>
  );
}
