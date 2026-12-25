// What Blue shows alongside an answer: the cycle as a chart, the cohort as a report, ideas the
// member can propose, people to meet, the week, and the switches for what Blue may read.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { togglePermit, useAsides } from '../../show/asides.ts';
import { take, usePage, useView, type View } from '../../show/live.ts';
import { initials } from '../../show/people.ts';
import { livePath } from '../learn/live.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { early, PERMIT_LABEL, type CardKind, type Permit } from './script.ts';
import './cards.css';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

/** What moves in each week of the cycle: what has gone by, this week, and what the engine expects. */
function Chart(view: View) {
  const { ecosystem } = view;
  const cycle = usePage({ name: 'console', without: [] });
  if (!cycle) return <span className="cc-wait is-line" aria-label="Reading the cycle" />;
  const now = Math.floor((cycle.today - 1) / 7);
  const weeks = cycle.weeks.map((week) => Math.round(week.moves.reduce((sum, move) => sum + move.worth, 0)));
  const top = Math.max(1, ...weeks);
  const ring = 2 * Math.PI * 30;
  return (
    <div className={`bc-chart${early(view) ? ' is-early' : ''}`}>
      <figure>
        <ol
          className="bc-weeks"
          aria-label={`Value moved between neighbors in each of ${weeks.length} weeks. It is week ${now + 1}`}
        >
          {weeks.map((value, i) => (
            <li key={i} className={i < now ? undefined : i === now ? 'is-now' : 'is-ahead'}>
              <i style={{ height: `${(value / top) * 100}%` }} />
              <span className="cc-sr">{`Week ${i + 1}: ${money(value)}${i > now ? ' expected' : ''}`}</span>
            </li>
          ))}
        </ol>
        <figcaption>
          {!early(view) && (
            <span>
              <b>{money(ecosystem.circulation)}</b> so far
            </span>
          )}
          <span>
            <b>{money(cycle.totals.worth)}</b> expected by day {cycle.length}
          </span>
        </figcaption>
      </figure>
      {!early(view) && (
        <figure>
          <svg
            viewBox="0 0 80 80"
            role="img"
            aria-label={`${ecosystem.cooperation} percent of agreements cross pods`}
          >
            <circle cx="40" cy="40" r="30" className="bc-ring" />
            <circle
              cx="40"
              cy="40"
              r="30"
              className="bc-ring is-on"
              strokeDasharray={`${(ecosystem.cooperation / 100) * ring} ${ring}`}
              transform="rotate(-90 40 40)"
            />
            <text x="40" y="46">
              {ecosystem.cooperation}
            </text>
          </svg>
          <figcaption>Cooperation index</figcaption>
        </figure>
      )}
      <Link className="cc-pill" to="/console">
        Watch it on the map <Glyph name="arrow" size={16} />
      </Link>
    </div>
  );
}

function Report(view: View) {
  const { ecosystem } = view;
  const rows: Array<[string, string]> = [
    ['Pods', String(ecosystem.pods)],
    ['Members in step', `${ecosystem.inStep} of ${ecosystem.members}`],
    ...(early(view)
      ? ([
          ['Places being built', String(ecosystem.building)],
          ['Offers open', String(ecosystem.offers)],
          ['Asks open', String(ecosystem.needs)],
          ['Gatherings to come', String(view.gatherings.length)],
        ] as Array<[string, string]>)
      : ([
          ['Circulation', money(ecosystem.circulation)],
          ['Last week', `${ecosystem.growth > 0 ? '+' : ''}${ecosystem.growth}%`],
          ['Cooperation', `${ecosystem.cooperation}%`],
          ['Agreements kept', `${ecosystem.agreementsKept}%`],
        ] as Array<[string, string]>)),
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
            <span className="cc-parts">
              <span>{role}</span>
              <span>{hood}</span>
              <span>holds {holds}</span>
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
            <span>{item.lines[0]}</span>
          </p>
          <Link className="cc-pill" to="/">
            Answer <Glyph name="arrow" size={16} />
          </Link>
        </li>
      ))}
      <li>
        <span className="bc-when">Live now</span>
        <p>
          <b>The Orchestrator Podcast</b>
          <span>The hosts are asking the room what people have to share.</span>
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

/** What only tells the member something stays as it was when Blue said it, like the words above it. */
const TOLD: readonly CardKind[] = ['report', 'week'];

export function Card({ kind }: { kind: CardKind }) {
  const now = useView();
  const [then] = useState(now);
  const view = TOLD.includes(kind) ? then : now;
  const Body = CARDS[kind];
  if (!view) return null;
  return (
    <div className={`bc is-${kind}`}>
      <Body {...view} />
    </div>
  );
}
