// Local Economy. The member spends $100 at a chain and watches it leave, draws who buys from whom
// in their own town, then spends the same $100 and follows it from hand to hand.
import { useCallback, useEffect, useState } from 'react';
import { sound } from '../../../lib/sound.ts';
import type { Say } from '../blue/narrate.ts';
import { Experience } from '../Experience.tsx';
import { useFrame, type Frame } from '../frame.ts';
import type { Spot } from '../ground/LivingGround.ts';
import type { Point } from '../weave/thread.ts';
import { Weave, type Place, type Tie } from '../weave/Weave.tsx';
import { money } from '../../../lib/words.ts';
import { Mark } from './marks.tsx';
import {
  bought,
  CHAIN_STAYS,
  follow,
  redraw,
  shopOf,
  SHOPS,
  SPEND,
  YOU,
  type Line,
  type Trip,
} from './town.ts';
import './town.css';

type Spots = Record<string, Point>;
const WIDE: Spots = {
  you: [0.12, 0.6],
  market: [0.33, 0.22],
  farm: [0.57, 0.08],
  homes: [0.8, 0.3],
  kitchen: [0.62, 0.6],
  repair: [0.35, 0.7],
  chain: [0.62, 0.3],
  out: [1.04, -0.12],
};
const TALL: Spots = {
  you: [0.27, 0.82],
  market: [0.2, 0.54],
  farm: [0.22, 0.2],
  homes: [0.78, 0.17],
  kitchen: [0.78, 0.52],
  repair: [0.5, 0.36],
  chain: [0.6, 0.38],
  out: [1.05, -0.08],
};
const MONEY = '#f2a65a';
const LEAVING = '#8a5a3a';
/** Enough places to be worth walking between before the money is sent round. */
const ENOUGH = 3;
const TURN_MS = 900;
/** Every turn is a little quicker than the one before, since less is moving. */
const QUICKEN = 0.88;

type Phase = 'start' | 'leaving' | 'gone' | 'draw' | 'running' | 'ran' | 'done';

interface Running {
  trip: Trip;
  /** How many turns have been taken. */
  turn: number;
}

const paidBy = ({ trip, turn }: Running) =>
  trip.turns.slice(0, turn).reduce((sum, moves) => sum + moves.reduce((s, m) => s + m.amount, 0), 0);

function Streets({
  phase,
  lines,
  running,
  onTie,
}: {
  phase: Phase;
  lines: Line[];
  running: Running | null;
  onTie: (from: string, to: string) => void;
}) {
  const { tall } = useFrame();
  const at = tall ? TALL : WIDE;
  const chain = phase === 'start' || phase === 'leaving' || phase === 'gone';
  const took = (id: string) =>
    running
      ? running.trip.turns
          .slice(0, running.turn)
          .flat()
          .filter((move) => move.to === id)
          .reduce((sum, move) => sum + move.amount, 0)
      : 0;

  const you: Place = {
    id: YOU,
    at: at.you,
    className: 'is-you',
    face: (
      <>
        <span className="wv-disc">
          <Mark name="you" />
        </span>
        <span className="tn-card">
          <b>You</b>
          <span>{money(SPEND)} a week</span>
        </span>
      </>
    ),
  };
  const places: Place[] = chain
    ? [
        you,
        {
          id: 'chain',
          at: at.chain,
          className: 'is-chain',
          face: (
            <>
              <span className="wv-disc">
                <Mark name="chain" />
              </span>
              <span className="tn-card">
                <b>Chain store</b>
                <span>{phase === 'gone' ? `${money(CHAIN_STAYS)} stayed` : 'Out by the highway'}</span>
              </span>
            </>
          ),
        },
        { id: 'out', at: at.out, plain: true, face: null },
      ]
    : [
        you,
        ...SHOPS.map((shop): Place => {
          const taken = Math.round(took(shop.id));
          const buying = lines.filter((line) => line.from === shop.id);
          return {
            id: shop.id,
            at: at[shop.id],
            className: taken ? 'is-paid' : '',
            face: (
              <>
                <span className="wv-disc">
                  <Mark name={shop.id} />
                </span>
                <span className="tn-card">
                  <b>{shop.name}</b>
                  <span>
                    {taken
                      ? `${money(taken)} taken in`
                      : buying.length
                        ? `Buys ${bought(buying[buying.length - 1])}`
                        : 'Buys from out of town'}
                  </span>
                  {buying.length > 0 && (
                    <span className="cc-sr">
                      {`Buys ${buying.map((line) => `${bought(line)} from ${shopOf(line.to).name}`).join(', ')}`}
                    </span>
                  )}
                </span>
              </>
            ),
          };
        }),
      ];

  const now = running?.trip.turns[running.turn] ?? [];
  const ties: Tie[] = chain
    ? phase === 'start'
      ? []
      : [
          { id: 'you-chain', from: YOU, to: 'chain', tone: MONEY, flow: phase === 'leaving' ? 1 : 0 },
          { id: 'chain-out', from: 'chain', to: 'out', tone: LEAVING, flow: 0.86 },
        ]
    : lines.map((line): Tie => {
        const move = phase === 'running' && now.find((m) => m.from === line.from && m.to === line.to);
        return {
          id: `${line.from}-${line.to}`,
          ...line,
          tone: line.from === YOU ? '#1a1fdb' : MONEY,
          flow: move ? Math.max(0.16, Math.sqrt(move.amount / SPEND)) : 0,
        };
      });

  return (
    <Weave
      places={places}
      ties={ties}
      tone={MONEY}
      onTie={phase === 'draw' || phase === 'ran' ? onTie : undefined}
      hint="Now choose who they buy from."
    />
  );
}

