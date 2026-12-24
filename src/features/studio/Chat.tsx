// The room. Lines arrive from the script, from the member, and from Blue. The list follows the
// newest line unless the member has scrolled up to read.
import { memo, useEffect, useRef, useState, type FormEvent } from 'react';
import { PEOPLE } from '../../show/people.ts';
import { Avatar } from '../../ui/Avatar.tsx';
import { Glyph } from '../../ui/glyphs.tsx';
import type { RoleId } from '../blueprint/roles.ts';
import type { ChatLine } from './broadcast.ts';
import type { Signal } from './episode.ts';

const SIGNAL_LABEL = { have: 'Have', want: 'Want', agree: 'Agree' } as const;
const SIGNAL_IDS: Signal[] = ['have', 'want', 'agree'];

function Line({ line, role }: { line: ChatLine; role: RoleId }) {
  if (line.from === 'blue') {
    return (
      <li className="chat-line is-blue">
        <span className="chat-orb" aria-hidden="true" />
        <p>
          <b>Blue</b> {line.text}
        </p>
      </li>
    );
  }
  if (line.from === 'you') {
    return (
      <li className="chat-line is-you">
        <span className="avatar is-you" aria-hidden="true" style={{ ['--size' as string]: '1.9rem' }}>
          <Glyph name={role} size={15} />
        </span>
        <p>
          <b>You</b>
          {line.signal && <i className={`chat-tag is-${line.signal}`}>{SIGNAL_LABEL[line.signal]}</i>}
          <span>{line.text}</span>
        </p>
      </li>
    );
  }
  const person = PEOPLE[line.from];
  return (
    <li className={`chat-line${person.badge ? ' is-staff' : ''}`}>
      <Avatar person={person} size={1.9} />
      <p>
        <b>{person.name}</b>
        {person.badge && <i className="chat-badge">{person.badge}</i>}
        {line.signal && <i className={`chat-tag is-${line.signal}`}>{SIGNAL_LABEL[line.signal]}</i>}
        <span>{line.text}</span>
      </p>
    </li>
  );
}

interface ChatProps {
  lines: ChatLine[];
  role: RoleId;
  /** Name of whoever is waiting on the member's answer, if a question is open. */
  asking: string | null;
  signals: Record<Signal, number>;
  ended: boolean;
  onSay: (text: string) => void;
  onSignal: (signal: Signal) => void;
}

export const Chat = memo(function Chat({ lines, role, asking, signals, ended, onSay, onSignal }: ChatProps) {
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
    <section className="chat bv-panel" aria-label="Live chat">
      <header className="chat-head">
        <h2>The room</h2>
        <span className="bv-mono">12 pods</span>
      </header>
      <ol
        ref={list}
        className="chat-list"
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
          <Line key={line.id} line={line} role={role} />
        ))}
      </ol>
      <ul className="chat-signals" aria-label="Signal the room">
        {SIGNAL_IDS.map((id) => (
          <li key={id}>
            <button className={`is-${id}`} onClick={() => onSignal(id)} disabled={ended}>
              <Glyph name={id} size={16} stroke={2} />
              {SIGNAL_LABEL[id]}
              <b className="bv-num">{signals[id]}</b>
            </button>
          </li>
        ))}
      </ul>
      <form className="chat-form" onSubmit={submit}>
        <label className="bv-sr" htmlFor="chat-input">
          {asking ? `Answer ${asking}` : 'Say something to the room'}
        </label>
        <input
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={asking ? `Answer ${asking}…` : 'Say something to the room'}
          maxLength={110}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button className="chat-send" aria-label="Send" disabled={!draft.trim()}>
          <Glyph name="send" size={18} />
        </button>
      </form>
    </section>
  );
});
