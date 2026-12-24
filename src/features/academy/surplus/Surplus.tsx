// Split a surplus. The kitchen ended its season ahead. Every group gets its floor, the member
// places the rest, and the split stands only once the pod has signed it.
import { useEffect, useState } from 'react';
import { PEOPLE } from '../../../show/people.ts';
import { Avatar } from '../../../ui/Avatar.tsx';
import { Glyph } from '../../../ui/glyphs.tsx';
import { Lesson } from '../Lesson.tsx';
import { SHARE_VALUE, SURPLUS, floors, move, outcome, remaining, votes, type Allocation } from './surplus.ts';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const VOTE_EVERY = 420;

export default function Surplus() {
  const [open, setOpen] = useState(false);
  const [split, setSplit] = useState<Allocation>(floors);
  const [proposed, setProposed] = useState(false);
  const [counted, setCounted] = useState(0);

  const left = remaining(split);
  const ballots = votes(split);
  const done = proposed && counted === ballots.length;
  const step = !open ? 0 : !proposed ? 1 : 2;
  const yes = 1 + ballots.slice(0, counted).filter((v) => v.yes).length;
  const heldOut = ballots.slice(0, counted).filter((v) => !v.yes);

  useEffect(() => {
    if (!proposed || counted >= ballots.length) return;
    const id = window.setTimeout(() => setCounted((c) => c + 1), VOTE_EVERY);
    return () => window.clearTimeout(id);
  }, [proposed, counted, ballots.length]);

  const replay = () => {
    setOpen(false);
    setSplit(floors());
    setProposed(false);
    setCounted(0);
  };

  return (
    <Lesson
      id="surplus"
      step={step}
      done={done}
      caption={
        [
          'Open Kitchen ended its first season with money left over.',
          left
            ? `Floors come first. ${left} shares of ${money(SHARE_VALUE)} are yours to place.`
            : 'All placed. It is only a proposal until the pod signs.',
          'Your pod is signing.',
        ][step]
      }
      action={
        step === 0
          ? { label: 'Open the books', onClick: () => setOpen(true) }
          : step === 1
            ? { label: 'Propose it to the pod', onClick: () => setProposed(true), disabled: left > 0 }
            : undefined
      }
      onReplay={replay}
    >
      <div className="surplus">
        {!open ? (
          <p className="surplus-closed">
            <span className="bv-mono">Surplus, season one</span>
            <b className="bv-num">{money(SURPLUS)}</b>
          </p>
        ) : (
          <>
            <ul className="surplus-groups">
              {outcome(split).map((group) => (
                <li key={group.id} className={`is-${group.id}`}>
                  <div className="surplus-stack" aria-hidden="true">
                    {Array.from({ length: split[group.id] }, (_, i) => (
                      <i key={i} className={i < group.floor ? 'is-floor' : ''} />
                    ))}
                  </div>
                  <h2>{group.name}</h2>
                  <p className="surplus-amount">
                    <b className="bv-num">{money(group.dollars)}</b>
                    {done && (
                      <span>
                        {group.count} {group.unit}
                      </span>
                    )}
                  </p>
                  {!proposed && (
                    <div className="surplus-move">
                      <button
                        onClick={() => setSplit((a) => move(a, group.id, -1))}
                        disabled={split[group.id] === group.floor}
                        aria-label={`Take a share back from ${group.name}`}
                      >
                        −
                      </button>
                      <button
                        onClick={() => setSplit((a) => move(a, group.id, 1))}
                        disabled={left === 0}
                        aria-label={`Give a share to ${group.name}`}
                      >
                        +
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {proposed ? (
              <div className="surplus-vote" aria-live="polite">
                <ul>
                  <li className="is-yes">
                    <span
                      className="avatar is-you"
                      aria-hidden="true"
                      style={{ ['--size' as string]: '2.2rem' }}
                    >
                      <Glyph name="you" size={16} />
                    </span>
                  </li>
                  {ballots.map((ballot, i) => (
                    <li key={ballot.who} className={i < counted ? (ballot.yes ? 'is-yes' : 'is-no') : ''}>
                      <Avatar person={PEOPLE[ballot.who]} size={2.2} />
                    </li>
                  ))}
                </ul>
                <p>
                  <b className="bv-num">{yes}</b> of 8 signed
                  {done && (heldOut.length ? '. It passes.' : '. It passes, with everyone.')}
                </p>
                {heldOut.map((ballot) => (
                  <p key={ballot.who} className="surplus-dissent">
                    {PEOPLE[ballot.who].name.split(' ')[0]} held out: “{ballot.says}”
                  </p>
                ))}
              </div>
            ) : (
              <p className="surplus-left">
                <b className="bv-num">{left}</b>
                <span className="bv-mono">shares left to place</span>
              </p>
            )}
          </>
        )}
      </div>
    </Lesson>
  );
}
