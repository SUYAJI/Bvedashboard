import { useId } from 'react';
import type { World, Id } from '../sim/types.ts';
import { zoneViews, type ZoneView } from '../sim/projects.ts';
import { PLANS } from '../sim/world/plans.ts';
import { actorName, initials, avatarTone } from './ui.tsx';

const FILL: Record<ZoneView['state'], string> = {
  unbuilt: 'url(#H-unbuilt)',
  building: '#2b2313',
  built: '#11161f',
  running: '#11261c',
  short: '#2a1d33',
  idle: '#11161f',
};

/**
 * A drawn floor plan whose rooms change with the simulation: hatched where nothing is built yet,
 * filling with gold as a stage is worked on, green where it runs well, plum where it is short.
 */
export function PlacePlan({
  w,
  spaceId,
  compact = false,
  selected,
  onSelect,
}: {
  w: World;
  spaceId: Id;
  compact?: boolean;
  selected?: string | null;
  onSelect?: (zone: string) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const plan = PLANS[spaceId];
  if (!plan) return null;
  const zones = zoneViews(w, spaceId);
  const me = w.player?.personId;
  const ids = (k: string) => `${k}-${uid}`;
  return (
    <svg
      viewBox="-1 -1 102 66"
      className="block h-auto w-full select-none"
      role="img"
      aria-label={`Plan of ${plan.title}`}
    >
      <defs>
        <pattern
          id={ids('H-unbuilt')}
          width="1.6"
          height="1.6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="1.6" height="1.6" fill="#0e1219" />
          <line x1="0" y1="0" x2="0" y2="1.6" stroke="#2a3340" strokeWidth="0.35" />
        </pattern>
        <pattern
          id={ids('H-gold')}
          width="1.4"
          height="1.4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="1.4" height="1.4" fill="#2b2313" />
          <line x1="0" y1="0" x2="0" y2="1.4" stroke="#d9b062" strokeWidth="0.35" />
        </pattern>
        <pattern id={ids('H-water')} width="3" height="1.2" patternUnits="userSpaceOnUse">
          <rect width="3" height="1.2" fill="#15304a" />
          <path d="M0 .8 Q .75 .3 1.5 .8 T 3 .8" fill="none" stroke="#1e4566" strokeWidth="0.25" />
        </pattern>
      </defs>
      {zones.map((z) => {
        const fill =
          z.kind === 'water'
            ? `url(#${ids('H-water')})`
            : z.state === 'unbuilt'
              ? `url(#${ids('H-unbuilt')})`
              : FILL[z.state];
        const isSel = selected === z.id;
        const people = z.people.slice(0, compact ? 0 : z.w > 30 ? 6 : 4);
        const extra = z.people.length - people.length;
        return (
          <g
            key={z.id}
            className={onSelect ? 'plan-zone cursor-pointer' : 'plan-zone'}
            tabIndex={onSelect ? 0 : -1}
            role={onSelect ? 'button' : undefined}
            aria-label={`${z.label}: ${z.note || z.state}`}
            aria-pressed={onSelect ? isSel : undefined}
            onClick={() => onSelect?.(z.id)}
            onKeyDown={(e) => {
              if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelect(z.id);
              }
            }}
          >
            <rect x={z.x} y={z.y} width={z.w} height={z.h} fill={fill} />
            {z.state === 'building' && (
              <rect
                x={z.x}
                y={z.y + z.h * (1 - z.level)}
                width={z.w}
                height={z.h * z.level}
                fill={`url(#${ids('H-gold')})`}
              />
            )}
            {(z.state === 'running' || z.state === 'short') && z.level < 1 && (
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h * (1 - Math.max(0, z.level))}
                fill="#11161f"
                opacity="0.55"
              />
            )}
            <rect
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              fill="none"
              stroke={isSel ? '#7de3f4' : z.kind === 'outdoor' || z.kind === 'water' ? '#5b6676' : '#f4f6fa'}
              strokeWidth={isSel ? 0.9 : z.kind === 'outdoor' || z.kind === 'water' ? 0.35 : 0.6}
              strokeDasharray={z.kind === 'outdoor' ? '1.2 0.8' : z.state === 'idle' ? '0.8 0.8' : undefined}
            />
            {!compact && (
              <>
                <text
                  x={z.x + 1.6}
                  y={z.y + 4}
                  fontSize="2.5"
                  fontFamily="Bricolage Grotesque, sans-serif"
                  fontWeight="600"
                  fill={z.state === 'unbuilt' ? '#8f99ab' : '#f4f6fa'}
                >
                  {fit(z.label, z.w - 2.6, 2.5)}
                </text>
                {z.note && z.h > 9 && (
                  <text
                    x={z.x + 1.6}
                    y={z.y + 7}
                    fontSize="2"
                    fontFamily="Source Serif 4, serif"
                    fill="#c3cbd8"
                  >
                    {fit(
                      z.resident ? (z.resident === me ? 'You live here' : actorName(w, z.resident)) : z.note,
                      z.w - 2.6,
                      2,
                    )}
                  </text>
                )}
                {people.map((pid, i) => {
                  const r = 1.7;
                  const cx = z.x + z.w - 2.6 - i * (r * 2 + 0.5);
                  const cy = z.y + z.h - 2.6;
                  const tone = avatarTone(pid);
                  const you = pid === me;
                  return (
                    <g key={pid}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill={you ? '#7de3f4' : tone.bg}
                        stroke="#11161f"
                        strokeWidth="0.35"
                      />
                      <text
                        x={cx}
                        y={cy + 0.55}
                        textAnchor="middle"
                        fontSize="1.45"
                        fontFamily="Bricolage Grotesque, sans-serif"
                        fontWeight="700"
                        fill={you ? '#11161f' : tone.ink}
                      >
                        {you ? 'Y' : initials(actorName(w, pid))}
                      </text>
                    </g>
                  );
                })}
                {extra > 0 && (
                  <text
                    x={z.x + z.w - 2.6 - people.length * 3.9}
                    y={z.y + z.h - 2}
                    textAnchor="end"
                    fontSize="1.8"
                    fontFamily="Bricolage Grotesque, sans-serif"
                    fill="#c3cbd8"
                  >
                    +{extra}
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}
      <rect
        x="0"
        y="0"
        width="100"
        height="64"
        fill="none"
        stroke="#f4f6fa"
        strokeWidth={compact ? 0.9 : 1.1}
      />
    </svg>
  );
}

/** Trim text to roughly fit a zone width (SVG text does not wrap). */
function fit(text: string, width: number, size: number) {
  const max = Math.max(3, Math.floor(width / (size * 0.52)));
  return text.length <= max ? text : text.slice(0, max - 1).trimEnd() + '…';
}

export function PlanLegend() {
  const item = (fill: string, label: string, hatch?: 'grey' | 'gold') => (
    <span className="inline-flex items-center gap-1.5">
      <svg width="16" height="12" aria-hidden>
        <defs>
          <pattern
            id={`lg-${hatch}`}
            width="3"
            height="3"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="3" height="3" fill={hatch === 'gold' ? '#2b2313' : '#0e1219'} />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="3"
              stroke={hatch === 'gold' ? '#d9b062' : '#2a3340'}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect
          x="0.5"
          y="0.5"
          width="15"
          height="11"
          fill={hatch ? `url(#lg-${hatch})` : fill}
          stroke="#f4f6fa"
          strokeWidth="1"
        />
      </svg>
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem] text-ink-2">
      {item('', 'Not built yet', 'grey')}
      {item('', 'Being built', 'gold')}
      {item('#11161f', 'Ready')}
      {item('#11261c', 'Running')}
      {item('#2a1d33', 'Short of something')}
    </div>
  );
}
