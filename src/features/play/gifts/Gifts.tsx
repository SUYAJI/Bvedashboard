// Blueprint DNA. Six gifts stand around the member where the fronds of one fern meet. They take the
// two or three that are theirs, see what those make together, and then see who in their own pod
// brings the rest.
import { useCallback, useState } from 'react';
import { Orb } from '../../../identity/orb/Orb.tsx';
import { sound } from '../../../lib/sound.ts';
import { capital, inWords, withArticle } from '../../../lib/words.ts';
import { take, useView } from '../../../show/live.ts';
import { initials } from '../../../show/people.ts';
import type { Say } from '../blue/narrate.ts';
import { Experience } from '../Experience.tsx';
import { useFrame, type Frame } from '../frame.ts';
import type { Spot } from '../ground/LivingGround.ts';
import type { Point } from '../weave/thread.ts';
import { Weave, type Place } from '../weave/Weave.tsx';
import { FEWEST, GIFTS, GIFT_IDS, giftOf, MOST, rarest, together, type GiftId } from './gifts.ts';
import './gifts.css';

/** Where the stems meet in the photograph. */
const HEART: Point = [0.585, 0.63];
/** Along the fronds of the photograph, so a gift grows from a stem that is really there. */
const FRONDS: Record<GiftId, Point> = {
  healer: [0.19, 0.42],
  visionary: [0.47, 0.32],
  connector: [0.76, 0.33],
  catalyst: [0.91, 0.58],
  sage: [0.74, 0.77],
  creator: [0.36, 0.78],
};
/** Where the field is too narrow for the fern to spread, the gifts stand in two columns. */
const TALL: Record<GiftId, Point> = {
  visionary: [0.24, 0.06],
  connector: [0.76, 0.1],
  healer: [0.16, 0.34],
  catalyst: [0.84, 0.38],
  creator: [0.25, 0.74],
  sage: [0.75, 0.78],
};

/** What hangs under the middle of a gift, or of the member, in the size of its own text. */
const HANGS = 6.4;
/** Narrower than this, the names would run into each other along the fronds. */
const NARROW = 58;

function layout({ across, down, fromPhoto }: Frame) {
  const narrow = across < NARROW;
  /** Keeps a point of the photograph where its name still fits on the field. */
  const onField = ([x, y]: Point): Point => [
    Math.min(0.93, Math.max(0.07, x)),
    Math.min(0.76, 1 - HANGS / down, Math.max(0.07, y)),
  ];
  return {
    heart: narrow ? ([0.5, 0.48] as Point) : onField(fromPhoto(HEART)),
    gift: (id: GiftId) => (narrow ? TALL[id] : onField(fromPhoto(FRONDS[id]))),
  };
}

type Phase = 'start' | 'pick' | 'role' | 'pod' | 'done';
type Pod = NonNullable<ReturnType<typeof useView>>['me']['pod'];

function Fern({
  phase,
  taken,
  pod,
  onPick,
}: {
  phase: Phase;
  taken: GiftId[];
  pod: Pod;
  onPick: (id: GiftId) => void;
}) {
  const at = layout(useFrame());
  const withPod = phase === 'pod' || phase === 'done';
  const title = taken.length >= FEWEST ? together(taken[0], taken[1]).title : null;

  const gifts =
    phase === 'start'
      ? []
      : GIFT_IDS.map((id): Place => {
          const gift = GIFTS[id];
          const mine = taken.includes(id);
          const theirs = pod.filter((person) => giftOf(person) === id);
          return {
            id,
            at: at.gift(id),
            on: mine,
            plain: withPod,
            className: `gf-gift${mine ? ' is-mine' : ''}${phase === 'role' && !mine ? ' is-back' : ''}`,
            face: (
              <>
                <span className="wv-disc" style={{ ['--tone' as string]: gift.tone }} />
                <span className="gf-card">
                  <b>{gift.name}</b>
                  {withPod ? (
                    <span className="gf-pod">
                      {mine && <i className="is-you">You</i>}
                      {theirs.map((person) => (
                        <i
                          key={person.id}
                          className="cc-face"
                          style={{ ['--hue' as string]: person.hue }}
                          title={person.name}
                        >
                          <span aria-hidden="true">{initials(person.name)}</span>
                          <span className="cc-sr">{person.name}</span>
                        </i>
                      ))}
                      {!mine && theirs.length === 0 && 'Nobody yet'}
                    </span>
                  ) : (
                    <span>{gift.looks}</span>
                  )}
                </span>
              </>
            ),
          };
        });

  const heart: Place = {
    id: 'heart',
    at: at.heart,
    plain: true,
    className: 'gf-heart',
    face: (
      <>
        <Orb
          palette={ORBS[taken[0]] ?? 'blue'}
          state={phase === 'role' ? 'speaking' : 'idle'}
          ground="light"
          className="gf-orb"
        />
        <span className="gf-card">
          <b>{phase === 'start' || phase === 'pick' ? 'You' : title}</b>
        </span>
      </>
    ),
  };

  return (
    <Weave
      places={[heart, ...gifts]}
      ties={taken.map((id) => ({
        id: `${id}-heart`,
        from: id,
        to: 'heart',
        tone: GIFTS[id].tone,
        flow: phase === 'role' ? 0.7 : 0.25,
      }))}
      tone="#1a1fdb"
      onPick={phase === 'pick' ? (id) => onPick(id as GiftId) : undefined}
    />
  );
}

