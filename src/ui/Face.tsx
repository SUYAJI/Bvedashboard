// A person or a place as a disc with initials, in the one colour they have on every screen.
import type { ReactNode } from 'react';
import { initials } from '../show/people.ts';

interface FaceProps {
  who: { name: string; hue: number };
  small?: boolean;
  className?: string;
  /** Shown in place of the initials. */
  children?: ReactNode;
}

export function Face({ who, small = false, className = '', children }: FaceProps) {
  return (
    <span
      className={`cc-face${small ? ' is-small' : ''} ${className}`.trim()}
      aria-hidden="true"
      style={{ ['--hue' as string]: who.hue }}
    >
      {children ?? initials(who.name)}
    </span>
  );
}
