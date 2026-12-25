// The Community Resource Tree: everything people here have said they hold, as leaves on one tree.
// The member's own are blue. A limb opens to what hangs on it and who holds each thing.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { Icon } from '../../identity/Icon.tsx';
import { capital } from '../../lib/words.ts';
import { usePage, useView } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { pageOf } from '../../ui/pageOf.ts';
import { PortalPage } from '../portals/PortalPage.tsx';
import { Under } from '../trace/Under.tsx';
import { COLOURS, KINDS, together, type Held, type Resources as Reading, type Sector } from './sectors.ts';
import { Tree } from './Tree.tsx';
import './resources.css';

const FACES = 5;

const page = (id: string, yours: boolean) => (yours ? '/me' : pageOf(id));

function Thing({ held, resources }: { held: Held; resources: Reading }) {
  const people = held.leaves.map((leaf) => ({ leaf, who: resources.holders[leaf.holder] }));
  return (
    <details className="rs-thing">
      <summary>
        <span>
          <b>{held.name}</b>
          {KINDS[held.kind]} · {people.length === 1 ? people[0].who.first : `${people.length} people`}
        </span>
        <span className="rs-faces">
          {people.slice(0, FACES).map(({ leaf, who }) => (
            <Face key={leaf.subject} who={who} small />
          ))}
        </span>
      </summary>
      <ul>
        {people.map(({ leaf, who }) => (
          <li key={leaf.subject}>
            {page(who.id, leaf.yours) ? (
              <Link to={page(who.id, leaf.yours)!}>
                <Face who={who} small />
                {leaf.yours ? 'You' : who.name}
              </Link>
            ) : (
              <span>
                <Face who={who} small />
                {who.name}
              </span>
            )}
            {leaf.amount && <small>{leaf.amount}</small>}
            <Under subject={leaf.subject} about={`${held.name}, ${who.name}`} compact />
          </li>
        ))}
      </ul>
    </details>
  );
}

function Limb({ sector, resources, onClose }: { sector: Sector; resources: Reading; onClose: () => void }) {
  return (
    <>
      <header>
        <h2>
          <i style={{ background: COLOURS[sector.id] }} aria-hidden="true" />
          {capital(sector.id)}
        </h2>
        <button type="button" className="cc-pill is-bare rs-close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </header>
      <div className="rs-things">
        {together(sector.leaves).map((held) => (
          <Thing key={`${held.kind} ${held.name}`} held={held} resources={resources} />
        ))}
      </div>
    </>
  );
}

/** The member's Resource Wallet: their own leaves. */
function Wallet() {
  const me = useView()?.me;
  return (
    <>
      <header>
        <h2>
          <i className="is-yours" aria-hidden="true" />
          Your Resource Wallet
        </h2>
      </header>
      <p>The blue leaves are yours. Each one is a token you own.</p>
      <ul className="rs-wallet">
        {me?.tree.flatMap((sector) =>
          sector.kinds.flatMap((kind) =>
            kind.tokens.map((token) => (
              <li key={token.address}>
                <p>
                  <b>{token.name}</b>
                  {token.amount ?? KINDS[kind.kind] ?? capital(kind.kind)}
                </p>
                <Under subject={token.subject} about={token.name} compact />
              </li>
            )),
          ),
        )}
      </ul>
      <div className="rs-do">
        <Link className="cc-pill is-voice" to="/create">
          Add a leaf
        </Link>
        <Link className="cc-pill" to="/me">
          Who can see them
        </Link>
      </div>
    </>
  );
}

export default function Resources() {
  const resources = usePage({ name: 'resources' });
  const [chosen, setChosen] = useState<number | null>(null);
  const sector = chosen === null ? undefined : resources?.sectors[chosen];

  return (
    <PortalPage portal="resources" className="rs">
      <div className="rs-side">
        <OnPhoto className="po-head">
          <h1>Resources</h1>
          <p>Everything people here have, as one tree.</p>
        </OnPhoto>
        <section className="rs-panel cc-glass-day" aria-live="polite">
          {sector && resources ? (
            <Limb key={sector.id} sector={sector} resources={resources} onClose={() => setChosen(null)} />
          ) : (
            <Wallet />
          )}
        </section>
      </div>
      <Tree resources={resources} chosen={chosen} onChoose={setChosen} />
    </PortalPage>
  );
}
