// The Academy: short guided experiences that each teach one part of how the network works, and
// the full Portland model for anyone who wants to run the whole thing.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { useMember } from '../../show/member.ts';
import { TopBar } from '../../show/TopBar.tsx';
import { Glyph } from '../../ui/glyphs.tsx';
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
      className="academy-footage"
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
    <Suspense fallback={<p className="bv-mono">Loading</p>}>
      <Player />
    </Suspense>
  );
}

export default function Academy() {
  const me = useMember();
  const finished = LESSON_IDS.filter((id) => me.learned.includes(id)).length;
  const [active, setActive] = useState<LessonId | null>(null);

  useEffect(() => {
    document.title = 'Academy · Blue Voice';
  }, []);

  return (
    <>
      <TopBar title="Learn it by doing it" eyebrow="Orchestrator Academy" />
      <div className="academy">
        <p className="academy-count bv-mono" aria-live="polite">
          {finished} of {LESSON_IDS.length} done
        </p>
        <ol className="academy-list">
          {LESSON_IDS.map((id, i) => {
            const lesson = LESSONS[id];
            const done = me.learned.includes(id);
            return (
              <li key={id}>
                <Link
                  to={`/academy/${id}`}
                  className={`academy-card bv-panel is-${id}${done ? ' is-done' : ''}`}
                  onPointerEnter={() => setActive(id)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(id)}
                  onBlur={() => setActive(null)}
                >
                  <Footage id={id} playing={active === id} />
                  <span className="bv-mono">
                    {String(i + 1).padStart(2, '0')} · {lesson.principle}
                  </span>
                  <h2>{lesson.title}</h2>
                  <span className="academy-meta">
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
                </Link>
              </li>
            );
          })}
        </ol>

        <Link to="/sim" className="academy-model bv-panel">
          <div>
            <span className="bv-mono">The deep end · Simulator</span>
            <h2>Run all of Portland, week by week</h2>
            <p>
              96 people, 12 neighborhoods and 11 projects in one model. Make your own Blueprint DNA, accept or
              pass on matches, and replay what would have happened without you.
            </p>
          </div>
          <span className="bv-btn is-quiet">
            Open the model <Glyph name="arrow" size={18} />
          </span>
        </Link>
      </div>
    </>
  );
}
