// Under the surface of one card: the records that were said to make it, how they are linked, who
// holds a copy and the credits that moved. The engine reads it out and checks each signature; this
// lays it out as a sheet over the screen the card is on.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../identity/Icon.tsx';
import { trace as readTrace, useView, type Trace } from '../../show/live.ts';
import { closeTrace } from './store.ts';
import './trace.css';

type Proof = Trace['expressions'][number]['proof'];

const PROOF: Record<Proof, string> = {
  verified: 'signature checked against their key',
  unsigned: 'not signed, this browser has no Ed25519',
  failed: 'signature does not match',
};

const PATH_STATE: Record<NonNullable<Trace['path']>['state'], string> = {
  answered: 'It found an answer and the pod’s rules allowed it, so the vault paid out.',
  refused: 'It found someone, but the pod’s rules did not allow it, so nobody was paid.',
  unanswered: 'Nobody within reach holds it, so the stake went back.',
  unfunded: 'It was not sent: the asker did not hold enough fuel to stake.',
};

const more = (n: number, what: string) => (n > 0 ? `and ${n} more ${what}` : null);

function Signed({ by, did, proof }: { by: string; did?: string; proof: Proof }) {
  return (
    <p className={`tr-proof is-${proof}`}>
      <i aria-hidden="true" />
      <span className="cc-parts">
        <span>{by}</span>
        {did && <span>{did}</span>}
        <span>{PROOF[proof]}</span>
      </span>
    </p>
  );
}

