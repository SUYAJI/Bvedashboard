// An episode at its address under its series. One episode is in production; any other address
// leads back to its series.
import { lazy, useEffect } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { POINTS } from '../studio/episode.ts';
import { session } from '../studio/session.ts';
import { seriesOf } from './catalog.ts';
import { LIVE } from './live.ts';

const Studio = lazy(() => import('../studio/Studio.tsx'));

export default function EpisodeRoute() {
  const { series, episode } = useParams();
  const [params, setParams] = useSearchParams();
  const wanted = params.get('point');

  // Opened at an interaction point, the session moves to the moment it comes up.
  useEffect(() => {
    const point = POINTS.find((p) => p.id === wanted);
    if (!point) return;
    session.seek(point.at);
    session.resume();
    setParams(
      (now) => {
        now.delete('point');
        return now;
      },
      { replace: true },
    );
  }, [wanted, setParams]);

  if (series !== LIVE.series || episode !== LIVE.episode)
    return <Navigate to={seriesOf(series) ? `/learn/${series}` : '/learn'} replace />;
  return <Studio />;
}
