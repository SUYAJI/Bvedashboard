// The Academy: short guided experiences that each teach one part of how the network works, and
// the full Portland model for anyone who wants to run the whole thing.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { useMember } from '../../show/member.ts';
import { Ground } from '../../identity/Ground.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { Glyph } from '../../ui/glyphs.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';
import { LESSONS, LESSON_IDS, type LessonId } from './lessons.ts';
import dnaClip from './media/dna.mp4';
import dnaStill from './media/dna.webp';
import dollarClip from './media/dollar.mp4';
import dollarStill from './media/dollar.webp';
import soupClip from './media/soup.mp4';
import soupStill from './media/soup.webp';
import surplusClip from './media/surplus.mp4';
import surplusStill from './media/surplus.webp';
import './academy.css';
import './academy-list.css';

const PLAYERS: Record<LessonId, ReturnType<typeof lazy>> = {
  soup: lazy(() => import('./soup/Soup.tsx')),
  dna: lazy(() => import('./dna/FindRole.tsx')),
  dollar: lazy(() => import('./dollar/Dollar.tsx')),
  surplus: lazy(() => import('./surplus/Surplus.tsx')),
};

const FOOTAGE: Record<LessonId, { clip: string; still: string }> = {
  soup: { clip: soupClip, still: soupStill },
  dna: { clip: dnaClip, still: dnaStill },
  dollar: { clip: dollarClip, still: dollarStill },
  surplus: { clip: surplusClip, still: surplusStill },
};

/** A card's footage: a still until the card is hovered or focused, then a short silent loop. */
function Footage({ id, playing }: { id: LessonId; playing: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (playing && !reduced) void el.play().catch(() => undefined);
    else el.pause();
  }, [playing, reduced]);
  return (
    <video
      ref={video}
      className="al-footage"
      src={FOOTAGE[id].clip}
      poster={FOOTAGE[id].still}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden="true"
    />
  );
}

export function LessonRoute() {
  const { id } = useParams();
  if (!id || !(id in LESSONS)) return <Navigate to="/academy" replace />;
  const Player = PLAYERS[id as LessonId];
  return (
    <Suspense fallback={<p className="bv-note">Loading</p>}>
      <Player />
    </Suspense>
  );
}

export default function Academy() {
  const me = useMember();
  const finished = LESSON_IDS.filter((id) => me.learned.includes(id)).length;
  const [active, setActive] = useState<LessonId | null>(null);

  useEffect(() => {
    document.title = 'Academy · CACOON';
  }, []);

  return (
    <div className="cc cc-day al">
      <Ground />
      <TopBar tone="day" current="academy" />
      <LiveBar tone="day" />
      <main className="al-body" id="main-content">
        <header className="al-head">
          <h1>Learn it by doing it.</h1>
          <p aria-live="polite">
            Orchestrator Academy · {finished} of {LESSON_IDS.length} done
          </p>
        </header>

        <Link to="/studio" className="al-live">
          <img src={CAMERAS.two.still} alt="" />
          <span className="al-live-bar cc-glass">
            <span>
              <span className="al-kind">
                <i aria-hidden="true" />
                Live now · {SHOW.series}, episode 4
              </span>
              <b>{SHOW.title}</b>
            </span>
            <span className="cc-pill is-action">Join</span>
          </span>
        </Link>

        <ol className="al-list">
          {LESSON_IDS.map((id, i) => {
            const lesson = LESSONS[id];
            const done = me.learned.includes(id);
            return (
              <li key={id}>
                <Link
                  to={`/academy/${id}`}
                  className="al-card"
                  onPointerEnter={() => setActive(id)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(id)}
                  onBlur={() => setActive(null)}
                >
                  <Footage id={id} playing={active === id} />
                  <span className="al-text cc-glass-day">
                    <span className="al-kind">
                      {i + 1} · {lesson.principle}
                    </span>
                    <b>{lesson.title}</b>
                    <span className="al-meta">
                      {done ? (
                        <>
                          <Glyph name="agree" size={16} stroke={2} /> Done
                        </>
                      ) : (
                        <>
                          {lesson.steps} steps <Glyph name="arrow" size={16} />
                        </>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>

        <Link to="/sim" className="al-model cc-glass-thin">
          <span>
            <span className="al-kind">The deep end · Simulator</span>
            <b>Run all of Portland, week by week</b>
            <span>
              96 people, 12 neighborhoods and 11 projects in one model. Make your own Blueprint DNA, accept or
              pass on matches, and replay what would have happened without you.
            </span>
          </span>
          <span className="cc-pill is-on">Open the model</span>
        </Link>
      </main>
    </div>
  );
}
