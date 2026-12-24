// Runs the broadcast in the page: a clock, the member's actions, and the view the engine derives
// from the two. Opening the Studio with ?t=120 joins the session two minutes in.
import { useCallback, useMemo, useState } from 'react';
import { sound } from '../../lib/sound.ts';
import { useClock } from '../../lib/useClock.ts';
import { reward, saveSession } from '../../show/member.ts';
import type { RoleId } from '../blueprint/roles.ts';
import { openAsk, viewAt, type Action } from './broadcast.ts';
import type { AskId, Signal } from './episode.ts';
import { ANSWER_REWARD } from './project.ts';

function startTime(): number {
  const t = Number(new URLSearchParams(window.location.search).get('t'));
  return Number.isFinite(t) && t > 0 ? t : 0;
}

export function useBroadcast(role: RoleId) {
  const [startAt] = useState(startTime);
  const clock = useClock({ startAt });
  const [actions, setActions] = useState<Action[]>([]);
  const { now, seek, resume } = clock;

  const view = useMemo(() => viewAt(clock.t, actions, role), [clock.t, actions, role]);

  const answer = useCallback(
    (ask: AskId, text: string) => {
      setActions((prev) => [...prev, { kind: 'answer', at: now(), ask, text }]);
      saveSession({ [ask]: text });
      reward(`studio:${ask}`, ANSWER_REWARD);
      sound.chord([0, 2, 4]);
    },
    [now],
  );

  /** A typed chat message. While a question is open and unanswered, it is the member's answer. */
  const say = useCallback(
    (text: string) => {
      const at = now();
      const ask = openAsk(at, actions);
      if (ask) answer(ask.id, text);
      else setActions((prev) => [...prev, { kind: 'chat', at, text }]);
    },
    [actions, answer, now],
  );

  const vote = useCallback(
    (option: number) => {
      setActions((prev) =>
        prev.some((a) => a.kind === 'vote') ? prev : [...prev, { kind: 'vote', at: now(), option }],
      );
      sound.tone(3);
    },
    [now],
  );

  const signal = useCallback(
    (which: Signal) => {
      setActions((prev) => [...prev, { kind: 'signal', at: now(), signal: which }]);
      sound.tone(which === 'have' ? 2 : which === 'want' ? 4 : 5, 0, 0.05);
    },
    [now],
  );

  const commit = useCallback(() => {
    setActions((prev) =>
      prev.some((a) => a.kind === 'commit') ? prev : [...prev, { kind: 'commit', at: now() }],
    );
    saveSession({ committed: true });
    sound.chord([0, 4, 7]);
  }, [now]);

  const replay = useCallback(() => {
    setActions([]);
    seek(0);
    resume();
  }, [seek, resume]);

  return { view, clock, actions, answer, say, vote, signal, commit, replay };
}
