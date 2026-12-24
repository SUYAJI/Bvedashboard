// The one card under the stage. It is whatever the session needs from the member right now: a
// question from the hosts, the poll, the commitment, or the end of the session. Between those it
// shows what Blue has picked out of the conversation.
import { Link } from 'react-router-dom';
import { type Member } from '../../show/member.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { ROLES, type RoleId } from '../blueprint/roles.ts';
import { speakerName, type Prompt as PromptView } from './broadcast.ts';
import type { AskId } from './episode.ts';

interface PromptProps {
  prompt: PromptView | null;
  role: RoleId;
  topics: string[];
  cohort: number;
  session: Member['session'];
  onAnswer: (ask: AskId, text: string) => void;
  onVote: (option: number) => void;
  onCommit: () => void;
  onReplay: () => void;
}

const SIGNAL_WORD = { have: 'Have', want: 'Want', agree: 'Agree' } as const;

function Timer({ left }: { left: number }) {
  return (
    <span className="prompt-timer" aria-hidden="true">
      <i style={{ transform: `scaleX(${left})` }} />
    </span>
  );
}

export function Prompt({
  prompt,
  role,
  topics,
  cohort,
  session,
  onAnswer,
  onVote,
  onCommit,
  onReplay,
}: PromptProps) {
  if (!prompt) {
    return (
      <section className="prompt bv-panel is-idle" aria-label="Blue is listening">
        <span className="chat-orb is-large" aria-hidden="true" />
        <div>
          <p className="bv-eyebrow">Blue is listening</p>
          <ul className="prompt-topics">
            {topics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  if (prompt.kind === 'ask') {
    const quick = prompt.id === 'have' ? ROLES[role].haves : ROLES[role].wants;
    if (prompt.answer) {
      return (
        <section className={`prompt bv-panel is-saved is-${prompt.signal}`} aria-live="polite">
          <p className="bv-eyebrow">
            <Glyph name="agree" size={14} stroke={2} /> Saved to your perspective
          </p>
          <p className="prompt-quote">
            <i className={`chat-tag is-${prompt.signal}`}>{SIGNAL_WORD[prompt.signal]}</i>
            {prompt.answer}
          </p>
          <dl className="prompt-ddat">
            <div>
              <dt>Community</dt>
              <dd>Open Kitchen</dd>
            </div>
            <div>
              <dt>Permissions</dt>
              <dd>Your pod first</dd>
            </div>
            <div>
              <dt>Proof</dt>
              <dd>Signed by you</dd>
            </div>
          </dl>
        </section>
      );
    }
    if (!prompt.open) return null;
    return (
      <section className={`prompt bv-panel is-${prompt.signal}`} aria-live="polite">
        <Timer left={prompt.left} />
        <p className="bv-eyebrow">
          {speakerName(prompt.asker)} is asking the room · you answer as a {role}
        </p>
        <h2>{prompt.question}</h2>
        <div className="prompt-quick">
          {quick.map((text) => (
            <button key={text} onClick={() => onAnswer(prompt.id, text)}>
              {text}
            </button>
          ))}
        </div>
        <p className="prompt-hint">Or type your own in the chat.</p>
      </section>
    );
  }

  if (prompt.kind === 'poll') {
    return (
      <section className="prompt bv-panel is-poll" aria-live="polite">
        {prompt.open && <Timer left={prompt.left} />}
        <p className="bv-eyebrow">
          {prompt.open ? 'Poll open' : 'Poll closed'} · {prompt.total} votes
        </p>
        <h2>{prompt.question}</h2>
        <ol className="prompt-poll">
          {prompt.options.map((option, i) => (
            <li key={option.label}>
              <button
                onClick={() => onVote(i)}
                disabled={!prompt.open || prompt.voted !== null}
                aria-pressed={prompt.voted === i}
              >
                <i style={{ transform: `scaleX(${option.share})` }} />
                <span>{option.label}</span>
                <b className="bv-num">{Math.round(option.share * 100)}%</b>
              </button>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (prompt.kind === 'commit') {
    return (
      <section className="prompt bv-panel is-commit" aria-live="polite">
        {prompt.open && <Timer left={prompt.left} />}
        <div className="prompt-cohort">
          <b className="bv-num">{cohort}</b>
          <span className="bv-mono">of 144</span>
        </div>
        <div>
          <p className="bv-eyebrow">The first Portland cohort</p>
          <h2>{cohort >= 144 ? 'That is a village.' : prompt.question}</h2>
          {prompt.committed ? (
            <p className="bv-rise">
              <Glyph name="agree" size={18} stroke={2} /> You are in.
            </p>
          ) : (
            <button className="bv-btn is-agree" onClick={onCommit}>
              <Glyph name="agree" size={18} stroke={2} /> {cohort >= 144 ? 'I’m in too' : 'I’m in'}
            </button>
          )}
        </div>
      </section>
    );
  }

  const kept = [
    session.have && { signal: 'have' as const, text: session.have },
    session.want && { signal: 'want' as const, text: session.want },
    session.committed && { signal: 'agree' as const, text: 'In for the next 90 days' },
  ].filter((k): k is { signal: 'have' | 'want' | 'agree'; text: string } => Boolean(k));

  return (
    <section className="prompt bv-panel is-outro">
      <p className="bv-eyebrow">Saved from tonight</p>
      {kept.length ? (
        <ul className="prompt-kept">
          {kept.map((k) => (
            <li key={k.signal}>
              <i className={`chat-tag is-${k.signal}`}>{SIGNAL_WORD[k.signal]}</i>
              {k.text}
            </li>
          ))}
        </ul>
      ) : (
        <h2>The session is in your perspective.</h2>
      )}
      <div className="prompt-actions">
        <Link className="bv-btn is-primary" to="/">
          See what Blue does with it <Glyph name="arrow" size={18} />
        </Link>
        <button className="bv-btn is-quiet" onClick={onReplay}>
          Replay the session
        </button>
      </div>
    </section>
  );
}
