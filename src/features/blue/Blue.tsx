// Talking with Blue. The member asks by tapping or typing, Blue thinks for a beat, then answers a
// line at a time with something to look at or act on. The orb moves while Blue is speaking.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { saveInsight, useAsides } from '../../show/asides.ts';
import { peek, take, useView } from '../../show/live.ts';
import { Ground } from '../../identity/Ground.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { Orb } from '../../identity/orb/Orb.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { Glyph } from '../../ui/glyphs.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { Under } from '../trace/Under.tsx';
import { Card } from './Cards.tsx';
import {
  SAVED,
  TOPICS,
  asked as askedReply,
  greeting,
  reply,
  topicFor,
  type Reply,
  type TopicId,
} from './script.ts';
import './blue.css';

interface Message {
  id: number;
  from: 'blue' | 'you';
  text: string;
  reply?: Reply;
}

const THINK = 800;
const PER_CHAR = 9;

/** Blue's line, written out a few characters at a time. Screen readers get the whole line at once. */
function Typed({ text, onDone }: { text: string; onDone: () => void }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const length = reduced ? text.length : shown;
  const finished = length >= text.length;

  // Paced by the clock, not by ticks, so a busy frame never slows Blue down.
  useEffect(() => {
    if (reduced) return;
    const started = performance.now();
    const id = window.setInterval(
      () => setShown(Math.min(text.length, Math.floor((performance.now() - started) / PER_CHAR))),
      40,
    );
    return () => window.clearInterval(id);
  }, [text, reduced]);

  useEffect(() => {
    if (finished) onDone();
  }, [finished, onDone]);

  return (
    <p className="blue-text">
      <span className="cc-sr">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, length)}
        {!finished && <i className="blue-caret" />}
      </span>
    </p>
  );
}

