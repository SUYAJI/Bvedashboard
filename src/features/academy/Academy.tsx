// The Academy: short guided experiences that each teach one part of how the network works, and
// the full Portland model for anyone who wants to run the whole thing.
import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useMember } from '../../show/member.ts';
import { TopBar } from '../../show/TopBar.tsx';
import { Glyph } from '../../ui/glyphs.tsx';
import { LESSONS, LESSON_IDS, type LessonId } from './lessons.ts';
import './academy.css';

const PLAYERS: Record<LessonId, ReturnType<typeof lazy>> = {
  soup: lazy(() => import('./soup/Soup.tsx')),
  dna: lazy(() => import('./dna/FindRole.tsx')),
  dollar: lazy(() => import('./dollar/Dollar.tsx')),
  surplus: lazy(() => import('./surplus/Surplus.tsx')),
};

/** A small drawing for each experience's card. */
const ART: Record<LessonId, JSX.Element> = {
  soup: (
    <>
      <path d="M22 34h76v26a26 26 0 0 1-26 26H48a26 26 0 0 1-26-26z" />
      <path d="M14 34h92M46 22c-4-6 4-8 0-14M60 24c-4-6 4-9 0-16M74 22c-4-6 4-8 0-14" />
      <ellipse className="is-fill" cx="60" cy="72" rx="10" ry="6" />
    </>
  ),
  dna: (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
        return (
          <circle
            key={i}
            className={i === 2 ? 'is-fill' : ''}
            cx={60 + Math.cos(a) * 34}
            cy={50 + Math.sin(a) * 34}
            r={i === 2 ? 8 : 5}
          />
        );
      })}
      <circle cx="60" cy="50" r="13" />
    </>
  ),
  dollar: (
    <>
      <path d="M16 62 44 76 72 56 100 70" />
      <path className="is-faint" d="M16 62 50 24 106 24" />
      <circle className="is-fill" cx="44" cy="76" r="7" />
      <circle className="is-fill" cx="72" cy="56" r="7" />
      <circle className="is-fill" cx="100" cy="70" r="7" />
      <circle cx="16" cy="62" r="7" />
    </>
  ),
  surplus: (
    <>
      {[30, 50, 70, 90].map((x, i) => (
        <g key={x}>
          {Array.from({ length: [6, 4, 5, 3][i] }, (_, k) => (
            <rect
              key={k}
              className={k < [4, 3, 3, 2][i] ? '' : 'is-fill'}
              x={x - 7}
              y={80 - k * 11}
              width="14"
              height="7"
              rx="2"
            />
          ))}
        </g>
      ))}
    </>
  ),
};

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
                >
                  <svg viewBox="0 0 120 100" className="academy-art" aria-hidden="true">
                    {ART[id]}
                  </svg>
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
