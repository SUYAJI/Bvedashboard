// What Blue needs from the member right now: a question from the hosts, the poll, the commitment,
// or the end of the session. Between those it shows what Blue has picked out of the conversation.
import { Link } from 'react-router-dom';
import { type Member } from '../../show/member.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { ROLES, type RoleId } from '../blueprint/roles.ts';
import { type Prompt as PromptView } from './broadcast.ts';
import type { AskId } from './episode.ts';
import { ANSWER_REWARD } from './project.ts';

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
    <span className="bp-timer" aria-hidden="true">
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
      <div className="bp">
        <h2>Listening for what the room has and what it needs.</h2>
        <ul className="bp-topics" aria-label="What Blue has heard so far">
          {topics.map((topic) => (
            <li key={topic}>{topic}</li>
          ))}
        </ul>
      </div>
    );
  }

  if (prompt.kind === 'ask') {
    const quick = prompt.id === 'have' ? ROLES[role].haves : ROLES[role].wants;
    if (prompt.answer) {
      return (
        <div className="bp" aria-live="polite">
          <p className="bp-quote">
            <i className={`bp-tag is-${prompt.signal}`}>{SIGNAL_WORD[prompt.signal]}</i>
            {prompt.answer}
          </p>
          <p className="bp-earned">Saved to your perspective. You earned {ANSWER_REWARD} credits.</p>
          <dl className="bp-facts">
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
        </div>
      );
    }
    if (!prompt.open) return null;
    return (
      <div className="bp" aria-live="polite">
        <Timer left={prompt.left} />
        <h2>{prompt.question}</h2>
        <div className="bp-answers">
          {quick.map((text) => (
            <button key={text} className="bp-answer" onClick={() => onAnswer(prompt.id, text)}>
              {text}
            </button>
          ))}
        </div>
        <p className="bp-earned">Answering earns {ANSWER_REWARD} credits.</p>
      </div>
    );
  }

  if (prompt.kind === 'poll') {
    return (
      <div className="bp" aria-live="polite">
        {prompt.open && <Timer left={prompt.left} />}
        <h2>{prompt.question}</h2>
        <ol className="bp-poll">
          {prompt.options.map((option, i) => (
            <li key={option.label}>
              <button
                onClick={() => onVote(i)}
                disabled={!prompt.open || prompt.voted !== null}
                aria-pressed={prompt.voted === i}
              >
                <i style={{ transform: `scaleX(${option.share})` }} />
                <span>{option.label}</span>
                <b>{Math.round(option.share * 100)}%</b>
              </button>
            </li>
          ))}
        </ol>
        <p className="bp-note">
          {prompt.open ? 'Poll open' : 'Poll closed'} · {prompt.total} votes
        </p>
      </div>
    );
  }

  if (prompt.kind === 'commit') {
    return (
      <div className="bp" aria-live="polite">
        {prompt.open && <Timer left={prompt.left} />}
        <p className="bp-cohort">
          <b>{cohort}</b> of 144
        </p>
        <h2>{cohort >= 144 ? 'That is a village.' : prompt.question}</h2>
        {prompt.committed ? (
          <p className="bp-earned">
            <Glyph name="agree" size={18} stroke={2} /> You are in.
          </p>
        ) : (
          <button className="cc-pill is-voice" onClick={onCommit}>
            {cohort >= 144 ? 'I’m in too' : 'I’m in'}
          </button>
        )}
      </div>
    );
  }

  const kept = [
    session.have && { signal: 'have' as const, text: session.have },
    session.want && { signal: 'want' as const, text: session.want },
    session.committed && { signal: 'agree' as const, text: 'In for the next 90 days' },
  ].filter((k): k is { signal: 'have' | 'want' | 'agree'; text: string } => Boolean(k));

  return (
    <div className="bp">
      <h2>{kept.length ? 'Saved from tonight.' : 'The session is in your perspective.'}</h2>
      {kept.length > 0 && (
        <ul className="bp-kept">
          {kept.map((k) => (
            <li key={k.signal}>
              <i className={`bp-tag is-${k.signal}`}>{SIGNAL_WORD[k.signal]}</i>
              {k.text}
            </li>
          ))}
        </ul>
      )}
      <div className="bp-actions">
        <Link className="cc-pill is-voice" to="/">
          See what Blue does with it
        </Link>
        <button className="cc-pill" onClick={onReplay}>
          Replay the session
        </button>
      </div>
    </div>
  );
}
