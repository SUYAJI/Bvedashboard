// One series on a shelf: its cover, what it is, and the strongest thing Blue has to say about how
// it connects to this member.
import { Link } from 'react-router-dom';
import { type Series } from './catalog.ts';
import { LIVE } from './live.ts';

interface CardProps {
  series: Series;
  /** Blue's line for this member, when there is one. */
  line?: string;
  /** 0 to 1, for a series the member is part way through. */
  progress?: number;
  saved?: boolean;
}

export function Card({ series, line, progress, saved }: CardProps) {
  const live = series.id === LIVE.series;
  return (
    <Link to={`/learn/${series.id}`} className="ln-card">
      <span className="ln-cover">
        <img src={series.cover} alt="" loading="lazy" decoding="async" />
        {live && (
          <span className="ln-badge">
            <i aria-hidden="true" />
            Live now
          </span>
        )}
        {progress !== undefined && (
          <span
            className="ln-progress"
            role="img"
            aria-label={`${Math.round(progress * 100)} percent of the way through`}
          >
            <i style={{ transform: `scaleX(${progress})` }} />
          </span>
        )}
      </span>
      <span className="ln-card-text">
        <span className="ln-kind">
          {series.kind} · {series.episodes.length} episodes{saved ? ' · On your list' : ''}
        </span>
        <b>{series.title}</b>
        {line && (
          <span className="ln-blue">
            <i aria-hidden="true" />
            <span>
              <span className="cc-sr">Blue: </span>
              {line}
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}
