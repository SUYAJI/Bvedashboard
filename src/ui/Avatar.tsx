import { initials, type Person } from '../show/people.ts';
import './avatar.css';

/** A person as a disc with their initials. Decorative: the name is always printed beside it. */
export function Avatar({ person, size = 2 }: { person: Pick<Person, 'name' | 'hue'>; size?: number }) {
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ ['--hue' as string]: person.hue, ['--size' as string]: `${size}rem` }}
    >
      {initials(person.name)}
    </span>
  );
}
