// Learn: the series shelf. Tonight's live episode leads, then what the member has started, what
// Blue would recommend from their Blueprint, what is new, and the guided experiences.
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Ground } from '../../identity/Ground.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { useAsides } from '../../show/asides.ts';
import { useView } from '../../show/live.ts';
import { keyOf, PLAYABLE } from '../play/catalog.ts';
import { PlayCard } from '../play/PlayCard.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { CAMERAS } from '../studio/cameras.ts';
import { SHOW } from '../studio/episode.ts';
import { useSession } from '../studio/session.ts';
import { Card } from './Card.tsx';
import { SERIES, type Series } from './catalog.ts';
import { LIVE, livePath, liveSeriesPath } from './live.ts';
import { blueprintOf, recommended, shelfLine } from './connect.ts';
import '../../identity/identity.css';
import './learn.css';

/** How many series Blue recommends before the rest are listed as new. */
const RECOMMENDED = 3;

function Row({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="ln-shelf" aria-labelledby={id}>
      <header>
        <h2 id={id}>{title}</h2>
        {note && <p>{note}</p>}
      </header>
      {children}
    </section>
  );
}

export default function Learn() {
  const view = useView();
  const { saved } = useAsides();
  const { t, actions } = useSession();
  const blueprint = view ? blueprintOf(view) : null;
  const earned = view?.said.earned ?? [];
  const finished = PLAYABLE.filter((id) => earned.includes(keyOf(id))).length;

  useEffect(() => {
    document.title = 'Learn · CACOON';
  }, []);

  const live = SERIES.find((series) => series.id === LIVE.series)!;
  const others = recommended(
    SERIES.filter((series) => series !== live),
    blueprint,
  );
  // The member's own: anything they put on their list, and the live series once they have taken part.
  const listed = others.filter((series) => saved.includes(series.id));
  const started = actions.length > 0;
  const mine = started ? [live, ...listed] : listed;
  const rest = others.filter((series) => !saved.includes(series.id));
  const lineFor = (series: Series) => shelfLine(series, blueprint);
  const cards = (list: Series[]) => (
    <ul className="ln-row">
      {list.map((series) => (
        <li key={series.id}>
          <Card
            series={series}
            line={lineFor(series)}
            saved={saved.includes(series.id)}
            at={series === live && started ? t : undefined}
            alone={list.length === 1}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="cc cc-day ln">
      <Ground />
      <TopBar tone="day" current="learn" />
      <LiveBar tone="day" />
      <main className="ln-body" id="main-content">
        <OnPhoto className="ln-head">
          <h1>Learn it by doing it.</h1>
          <p className="cc-parts" aria-live="polite">
            <span>Orchestrator Academy</span>
            <span>{SERIES.length} series</span>
            <span>
              {finished} of {PLAYABLE.length} experiences done
            </span>
          </p>
        </OnPhoto>

        {/* The picture and the bar open the episode. The name of the series leads to the series. */}
        <section className="ln-live" aria-labelledby="ln-live-title">
          <Link to={livePath} className="ln-live-pic" tabIndex={-1} aria-hidden="true">
            <img src={CAMERAS.two.still} alt="" />
          </Link>
          <div className="ln-live-bar cc-glass">
            <div>
              <p className="ln-kind">
                <i aria-hidden="true" />
                <span className="cc-parts">
                  <span>Live now</span>
                  <span>
                    <Link to={liveSeriesPath}>{SHOW.series}</Link>
                  </span>
                  <span>
                    Season {SHOW.season}, episode {SHOW.episode}
                  </span>
                </span>
              </p>
              <h2 id="ln-live-title">{SHOW.title}</h2>
            </div>
            <Link className="cc-pill is-action ln-join" to={livePath} aria-label={`Join ${SHOW.title}`}>
              Join
            </Link>
          </div>
        </section>

        {mine.length > 0 && (
          <Row id="ln-continue" title="Continue" note="What you have started, and what is on your list.">
            {cards(mine)}
          </Row>
        )}
        <Row
          id="ln-recommended"
          title="Recommended for you"
          note="Blue reads your Blueprint and puts the closest first."
        >
          {cards(rest.slice(0, RECOMMENDED))}
        </Row>
        {rest.length > RECOMMENDED && (
          <Row id="ln-new" title="New this cycle">
            {cards(rest.slice(RECOMMENDED))}
          </Row>
        )}
        <Row
          id="ln-doing"
          title="Ecosystem Simulator"
          note={<Link to="/learn/play">All eight experiences</Link>}
        >
          <ul className="ln-doing">
            {PLAYABLE.map((id) => (
              <li key={id}>
                <PlayCard id={id} done={earned.includes(keyOf(id))} />
              </li>
            ))}
          </ul>
        </Row>
      </main>
    </div>
  );
}
