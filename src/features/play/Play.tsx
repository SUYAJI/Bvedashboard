// The Ecosystem Simulator: all eight experiences, the four that can be played and the four that
// are still under the mist.
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Ground } from '../../identity/Ground.tsx';
import { Icon } from '../../identity/Icon.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { useView } from '../../show/live.ts';
import { LiveBar } from '../studio/LiveBar.tsx';
import { keyOf, LOCKED, PLAYABLE } from './catalog.ts';
import { PlayCard } from './PlayCard.tsx';
import { capital, inWords } from '../../lib/words.ts';
import '../../identity/identity.css';
import './play-page.css';

export default function Play() {
  const view = useView();
  const earned = view?.said.earned ?? [];
  const played = PLAYABLE.filter((id) => earned.includes(keyOf(id))).length;

  useEffect(() => {
    document.title = 'Ecosystem Simulator · CACOON';
  }, []);

  return (
    <div className="cc cc-day pp">
      <Ground />
      <TopBar tone="day" current="learn" />
      <LiveBar tone="day" />
      <main className="pp-body" id="main-content">
        <OnPhoto className="pp-head">
          <Link to="/learn" className="pp-back">
            <Icon name="back" size={18} /> Learn
          </Link>
          <h1>Ecosystem Simulator</h1>
          <p>Short, and played on real ground. Each one pays {view?.pays.lesson ?? 10}&nbsp;credits, once.</p>
        </OnPhoto>

        <section className="pp-shelf cc-glass-day" aria-labelledby="pp-open">
          <header>
            <h2 id="pp-open">Open now</h2>
            <p aria-live="polite">
              {played === 0
                ? 'None played yet'
                : played === PLAYABLE.length
                  ? 'All four played'
                  : `${capital(inWords(played))} of ${inWords(PLAYABLE.length)} played`}
            </p>
          </header>
          <ul className="pp-open">
            {PLAYABLE.map((id) => (
              <li key={id}>
                <PlayCard id={id} done={earned.includes(keyOf(id))} />
              </li>
            ))}
          </ul>
        </section>

        <section className="pp-shelf cc-glass-day" aria-labelledby="pp-locked">
          <header>
            <h2 id="pp-locked">Still under the mist</h2>
            <p>Coming this cycle</p>
          </header>
          <ul className="pp-locked">
            {LOCKED.map(({ id, title, about, line }) => (
              <li key={id}>
                <Icon name="lock" size={22} />
                <span className="pc-about">{about}</span>
                <b>{title}</b>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
