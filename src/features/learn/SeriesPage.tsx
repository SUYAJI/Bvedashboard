// One series: what it is, how it connects to this member, and its season of episodes. The episode
// that is live opens from here, with its interaction points listed under it.
import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Ground } from '../../identity/Ground.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { toggleSaved, useAsides } from '../../show/asides.ts';
import { useView } from '../../show/live.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { POINTS } from '../studio/episode.ts';
import { PointBadge } from '../studio/PointBadge.tsx';
import { Card } from './Card.tsx';
import { SERIES, seriesOf } from './catalog.ts';
import { LIVE, livePath } from './live.ts';
import { blueprintOf, connectionsFor, recommended, shelfLine } from './connect.ts';
import '../../identity/identity.css';
import './learn.css';
import './series.css';

export default function SeriesPage() {
  const { series: id } = useParams();
  const series = seriesOf(id);
  const view = useView();
  const { saved } = useAsides();

  useEffect(() => {
    if (series) document.title = `${series.title} · CACOON`;
  }, [series]);

  if (!series) return <Navigate to="/learn" replace />;
  const blueprint = view ? blueprintOf(view) : null;
  const live = series.id === LIVE.series;
  const listed = saved.includes(series.id);
  const related = recommended(
    SERIES.filter((other) => other !== series),
    blueprint,
  ).slice(0, 3);

  return (
    <div className="cc cc-day ln sr">
      <Ground soft />
      <TopBar tone="day" current="learn" />
      <LiveBar tone="day" />
      <main className="ln-body" id="main-content">
        <header className="sr-hero">
          <img src={series.cover} alt="" style={{ objectPosition: series.focus }} />
          <div className="sr-hero-text">
            <Link to="/learn" className="sr-back">
              <Glyph name="arrow" size={16} /> Learn
            </Link>
            <p className="sr-kind">{series.kind}</p>
            <h1>{series.title}</h1>
            <p className="sr-host cc-parts">
              <span>With {series.host}</span>
              <span>Season 1</span>
              <span>{series.episodes.length} episodes</span>
            </p>
            <div className="sr-actions">
              {live ? (
                <Link className="cc-pill is-action" to={livePath}>
                  Join the live episode
                </Link>
              ) : (
                <button
                  type="button"
                  className="cc-pill is-on"
                  aria-pressed={listed}
                  onClick={() => toggleSaved(series.id)}
                >
                  {listed ? 'On your list' : 'Add to your list'}
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="sr-cols">
          <section className="sr-about cc-glass-day" aria-labelledby="sr-about-title">
            <h2 id="sr-about-title" className="cc-sr">
              About this series
            </h2>
            <p className="sr-lede">{series.description}</p>
            <ul className="sr-tags" aria-label="Topics">
              {series.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <h3>How it connects to you</h3>
            <ul className="sr-connects">
              {connectionsFor(series, blueprint).map((connection) => (
                <li key={connection.line}>
                  <b>{connection.to}</b>
                  {connection.line}
                </li>
              ))}
            </ul>
          </section>

          <section className="sr-episodes cc-glass-day" aria-labelledby="sr-episodes-title">
            <header>
              <h2 id="sr-episodes-title">Episodes</h2>
              <p>Season 1</p>
            </header>
            <ol>
              {series.episodes.map((episode, i) => {
                const playing = live && episode.id === LIVE.episode;
                return (
                  <li key={episode.id} className={playing ? 'is-live' : ''}>
                    <span className="sr-number" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <p className="sr-title">
                        {playing ? (
                          <Link to={livePath}>
                            <span className="cc-sr">Episode {i + 1}: </span>
                            {episode.title}
                          </Link>
                        ) : (
                          <>
                            <span className="cc-sr">Episode {i + 1}: </span>
                            {episode.title}
                          </>
                        )}
                      </p>
                      <p className="sr-line">{episode.line}</p>
                      {playing && (
                        <ul className="sr-points" aria-label="Interaction points in this episode">
                          {POINTS.map((point) => (
                            <li key={point.id}>
                              <Link to={`${livePath}?point=${point.id}`}>
                                <PointBadge kind={point.kind} bare />
                                {point.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <p className="sr-when">
                      {playing ? (
                        <span className="sr-now">
                          <i aria-hidden="true" />
                          Live now
                        </span>
                      ) : (
                        'Coming this cycle'
                      )}
                      <span>{episode.minutes} min</span>
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <section className="ln-shelf" aria-labelledby="sr-more">
          <header>
            <h2 id="sr-more">More like this</h2>
          </header>
          <ul className="ln-row">
            {related.map((other) => (
              <li key={other.id}>
                <Card series={other} line={shelfLine(other, blueprint)} saved={saved.includes(other.id)} />
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
