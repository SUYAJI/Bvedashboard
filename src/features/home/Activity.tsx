// What is happening around the network, newest first. A new line arrives every few seconds.
import { useEffect, useState } from 'react';
import { PEOPLE } from '../../show/people.ts';
import { Avatar } from '../../ui/Avatar.tsx';
import { HAPPENINGS } from './data.ts';

const EVERY = 3400;
const SHOWN = 6;
const AGO = ['now', '1 min', '2 min', '4 min', '6 min', '9 min'];

export function Activity() {
  const [head, setHead] = useState(SHOWN - 1);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setHead((h) => h + 1);
    }, EVERY);
    return () => window.clearInterval(id);
  }, []);

  const lines = Array.from({ length: SHOWN }, (_, i) => {
    const n = head - i;
    return { n, ...HAPPENINGS[n % HAPPENINGS.length] };
  });

  return (
    <section className="activity bv-panel" aria-labelledby="activity-title">
      <header>
        <h2 id="activity-title">Around you</h2>
        <span className="bv-mono">Live</span>
      </header>
      <ol role="log" aria-live="off">
        {lines.map((line, i) => (
          <li key={line.n}>
            <Avatar person={PEOPLE[line.who]} size={2} />
            <p>
              <b>{PEOPLE[line.who].name.split(' ')[0]}</b>{' '}
              <span className={`is-${line.signal}`}>{line.text}</span>
              <small>
                {line.where} · {AGO[i]}
              </small>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
