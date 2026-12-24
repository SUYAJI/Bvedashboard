// The Studio: tonight's live session of The Orchestrator Podcast.
import { useEffect, useMemo } from 'react';
import { useMember } from '../../show/member.ts';
import { TopBar } from '../../show/TopBar.tsx';
import { liveClock, openAsk, speakerName, upcomingCamera } from './broadcast.ts';
import { Chat } from './Chat.tsx';
import { ASKS, SEGMENTS, SHOW } from './episode.ts';
import { Prompt } from './Prompt.tsx';
import { Stage } from './Stage.tsx';
import { useBroadcast } from './useBroadcast.ts';
import './studio.css';

export default function Studio() {
  const me = useMember();
  const { view, clock, actions, answer, say, vote, signal, commit, replay } = useBroadcast(me.role);

  useEffect(() => {
    document.title = `Live: ${SHOW.series} · Blue Voice`;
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

  const waiting = openAsk(view.t, actions);
  const asking = waiting ? speakerName(ASKS.find((a) => a.id === waiting.id)!.asker).split(' ')[0] : null;
  const segmentIndex = SEGMENTS.findIndex((s) => s.id === view.segment.id);

  return (
    <>
      <TopBar title={SHOW.title} eyebrow={`${SHOW.series} · hosted by Michkael Baker`} />
      <div className="studio">
        <div className="studio-main">
          <Stage
            camera={view.camera}
            next={upcomingCamera(view.t)}
            caption={view.caption}
            bursts={view.bursts}
            sent={sent}
            viewers={view.viewers}
            clock={liveClock(view.t)}
            running={clock.running}
            ended={view.ended}
            onToggle={clock.running ? clock.pause : clock.resume}
          />

          <ol className="studio-segments" aria-label="Tonight’s session">
            {SEGMENTS.map((segment, i) => (
              <li
                key={segment.id}
                className={i < segmentIndex || view.ended ? 'is-done' : i === segmentIndex ? 'is-now' : ''}
                aria-current={i === segmentIndex && !view.ended ? 'step' : undefined}
              >
                <span className="bv-mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="studio-segment-title">{segment.title}</span>
              </li>
            ))}
          </ol>

          <Prompt
            prompt={view.prompt}
            role={me.role}
            topics={view.topics}
            cohort={view.cohort}
            session={me.session}
            onAnswer={answer}
            onVote={vote}
            onCommit={commit}
            onReplay={replay}
          />
        </div>

        <Chat
          lines={view.chat}
          role={me.role}
          asking={asking}
          signals={view.signals}
          ended={view.ended}
          onSay={say}
          onSignal={signal}
        />
      </div>
    </>
  );
}
