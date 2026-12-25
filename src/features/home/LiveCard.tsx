// The way into the Academy episode: the session that is live right now, playing silently.
import { Link } from 'react-router-dom';
import { viewersAt } from '../studio/broadcast.ts';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';
import { useSession } from '../studio/session.ts';
import { livePath } from '../learn/live.ts';
import { Under } from '../trace/Under.tsx';
import { LivePlayer } from './LivePlayer.tsx';
import './live.css';

export function LiveCard() {
  const { t } = useSession();
  const ended = t >= SHOW.length;

  return (
    <section className="hl" aria-labelledby="hl-title">
      <LivePlayer
        src={CAMERAS.two.clip}
        poster={CAMERAS.two.still}
        label={`${SHOW.series}, live from ${SHOW.place}`}
      >
        <p className="hl-live cc-glass">
          <i className={ended ? 'is-off' : ''} aria-hidden="true" />
          {ended ? 'Ended' : 'Live now'}
          <span>· {viewersAt(Math.min(t, SHOW.length))} watching</span>
        </p>
      </LivePlayer>
      <div className="hl-bar cc-glass">
        <div>
          <p className="cc-parts">
            <span>{SHOW.series}</span>
            <span>
              Season {SHOW.season}, episode {SHOW.episode}
            </span>
          </p>
          <h2 id="hl-title">{SHOW.title}</h2>
        </div>
        <Under subject="cohort" about="the cohort this session is broadcast to" compact />
        <Link className="cc-pill is-action" to={livePath}>
          {ended ? 'See the session' : 'Join'}
        </Link>
      </div>
    </section>
  );
}
