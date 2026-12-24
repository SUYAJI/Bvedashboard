// The frame every Academy experience sits in: where you are, what Blue says about this step, the
// one thing to do next, and what you did once it is over.
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { take, useView } from '../../show/live.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { LESSONS, nextLesson, type LessonId } from './lessons.ts';

interface LessonProps {
  id: LessonId;
  /** Zero-based step the member is on. */
  step: number;
  done: boolean;
  /** Blue's one line for this step. */
  caption: string;
  /** The step's button, when the step is not done by touching the stage itself. */
  action?: { label: string; onClick: () => void; disabled?: boolean };
  onReplay: () => void;
  children: ReactNode;
}

export function Lesson({ id, step, done, caption, action, onReplay, children }: LessonProps) {
  const info = LESSONS[id];
  const next = nextLesson(id);

  useEffect(() => {
    document.title = `${info.title} · Blue Voice`;
  }, [info.title]);

  // Finishing pays once. The engine refuses a second claim for the same lesson.
  const pays = useView()?.pays.lesson;
  useEffect(() => {
    if (done && pays) void take({ type: 'earn', key: `lesson:${id}`, credits: pays });
  }, [done, id, pays]);

  return (
    <div className={`lesson is-${id}`}>
      <header className="lesson-head">
        <Link to="/academy" className="lesson-back">
          <Glyph name="arrow" size={16} /> Academy
        </Link>
        <div>
          <p className="bv-eyebrow">{info.principle}</p>
          <h1>{info.title}</h1>
        </div>
        <ol className="lesson-steps" aria-label={`Step ${Math.min(step + 1, info.steps)} of ${info.steps}`}>
          {Array.from({ length: info.steps }, (_, i) => (
            <li key={i} className={done || i < step ? 'is-done' : i === step ? 'is-now' : ''} />
          ))}
        </ol>
      </header>

      <div className="lesson-stage bv-panel">{children}</div>

      {done ? (
        <section className="lesson-end bv-panel" aria-live="polite">
          <p className="lesson-learned">{info.learned}</p>
          <p className="lesson-real">
            <span className="bv-note">For real</span>
            {info.real}
          </p>
          <div className="lesson-actions">
            {next ? (
              <Link className="bv-btn is-primary" to={`/academy/${next}`}>
                Next: {LESSONS[next].title} <Glyph name="arrow" size={18} />
              </Link>
            ) : (
              <Link className="bv-btn is-primary" to="/academy">
                Back to the Academy <Glyph name="arrow" size={18} />
              </Link>
            )}
            <button className="bv-btn is-quiet" onClick={onReplay}>
              Do it again
            </button>
          </div>
        </section>
      ) : (
        <footer className="lesson-foot">
          <span className="bv-blue" aria-hidden="true" />
          <p className="lesson-caption" aria-live="polite">
            {caption}
          </p>
          {action && (
            <button className="bv-btn is-primary" onClick={action.onClick} disabled={action.disabled}>
              {action.label}
            </button>
          )}
        </footer>
      )}
    </div>
  );
}
