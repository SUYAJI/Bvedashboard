// Value Distribution. One spring, four parts of the place downstream of it. The member sees how a
// surplus usually runs, pours it their own way, and puts it to the twelve people it belongs to.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { sound } from '../../../lib/sound.ts';
import { useView } from '../../../show/live.ts';
import { initials } from '../../../show/people.ts';
import { listed } from '../../me/modules.ts';
import type { Say } from '../blue/narrate.ts';
import { Experience } from '../Experience.tsx';
import { useFrame, type Frame } from '../frame.ts';
import type { Spot } from '../ground/LivingGround.ts';
import type { Point } from '../weave/thread.ts';
import { Weave, type Place } from '../weave/Weave.tsx';
import { inWords, money } from '../../../lib/words.ts';
import { Dial } from './Dial.tsx';
import {
  becomes,
  EMPTY,
  left,
  NEEDED,
  PART_IDS,
  PARTS,
  pour,
  SHARE,
  short,
  signed,
  SURPLUS,
  USUAL,
  votes,
  type PartId,
  type Split,
} from './value.ts';
import './value.css';

type Spots = Record<PartId | 'spring', Point>;
const WIDE: Spots = {
  spring: [0.5, 0.4],
  workers: [0.13, 0.52],
  community: [0.32, 0.14],
  regeneration: [0.88, 0.42],
  reinvestment: [0.68, 0.14],
};
const TALL: Spots = {
  spring: [0.5, 0.5],
  workers: [0.23, 0.12],
  community: [0.77, 0.15],
  regeneration: [0.23, 0.68],
  reinvestment: [0.77, 0.71],
};
const VOTE_MS = 380;

type Phase = 'start' | 'usual' | 'pour' | 'asking' | 'asked' | 'done';
type Pod = NonNullable<ReturnType<typeof useView>>['me']['pod'];

function Delta({
  phase,
  split,
  poured,
  onPour,
}: {
  phase: Phase;
  split: Split;
  /** The part that has just been poured into. */
  poured: PartId | null;
  onPour: (id: PartId, by: 1 | -1) => void;
}) {
  const { tall } = useFrame();
  const at = tall ? TALL : WIDE;
  const rest = left(split);
  const made = phase === 'done' ? becomes(split) : null;

  const places: Place[] = [
    {
      id: 'spring',
      at: at.spring,
      plain: true,
      className: `vl-spring${phase === 'asking' || phase === 'asked' ? ' is-spent' : ''}`,
      face: (
        <p className={rest === 0 ? 'is-dry' : ''}>
          <b>{money(rest === 0 ? SURPLUS : rest * SHARE)}</b>
          <span>{rest === 0 ? 'poured out' : phase === 'start' ? 'left over' : 'left to pour'}</span>
        </p>
      ),
    },
    ...PART_IDS.map((id): Place => {
      const became = made?.find((m) => m.id === id);
      return {
        id,
        at: at[id],
        plain: true,
        className: 'vl-place',
        face: (
          <Dial
            id={id}
            shares={split[id]}
            left={rest}
            onPour={phase === 'pour' ? (by) => onPour(id, by) : undefined}
            became={became && `${became.count} ${became.unit}`}
          />
        ),
      };
    }),
  ];

  return (
    <Weave
      places={places}
      ties={PART_IDS.filter((id) => split[id] > 0).map((id) => ({
        id: `spring-${id}`,
        from: 'spring',
        to: id,
        tone: PARTS[id].tone,
        flow: poured === id || phase === 'usual' ? 0.4 + split[id] / 20 : phase === 'done' ? 0.25 : 0,
      }))}
      tone="#1a1fdb"
    />
  );
}

