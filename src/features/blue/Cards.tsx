// What Blue shows alongside an answer: the cycle as a chart, the cohort as a report, ideas the
// member can propose, people to meet, the week, and the switches for what Blue may read.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { togglePermit, useAsides } from '../../show/asides.ts';
import { take, useView, type View } from '../../show/live.ts';
import { initials } from '../../show/people.ts';
import { livePath } from '../learn/live.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { PERMIT_LABEL, type CardKind, type Permit } from './script.ts';
import './cards.css';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

function Chart({ ecosystem }: View) {
  const { weekly, circulation, cooperation } = ecosystem;
  const top = Math.max(1, ...weekly);
  const ring = 2 * Math.PI * 30;
  const pitch = 234 / Math.max(1, weekly.length);
  return (
    <div className="bc-chart">
      <figure>
        <svg
          viewBox="0 0 240 110"
          role="img"
          aria-label={`Value moved between neighbours by week. The most in one week was ${money(top)}`}
        >
          {weekly.map((value, i) => {
            const h = (value / top) * 84;
            return (
              <g key={i}>
                <rect
                  className={i === weekly.length - 1 ? 'is-now' : ''}
                  x={6 + i * pitch}
                  y={92 - h}
                  width={pitch * 0.7}
                  height={h}
                  rx="4"
                />
                {(weekly.length <= 8 || i % 2 === 0) && (
                  <text x={6 + i * pitch + pitch * 0.35} y="106">
                    W{i + 1}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <figcaption>
          <b>{money(circulation)}</b> moved between neighbours this cycle
        </figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 80 80" role="img" aria-label={`${cooperation} percent of agreements cross pods`}>
          <circle cx="40" cy="40" r="30" className="bc-ring" />
          <circle
            cx="40"
            cy="40"
            r="30"
            className="bc-ring is-on"
            strokeDasharray={`${(cooperation / 100) * ring} ${ring}`}
            transform="rotate(-90 40 40)"
          />
          <text x="40" y="46">
            {cooperation}
          </text>
        </svg>
        <figcaption>Cooperation index</figcaption>
      </figure>
    </div>
  );
}

function Report({ ecosystem }: View) {
  const rows: Array<[string, string]> = [
    ['Pods', String(ecosystem.pods)],
    ['Members in step', `${ecosystem.inStep} of ${ecosystem.members}`],
    ['Circulation', money(ecosystem.circulation)],
    ['Last week', `${ecosystem.growth > 0 ? '+' : ''}${ecosystem.growth}%`],
    ['Cooperation', `${ecosystem.cooperation}%`],
    ['Agreements kept', `${ecosystem.agreementsKept}%`],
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

function Ideas({ ideas }: View) {
  const [proposed, setProposed] = useState<string[]>([]);
  return (
    <ul className="bc-list">
      {ideas.map((idea) => (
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
            <button
              className="cc-pill"
              onClick={() => {
                // Proposing says it in the pod as an offer, the first step of a flow.
                void take({ type: 'say', kind: 'offer', text: idea.title });
                setProposed((p) => [...p, idea.id]);
              }}
            >
              Propose
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function People({ introductions }: View) {
  const [asked, setAsked] = useState<string[]>([]);
  return (
    <ul className="bc-list">
      {introductions.map(({ who, role, hood, holds }) => (
        <li key={who.id}>
          <span className="cc-face" aria-hidden="true" style={{ ['--hue' as string]: who.hue }}>
            {initials(who.name)}
          </span>
          <p>
            <b>{who.name}</b>
            <span>
              {role} · {hood} · holds {holds}
            </span>
          </p>
          {asked.includes(who.id) ? (
            <span className="bc-done">
              <Glyph name="agree" size={16} stroke={2} /> Asked around, see Home
            </span>
          ) : (
            <button
              className="cc-pill"
              onClick={() => {
                // An introduction is a question for what they hold, sent through the people between.
                void take({ type: 'ask', text: holds });
                setAsked((a) => [...a, who.id]);
              }}
            >
              Introduce me
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function Week({ week, waiting }: View) {
  return (
    <ul className="bc-list">
      {week.map((row) => (
        <li key={row.what}>
          <span className="bc-when">{row.when}</span>
          <p>
            <b>{row.what}</b>
          </p>
        </li>
      ))}
      {waiting.map((item) => (
        <li key={item.id}>
          <span className="bc-when">Waiting</span>
          <p>
            <b>{item.title}</b>
          </p>
          <Link className="cc-pill" to="/">
            Answer <Glyph name="arrow" size={16} />
          </Link>
        </li>
      ))}
      <li>
        <span className="bc-when">Live now</span>
        <p>
          <b>The Orchestrator Podcast is asking for haves</b>
        </p>
        <Link className="cc-pill" to={livePath}>
          Go <Glyph name="arrow" size={16} />
        </Link>
      </li>
    </ul>
  );
}

function Permits() {
  const { permits } = useAsides();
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

const CARDS: Record<CardKind, (view: View) => JSX.Element> = {
  chart: Chart,
  report: Report,
  ideas: Ideas,
  people: People,
  week: Week,
  permits: Permits,
};

export function Card({ kind }: { kind: CardKind }) {
  const view = useView();
  const Body = CARDS[kind];
  if (!view) return null;
  return (
    <div className={`bc is-${kind}`}>
      <Body {...view} />
    </div>
  );
}
