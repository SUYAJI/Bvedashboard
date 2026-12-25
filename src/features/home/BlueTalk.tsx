// Blue on the home screen. Blue brings what the engine has waiting, one thing at a time; the
// member answers, the answer becomes a step in the world, and Blue says what it did. The shape of
// the conversation is the ink story in blue.ink, which loads once the panel is on screen.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Orb } from '../../identity/orb/Orb.tsx';
import { sound } from '../../lib/sound.ts';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { FLOW_STEPS, stepIndex } from '../../network/flow.ts';
import { pass } from '../../show/asides.ts';
import { peek, take, useLive, type View } from '../../show/live.ts';
import { initials } from '../../show/people.ts';
import { Under } from '../trace/Under.tsx';
import { changeOf, early } from '../blue/script.ts';
import type { Beat, Talk, TalkVars } from '../../lib/talk.ts';
import './blue-talk.css';

type Item = View['waiting'][number];

const SIGN_TIME = 1300;
const LINE_TIME = 950;
const REFUSED = 'The pod’s rules did not allow that, so nothing changed.';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

/** What the story needs to know to talk about one thing, or about there being nothing. */
function itemVars(item: Item | undefined, count: number): TalkVars {
  return {
    waiting: count,
    line_one: item?.lines[0] ?? '',
    line_two: item?.lines[1] ?? '',
    yes: item?.yes.label ?? '',
    no: item?.no.label ?? '',
    why: item?.why ?? '',
  };
}

/** What Blue has noticed, in the engine's figures. */
function worldVars(view: View): TalkVars {
  const { ecosystem, member, pod, fits, said } = view;
  return {
    early: early(view),
    starting: `${ecosystem.building} places are being built, and ${ecosystem.needs} people are asking for something.`,
    role: member.role,
    circulation: money(ecosystem.circulation),
    change: changeOf(ecosystem.growth),
    cooperation: ecosystem.cooperation,
    fits,
    in_step: `${pod.sync.peers} of ${pod.sync.of} in ${pod.name} are in step.`,
    heard: said.note ?? '',
  };
}

/** Where the conversation has got to: Blue's last beat, what it is about, and what the member said. */
interface Turn {
  talk: Talk;
  beat: Beat;
  item: Item | null;
  answer: string | null;
  /** The member has just said yes and the step was signed. */
  signed: boolean;
}

export function BlueTalk() {
  const { view, failed } = useLive();
  const reduced = useReducedMotion();
  const [turn, setTurn] = useState<Turn | null>(null);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const answered = useRef(new Set<string>());
  const beat = turn?.beat ?? null;
  const ready = view !== null;

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    void import('./talk.ts').then(({ homeTalk }) => {
      const now = peek()!;
      const talk = homeTalk({ ...worldVars(now), ...itemVars(now.waiting[0], now.waiting.length) });
      const first = talk.next();
      setTurn({
        talk,
        beat: first,
        item: first.tags.beat === 'item' ? now.waiting[0] : null,
        answer: null,
        signed: false,
      });
    });
  }, [ready]);

  useEffect(() => {
    if (!beat) return;
    const wait = beat.tags.result === 'yes' && turn?.signed && !reduced ? SIGN_TIME : 0;
    const timers = beat.lines.map((_, i) =>
      window.setTimeout(() => setShown(i + 1), wait + (reduced ? 0 : i * LINE_TIME)),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a beat is revealed once, when it arrives
  }, [beat, reduced]);

  const choose = async ({ talk, beat, item }: Turn, index: number) => {
    const label = beat.choices[index];
    // A decision is open from the moment Blue raises something until the member says yes or no.
    const open = item !== null && !beat.tags.result;
    const yes = open && label === item.yes.label;
    const no = open && label === item.no.label;
    const asking = open && !yes && !no;
    let signed = false;
    if (item && (yes || no)) {
      setBusy(true);
      answered.current.add(item.id);
      if (yes) signed = await take(item.yes.step);
      else if (item.no.step) await take(item.no.step);
      else pass(item.id);
      talk.set({ said: no ? item.no.said : signed ? item.yes.said : REFUSED });
      setBusy(false);
    }
    // Whatever Blue says next is about the world as it stands after this answer.
    const now = peek()!;
    const rest = now.waiting.filter((next) => !answered.current.has(next.id));
    if (!asking) talk.set({ ...worldVars(now), ...itemVars(rest[0], rest.length) });
    const next = talk.choose(index);
    sound.start();
    sound.tone(signed ? 1 : 3);
    setShown(0);
    setTurn({
      talk,
      beat: next,
      item: next.tags.beat === 'item' ? (rest[0] ?? null) : next.tags.beat ? null : item,
      answer: label,
      signed,
    });
  };

  // A day can pass while Blue waits for an answer, so what it brought is worded as of today.
  const today = view?.waiting.find(({ id }) => id === turn?.item?.id);
  const asOfToday = (line: string) => today?.lines[turn?.item?.lines.indexOf(line) ?? -1] ?? line;
  const lines = beat?.lines.filter(Boolean).map(asOfToday) ?? [];
  const choices = beat?.choices ?? [];
  const item = turn?.item ?? null;
  const heard = beat?.tags.beat === 'heard';
  const signing = Boolean(turn?.signed) && beat?.tags.result === 'yes' && shown === 0;
  const speaking = shown < lines.length;
  const waiting = view?.waiting.length ?? 0;
  const done = item ? stepIndex(turn?.signed && !signing ? item.signs : item.flow) : -1;

  return (
    <section className="hb cc-glass-day" aria-labelledby="hb-title">
      <Orb
        state={
          !turn || busy || signing
            ? 'thinking'
            : speaking
              ? 'speaking'
              : choices.length
                ? 'listening'
                : 'idle'
        }
        ground="light"
        className="hb-orb"
      />
      <header>
        <h2 id="hb-title">Blue</h2>
        <p aria-live="polite">
          {!view ? 'opening your perspective' : waiting ? `${waiting} waiting for you` : 'nothing waiting'}
        </p>
        <Link to="/blue" className="hb-more">
          Talk with Blue
        </Link>
      </header>

      {view && (
        <p className="hb-topic">
          {item?.who && (
            <span
              className="cc-face is-small"
              aria-hidden="true"
              style={{ ['--hue' as string]: item.who.hue }}
            >
              {initials(item.who.name)}
            </span>
          )}
          {item?.title}
          <Under
            subject={item?.trace ?? (heard ? view.said.noteTrace : null) ?? 'me'}
            about={item?.title ?? (heard && view.said.noteTrace ? 'what you asked' : 'your agent')}
            compact
          />
        </p>
      )}

      {turn?.answer && <p className="hb-you">You: {turn.answer}</p>}

      <div className="hb-lines" aria-live="polite">
        {failed && <p>This browser could not start the network, so there is nothing for me to read here.</p>}
        {signing && <p className="hb-signing">Signing…</p>}
        {lines.slice(0, shown).map((line, i) => (
          <p key={i}>{line}</p>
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

      {turn && !speaking && !busy && choices.length > 0 && (
        <div className="hb-choices">
          {choices.map((choice, i) => (
            <button
              key={choice}
              className={`cc-pill${i === 0 ? ' is-voice' : ''}`}
              onClick={() => void choose(turn, i)}
            >
              {choice}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