/** The twelve who have a say, and what each of them has said so far. */
function Table({ pod, cast, counted }: { pod: Pod; cast: ReturnType<typeof votes>; counted: number }) {
  return (
    <ul className="vl-table" aria-label="Your pod">
      <li className="is-yes">
        <span className="cc-face is-you">You</span>
      </li>
      {pod.map((person, i) => {
        const vote = i < counted ? cast[i] : undefined;
        return (
          <li key={person.id} className={vote ? (vote.yes ? 'is-yes' : 'is-no') : ''}>
            <span className="cc-face" style={{ ['--hue' as string]: person.hue }} aria-hidden="true">
              {initials(person.name)}
            </span>
            <span className="cc-sr">
              {person.name} {vote ? (vote.yes ? 'signed' : 'held out') : 'is reading it'}
            </span>
            {vote?.says && (
              <q>
                <b>{person.first}</b> {vote.says}
              </q>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Value() {
  const view = useView();
  const pod = useMemo(() => view?.me.pod ?? [], [view?.me.pod]);
  const [phase, setPhase] = useState<Phase>('start');
  const [split, setSplit] = useState<Split>(EMPTY);
  const [poured, setPoured] = useState<PartId | null>(null);
  const [counted, setCounted] = useState(0);
  const [say, setSay] = useState<Say>({ at: 'value_start' });

  const cast = useMemo(() => votes(split, pod), [split, pod]);
  const yes = signed(cast);
  const ready = left(split) === 0 && short(split).length === 0;

  const onPour = (id: PartId, by: 1 | -1) => {
    const next = pour(split, id, by);
    if (next === split) return;
    sound.start();
    sound.tone(next[id], 0, 0.045);
    setSplit(next);
    setPoured(by === 1 ? id : null);
    if (left(next) > 0) {
      // Something was taken back after Blue had called it finished or short.
      if (left(split) === 0) setSay({ at: 'value_again' });
      return;
    }
    const lacking = short(next);
    setSay(
      lacking.length ? { at: 'value_short', vars: { a: PARTS[lacking[0]].name } } : { at: 'value_ready' },
    );
  };
  useEffect(() => {
    if (!poured) return;
    const id = window.setTimeout(() => setPoured(null), 900);
    return () => window.clearTimeout(id);
  }, [poured, split]);

  // The pod signs one at a time.
  useEffect(() => {
    if (phase !== 'asking') return;
    const id = window.setTimeout(
      () => {
        if (counted < cast.length) {
          if (cast[counted].yes) sound.tone(counted, 0, 0.05);
          return setCounted(counted + 1);
        }
        const out = cast.filter((vote) => !vote.yes);
        if (out.length === 0) {
          setPhase('done');
          return setSay({ at: 'value_done', vars: { n: yes } });
        }
        const names = listed(out.slice(0, 2).map((vote) => vote.first));
        const more = out.length > 2 ? `${out[0].first} and ${inWords(out.length - 1)} others` : names;
        setPhase('asked');
        setSay({ at: yes >= NEEDED ? 'value_held' : 'value_failed', vars: { n: yes, a: more } });
      },
      counted === 0 ? 900 : VOTE_MS,
    );
    return () => window.clearTimeout(id);
  }, [phase, counted, cast, yes]);

  const spots = useCallback(
    ({ tall }: Frame): Spot[] => {
      const at = tall ? TALL : WIDE;
      return [
        { x: at.spring[0], y: at.spring[1], reach: 0.2, life: phase === 'start' ? 0.5 : 0.9 },
        ...PART_IDS.flatMap((id) => {
          // Below its floor a part barely stirs. At its floor it lives, and it spreads with every share after.
          const enough = split[id] / PARTS[id].floor;
          const full = enough >= 1 ? 1 : 0.3 * enough;
          const [x, y] = at[id];
          return [
            { x, y, reach: 0.22 + 0.025 * split[id], life: full },
            { x: (x + at.spring[0]) / 2, y: (y + at.spring[1]) / 2, reach: 0.2, life: full },
          ];
        }),
      ];
    },
    [split, phase],
  );

  const again = () => {
    setPhase('pour');
    setCounted(0);
    setSay({ at: 'value_change' });
  };
  const replay = () => {
    setPhase('start');
    setSplit(EMPTY);
    setCounted(0);
    setSay({ at: 'value_start' });
  };

  const acts = {
    start: [
      {
        label: 'Show me the usual way',
        onClick: () => {
          setSplit(USUAL);
          setPhase('usual');
          setSay({ at: 'value_usual' });
        },
      },
    ],
    usual: [
      {
        label: 'Take it all back',
        onClick: () => {
          setSplit(EMPTY);
          setPhase('pour');
          setSay({ at: 'value_pour' });
        },
      },
    ],
    pour: ready
      ? [
          {
            label: 'Put it to the pod',
            onClick: () => {
              setCounted(0);
              setPhase('asking');
              setSay({ at: 'value_asking' });
            },
          },
        ]
      : [],
    asking: [],
    asked: [
      { label: yes >= NEEDED ? 'Find out what it takes' : 'Change it', onClick: again },
      ...(yes >= NEEDED
        ? [
            {
              label: 'Sign it as it is',
              quiet: true,
              onClick: () => {
                setPhase('done');
                setSay({ at: 'value_done', vars: { n: yes } });
              },
            },
          ]
        : []),
    ],
    done: [],
  }[phase];

  return (
    <Experience
      id="value-distribution"
      part={{ start: 0, usual: 1, pour: 2, asking: 3, asked: 3, done: 3 }[phase]}
      say={say}
      busy={phase === 'asking'}
      spots={spots}
      acts={acts}
      result={
        phase === 'done'
          ? {
              title: `${money(SURPLUS)}, signed by ${inWords(yes)} of twelve`,
              line: `Next season that is ${listed(becomes(split).map(({ count, unit }) => `${count} ${unit}`))}.`,
            }
          : undefined
      }
      onReplay={replay}
    >
      <Delta phase={phase} split={split} poured={poured} onPour={onPour} />
      {(phase === 'asking' || phase === 'asked') && <Table pod={pod} cast={cast} counted={counted} />}
    </Experience>
  );
}
