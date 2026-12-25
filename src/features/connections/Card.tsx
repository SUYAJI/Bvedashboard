// What the network says about one person, or about the question the member last sent through it.
import { Link } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { take } from '../../show/live.ts';
import { Face } from '../../ui/Face.tsx';
import { Under } from '../trace/Under.tsx';
import { isFar, skillWords, TIED, type Connections, type Someone } from './ties.ts';

interface PersonCardProps {
  person: Someone;
  network: Connections;
  onClose: () => void;
}

export function PersonCard({ person, network, onClose }: PersonCardProps) {
  const through = isFar(person)
    ? [...network.near, ...network.far].find((p) => p.id === person.via)
    : undefined;
  const { hello } = person;
  // An introduction needs somebody the member already stands beside.
  const direct = !through || network.near.some((p) => p.id === through.id);

  return (
    <section className="cn-card cc-glass" aria-label={person.name}>
      <header>
        <Face who={person} />
        <div>
          <h2>{person.name}</h2>
          <p>
            {person.role} in {person.hood}
          </p>
        </div>
        <button type="button" className="cc-pill is-bare cn-close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </header>
      <p>
        {through
          ? `${through.first} and ${person.first} ${TIED[person.tie]}.`
          : 'met' in person && person.met
            ? `You and ${person.first} ${person.tie === 'same pod' ? 'have said hello' : TIED[person.tie]}.`
            : `You share a pod and have not met yet.`}
      </p>
      <ul className="cn-holds" aria-label="What they hold">
        {person.holds.map((skill) => (
          <li key={skill}>{skillWords(skill)}</li>
        ))}
      </ul>
      <div className="cn-do">
        {hello && direct && (
          <button className="cc-pill is-voice" onClick={() => void take(hello)}>
            {through ? `Ask ${through.first} to introduce you` : `Say hello to ${person.first}`}
          </button>
        )}
        <Link className="cc-pill" to={`/people/${person.id}`}>
          See {person.first}’s page
        </Link>
        <Under subject={`vouch:${person.id}`} about={person.name} compact />
      </div>
    </section>
  );
}

export function Answer({ network, onChoose }: { network: Connections; onChoose: (id: string) => void }) {
  const asked = network.asked!;
  const everyone = [network.you, ...network.near, ...network.far];
  const way = asked.way.map((id) => everyone.find((p) => p.id === id)).filter((p) => p !== undefined);
  const found = way.length > 1 ? way.at(-1)! : null;
  const holds = asked.holds && skillWords(asked.holds);

  return (
    <section className="cn-card cc-glass" aria-labelledby="cn-answer">
      <h2 id="cn-answer">
        {found
          ? `${found.first} holds ${holds}`
          : asked.state === 'unfunded'
            ? 'It was not sent'
            : `Nobody in reach holds that yet`}
      </h2>
      <p>You asked for “{asked.text.replace(/[.!?]+$/, '')}”.</p>
      {found && (
        <ol className="cn-way">
          {way.map((p) => (
            <li key={p.id}>
              {p.id === network.you.id ? (
                <span className="cn-way-you">You</span>
              ) : (
                <button type="button" onClick={() => onChoose(p.id)}>
                  <Face who={p} small />
                  {p.first}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {asked.state === 'refused' && (
        <p>Your pod asks for more trust between you first. Say hello, and do something small together.</p>
      )}
      {asked.state === 'unanswered' && (
        <p>
          It reached {asked.reached} people. Post it as a request and it stays open for whoever comes next.
        </p>
      )}
      {asked.state === 'unfunded' && (
        <p>Passing on other people’s questions brings back the fuel it takes to ask your own.</p>
      )}
      <div className="cn-do">
        {asked.agree && found && (
          <button className="cc-pill is-voice" onClick={() => void take(asked.agree!)}>
            Agree with {found.first}
          </button>
        )}
        {found ? (
          <Link className="cc-pill" to={`/people/${found.id}`}>
            See {found.first}’s page
          </Link>
        ) : (
          <Link className="cc-pill" to="/create">
            Post a request
          </Link>
        )}
        <Under subject={`question:${asked.id}`} about="how it travelled" compact />
      </div>
    </section>
  );
}
