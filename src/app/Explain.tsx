// How Blue shows an explanation: each claim tagged with what kind of statement
// it is, the evidence behind it on request, and where to go next.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Explanation, ClaimKind } from '../sim/explain.ts';
import { CLAIM_LABEL, CLAIM_HELP, format } from '../sim/explain.ts';
import { ASSUMPTIONS } from '../sim/assumptions.ts';

const KIND_STYLE: Record<ClaimKind, string> = {
  observed: 'border-ink/70',
  assumption: 'border-dashed border-ink-3',
  recommendation: 'border-blue',
  uncertain: 'border-dotted border-plum',
};

const KIND_MARK: Record<ClaimKind, string> = {
  observed: 'text-ink',
  assumption: 'text-ink-3',
  recommendation: 'text-blue',
  uncertain: 'text-plum',
};

export function KindTag({ kind }: { kind: ClaimKind }) {
  return (
    <span
      className={`font-display text-[0.72rem] font-semibold uppercase tracking-[0.05em] ${KIND_MARK[kind]}`}
      title={CLAIM_HELP[kind]}
    >
      {CLAIM_LABEL[kind]}
    </span>
  );
}

export function ExplanationView({
  x,
  onNavigate,
  compact = false,
  stale = false,
}: {
  x: Explanation;
  onNavigate?: () => void;
  compact?: boolean;
  stale?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const evidence = x.claims.flatMap((c) => c.evidence);
  const assumes = [...new Set(x.claims.flatMap((c) => c.assumes ?? []))].filter((k) => k in ASSUMPTIONS);
  return (
    <div className={compact ? '' : 'text-[0.95rem] leading-relaxed'}>
      {stale && (
        <p className="mb-2 text-[0.84rem] text-plum">
          The world has moved on since this was written. Ask again for the current week.
        </p>
      )}
      <ul className="flex flex-col gap-2.5">
        {x.claims.map((c, i) => (
          <li key={i} className={`border-l-2 pl-2.5 ${KIND_STYLE[c.kind]}`}>
            <KindTag kind={c.kind} />
            <div className="text-ink">{c.text}</div>
          </li>
        ))}
      </ul>
      {(evidence.length > 0 || assumes.length > 0) && (
        <div className="mt-3">
          <button
            className="font-display text-[0.86rem] text-ink-2 underline-offset-4 hover:underline"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Hide' : 'How Blue knows'} ({evidence.length}{' '}
            {evidence.length === 1 ? 'figure' : 'figures'}
            {assumes.length
              ? `, ${assumes.length} ${assumes.length === 1 ? 'assumption' : 'assumptions'}`
              : ''}
            )
          </button>
          {open && (
            <div className="mt-2 rounded-[var(--radius-obj)] bg-paper-2 p-2.5 text-[0.84rem]">
              {evidence.length > 0 && (
                <table className="w-full">
                  <tbody>
                    {evidence.map((e, i) => (
                      <tr key={i} className="align-top">
                        <td className="py-0.5 pr-2 text-ink-2">{e.label}</td>
                        <td className="num py-0.5 text-right text-ink">{format(e)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="mt-1.5 text-ink-3">
                Read from week {x.asOfWeek + 1} of this world
                {evidence.some((e) => e.ref.t === 'assumption')
                  ? '; assumption values come from the model page'
                  : ''}
                .
              </p>
              {assumes.length > 0 && (
                <p className="mt-1 text-ink-3">
                  Rests on:{' '}
                  {assumes.map((k, i) => (
                    <span key={k}>
                      {i ? ', ' : ''}
                      <Link to={`/learn/model#${k}`} className="underline" onClick={onNavigate}>
                        {ASSUMPTIONS[k as keyof typeof ASSUMPTIONS].label.toLowerCase()}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {x.actions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {x.actions.map((a) => (
            <Link key={a.to + a.label} to={a.to} className="btn-quiet !min-h-0 !py-1.5" onClick={onNavigate}>
              {a.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
