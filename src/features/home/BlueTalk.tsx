// Blue on the home screen. Blue says what is waiting, the member answers with one of a few
// choices, and Blue carries on. The conversation itself is the ink story in blue.ink; this
// component reveals it line by line and acts on its tags. The story and its runtime load once the
// panel is on screen, so they do not hold up the first paint.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Orb } from '../../identity/orb/Orb.tsx';
import { sound } from '../../lib/sound.ts';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { member, settle, useMember, type Member } from '../../show/member.ts';
import { initials, PEOPLE, type PersonId } from '../../show/people.ts';
import { FLOW_STEPS, stepIndex, type FlowStep } from '../adam/flow.ts';
import { ECOSYSTEM } from '../blue/script.ts';
import type { Beat, Talk } from './talk.ts';
import './blue-talk.css';

const SIGN_TIME = 1300;
const LINE_TIME = 950;
const WAITING = ['match', 'shift', 'cosign'];

function startVars(me: Member) {
  const said = me.session.have ?? me.session.want ?? '';
  return {
    role: me.role,
    said: said && !/[.!?]$/.test(said) ? `${said}.` : said,
    circulation: `$${ECOSYSTEM.circulation.toLocaleString('en-US')}`,
    growth: ECOSYSTEM.growth,
    cooperation: ECOSYSTEM.cooperation,
    done_session: me.settled.includes('session'),
    done_match: me.settled.includes('match'),
    done_shift: me.settled.includes('shift'),
    done_cosign: me.settled.includes('cosign'),
  };
}

interface Topic {
  title: string;
  who: PersonId | null;
  /** Where the agreement stood when the topic came up, and the step the member has just signed. */
  flow: FlowStep | null;
  signed: FlowStep | null;
}

/** Where the conversation has got to: Blue's last beat, what it is about, and what the member said. */
interface Turn {
  talk: Talk;
  beat: Beat;
  topic: Topic | null;
  answer: string | null;
}

const isStep = (value: string | undefined): value is FlowStep => FLOW_STEPS.includes(value as FlowStep);

function topicFor(beat: Beat, before: Topic | null): Topic | null {
  const { card, who, flow, sign } = beat.tags;
  if (card) {
    return {
      title: card,
      who: who && who in PEOPLE ? (who as PersonId) : null,
      flow: isStep(flow) ? flow : null,
      signed: null,
    };
  }
  return before && isStep(sign) ? { ...before, signed: sign } : before;
}

export function BlueTalk() {
  const me = useMember();
  const reduced = useReducedMotion();
  const [turn, setTurn] = useState<Turn | null>(null);
  const [shown, setShown] = useState(0);
  const beat = turn?.beat ?? null;

  useEffect(() => {
    let wanted = true;
    void import('./talk.ts').then(({ homeTalk }) => {
      if (!wanted) return;
      const talk = homeTalk(startVars(member.get()));
      const first = talk.next();
      setTurn({ talk, beat: first, topic: topicFor(first, null), answer: null });
    });
    return () => {
      wanted = false;
    };
  }, []);

  useEffect(() => {
    if (!beat) return;
    const wait = beat.tags.sign && !reduced ? SIGN_TIME : 0;
    const timers = beat.lines.map((_, i) =>
      window.setTimeout(() => setShown(i + 1), wait + (reduced ? 0 : i * LINE_TIME)),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [beat, reduced]);

  const choose = ({ talk, beat, topic }: Turn, index: number) => {
    const next = talk.choose(index);
    sound.start();
    sound.tone(next.tags.sign ? 1 : 3);
    if (next.tags.settle) settle(next.tags.settle, Number(next.tags.credits ?? 0));
    setShown(0);
    setTurn({ talk, beat: next, topic: topicFor(next, topic), answer: beat.choices[index] });
  };

  const lines = beat?.lines ?? [];
  const choices = beat?.choices ?? [];
  const topic = turn?.topic ?? null;
  const signing = Boolean(beat?.tags.sign) && shown === 0;
  const speaking = shown < lines.length;
  const waiting = WAITING.filter((id) => !me.settled.includes(id)).length;
  const done = topic?.flow ? stepIndex(topic.signed && !signing ? topic.signed : topic.flow) : -1;

  return (
    <section className="hb cc-glass-day" aria-labelledby="hb-title">
      <Orb
        state={signing ? 'thinking' : speaking ? 'speaking' : choices.length ? 'listening' : 'idle'}
        ground="light"
        className="hb-orb"
      />
      <header>
        <h2 id="hb-title">Blue</h2>
        <p aria-live="polite">{waiting ? `${waiting} waiting for you` : 'nothing waiting'}</p>
        <Link to="/blue" className="hb-more">
          Talk with Blue
        </Link>
      </header>

      {topic && (
        <p className="hb-topic">
          {topic.who && (
            <span
              className="cc-face is-small"
              aria-hidden="true"
              style={{ ['--hue' as string]: PEOPLE[topic.who].hue }}
            >
              {initials(PEOPLE[topic.who].name)}
            </span>
          )}
          {topic.title}
        </p>
      )}

      {turn?.answer && <p className="hb-you">You: {turn.answer}</p>}

      <div className="hb-lines" aria-live="polite">
        {signing && <p className="hb-signing">Signing…</p>}
        {lines.slice(0, shown).map((line, i) => (
          <p key={`${line}-${i}`}>{line}</p>
        ))}
      </div>

      {done >= 0 && (
        <ol
          className={`hb-flow${signing ? ' is-signing' : ''}`}
          aria-label={`Agreement: ${FLOW_STEPS[done]} signed`}
        >
          {FLOW_STEPS.map((step, i) => (
            <li key={step} className={i <= done ? 'is-done' : ''}>
              {step}
            </li>
          ))}
        </ol>
      )}

      {turn && !speaking && choices.length > 0 && (
        <div className="hb-choices">
          {choices.map((choice, i) => (
            <button
              key={choice}
              className={`cc-pill${i === 0 ? ' is-voice' : ''}`}
              onClick={() => choose(turn, i)}
            >
              {choice}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
