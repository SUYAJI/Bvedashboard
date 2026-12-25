// Cooperation Builder. The member's pod on a Saturday morning: ask what each person has and needs,
// draw three introductions, step back, and watch the pod make the rest.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { sound } from '../../../lib/sound.ts';
import { useView } from '../../../show/live.ts';
import { initials } from '../../../show/people.ts';
import type { Say } from '../blue/narrate.ts';
import { Experience } from '../Experience.tsx';
import { useFrame, type Frame } from '../frame.ts';
import type { Spot } from '../ground/LivingGround.ts';
import type { Point } from '../weave/thread.ts';
import { Weave, type Place, type Tie } from '../weave/Weave.tsx';
import { capital, inWords } from '../../../lib/words.ts';
import { canHelp, carryOn, ENOUGH, gather, type Introduction, type Neighbor } from './pod.ts';
import './cooperation.css';

const WIDE: Point[] = [
  [0.13, 0.3],
  [0.33, 0.08],
  [0.55, 0.2],
  [0.77, 0.06],
  [0.91, 0.38],
  [0.7, 0.55],
  [0.46, 0.68],
  [0.21, 0.72],
];
const TALL: Point[] = [
  [0.24, 0.05],
  [0.75, 0.09],
  [0.26, 0.29],
  [0.77, 0.33],
  [0.23, 0.53],
  [0.75, 0.57],
  [0.26, 0.77],
  [0.77, 0.81],
];
const MINE = '#1a1fdb';
const THEIRS = '#fff1d6';
const SPREAD_EVERY = 1500;

type Phase = 'start' | 'open' | 'enough' | 'spread' | 'done';

function Pod({
  people,
  phase,
  made,
  lost,
  onTie,
}: {
  people: Neighbor[];
  phase: Phase;
  made: Introduction[];
  lost: Introduction | null;
  onTie: (from: string, to: string) => void;
}) {
  const { tall } = useFrame();
  const at = tall ? TALL : WIDE;
  const helped = new Set(made.map(([, to]) => to));
  const asked = phase !== 'start';

  const places = people.map((person, i): Place => {
    const got = helped.has(person.id);
    return {
      id: person.id,
      at: at[i],
      className: got ? 'is-met' : '',
      face: (
        <>
          <span className="wv-disc cc-face" style={{ ['--hue' as string]: person.hue }} aria-hidden="true">
            {initials(person.name)}
          </span>
          <span className="cb-card">
            <b>{person.first}</b>
            {asked && (
              <>
                <span className="is-can">
                  <i>Can do</i> {person.can}
                </span>
                <span className="is-need">
                  <i>{got ? 'Got' : 'Needs'}</i> {person.needs}
                </span>
              </>
            )}
          </span>
        </>
      ),
    };
  });
  const ties = made.map(([from, to], i): Tie => ({
    id: `${from}-${to}`,
    from,
    to,
    tone: i < ENOUGH ? MINE : THEIRS,
    flow: phase === 'done' ? 0.3 : 0,
  }));
  if (lost)
    ties.push({ id: `no-${lost[0]}-${lost[1]}`, from: lost[0], to: lost[1], tone: '#8a8f9c', lost: true });

  return (
    <Weave
      places={places}
      ties={ties}
      tone={MINE}
      onTie={phase === 'open' ? onTie : undefined}
      hint="Now choose who needs what they have."
    />
  );
}

export default function Cooperation() {
  const pod = useView()?.me.pod;
  const people = useMemo(() => (pod ? gather(pod) : []), [pod]);
  const [phase, setPhase] = useState<Phase>('start');
  const [made, setMade] = useState<Introduction[]>([]);
  const [lost, setLost] = useState<Introduction | null>(null);
  const [say, setSay] = useState<Say>({ at: 'coop_start' });
  const who = (id: string) => people.find((p) => p.id === id)!;

  const tie = (from: string, to: string) => {
    if (made.some(([helper, helped]) => helper === from && helped === to)) return;
    // A line can be drawn from either end: from what someone has, or from what someone needs.
    const pair: Introduction | null = canHelp(people, from, to)
      ? [from, to]
      : canHelp(people, to, from)
        ? [to, from]
        : null;
    sound.start();
    if (!pair) {
      setLost([from, to]);
      const [a, b] = [who(from), who(to)];
      return setSay({ at: 'coop_no', vars: { a: a.first, b: b.first, thing: a.can, other: b.needs } });
    }
    if (made.some(([helper]) => helper === pair[0])) return;
    const next = [...made, pair];
    sound.tone(next.length * 2);
    setLost(null);
    setMade(next);
    const [a, b] = pair.map(who);
    setSay(
      next.length < ENOUGH
        ? { at: 'coop_yes', vars: { a: a.first, b: b.first, thing: a.can } }
        : { at: 'coop_enough' },
    );
    if (next.length === ENOUGH) setPhase('enough');
  };

  // The pod carries on by itself, one introduction at a time.
  useEffect(() => {
    if (phase !== 'spread') return;
    const [next] = carryOn(people, made);
    const id = window.setTimeout(
      () => {
        if (!next) {
          setSay({ at: 'coop_done', vars: { sum: inWords(made.length - ENOUGH) } });
          return setPhase('done');
        }
        const [a, b] = next.map(who);
        sound.tone(made.length + 1);
        setMade((before) => [...before, next]);
        setSay({ at: 'coop_spread', vars: { b: a.first, a: b.first } });
      },
      next ? SPREAD_EVERY : SPREAD_EVERY * 1.4,
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- each introduction sets the next one off
  }, [phase, made, people]);

  // The ground wakes under each person who gave or got something, and along the way between them.
  const spots = useCallback(
    ({ tall }: Frame): Spot[] => {
      const at = tall ? TALL : WIDE;
      const place = (id: string) => at[people.findIndex((p) => p.id === id)];
      const touched = new Set(made.flat());
      const under = people.map(({ id }) => ({ at: place(id), reach: 0.27, life: touched.has(id) ? 1 : 0 }));
      const between = made.map(([a, b]) => {
        const [from, to] = [place(a), place(b)];
        return { at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const, reach: 0.24, life: 1 };
      });
      return [...under, ...between].map(({ at: [x, y], reach, life }) => ({ x, y, reach, life }));
    },
    [people, made],
  );

  const replay = () => {
    setPhase('start');
    setMade([]);
    setLost(null);
    setSay({ at: 'coop_start' });
  };

  return (
    <Experience
      id="cooperation-builder"
      part={['start', 'open', 'enough', 'spread', 'done'].indexOf(phase)}
      say={say}
      busy={phase === 'spread'}
      spots={spots}
      acts={
        phase === 'start'
          ? [
              {
                label: 'Ask around',
                disabled: people.length === 0,
                onClick: () => {
                  setPhase('open');
                  setSay({ at: 'coop_open' });
                },
              },
            ]
          : phase === 'enough'
            ? [
                {
                  label: 'Step back',
                  onClick: () => {
                    setPhase('spread');
                    setSay({ at: 'coop_watch' });
                  },
                },
              ]
            : []
      }
      result={
        phase === 'done'
          ? {
              title: `${capital(inWords(made.length))} introductions, ${inWords(ENOUGH)} of them yours`,
              line: `You started with ${made
                .slice(0, ENOUGH)
                .map(([a, b]) => `${who(a).first} and ${who(b).first}`)
                .join(', ')}. The pod did the rest.`,
            }
          : undefined
      }
      onReplay={replay}
    >
      <Pod people={people} phase={phase} made={made} lost={lost} onTie={tie} />
    </Experience>
  );
}
