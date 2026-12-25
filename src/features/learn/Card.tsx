// One series on a shelf : its cover, what it is, and the strongest thing Blue has to say about how
// it connects to this member. A series the member is part way through shows where they are instead,
// and opens the episode there.
import { Link } from 'react-router-dom';
import { SEGMENTS, SHOW, partAt } from '../studio/episode.ts';
import { type Series } from './catalog.ts';
import { LIVE, livePath } from './live.ts';

/** Where the member is in the live episode, in words. */
function whereAt(t: number): string {
  if (t >= SHOW.length) return 'You were there to the end.';
  const part = partAt(t);
  const left = Math.ceil((SHOW.length - t) / 60);
  return `Part ${part + 1} of ${SEGMENTS.length}, ${SEGMENTS[part].title} · ${left === 1 ? 'the last minute' : `${left} minutes left`}`;
}

interface CardProps {
  series: Series;
  /** Blue's line for this member, when there is one. */
  line?: string;
  /** Seconds into the live episode, for a member who has taken part in it. */
  at?: number;
  saved?: boolean;
  /** The only card on its shelf : laid out across it, with more to say. */
  alone?: boolean;
}

export function Card({ series, line, at, saved, alone }: CardProps) {
  const started = at !== undefined;
  const live = series.id === LIVE.series;
  const kind = started
    ? `${series.title} · Season ${SHOW.season}, episode ${SHOW.episode}`
    : `${series.kind} · ${series.episodes.length} episodes${saved ? ' · On your list' : ''}`;

  return (
    <Link to={started ? livePath : `/learn/${series.id}`} className={`ln-card${alone ? ' is-alone' : ''}`}>
      <span className="ln-cover">
        <img src={series.cover} alt="" loading="lazy" decoding="async" />
        {live && (
          <span className="ln-badge">
            <i aria-hidden="true" />
            Live now
          </span>
        )}
        {started && (
          <span className="ln-progress" aria-hidden="true">
            <i style={{ transform: `scaleX(${Math.min(1, at / SHOW.length)})` }} />
          </span>
        )}
      </span>
      <span className="ln-card-text">
        <span className="ln-kind">{kind}</span>
        <b>{started ? SHOW.title : series.title}</b>
        {alone && <span className="ln-about">{started ? series.episodes[0].line : series.description}</span>}
        {started ? (
          <span className="ln-where">{whereAt(at)}</span>
        ) : (
          line && (
            <span className="ln-blue">
              <i aria-hidden="true" />
              <span>
                <span className="cc-sr">Blue: </span>
                {line}
              </span>
            </span>
          )
        )}
      </span>
    </Link>
  );
}
