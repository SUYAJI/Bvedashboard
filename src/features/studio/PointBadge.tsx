// The mark of an interaction point: its letter and its kind, in the kind's own colour.
import type { PointKind } from './episode.ts';
import './point.css';

const WORD: Record<PointKind, string> = { quiz: 'Quiz', data: 'Data', social: 'Social' };

export function PointBadge({ kind, bare = false }: { kind: PointKind; bare?: boolean }) {
  return (
    <span className={`pt is-${kind}`}>
      <i aria-hidden="true">{WORD[kind][0]}</i>
      {bare ? <span className="cc-sr">{WORD[kind]}</span> : WORD[kind]}
    </span>
  );
}
