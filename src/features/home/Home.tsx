// The member's home, in daylight. They arrive as someone already in a pod, mid-cycle: Blue has
// things waiting, tonight's session is live, a bucket is filling, and people nearby are offering
// and asking. Eight lenses open onto the rest. Everything is glass over one morning photograph.
import { Fragment, useEffect } from 'react';
import { daypart, GREETING } from '../../identity/daylight.ts';
import { Ground } from '../../identity/Ground.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { Bucket } from '../fund/Bucket.tsx';
import { useView } from '../../show/live.ts';
import { Lenses } from '../portals/Lenses.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { BlueTalk } from './BlueTalk.tsx';
import { Lineup } from './Lineup.tsx';
import { LiveCard } from './LiveCard.tsx';
import { Stream } from './Stream.tsx';
import './home.css';

export default function Home() {
  const now = new Date();
  const view = useView();

  useEffect(() => {
    document.title = 'CACOON';
  }, []);

  return (
    <div className="cc cc-day hm">
      <Ground />
      <TopBar tone="day" current="home" />
      <LiveBar tone="day" />
      <main className="hm-body" id="main-content">
        <div className="hm-top">
          <OnPhoto className="hm-greet">
            <h1>
              {GREETING[daypart(now.getHours())].split(' ').map((word) => (
                <Fragment key={word}>
                  <span>{word}</span>{' '}
                </Fragment>
              ))}
            </h1>
            <p aria-live="polite">
              {view ? (
                `Day ${view.cycle.day} of ${view.cycle.length} in ${view.pod.name.replace(/ pod$/, '')}.`
              ) : (
                <span className="cc-wait is-line" aria-label="Opening your pod" />
              )}
            </p>
          </OnPhoto>
          <nav className="hm-portals" aria-label="Portals">
            <Lenses className="hm-lenses" />
          </nav>
        </div>
        <div className="hm-grid">
          <BlueTalk />
          <LiveCard />
          <div className="hm-fund cc-glass-day">
            <Bucket />
          </div>
          <Stream />
        </div>
        <Lineup />
      </main>
    </div>
  );
}
