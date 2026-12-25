// The Economic Identity Test. Five taps, then the identity the member leans to, which they can keep.
import { useState } from 'react';
import { take } from '../../show/live.ts';
import { IDENTITY_LINE, leaning, orderFor, QUESTIONS, type EconomicIdentity } from './identity.ts';

export function IdentityTest({ current }: { current: EconomicIdentity | null }) {
  const [picks, setPicks] = useState<EconomicIdentity[]>([]);
  const [open, setOpen] = useState(current === null);
  const question = QUESTIONS[picks.length];
  const found = leaning(picks);

  if (!open && current)
    return (
      <div className="me-identity">
        <p className="me-lean">
          You lean <b>{current}</b>
        </p>
        <p>{IDENTITY_LINE[current]}</p>
        <button
          type="button"
          className="cc-pill"
          onClick={() => {
            setPicks([]);
            setOpen(true);
          }}
        >
          Take it again
        </button>
      </div>
    );

  if (!question && found)
    return (
      <div className="me-identity">
        <p className="me-lean" role="status">
          You lean <b>{found}</b>
        </p>
        <p>{IDENTITY_LINE[found]}</p>
        <div className="me-row">
          <button
            type="button"
            className="cc-pill is-voice"
            onClick={() => {
              void take({ type: 'set-identity', identity: found });
              setOpen(false);
            }}
          >
            {current === found ? `Keep ${found}` : `Make ${found} mine`}
          </button>
          <button type="button" className="cc-pill" onClick={() => setPicks([])}>
            Start again
          </button>
        </div>
      </div>
    );

  return (
    <fieldset className="me-test">
      <legend>
        <span>
          {picks.length + 1} of {QUESTIONS.length}
        </span>
        {question.ask}
      </legend>
      <ul>
        {orderFor(picks.length).map((identity) => (
          <li key={identity}>
            <button type="button" className="me-answer" onClick={() => setPicks([...picks, identity])}>
              {question.answers[identity]}
            </button>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
