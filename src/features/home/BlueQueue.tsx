// Blue's side of the home screen: the orb and the one thing Blue has for the member right now.
// Each card is a single action on a flow. The member signs a step, watches it land, and moves on.
import { useEffect, useMemo, useState } from 'react';
import { sound } from '../../lib/sound.ts';
import { settle, useMember, type Member } from '../../show/member.ts';
import { PEOPLE } from '../../show/people.ts';
import { Avatar } from '../../ui/Avatar.tsx';
import { Glyph } from '../../ui/glyphs.tsx';
import { FlowTrack } from '../adam/FlowTrack.tsx';
import { receipt, stepIndex } from '../adam/flow.ts';
import { Orb } from '../orb/Orb.tsx';
import { BLUE_CARDS, type BlueCard } from './data.ts';

const SIGN_TIME = 1300;

/** What the member said in the Studio comes back here as the first card. */
function sessionCard(session: Member['session']): BlueCard | null {
  const said = session.have ?? session.want;
  if (!said) return null;
  const signal = session.have ? 'have' : 'want';
  return {
    id: 'session',
    kind: 'match',
    title: 'From tonight’s session',
    who: 'mara',
    line: ['You said: ', { signal, text: said.replace(/[.!?]+$/, '') }, '. Two people in Open Kitchen fit.'],
    action: 'Open it to your pod',
    from: 'Intent',
    to: 'Offer',
    noteBefore: 'Saved to your perspective during the broadcast.',
    noteAfter: 'Shared with 8 peers in the Montavilla pod.',
    credits: 0,
    result: 'Your pod can see it now.',
  };
}

export function BlueQueue({ onSettled }: { onSettled: () => void }) {
  const me = useMember();
  const cards = useMemo(() => {
    const fromSession = sessionCard(me.session);
    return fromSession ? [fromSession, ...BLUE_CARDS] : BLUE_CARDS;
  }, [me.session]);
  const waiting = cards.filter((c) => !me.settled.includes(c.id));
  const [showing, setShowing] = useState<string | null>(waiting[0]?.id ?? null);
  const [signing, setSigning] = useState(false);

  const card = cards.find((c) => c.id === showing) ?? null;
  const done = card ? me.settled.includes(card.id) : false;

  useEffect(() => {
    if (!signing || !card) return;
    const id = window.setTimeout(() => {
      settle(card.id, card.credits);
      setSigning(false);
      sound.chord(card.credits ? [0, 2, 4, 7] : [0, 4]);
      onSettled();
    }, SIGN_TIME);
    return () => window.clearTimeout(id);
  }, [signing, card, onSettled]);

  const sign = () => {
    sound.start();
    sound.tone(1);
    setSigning(true);
  };

  return (
    <section className="blue bv-panel" aria-labelledby="blue-title">
      <div className="blue-head">
        <Orb energy={signing ? 1 : done ? 0.6 : 0.32} className="blue-orb" />
        <div>
          <h2 id="blue-title">Blue</h2>
          <p className="bv-mono" aria-live="polite">
            {waiting.length ? `${waiting.length} waiting for you` : 'Nothing waiting'}
          </p>
        </div>
      </div>

      {card ? (
        <article className="blue-card" key={card.id}>
          <header>
            <Avatar person={PEOPLE[card.who]} size={2.2} />
            <h3>{card.title}</h3>
          </header>
          <p className="blue-line">
            {card.line.map((part, i) =>
              typeof part === 'string' ? (
                part
              ) : (
                <b key={i} className={`is-${part.signal}`}>
                  {part.text}
                </b>
              ),
            )}
          </p>
          <FlowTrack done={stepIndex(done ? card.to : card.from)} signing={signing} />
          <p className="blue-note" aria-live="polite">
            {done ? card.noteAfter : signing ? 'Signing…' : card.noteBefore}
          </p>
          {done ? (
            <div className="blue-done">
              <p>
                <Glyph name="agree" size={18} stroke={2} />
                {card.result}
                <span className="bv-mono">{receipt(card.id)}</span>
              </p>
              <button className="bv-btn is-quiet" onClick={() => setShowing(waiting[0]?.id ?? null)}>
                {waiting.length ? 'Next' : 'Done'} <Glyph name="arrow" size={16} />
              </button>
            </div>
          ) : (
            <div className="blue-actions">
              <button className="bv-btn is-agree" onClick={sign} disabled={signing}>
                <Glyph name="agree" size={18} stroke={2} />
                {card.action}
              </button>
            </div>
          )}
        </article>
      ) : (
        <div className="blue-clear">
          <p>Your pod is in sync. Blue will bring the next thing when someone needs you.</p>
        </div>
      )}
    </section>
  );
}
