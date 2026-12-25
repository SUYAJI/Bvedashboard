// The way into the Academy episode: the session that is live right now, playing silently.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { viewersAt } from '../studio/broadcast.ts';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';
import { livePath } from '../learn/live.ts';
import { Under } from '../trace/Under.tsx';
import { LivePlayer } from './LivePlayer.tsx';
import './live.css';

export function LiveCard() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => !document.hidden && setTick((t) => t + 1), 2500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="hl" aria-labelledby="hl-title">
      <LivePlayer
        src={CAMERAS.two.clip}
        poster={CAMERAS.two.still}
        label={`${SHOW.series}, live from ${SHOW.place}`}
      >
        <p className="hl-live cc-glass">
          <i aria-hidden="true" />
          Live now<span>· {viewersAt(tick * 2.5)} watching</span>
        </p>
      </LivePlayer>
      <div className="hl-bar cc-glass">
        <div>
          <p>
            {SHOW.series} · Season {SHOW.season}, episode {SHOW.episode}
          </p>
          <h2 id="hl-title">{SHOW.title}</h2>
        </div>
        <Under subject="cohort" about="the cohort this session is broadcast to" compact />
        <Link className="cc-pill is-action" to={livePath}>
          Join
        </Link>
      </div>
    </section>
  );
}
