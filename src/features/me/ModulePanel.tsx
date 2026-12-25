// What a module of the journey opens to: what the member already holds in it, and the way to add to it.
import { Link } from 'react-router-dom';
import { initials } from '../../show/people.ts';
import { take, type View } from '../../show/live.ts';
import { Under } from '../trace/Under.tsx';
import { IDENTITY_LINE } from './identity.ts';
import { IdentityTest } from './IdentityTest.tsx';
import { listed, title, tokensOf, type ModuleId, type Token } from './modules.ts';
import { Say } from './Say.tsx';

function Tokens({ tokens, none }: { tokens: Token[]; none: string }) {
  if (tokens.length === 0) return <p className="me-none">{none}</p>;
  return (
    <ul className="me-tokens">
      {tokens.map((token) => (
        <li key={token.address} className="me-token">
          <p>
            <b>{token.name}</b>
            {token.amount && <span>{token.amount}</span>}
          </p>
          <Under subject={token.subject} about={token.name} compact />
        </li>
      ))}
    </ul>
  );
}

function Pod({ view }: { view: View }) {
  return (
    <ul className="me-pod">
      {view.me.pod.map((person) => (
        <li key={person.id}>
          <span className="cc-face" aria-hidden="true" style={{ ['--hue' as string]: person.hue }}>
            {initials(person.name)}
          </span>
          <p>
            <b>{person.name}</b>
            <span>
              {person.role} · holds {listed(person.holds)}
            </span>
            {person.tie && <span className="me-tie">{title(person.tie)}</span>}
          </p>
          {!person.tie && (
            <button
              type="button"
              className="cc-pill"
              onClick={() => void take({ type: 'meet', personId: person.id })}
              aria-label={`Introduce yourself to ${person.name}`}
            >
              Say hello
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

function Summary({ view }: { view: View }) {
  const { me, member, pod, waiting } = view;
  const wants = tokensOf(me, 'need').map((token) => token.name);
  return (
    <div className="me-summary">
      <p className="me-pattern">
        {me.identity
          ? `You are ${article(me.identity)} ${me.identity}, and ${article(member.role)} ${member.role} in the ${pod.name}. `
          : `You are ${article(member.role)} ${member.role} in the ${pod.name}, and have not taken the identity test yet. `}
        You bring {listed(me.talents.slice(0, 4).map((skill) => skill.replaceAll('-', ' ')))}.{' '}
        {wants.length > 0 && `You are asking for: ${wants[0].replace(/[.!?]+$/, '')}. `}
        {me.project && `You are working toward: ${me.project.replace(/[.!?]+$/, '')}.`}
      </p>
      {me.identity && <p>{IDENTITY_LINE[me.identity]}</p>}
      <p>
        Your role in the pod comes from <Link to="/academy/dna">Find your role</Link>, and you can change it
        there.
      </p>
      <h4>What Blue is bringing you from this</h4>
      {waiting.length === 0 ? (
        <p className="me-none">Nothing is waiting right now.</p>
      ) : (
        <ul className="me-bringing">
          {waiting.slice(0, 3).map((item) => (
            <li key={item.id}>
              <p>
                <b>{item.title}</b>
                <span>{item.lines[0]}</span>
              </p>
              <Under subject={item.trace} about={item.title} compact />
            </li>
          ))}
        </ul>
      )}
      <Link className="cc-pill is-voice" to="/">
        Answer on Home
      </Link>
    </div>
  );
}

export function ModulePanel({ id, view }: { id: ModuleId; view: View }) {
  const { me } = view;
  switch (id) {
    case 'resources':
      return (
        <>
          <Tokens
            tokens={tokensOf(me, 'time', 'service', 'product')}
            none="Nothing named yet. Your time is counted once you say how much of it you have."
          />
          <Say
            what="have"
            label="What do you have to share?"
            placeholder="A tool, a room, a skill you would lend"
          />
        </>
      );
    case 'talents':
      return (
        <>
          <Tokens tokens={tokensOf(me, 'skill')} none="No talents named yet." />
          <Say what="talent" label="Describe a strength" placeholder="I can…" />
        </>
      );
    case 'needs':
      return (
        <>
          <Tokens tokens={tokensOf(me, 'need', 'project')} none="You have not asked for anything yet." />
          {view.said.note && view.said.noteTrace?.startsWith('question:') && (
            <p className="me-blue">
              <b>Blue</b> {view.said.note}
            </p>
          )}
          <Say what="want" label="What do you need this season?" placeholder="Someone who can…" />
          <Say
            what="project"
            label={me.project ? 'Change your project' : 'What is your project?'}
            placeholder="Something you would like to see exist"
          />
        </>
      );
    case 'identity':
      return <IdentityTest current={me.identity} />;
    case 'pod':
      return <Pod view={view} />;
    case 'summary':
      return <Summary view={view} />;
  }
}
