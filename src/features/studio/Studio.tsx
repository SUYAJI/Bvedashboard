// The Academy episode: tonight's live session of The Orchestrator Podcast. The studio picture
// fills the screen and everything else is glass laid over it. The member can listen, watch or
// interact, Blue sits on the right with whatever the session is asking for, and tonight's project
// is under it.
import { useEffect, useMemo, useState } from 'react';
import { Icon, type IconName } from '../../identity/Icon.tsx';
import { Orb } from '../../identity/orb/Orb.tsx';
import type { OrbState } from '../../identity/orb/states.ts';
import { TopBar } from '../../identity/TopBar.tsx';
import { Bucket } from '../fund/Bucket.tsx';
import { Under } from '../trace/Under.tsx';
import { useRole, useView } from '../../show/live.ts';
import { PEOPLE } from '../../show/people.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import {
  openAsk,
  speakerName,
  transcriptAt,
  upcomingCamera,
  type Prompt as PromptView,
} from './broadcast.ts';
import { Chat } from './Chat.tsx';
import { ASKS, SEGMENTS, SHOW, SPEAKERS } from './episode.ts';
import { Prompt } from './Prompt.tsx';
import { Stage } from './Stage.tsx';
import { Transcript } from './Transcript.tsx';
import { useBroadcast } from './useBroadcast.ts';
import './studio.css';

type Mode = 'listen' | 'watch' | 'interact';

const MODES: Array<{ id: Mode; label: string; icon: IconName }> = [
  { id: 'listen', label: 'Listen', icon: 'listen' },
  { id: 'watch', label: 'Watch', icon: 'watch' },
  { id: 'interact', label: 'Interact', icon: 'interact' },
];

/** What Blue is doing, from what the session is asking for. */
function blueNow(prompt: PromptView | null, asking: string | null): { state: OrbState; line: string } {
  if (!prompt) return { state: 'idle', line: 'is listening with the room' };
  if (prompt.kind === 'ask') {
    if (prompt.answer) return { state: 'speaking', line: 'saved your answer' };
    return { state: 'listening', line: asking ? `${asking} is asking the room` : 'is listening' };
  }
  if (prompt.kind === 'poll') return { state: 'thinking', line: 'is counting the room' };
  if (prompt.kind === 'commit') return { state: 'speaking', line: 'is counting the first cohort' };
  return { state: 'idle', line: 'kept what you said tonight' };
}

export default function Studio() {
  const role = useRole();
  const world = useView();
  const { view, clock, actions, answer, say, vote, signal, commit, replay } = useBroadcast(role);
  const [mode, setMode] = useState<Mode>('watch');

  useEffect(() => {
    document.title = `Live: ${SHOW.series} · CACOON`;
  }, []);

  const sent = useMemo(
    () =>
      actions.flatMap((a, i) =>
        a.kind === 'signal'
          ? [{ id: `s${i}`, signal: a.signal }]
          : a.kind === 'commit'
            ? [{ id: `s${i}`, signal: 'agree' as const }]
            : [],
      ),
    [actions],
  );
  const transcript = useMemo(
    () => (mode === 'listen' ? transcriptAt(view.t, actions, role) : []),
    [mode, view.t, actions, role],
  );

  const waiting = openAsk(view.t, actions);
  const asking = waiting ? speakerName(ASKS.find((a) => a.id === waiting.id)!.asker).split(' ')[0] : null;
  const part = SEGMENTS.findIndex((s) => s.id === view.segment.id) + 1;
  const speaker = view.caption ? PEOPLE[SPEAKERS[view.caption.who].person] : null;
  const blue = blueNow(view.prompt, asking);

  return (
    <div className={`cc ep is-${mode}`}>
      <Stage
        camera={view.camera}
        next={upcomingCamera(view.t)}
        bursts={view.bursts}
        sent={sent}
        running={clock.running}
        soft={mode === 'listen'}
      />

      <TopBar tone="night" current="academy" />

      <main className="ep-body" id="main-content">
        <div className="ep-left">
          {mode === 'listen' && <Transcript lines={transcript} />}
          {mode === 'interact' && (
            <Chat
              lines={view.chat}
              asking={asking}
              signals={view.signals}
              ended={view.ended}
              onSay={say}
              onSignal={signal}
            />
          )}
          {mode === 'watch' && view.caption && speaker && (
            <p className="ep-caption" aria-live="polite">
              <b>{speaker.name.split(' ')[0]}</b>
              {view.caption.text}
            </p>
          )}

          <section className="ep-lower cc-glass" aria-labelledby="ep-title">
            <p className="ep-live">
              <i className={view.ended ? 'is-off' : ''} aria-hidden="true" />
              {view.ended ? 'Session ended' : clock.running ? 'Live' : 'Paused, behind live'} · {SHOW.series},
              episode 4
            </p>
            <h1 id="ep-title">{SHOW.title}</h1>
            <p className="ep-meta">Mara Quinn and Theo Vance · {view.viewers} watching from 12 pods</p>
            <p className="ep-part">
              Part {part} of {SEGMENTS.length} · {view.segment.title}
            </p>
            <div className="ep-controls">
              <div className="ep-modes" role="group" aria-label="How you take part">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    className="cc-pill"
                    aria-pressed={mode === m.id}
                    onClick={() => setMode(m.id)}
                  >
                    <Icon name={m.icon} size={18} />
                    {m.label}
                  </button>
                ))}
              </div>
              <Under subject="cohort" about="the cohort this session is broadcast to" compact />
              {!view.ended && (
                <button
                  className="cc-pill ep-pause"
                  onClick={clock.running ? clock.pause : clock.resume}
                  aria-label={clock.running ? 'Pause the broadcast' : 'Resume the broadcast'}
                >
                  <Glyph name={clock.running ? 'pause' : 'play'} size={18} stroke={2} />
                </button>
              )}
            </div>
          </section>
        </div>

        <aside className="ep-blue cc-glass" aria-label="Blue">
          <header>
            <Orb state={blue.state} className="ep-orb" />
            <p>
              <b>Blue</b> {blue.line}
            </p>
            <Under
              subject={world?.said.trace ?? 'me'}
              about={world?.said.trace ? 'what you said in this session' : 'your agent'}
              compact
            />
          </header>
          <Prompt
            prompt={view.prompt}
            role={role}
            topics={view.topics}
            cohort={view.cohort}
            kept={world?.said}
            pays={world?.pays.answer}
            onAnswer={answer}
            onVote={vote}
            onCommit={commit}
            onReplay={replay}
          />
          <div className="ep-bucket">
            <Bucket />
          </div>
        </aside>
      </main>
    </div>
  );
}