/** The colour the member's own light takes from their first gift. */
const ORBS: Partial<
  Record<
    GiftId,
    'technology' | 'entrepreneurship' | 'community' | 'manufacturing' | 'education' | 'agriculture'
  >
> = {
  visionary: 'technology',
  connector: 'entrepreneurship',
  healer: 'community',
  catalyst: 'manufacturing',
  sage: 'education',
  creator: 'agriculture',
};

export default function Gifts() {
  const pod = useView()?.me.pod ?? [];
  const [phase, setPhase] = useState<Phase>('start');
  const [taken, setTaken] = useState<GiftId[]>([]);
  const [say, setSay] = useState<Say>({ at: 'gift_start' });
  const role = taken.length >= FEWEST ? together(taken[0], taken[1]) : null;

  const pick = (id: GiftId) => {
    const next = taken.includes(id) ? taken.filter((g) => g !== id) : [...taken, id];
    if (next.length > MOST) return;
    sound.start();
    sound.tone(GIFT_IDS.indexOf(id) + 1);
    setTaken(next);
    const last = GIFTS[next[next.length - 1]];
    setSay(
      next.length === 0
        ? { at: 'gift_pick' }
        : next.length === 1
          ? { at: 'gift_one', vars: { a: last.name, thing: last.said } }
          : next.length === FEWEST
            ? { at: 'gift_two', vars: { a: GIFTS[next[0]].name, b: last.name } }
            : { at: 'gift_three', vars: { thing: last.said } },
    );
  };

  const join = () => {
    const { gift, others } = rarest(taken, pod);
    const mine = taken.find((id) => id !== gift)!;
    setPhase('pod');
    setSay({
      at: 'gift_pod',
      vars: {
        n: others.length,
        a: GIFTS[gift].name,
        b: GIFTS[mine].name,
        c: others[0]?.first ?? '',
        sum: capital(inWords(others.length)),
      },
    });
  };

  const keep = () => {
    if (!role) return;
    void take({ type: 'set-archetype', archetype: role.role });
    sound.chord([0, 2, 4]);
    setPhase('done');
    setSay({ at: 'gift_done', vars: { sum: withArticle(role.title) } });
  };

  const spots = useCallback(
    (frame: Frame): Spot[] => {
      const at = layout(frame);
      const spot = ([x, y]: Point, reach: number, life: number) => ({ x, y, reach, life });
      return [
        spot(at.heart, 0.2 + taken.length * 0.05, taken.length ? 1 : 0.35),
        ...GIFT_IDS.flatMap((id) => {
          const life = taken.includes(id) ? 1 : 0;
          const [x, y] = at.gift(id);
          return [spot([x, y], 0.3, life), spot([(x + at.heart[0]) / 2, (y + at.heart[1]) / 2], 0.22, life)];
        }),
      ];
    },
    [taken],
  );

  const replay = () => {
    setPhase('start');
    setTaken([]);
    setSay({ at: 'gift_start' });
  };

  const acts = {
    start: [
      {
        label: 'Show me',
        onClick: () => {
          setPhase('pick');
          setSay({ at: 'gift_pick' });
        },
      },
    ],
    pick:
      taken.length >= FEWEST
        ? [
            {
              label: 'Put them together',
              onClick: () => {
                sound.chord([1, 3, 5]);
                setPhase('role');
                setSay({ at: 'gift_role', vars: { sum: withArticle(role!.title), thing: role!.line } });
              },
            },
          ]
        : [],
    role: [{ label: 'See my pod', onClick: join }],
    pod: [{ label: 'That is me', onClick: keep }],
    done: [],
  }[phase];

  return (
    <Experience
      id="blueprint-dna"
      part={['start', 'pick', 'role', 'pod', 'done'].indexOf(phase)}
      say={say}
      busy={phase === 'role'}
      spots={spots}
      acts={acts}
      result={
        phase === 'done' && role
          ? {
              title: role.title,
              line: `${role.line}${taken[2] ? ` ${GIFTS[taken[2]].third}` : ''}`,
            }
          : undefined
      }
      onReplay={replay}
    >
      <Fern phase={phase} taken={taken} pod={pod} onPick={pick} />
    </Experience>
  );
}
