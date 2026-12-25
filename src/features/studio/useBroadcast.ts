// The broadcast as a screen uses it: the shared session, the view the engine derives from it, and
// the things the member can do.
import { useCallback, useMemo } from 'react';
import { sound } from '../../lib/sound.ts';
import { peek, take } from '../../show/live.ts';
import type { RoleId } from '../blueprint/roles.ts';
import { openAsk, viewAt } from './broadcast.ts';
import { QUIZ, type AskId, type Signal } from './episode.ts';
import { session, useSession } from './session.ts';

export function useBroadcast(role: RoleId) {
  const { t, running, actions } = useSession();
  const view = useMemo(() => viewAt(t, actions, role), [t, actions, role]);

  const answer = useCallback((ask: AskId, text: string) => {
    session.act((prev) => [...prev, { kind: 'answer', at: session.now(), ask, text }]);
    // A have becomes an offer and a want becomes a request, both in the member's own words.
    void take({ type: 'say', kind: ask === 'have' ? 'offer' : 'need', text }).then(() => {
      const credits = peek()?.pays.answer;
      if (credits) void take({ type: 'earn', key: `answer:${ask}`, credits });
    });
    sound.chord([0, 2, 4]);
  }, []);

  /** A typed chat message. While a question is open and unanswered, it is the member's answer. */
  const say = useCallback(
    (text: string) => {
      const at = session.now();
      const ask = openAsk(at, actions);
      if (ask) answer(ask.id, text);
      else session.act((prev) => [...prev, { kind: 'chat', at, text }]);
    },
    [actions, answer],
  );

  const vote = useCallback((option: number) => {
    session.act((prev) =>
      prev.some((a) => a.kind === 'vote') ? prev : [...prev, { kind: 'vote', at: session.now(), option }],
    );
    sound.tone(3);
  }, []);

  const quiz = useCallback((option: number) => {
    session.act((prev) =>
      prev.some((a) => a.kind === 'quiz') ? prev : [...prev, { kind: 'quiz', at: session.now(), option }],
    );
    sound.tone(option === QUIZ.right ? 5 : 1);
  }, []);

  const signal = useCallback((which: Signal) => {
    session.act((prev) => [...prev, { kind: 'signal', at: session.now(), signal: which }]);
    sound.tone(which === 'have' ? 2 : which === 'want' ? 4 : 5, 0, 0.05);
  }, []);

  const commit = useCallback(() => {
    session.act((prev) =>
      prev.some((a) => a.kind === 'commit') ? prev : [...prev, { kind: 'commit', at: session.now() }],
    );
    void take({ type: 'join-cycle' });
    sound.chord([0, 4, 7]);
  }, []);

  return {
    view,
    clock: { running, pause: session.pause, resume: session.resume },
    actions,
    answer,
    say,
    vote,
    quiz,
    signal,
    commit,
    seek: session.seek,
    replay: session.restart,
  };
}
