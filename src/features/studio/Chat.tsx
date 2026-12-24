// The room, shown in the Interact view. Lines arrive from the script, from the member, and from
// Blue. The list follows the newest line unless the member has scrolled up to read.
import { memo, useEffect, useRef, useState, type FormEvent } from 'react';
import { initials, PEOPLE } from '../../show/people.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import type { ChatLine } from './broadcast.ts';
import type { Signal } from './episode.ts';
import './chat.css';

const SIGNAL_LABEL = { have: 'Have', want: 'Want', agree: 'Agree' } as const;
const SIGNAL_IDS: Signal[] = ['have', 'want', 'agree'];

function Line({ line }: { line: ChatLine }) {
  const person = line.from === 'blue' || line.from === 'you' ? null : PEOPLE[line.from];
  const name = person ? person.name : line.from === 'blue' ? 'Blue' : 'You';
  return (
    <li className={`room-line is-${person ? 'person' : line.from}`}>
      <span
        className="cc-face room-face"
        aria-hidden="true"
        style={person ? { ['--hue' as string]: person.hue } : undefined}
      >
        {person ? initials(person.name) : ''}
      </span>
      <p>
        <b>{name}</b>
        {person?.badge && <i className="room-badge">{person.badge}</i>}
        {line.signal && <i className={`bp-tag is-${line.signal}`}>{SIGNAL_LABEL[line.signal]}</i>}
        <span>{line.text}</span>
      </p>
    </li>
  );
}

interface ChatProps {
  lines: ChatLine[];
  /** Name of whoever is waiting on the member's answer, if a question is open. */
  asking: string | null;
  signals: Record<Signal, number>;
  ended: boolean;
  onSay: (text: string) => void;
  onSignal: (signal: Signal) => void;
}

export const Chat = memo(function Chat({ lines, asking, signals, ended, onSay, onSignal }: ChatProps) {
  const list = useRef<HTMLOListElement>(null);
  const pinned = useRef(true);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const el = list.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [lines.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    pinned.current = true;
    onSay(text);
    setDraft('');
  };

  return (
    <section className="room cc-glass" aria-labelledby="room-title">
      <header>
        <h2 id="room-title">The room</h2>
        <span>12 pods</span>
      </header>
      <ol
        ref={list}
        className="room-list"
        role="log"
        aria-live="off"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling region has to be reachable by keyboard
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
        }}
      >
        {lines.map((line) => (
          <Line key={line.id} line={line} />
        ))}
      </ol>
      <ul className="room-signals" aria-label="Signal the room">
        {SIGNAL_IDS.map((id) => (
          <li key={id}>
            <button className={`cc-pill is-${id}`} onClick={() => onSignal(id)} disabled={ended}>
              <Glyph name={id} size={16} stroke={2} />
              {SIGNAL_LABEL[id]}
              <b>{signals[id]}</b>
            </button>
          </li>
        ))}
      </ul>
      <form className="room-form" onSubmit={submit}>
        <label className="cc-sr" htmlFor="room-input">
          {asking ? `Answer ${asking}` : 'Say something to the room'}
        </label>
        <input
          id="room-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={asking ? `Answer ${asking}…` : 'Say something to the room'}
          maxLength={110}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button className="cc-pill is-on" aria-label="Send" disabled={!draft.trim()}>
          <Glyph name="send" size={18} />
        </button>
      </form>
    </section>
  );
});
