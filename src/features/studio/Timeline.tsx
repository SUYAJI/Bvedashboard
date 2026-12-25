// The session from start to end, as its five parts. Each part fills as it is played and carries its
// interaction point, which the member can go to: ahead to one that is coming, or back to one that
// went by.
import { Glyph } from '../../ui/glyphs.tsx';
import type { PointState } from './broadcast.ts';
import { SEGMENTS, SHOW, type Point } from './episode.ts';
import { PointBadge } from './PointBadge.tsx';
import './timeline.css';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

interface TimelineProps {
  t: number;
  points: Array<Point & { state: PointState }>;
  onSeek: (t: number) => void;
}

export function Timeline({ t, points, onSeek }: TimelineProps) {
  const now = SEGMENTS.findLastIndex((segment) => segment.at <= t);
  const open = points.find((point) => point.state === 'now');
  const next = open ?? points.find((point) => point.state === 'ahead');

  return (
    <div className="tl">
      <p className="tl-now">
        <b>
          Part {now + 1} of {SEGMENTS.length} · {SEGMENTS[now].title}
        </b>
        {next && (
          <span>
            {open ? 'Open now' : 'Next'}: {next.title}
          </span>
        )}
      </p>
      <ol aria-label="Interaction points in this session">
        {SEGMENTS.map((segment, i) => {
          const end = SEGMENTS[i + 1]?.at ?? SHOW.length;
          const played = Math.min(1, Math.max(0, (t - segment.at) / (end - segment.at)));
          const point = points.find((p) => p.at >= segment.at && p.at < end);
          return (
            <li key={segment.id} className={point ? `is-${point.state}` : ''}>
              <span className="tl-bar" aria-hidden="true">
                <i style={{ transform: `scaleX(${played})` }} />
              </span>
              {point &&
                (point.state === 'ahead' || point.state === 'missed' ? (
                  <button type="button" onClick={() => onSeek(point.at)} title={point.title}>
                    <PointBadge kind={point.kind} bare />
                    <span className="cc-sr">
                      : {point.title} {point.state === 'missed' ? 'Go back to' : 'Go to'}{' '}
                    </span>
                    {clock(point.at)}
                  </button>
                ) : (
                  <span className="tl-point" title={point.title}>
                    <PointBadge kind={point.kind} bare />
                    <span className="cc-sr">{point.title}: </span>
                    {point.state === 'done' ? (
                      <>
                        <Glyph name="agree" size={16} stroke={2} />
                        <span className="cc-sr">done</span>
                      </>
                    ) : (
                      'Now'
                    )}
                  </span>
                ))}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