export default function Blue() {
  const me = useAsides();
  const view = useView();
  const [params] = useSearchParams();
  const [asked, setMessages] = useState<Message[]>([]);
  const [pending, setPending] = useState<TopicId | 'unknown' | null>(null);
  const [typing, setTyping] = useState(true);
  const [draft, setDraft] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  useEffect(() => {
    document.title = 'Blue · CACOON';
  }, []);

  const ask = (text: string, topic: TopicId | 'unknown') => {
    setMessages((prev) => [...prev, { id: prev.length + 1, from: 'you', text }]);
    setPending(topic);
  };

  // Blue greets the member once it can read the world, from the world as it was at that moment.
  const ready = view !== null;
  const hello = useMemo(
    () => (view ? greeting(view, new Date().getHours(), me.permits) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the greeting is said once
    [ready],
  );
  const messages = useMemo<Message[]>(
    () => (hello ? [{ id: 0, from: 'blue', text: '', reply: hello }, ...asked] : []),
    [hello, asked],
  );

  // A link from Home can open the conversation on a topic.
  useEffect(() => {
    const topic = TOPICS.find((t) => t.id === params.get('ask'));
    if (ready && topic && !opened.current) {
      opened.current = true;
      ask(topic.ask, topic.id);
    }
  }, [params, ready]);

  useEffect(() => {
    if (!pending || !view) return;
    let wanted = true;
    const say = (answer: Reply) => {
      if (!wanted) return;
      setMessages((prev) => [...prev, { id: prev.length + 1, from: 'blue', text: '', reply: answer }]);
      setTyping(true);
      setPending(null);
    };
    // What Blue cannot answer from the member's own perspective goes round the cohort as a question.
    const question = pending === 'unknown' ? asked.findLast((m) => m.from === 'you')?.text : undefined;
    const id = window.setTimeout(() => {
      if (pending !== 'unknown') return say(reply(pending, view, me.permits));
      void take({ type: 'ask', text: question ?? '' }).then(() => say(askedReply(peek() ?? view)));
    }, THINK);
    return () => {
      wanted = false;
      window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Blue answers from the world as it was when asked
  }, [pending, ready, me.permits]);

  // The member's newest question is kept at the top of the log, so the answer is read from its start
  // while it is written and its card comes in.
  useEffect(() => {
    const el = log.current;
    if (!el) return;
    const follow = () => {
      const question = [...el.querySelectorAll<HTMLElement>('.is-you')].at(-1);
      if (question) el.scrollTop = question.offsetTop;
    };
    const watch = new ResizeObserver(follow);
    watch.observe(el.firstElementChild!);
    return () => watch.disconnect();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || pending) return;
    ask(text, topicFor(text)?.id ?? 'unknown');
    setDraft('');
  };

  const last = [...messages].reverse().find((m) => m.from === 'blue' && m.reply && m.reply.topic !== 'saved');
  const canSave = Boolean(
    last?.reply && last.reply.topic !== 'greeting' && !me.insights.includes(last.reply.text),
  );
  const save = () => {
    if (!last?.reply) return;
    saveInsight(last.reply.text);
    setMessages((prev) => [...prev, { id: prev.length + 1, from: 'blue', text: '', reply: SAVED }]);
    setTyping(true);
  };

  const stopTyping = useCallback(() => setTyping(false), []);
  const busy = Boolean(pending) || typing || !view;
  const lastId = messages.at(-1)?.id;

  return (
    <div className="cc cc-day bl">
      <Ground soft />
      <TopBar tone="day" current={null} />
      <LiveBar tone="day" />
      <main className={`blue-page${asked.length ? ' is-talking' : ''}`} id="main-content">
        <aside className="blue-side">
          <Orb
            state={pending || !view ? 'thinking' : typing ? 'speaking' : 'listening'}
            ground="light"
            className="blue-big"
          />
          <OnPhoto className="blue-words">
            <h1>Blue</h1>
            <p className="blue-state" aria-live="polite">
              {pending || !view ? 'Reading your perspective' : typing ? 'Speaking' : 'Listening'}
            </p>
            <p className="blue-reads">Blue reads only what you leave open to it.</p>
            <p className="blue-under">
              <Under subject="me" about="your agent" />
            </p>
            {me.insights.length > 0 && (
              <section className="blue-kept" aria-labelledby="kept-title">
                <h2 id="kept-title">Kept insights</h2>
                <ul>
                  {me.insights.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </section>
            )}
          </OnPhoto>
        </aside>

        <section className="blue-talk cc-glass-day" aria-label="Conversation with Blue">
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling region has to be reachable by keyboard */}
          <div className="blue-log" ref={log} role="log" aria-live="polite" tabIndex={0}>
            <ol>
              {messages.map((m) =>
                m.from === 'you' ? (
                  <li key={m.id} className="is-you">
                    <p>{m.text}</p>
                  </li>
                ) : (
                  <li key={m.id} className="is-blue">
                    <span className="blue-dot" aria-hidden="true" />
                    <div>
                      {m.id === lastId && typing ? (
                        <Typed text={m.reply!.text} onDone={stopTyping} />
                      ) : (
                        <p className="blue-text">{m.reply!.text}</p>
                      )}
                      {m.reply!.card && !(m.id === lastId && typing) && <Card kind={m.reply!.card} />}
                    </div>
                  </li>
                ),
              )}
              {pending && (
                <li className="is-blue is-thinking">
                  <span className="blue-dot" aria-hidden="true" />
                  <p className="blue-dots">
                    <span className="cc-sr">Blue is thinking</span>
                    <i />
                    <i />
                    <i />
                  </p>
                </li>
              )}
            </ol>
          </div>

          <div className="blue-asks">
            {TOPICS.map((topic) => (
              <button
                key={topic.id}
                className="cc-pill"
                onClick={() => ask(topic.ask, topic.id)}
                disabled={busy}
              >
                {topic.ask}
              </button>
            ))}
            <button className="cc-pill is-save" onClick={save} disabled={busy || !canSave}>
              <Glyph name="have" size={16} /> Save that insight
            </button>
          </div>

          <form className="blue-form" onSubmit={submit}>
            <label className="cc-sr" htmlFor="blue-input">
              Ask Blue
            </label>
            <input
              id="blue-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask Blue"
              maxLength={140}
              autoComplete="off"
              enterKeyHint="send"
            />
            <button className="cc-pill is-voice" aria-label="Send" disabled={!draft.trim() || busy}>
              <Glyph name="send" size={18} />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
