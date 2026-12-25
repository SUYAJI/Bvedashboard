// Blue as a narrator: turns "this has just happened" into the words for it. The story loads once
// the experience is on screen, so nothing waits for it.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Line, Narrator, Say } from './narrate.ts';

const PER_WORD = 85;

export function useBlue(say: Say) {
  const narrator = useRef<Narrator | null>(null);
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  /** The last line Blue got to the end of. */
  const [finished, setFinished] = useState<Line | null>(null);

  useEffect(() => {
    let gone = false;
    void import('./narrate.ts').then(({ Narrator }) => {
      if (gone) return;
      narrator.current = new Narrator();
      setReady(true);
    });
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => {
    if (ready) setLine(narrator.current!.say(say));
  }, [ready, say]);

  useEffect(() => {
    if (!line?.text) return;
    const id = window.setTimeout(() => setFinished(line), line.text.split(' ').length * PER_WORD + 300);
    return () => window.clearTimeout(id);
  }, [line]);

  const answer = useCallback(() => setLine(narrator.current!.answer()), []);
  return {
    line: line?.text ?? null,
    ask: line?.ask ?? null,
    speaking: line !== null && line !== finished,
    answer,
  };
}