export default function TracePanel({ subject }: { subject: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [missing, setMissing] = useState(false);
  // Read again whenever the world moves on, so an open trace follows a day passing.
  const day = useView()?.cycle.day;

  // Shown whenever a card asks, also when the last close and the next open arrive back to back.
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, [subject]);

  useEffect(() => {
    let wanted = true;
    void readTrace(subject).then((next) => {
      if (!wanted) return;
      setTrace(next);
      setMissing(next === null);
    });
    return () => {
      wanted = false;
    };
  }, [subject, day]);

  const none =
    trace &&
    !trace.expressions.length &&
    !trace.links.length &&
    !trace.credits.length &&
    !trace.path &&
    !trace.rule &&
    !trace.match &&
    !trace.fuel;

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape already closes a modal dialog; this only adds closing on a backdrop click
    <dialog
      ref={dialog}
      className="cc tr"
      aria-labelledby="tr-title"
      aria-busy={!trace && !missing}
      onClose={() => !dialog.current?.open && closeTrace()}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
    >
      <div className="tr-sheet">
        <header className="tr-head">
          <div>
            <p className="tr-eyebrow">
              <Icon name="under" size={16} /> Under the surface
            </p>
            <h2 id="tr-title">{trace?.title ?? (missing ? 'Nothing here yet' : 'Reading the network')}</h2>
            {trace && <p className="tr-about">{trace.about}</p>}
            {missing && <p className="tr-about">This card has not been said on the network yet.</p>}
          </div>
          <button className="tr-close" onClick={() => dialog.current?.close()} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </header>

        {trace && !none && (
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling region has to be reachable by keyboard
          <div className="tr-body" tabIndex={0} role="group" aria-label="The records behind this card">
            {trace.match && (
              <section aria-labelledby="tr-why">
                <h3 id="tr-why">Why Blue brought it</h3>
                <ul className="tr-reasons">
                  {trace.match.reasons.map((reason) => (
                    <li key={reason.label}>
                      <p>
                        <b>{reason.label}</b>
                        <span>{reason.note}</span>
                      </p>
                      <span
                        className="tr-share"
                        role="img"
                        aria-label={`${Math.round(reason.share * 100)} percent of the score`}
                      >
                        <i style={{ transform: `scaleX(${reason.share})` }} />
                      </span>
                    </li>
                  ))}
                </ul>
                {trace.match.tokens.length > 0 && (
                  <p className="tr-more">Resource Tokens it would draw on: {trace.match.tokens.join(', ')}</p>
                )}
              </section>
            )}

            {trace.path && (
              <section aria-labelledby="tr-path">
                <h3 id="tr-path">The way it went</h3>
                {trace.path.hops.length > 0 ? (
                  <ol className="tr-path">
                    {trace.path.hops.map((hop, i) => (
                      <li key={i}>
                        <span>{hop.from}</span>
                        <b>{hop.tie}</b>
                        <span>{hop.to}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="tr-more">It reached nobody who holds what was asked for.</p>
                )}
                <p className="tr-ledger">
                  {PATH_STATE[trace.path.state]} It reached <b>{trace.path.reached}</b> people.{' '}
                  {trace.path.staked > 0 && (
                    <>
                      <b>{trace.path.staked}</b> SynergyFuel was staked
                      {trace.path.paid.map((p) => (
                        <span key={p.to}>
                          , <b>{p.fuel}</b> went to {p.to}
                        </span>
                      ))}{' '}
                      and <b>{trace.path.returned}</b> came back.
                    </>
                  )}
                </p>
              </section>
            )}

            {trace.rule && (
              <section aria-labelledby="tr-rule">
                <h3 id="tr-rule">
                  The rule that decides <span>Social DNA: {trace.rule.name}</span>
                </h3>
                <div className="tr-rule">
                  <p className={`tr-proof is-${trace.rule.holds ? 'verified' : 'failed'}`}>
                    <i aria-hidden="true" />
                    {trace.rule.goal} {trace.rule.holds ? 'holds' : 'does not hold'}
                  </p>
                  <p className="tr-reading">{trace.rule.reading}</p>
                  <ul>
                    {trace.rule.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {trace.expressions.length > 0 && (
              <section aria-labelledby="tr-said">
                <h3 id="tr-said">
                  What was said <span>{trace.expressions.length + trace.more.expressions}</span>
                </h3>
                <ol className="tr-said">
                  {trace.expressions.map((e) => (
                    <li key={e.address}>
                      <p className="tr-kind">
                        <b>{e.kind}</b> · {e.day < 1 ? 'before the cycle began' : `day ${e.day}`}
                        {e.revision > 1 && ` · revision ${e.revision}`}
                      </p>
                      <p className="tr-address">{e.address}</p>
                      <dl>
                        {e.fields.map((field) => (
                          <div key={field.label}>
                            <dt>{field.label}</dt>
                            <dd>{field.value}</dd>
                          </div>
                        ))}
                      </dl>
                      <Signed by={e.author} did={e.did} proof={e.proof} />
                    </li>
                  ))}
                </ol>
                {trace.more.expressions > 0 && (
                  <p className="tr-more">{more(trace.more.expressions, 'older records')}</p>
                )}
              </section>
            )}

            {trace.links.length > 0 && (
              <section aria-labelledby="tr-links">
                <h3 id="tr-links">
                  How it is linked <span>{trace.links.length + trace.more.links}</span>
                </h3>
                <ul className="tr-links">
                  {trace.links.map((link) => (
                    <li key={`${link.source} ${link.predicate} ${link.target}`}>
                      <p className="tr-triple">
                        <span>{link.source}</span>
                        <b>{link.predicate}</b>
                        <span>{link.target}</span>
                      </p>
                      <p className="tr-held">Held in {link.spaces.join(', ')}</p>
                      <Signed by={link.author} proof={link.proof} />
                    </li>
                  ))}
                </ul>
                {trace.more.links > 0 && <p className="tr-more">{more(trace.more.links, 'links')}</p>}
              </section>
            )}

            {trace.spaces.length > 0 && (
              <section aria-labelledby="tr-spaces">
                <h3 id="tr-spaces">Who can see it</h3>
                <ul className="tr-spaces">
                  {trace.spaces.map((space) => (
                    <li key={space.name} className={space.yours ? 'is-yours' : ''}>
                      <p>
                        <b>{space.name}</b>
                        <span>
                          {space.kind} · {space.people === 1 ? '1 person' : `${space.people} people`}
                        </span>
                        {space.hosting && (
                          <span>
                            Held on the devices of {space.hosting.hosts.join(', ')} ·{' '}
                            {Math.round(space.hosting.bytes / 1000)} kB · {space.hosting.perDay} HoloFuel a
                            day
                          </span>
                        )}
                      </p>
                      <span className="tr-copy">
                        {space.yours ? 'You hold a copy' : 'Not shared with you'}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(trace.credits.length > 0 || trace.ledger || trace.fuel) && (
              <section aria-labelledby="tr-credits">
                <h3 id="tr-credits">Credits and fuel</h3>
                {trace.credits.length > 0 && (
                  <table className="tr-credits">
                    <thead>
                      <tr>
                        <th scope="col">Day</th>
                        <th scope="col">From</th>
                        <th scope="col">To</th>
                        <th scope="col">Credits</th>
                        <th scope="col">For</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trace.credits.map((c, i) => (
                        <tr key={i}>
                          <td>{Math.max(1, c.day)}</td>
                          <td>{c.from}</td>
                          <td>{c.to}</td>
                          <td>{c.amount}</td>
                          <td>{c.memo || c.kind}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {trace.more.credits > 0 && (
                  <p className="tr-more">{more(trace.more.credits, 'earlier movements')}</p>
                )}
                {trace.ledger && (
                  <p className="tr-ledger">
                    {trace.ledger.balance !== undefined && (
                      <>
                        You hold <b>{trace.ledger.balance}</b> and may go <b>{trace.ledger.limit}</b> below
                        zero.{' '}
                      </>
                    )}
                    Every account in the cohort added together comes to <b>{trace.ledger.total}</b>.
                  </p>
                )}
                {trace.fuel && (
                  <p className="tr-ledger">
                    You hold <b>{trace.fuel.synergy}</b> SynergyFuel to send questions with.{' '}
                    {trace.fuel.hosting >= 0 ? (
                      <>
                        Hosting owes you <b>{trace.fuel.hosting}</b> HoloFuel.
                      </>
                    ) : (
                      <>
                        You owe <b>{-trace.fuel.hosting}</b> HoloFuel for hosting.
                      </>
                    )}
                  </p>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
