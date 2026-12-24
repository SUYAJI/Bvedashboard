// The way into the Academy episode: the session that is live right now, playing silently. The
// player's controls are Media Chrome components, so play, picture-in-picture and full screen
// come with keyboard support and labels.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MediaController, MediaFullscreenButton, MediaPipButton, MediaPlayButton } from 'media-chrome/react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { viewersAt } from '../studio/broadcast.ts';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';

export function LiveCard() {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => !document.hidden && setTick((t) => t + 1), 2500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="hl" aria-labelledby="hl-title">
      <MediaController className="hl-player" noHotkeys>
        <video
          slot="media"
          src={CAMERAS.two.clip}
          poster={CAMERAS.two.still}
          muted
          loop
          playsInline
          autoPlay={!reduced}
          preload="metadata"
          aria-label={`${SHOW.series}, live from ${SHOW.place}`}
        />
        <div slot="top-chrome" className="hl-top" {...{ noautohide: '' }}>
          <p className="hl-live cc-glass-thin">
            <i aria-hidden="true" />
            Live now · {viewersAt(tick * 2.5)} watching
          </p>
          <div className="hl-controls cc-glass-thin">
            <MediaPlayButton />
            <MediaPipButton />
            <MediaFullscreenButton />
          </div>
        </div>
      </MediaController>
      <div className="hl-bar cc-glass">
        <div>
          <p>{SHOW.series} · Academy, episode 4</p>
          <h2 id="hl-title">{SHOW.title}</h2>
        </div>
        <Link className="cc-pill is-action" to="/studio">
          Join
        </Link>
      </div>
    </section>
  );
}
