// What Blue shows alongside an answer: the cycle as a chart, the cohort as a report, ideas the
// member can propose, people to meet, the week, and the switches for what Blue may read.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { togglePermit, useMember } from '../../show/member.ts';
import { initials, PEOPLE } from '../../show/people.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { NEIGHBOURHOODS } from '../adam/agent.ts';
import { ECOSYSTEM, INTRODUCTIONS, PERMIT_LABEL, ideasFor, type CardKind, type Permit } from './script.ts';
import './cards.css';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

function Chart() {
  const top = Math.max(...ECOSYSTEM.weekly);
  const ring = 2 * Math.PI * 30;
  return (
    <div className="bc-chart">
      <figure>
        <svg
          viewBox="0 0 240 110"
          role="img"
          aria-label={`Local circulation by week, rising to ${money(top)} in week 6`}
        >
          {ECOSYSTEM.weekly.map((value, i) => {
            const h = (value / top) * 84;
            return (
              <g key={i}>
                <rect
                  className={i === ECOSYSTEM.weekly.length - 1 ? 'is-now' : ''}
                  x={8 + i * 39}
                  y={92 - h}
                  width="27"
                  height={h}
                  rx="4"
                />
                <text x={21.5 + i * 39} y="106">
                  W{i + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <figcaption>
          <b>{money(ECOSYSTEM.circulation)}</b> circulated locally this cycle
        </figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 80 80" role="img" aria-label={`Cooperation index ${ECOSYSTEM.cooperation} percent`}>
          <circle cx="40" cy="40" r="30" className="bc-ring" />
          <circle
            cx="40"
            cy="40"
            r="30"
            className="bc-ring is-on"
            strokeDasharray={`${(ECOSYSTEM.cooperation / 100) * ring} ${ring}`}
            transform="rotate(-90 40 40)"
          />
          <text x="40" y="46">
            {ECOSYSTEM.cooperation}
          </text>
        </svg>
        <figcaption>Cooperation index</figcaption>
      </figure>
    </div>
  );
}

function Report() {
  const cohort = NEIGHBOURHOODS.find((n) => n.id === 'portland')!;
  const rows: Array<[string, string]> = [
    ['Pods', String(ECOSYSTEM.pods)],
    ['Members', `${ECOSYSTEM.members} of ${cohort.of}`],
    ['Circulation', money(ECOSYSTEM.circulation)],
    ['Growth', `+${ECOSYSTEM.growth}%`],
    ['Cooperation', `${ECOSYSTEM.cooperation}%`],
    ['Agreements kept', `${ECOSYSTEM.agreementsKept}%`],
  ];
  return (
    <dl className="bc-report">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Ideas() {
  const { role } = useMember();
  const [proposed, setProposed] = useState<string[]>([]);
  return (
    <ul className="bc-list">
      {ideasFor(role).map((idea) => (
        <li key={idea.id}>
          <p>
            <b>{idea.title}</b>
            <span>{idea.why}</span>
          </p>
          {proposed.includes(idea.id) ? (
            <span className="bc-done">
              <Glyph name="agree" size={16} stroke={2} /> Flow opened
            </span>
          ) : (
            <button className="cc-pill" onClick={() => setProposed((p) => [...p, idea.id])}>
              Propose
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function People() {
  const { role } = useMember();
  const [asked, setAsked] = useState<string[]>([]);
  return (
    <ul className="bc-list">
      {INTRODUCTIONS[role].map((id) => {
        const person = PEOPLE[id];
        return (
          <li key={id}>
            <span className="cc-face" aria-hidden="true" style={{ ['--hue' as string]: person.hue }}>
              {initials(person.name)}
            </span>
            <p>
              <b>{person.name}</b>
              <span>
                {person.role} · {person.hood}
              </span>
            </p>
            {asked.includes(id) ? (
              <span className="bc-done">
                <Glyph name="agree" size={16} stroke={2} /> Blue asked
              </span>
            ) : (
              <button className="cc-pill" onClick={() => setAsked((a) => [...a, id])}>
                Introduce me
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Week() {
  const rows = [
    { when: 'Sat 9:00', what: 'Prep at Open Kitchen with Imani', to: '/' },
    { when: 'Open', what: 'Your Tuesday shift needs one more co-signature', to: '/' },
    { when: 'Live now', what: 'The Orchestrator Podcast is asking for haves', to: '/studio' },
  ];
  return (
    <ul className="bc-list">
      {rows.map((row) => (
        <li key={row.what}>
          <span className="bc-when">{row.when}</span>
          <p>
            <b>{row.what}</b>
          </p>
          <Link className="cc-pill" to={row.to}>
            Go <Glyph name="arrow" size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Permits() {
  const { permits } = useMember();
  return (
    <ul className="bc-list">
      {(Object.keys(PERMIT_LABEL) as Permit[]).map((key) => (
        <li key={key}>
          <p>
            <b>{PERMIT_LABEL[key]}</b>
            <span>{permits[key] ? 'Blue can read this' : 'Closed to Blue'}</span>
          </p>
          <button
            className="bc-switch"
            role="switch"
            aria-checked={permits[key]}
            aria-label={PERMIT_LABEL[key]}
            onClick={() => togglePermit(key)}
          >
            <i />
          </button>
        </li>
      ))}
    </ul>
  );
}

const CARDS: Record<CardKind, () => JSX.Element> = {
  chart: Chart,
  report: Report,
  ideas: Ideas,
  people: People,
  week: Week,
  permits: Permits,
};

export function Card({ kind }: { kind: CardKind }) {
  const Body = CARDS[kind];
  return (
    <div className={`bc is-${kind}`}>
      <Body />
    </div>
  );
}
