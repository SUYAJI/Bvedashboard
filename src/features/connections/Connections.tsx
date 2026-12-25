// The member's network, seen from where they stand in it. The people they know are around them, and
// past each of them the people that person could introduce. Asking for something sends a question
// out through it, and the way it went lights up.
import { useMemo, useRef, useState } from 'react';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { inWords } from '../../lib/words.ts';
import { take, usePage } from '../../show/live.ts';
import { PortalPage } from '../portals/PortalPage.tsx';
import { Answer, PersonCard } from './Card.tsx';
import { Field } from './Field.tsx';
import { skillWords, type Connections as Network } from './ties.ts';
import './connections.css';

/** Words that say somebody is being looked for, and not what for. */
const SMALL = new Set(['who', 'can', 'someone', 'somebody', 'with', 'that', 'knows', 'help', 'need', 'for']);

/** The people whose talents a few typed letters could mean. */
function matching(network: Network | undefined, typed: string): Set<string> | null {
  const words = typed
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length > 2 && !SMALL.has(word));
  if (!network || words.length === 0) return null;
  const holds = (skills: string[]) =>
    skills.some((skill) =>
      words.some((word) =>
        skillWords(skill)
          .split(' ')
          .some((s) => s.startsWith(word)),
      ),
    );
  return new Set([...network.near, ...network.far].filter((p) => holds(p.holds)).map((p) => p.id));
}

/** A few things the member's own people cannot do and somebody one step further can. */
function furtherOut(network: Network | undefined): string[] {
  if (!network) return [];
  const here = new Set(network.near.flatMap((p) => p.holds));
  return [...new Set(network.far.flatMap((p) => p.holds.slice(0, 1)))]
    .filter((s) => !here.has(s))
    .slice(0, 3);
}

export default function Connections() {
  const network = usePage({ name: 'connections' });
  const [chosen, setChosen] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [asking, setAsking] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const lit = useMemo(() => matching(network, typed), [network, typed]);
  const person = network && [...network.near, ...network.far].find((p) => p.id === chosen);

  const show = () =>
    requestAnimationFrame(() => card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));

  async function ask(text: string) {
    if (!text.trim() || asking) return;
    setAsking(true);
    await take({ type: 'ask', text });
    setAsking(false);
    setChosen(null);
    setTyped('');
    show();
  }

  return (
    <PortalPage portal="connections" tone="night" className="cn">
      <div className="cn-side">
        <OnPhoto className="po-head">
          <h1>Connections</h1>
          <p>The people around you, and who each of them could lead you to.</p>
        </OnPhoto>

        <form
          className="cn-ask cc-glass"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(typed);
          }}
        >
          <label htmlFor="cn-ask">Who are you looking for?</label>
          <div>
            <input
              id="cn-ask"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Someone who can…"
              maxLength={120}
              autoComplete="off"
            />
            <button className="cc-pill is-action" disabled={!typed.trim() || asking}>
              Ask
            </button>
          </div>
          <p aria-live="polite">
            {lit
              ? lit.size
                ? `${inWords(lit.size)} ${lit.size === 1 ? 'person' : 'people'} here. Ask to go further.`.replace(
                    /^./,
                    (c) => c.toUpperCase(),
                  )
                : 'Nobody here. Ask, and it goes out through the people you know.'
              : 'It goes out through the people you know, one after another.'}
          </p>
          {!typed && !network?.asked && (
            <ul>
              {furtherOut(network).map((skill) => (
                <li key={skill}>
                  <button type="button" className="cc-pill" onClick={() => void ask(skillWords(skill))}>
                    {skillWords(skill)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <div ref={card} className="cn-card-place" aria-live="polite">
          {network && person ? (
            <PersonCard person={person} network={network} onClose={() => setChosen(null)} />
          ) : (
            network?.asked && <Answer network={network} onChoose={setChosen} />
          )}
        </div>
      </div>

      <Field
        network={network}
        chosen={chosen}
        lit={lit}
        onChoose={(id) => {
          setChosen(id === chosen ? null : id);
          show();
        }}
      />
    </PortalPage>
  );
}