export default function Town() {
  const [phase, setPhase] = useState<Phase>('start');
  const [lines, setLines] = useState<Line[]>([]);
  const [running, setRunning] = useState<Running | null>(null);
  /** The lines have changed since the money last went round. */
  const [redrawn, setRedrawn] = useState(false);
  const [say, setSay] = useState<Say>({ at: 'town_start' });
  const nameOf = (id: string) => (id === YOU ? 'You' : shopOf(id).name);
  const spendable = lines.some((line) => line.from === YOU);

  const atChain = () => {
    setPhase('leaving');
    sound.start();
    sound.tone(0);
  };
  useEffect(() => {
    if (phase !== 'leaving') return;
    const id = window.setTimeout(() => {
      setPhase('gone');
      setSay({ at: 'town_gone' });
    }, 2600);
    return () => window.clearTimeout(id);
  }, [phase]);

  const draw = (from: string, to: string) => {
    if (to === YOU) return;
    const next = redraw(lines, { from, to });
    sound.start();
    sound.tone(next.length);
    setLines(next);
    setRedrawn(true);
    if (next.length < lines.length) return;
    const ready = next.some((line) => line.from === YOU) && next.length === ENOUGH && phase === 'draw';
    setSay(
      ready
        ? { at: 'town_ready' }
        : {
            at: from === YOU ? 'town_you' : 'town_buys',
            vars: { a: nameOf(from), b: nameOf(to), thing: bought({ from, to }) },
          },
    );
  };

  const spend = () => {
    setRunning({ trip: follow(lines), turn: 0 });
    setRedrawn(false);
    setPhase('running');
    sound.start();
  };

  // The money moves one turn at a time, and Blue says where it got to once it stops.
  useEffect(() => {
    if (phase !== 'running' || !running) return;
    const { trip, turn } = running;
    const id = window.setTimeout(
      () => {
        if (turn < trip.turns.length) {
          sound.tone(turn, 0, 0.04);
          return setRunning({ trip, turn: turn + 1 });
        }
        const vars = { sum: money(trip.total), n: trip.turns.length };
        setPhase('ran');
        setSay(
          trip.stopped
            ? { at: 'town_ends', vars: { ...vars, a: nameOf(trip.stopped) } }
            : { at: 'town_loops', vars },
        );
      },
      Math.max(240, TURN_MS * QUICKEN ** turn),
    );
    return () => window.clearTimeout(id);
  }, [phase, running]);

  const paid = running ? paidBy(running) : 0;
  const spots = useCallback(
    ({ tall }: Frame): Spot[] => {
      const at = tall ? TALL : WIDE;
      const taken = new Map<string, number>();
      for (const move of running?.trip.turns.slice(0, running.turn).flat() ?? [])
        taken.set(move.to, (taken.get(move.to) ?? 0) + move.amount);
      const life = (id: string) => Math.min(1, Math.sqrt((taken.get(id) ?? 0) / 110));
      return [
        ...SHOPS.map(({ id }) => ({ x: at[id][0], y: at[id][1], reach: 0.33, life: life(id) })),
        ...(running ? lines : []).map(({ from, to }) => ({
          x: (at[from][0] + at[to][0]) / 2,
          y: (at[from][1] + at[to][1]) / 2,
          reach: 0.22,
          life: Math.min(life(to), from === YOU ? 1 : life(from)),
        })),
      ].slice(0, 19);
    },
    [running, lines],
  );

  const replay = () => {
    setPhase('start');
    setLines([]);
    setRunning(null);
    setSay({ at: 'town_start' });
  };

  const acts =
    phase === 'start'
      ? [{ label: `Spend ${money(SPEND)} there`, onClick: atChain }]
      : phase === 'gone'
        ? [
            {
              label: 'Try it another way',
              onClick: () => {
                setPhase('draw');
                setSay({ at: 'town_draw' });
              },
            },
          ]
        : phase === 'draw' && lines.length > 0
          ? [{ label: `Spend the same ${money(SPEND)}`, onClick: spend, disabled: !spendable }]
          : phase === 'ran'
            ? [
                redrawn
                  ? { label: 'Spend it again', onClick: spend, disabled: !spendable }
                  : {
                      label: 'Keep this town',
                      onClick: () => {
                        setPhase('done');
                        setSay({ at: 'town_done', vars: { sum: money(running!.trip.total) } });
                      },
                    },
              ]
            : [];

  return (
    <Experience
      id="local-economy"
      part={{ start: 0, leaving: 0, gone: 0, draw: 1, running: 2, ran: 2, done: 3 }[phase]}
      say={say}
      busy={phase === 'running' || phase === 'leaving'}
      spots={spots}
      mist={phase === 'leaving' || phase === 'gone' ? 1.5 : 1}
      acts={acts}
      result={
        phase === 'done' && running
          ? {
              title: `${money(SPEND)} did ${money(running.trip.total)} of work`,
              line: `It changed hands ${running.trip.turns.length} times in the town you drew. At the chain it changed hands once.`,
            }
          : undefined
      }
      onReplay={replay}
    >
      <Streets phase={phase} lines={lines} running={running} onTie={draw} />
      {running && (
        <p className="tn-sum" aria-hidden={phase === 'running'}>
          <b>{money(paid)}</b>
          <span>of work done here</span>
          <span className="tn-chain">{money(CHAIN_STAYS)} at the chain</span>
        </p>
      )}
    </Experience>
  );
}
