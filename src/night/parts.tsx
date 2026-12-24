import { useSyncExternalStore } from 'react';
import { sound } from './sound.ts';

export function SoundSwitch() {
  const on = useSyncExternalStore(
    (l) => sound.subscribe(l),
    () => sound.on,
    () => sound.on,
  );
  return (
    <button
      className={`nv-sound nv-mono${on ? ' is-on' : ''}`}
      onClick={() => sound.set(!on)}
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
    >
      <i aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </i>
      Sound: {on ? 'on' : 'off'}
    </button>
  );
}

export function Orb({ size = 54, speaking = false }: { size?: number; speaking?: boolean }) {
  return (
    <span
      className={`nv-orb${speaking ? ' is-speaking' : ''}`}
      style={{ ['--s' as string]: `${size}px` }}
      role="img"
      aria-label="Blue"
    />
  );
}
