// One experience, as a card. Its ground lies under mist with one place awake in it. It clears when
// someone reaches for it, and stays clear once they have played it through.
import { Link } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { EXPERIENCES, playPath, type PlayId } from './catalog.ts';
import './play-card.css';

export function PlayCard({ id, done }: { id: PlayId; done: boolean }) {
  const { title, about, line, card, photo } = EXPERIENCES[id];
  return (
    <Link
      to={playPath(id)}
      className={`pc${done ? ' is-done' : ''}`}
      style={{ ['--lift' as string]: photo.gain[1] }}
    >
      <span className="pc-ground" aria-hidden="true">
        <img className="pc-asleep" src={card} alt="" loading="lazy" decoding="async" />
        <img className="pc-awake" src={card} alt="" loading="lazy" decoding="async" />
      </span>
      <span className="pc-text">
        <span className="pc-about">
          {about}
          {done && (
            <span className="pc-done">
              <Icon name="check" size={16} /> Done
            </span>
          )}
        </span>
        <b>{title}</b>
        <span>{line}</span>
      </span>
    </Link>
  );
}
