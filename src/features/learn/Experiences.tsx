// The guided experiences: four short things to do, each teaching one part of how the network works.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { LESSONS, LESSON_IDS, type LessonId } from '../academy/lessons.ts';
import dnaClip from '../academy/media/dna.mp4';
import dnaStill from '../academy/media/dna.webp';
import dollarClip from '../academy/media/dollar.mp4';
import dollarStill from '../academy/media/dollar.webp';
import soupClip from '../academy/media/soup.mp4';
import soupStill from '../academy/media/soup.webp';
import surplusClip from '../academy/media/surplus.mp4';
import surplusStill from '../academy/media/surplus.webp';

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
      className="ln-footage"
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

export function Experiences({ learned }: { learned: (id: LessonId) => boolean }) {
  const [active, setActive] = useState<LessonId | null>(null);
  return (
    <ol className="ln-doing">
      {LESSON_IDS.map((id, i) => {
        const lesson = LESSONS[id];
        return (
          <li key={id}>
            <Link
              to={`/academy/${id}`}
              className="ln-do"
              onPointerEnter={() => setActive(id)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(id)}
              onBlur={() => setActive(null)}
            >
              <Footage id={id} playing={active === id} />
              <span className="ln-do-text cc-glass-day">
                <span className="ln-kind">
                  {i + 1} · {lesson.principle}
                </span>
                <b>{lesson.title}</b>
                <span className="ln-meta">
                  {learned(id) ? (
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
  );
}
