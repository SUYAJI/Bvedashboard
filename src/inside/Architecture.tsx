// The model architecture, drawn from the code's actual shape: a seed makes a
// world; actions and the weekly tick make new worlds; futures clone a world and
// run it forward; explanations and pages only read.
import { srcUrl } from './sources.ts';

const INK = '#f4f6fa';
const INK2 = '#c3cbd8';
const RULE = '#252d3a';
const BLUE = '#7de3f4';
const TINT = '#10272e';
const PAPER = '#0b0e14';

function Box({
  x,
  y,
  w,
  h,
  title,
  lines = [],
  tone = 'plain',
  href,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  lines?: string[];
  tone?: 'plain' | 'blue' | 'soft' | 'state';
  href?: string;
}) {
  const fill = tone === 'blue' ? BLUE : tone === 'soft' ? TINT : tone === 'state' ? PAPER : '#11161f';
  const color = tone === 'blue' ? '#11161f' : INK;
  const body = (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={tone === 'state' ? 14 : 8}
        fill={fill}
        stroke={tone === 'blue' ? BLUE : RULE}
        strokeWidth={tone === 'state' ? 1.2 : 1}
      />
      <text
        x={x + 14}
        y={y + 24}
        fontFamily="Bricolage Grotesque, sans-serif"
        fontWeight={600}
        fontSize={14}
        fill={color}
      >
        {title}
      </text>
      {lines.map((l, i) => (
        <text
          key={i}
          x={x + 14}
          y={y + 44 + i * 16}
          fontFamily="Source Serif 4, serif"
          fontSize={12.5}
          fill={tone === 'blue' ? 'rgba(255,255,255,0.85)' : INK2}
        >
          {l}
        </text>
      ))}
    </g>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" aria-label={`${title}: source`}>
      {body}
    </a>
  ) : (
    body
  );
}

function Arrow({
  d,
  label,
  lx,
  ly,
  dashed = false,
}: {
  d: string;
  label?: string;
  lx?: number;
  ly?: number;
  dashed?: boolean;
}) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={INK2}
        strokeWidth={1.2}
        markerEnd="url(#arch-arrow)"
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      {label && (
        <text
          x={lx}
          y={ly}
          fontFamily="Bricolage Grotesque, sans-serif"
          fontSize={11.5}
          fill={INK2}
          textAnchor="middle"
          stroke="#11161f"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function Architecture({
  counts,
}: {
  counts: { people: number; places: number; hoods: number; postings: number; accounts: number };
}) {
  return (
    <svg
      viewBox="0 0 960 500"
      className="h-auto w-full"
      role="img"
      aria-label="Model architecture: a seed generates a world; visitor actions and the weekly tick produce new worlds; saves store the seed and the actions and replay them; futures clone a world and run it forward under a different choice; explanations and pages only read the world."
    >
      <defs>
        <marker
          id="arch-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" fill={INK2} />
        </marker>
      </defs>

      {/* Inputs */}
      <Box
        x={20}
        y={40}
        w={150}
        h={64}
        title="Seed"
        lines={['one integer, e.g. 2018']}
        href={srcUrl('generate')}
      />
      <Box
        x={20}
        y={150}
        w={150}
        h={82}
        title="Visitor actions"
        lines={['arrive, commit, pledge,', 'post, respond, deposit,', 'draft, advance-week']}
        href={srcUrl('store')}
      />

      {/* World state */}
      <Box
        x={250}
        y={30}
        w={300}
        h={230}
        title="World state (one plain object)"
        tone="state"
        lines={[
          `${counts.hoods} neighborhoods on an adjacency graph`,
          `${counts.people} people with hours, skills, budget, trust`,
          `${counts.places} places: stages, crews, supplies, condition`,
          'stock per owner, by item',
          `${counts.accounts} double-entry accounts: $ and credits`,
          `${counts.postings} open offers and needs, proposals, agreements`,
          'fund rounds, vouches, events, history',
        ]}
      />

      {/* Transitions */}
      <Box
        x={250}
        y={300}
        w={300}
        h={78}
        title="applyAction(world, action) → world′"
        tone="blue"
        lines={['visitor actions change state immediately;', 'advance-week runs the tick']}
        href={srcUrl('store')}
      />
      <Box
        x={250}
        y={400}
        w={300}
        h={78}
        title="tick(world): one week, 20 steps"
        tone="blue"
        lines={['spoil, build, dispatch, operate, pay, join,', 'step back, vouch, swap, fade, needs, round']}
        href={srcUrl('tick')}
      />

      {/* Right side: readers */}
      <Box
        x={630}
        y={30}
        w={310}
        h={92}
        title="Pages and the map"
        tone="soft"
        lines={[
          'Portland, places, economy, exchange',
          'read the current world; nothing is cached',
          'or precomputed',
        ]}
      />
      <Box
        x={630}
        y={142}
        w={310}
        h={92}
        title="Blue’s explanations"
        tone="soft"
        lines={[
          'claims with evidence references into',
          'the world: observed, assumption,',
          'suggestion, not known',
        ]}
        href={srcUrl('explain')}
      />
      <Box
        x={630}
        y={254}
        w={310}
        h={110}
        title="Futures and counterfactuals"
        tone="soft"
        lines={[
          'clone the world, change one choice or',
          'policy, run N ticks with the same random',
          'draws (seed, week, purpose, entity),',
          'then compare and explain',
        ]}
        href={srcUrl('runFuture')}
      />
      <Box
        x={630}
        y={384}
        w={310}
        h={94}
        title="Saved game = {seed, actions}"
        tone="soft"
        lines={[
          'replayed on load through the same',
          'applyAction, so a save is a proof of',
          'how the world got here',
        ]}
        href={srcUrl('store')}
      />

      {/* Arrows */}
      <Arrow d="M170 72 L250 72" label="generateWorld" lx={210} ly={62} />
      <Arrow d="M170 190 L205 190 L205 339 L250 339" />
      <Arrow d="M400 260 L400 300" label="read" lx={420} ly={284} />
      <Arrow d="M400 378 L400 400" />
      <Arrow
        d="M550 439 L590 439 L590 150 L570 150 L570 100 L548 100"
        label="new state"
        lx={590}
        ly={300}
        dashed
      />
      <Arrow d="M550 76 L630 76" />
      <Arrow d="M550 150 L600 150 L600 188 L630 188" />
      <Arrow d="M550 200 L612 200 L612 309 L630 309" />
      <Arrow d="M205 339 L205 431 L250 431" dashed />
      <Arrow d="M940 431 L950 431 L950 490 L120 490 L120 232" label="replay" lx={540} ly={484} dashed />
    </svg>
  );
}
