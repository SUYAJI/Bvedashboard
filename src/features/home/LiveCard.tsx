// The way into the Studio: the session that is live right now, playing silently.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { PEOPLE } from '../../show/people.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { viewersAt } from '../studio/broadcast.ts';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';

export function LiveCard() {
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => !document.hidden && setTick((t) => t + 1), 2500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!reduced) void video.current?.play().catch(() => undefined);
  }, [reduced]);

  return (
    <section className="live bv-panel" aria-labelledby="live-title">
      <video
        ref={video}
        className="live-video"
        src={reduced ? undefined : CAMERAS.two.clip}
        poster={CAMERAS.two.still}
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-hidden="true"
      />
      <div className="live-top">
        <span className="bv-live">Live</span>
        <span className="live-viewers">
          <Glyph name="you" size={14} />
          <b className="bv-num">{viewersAt(tick * 2.5)}</b> watching
        </span>
      </div>
      <div className="live-bottom">
        <p className="bv-eyebrow">{SHOW.series}</p>
        <h2 id="live-title">{SHOW.title}</h2>
        <div className="live-row">
          <p>
            {PEOPLE.mara.name} and {PEOPLE.theo.name}, from {SHOW.place}
          </p>
          <Link className="bv-btn is-primary" to="/studio">
            Join the session <Glyph name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
