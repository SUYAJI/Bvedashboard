import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import {
  bluePrompts,
  blueAnswer,
  blueGreeting,
  blueExplain,
  type BlueReply,
  type BlueContext,
} from '../sim/blue.ts';
import type { Explanation } from '../sim/explain.ts';
import { ExplanationView } from './Explain.tsx';
import { BlueOrb } from '../stage/BlueOrb.tsx';
import { blueprintOf, proposalsFor, nudgesOf } from './blueprint.ts';
import { useProgress } from './progress.ts';

export function useBlueContext(): BlueContext {
  const loc = useLocation();
  return useMemo(() => {
    const path = loc.pathname;
    const qs = new URLSearchParams(loc.search);
    if (path.startsWith('/places/')) return { page: 'place', placeId: path.split('/')[2] };
    if (path.startsWith('/exchange')) return { page: 'exchange' };
    if (path.startsWith('/you')) return { page: 'you' };
    if (path.startsWith('/portland')) return { page: 'portland', hoodId: qs.get('hood') ?? undefined };
    if (path.startsWith('/learn')) return { page: 'learn' };
    if (path.startsWith('/listen')) return { page: 'learn' };
    if (path.startsWith('/journey')) return { page: 'economy' };
    if (path.startsWith('/economy/futures')) return { page: 'futures' };
    if (path.startsWith('/economy')) return { page: 'economy' };
    if (path === '/') return { page: 'home' };
    return { page: 'other' };
  }, [loc.pathname, loc.search]);
}

export function BluePanel({ onNavigate }: { onNavigate?: () => void }) {
  const world = useWorld();
  const ctx = useBlueContext();
  const [active, setActive] = useState<string | null>(null);
  const [reply, setReply] = useState<BlueReply | null>(null);
  const [explained, setExplained] = useState<Explanation | null>(null);
  const [thinking, setThinking] = useState(false);
  const prompts = bluePrompts(world, ctx);
  const bp = blueprintOf(world, nudgesOf(useProgress()));
  const pairings = bp ? proposalsFor(world).length : 0;

  useEffect(() => {
    setReply(null);
    setExplained(null);
    setActive(null);
  }, [world.week, ctx.page, ctx.placeId]);

  const ask = (id: string) => {
    setActive(id);
    setThinking(true);
    setTimeout(() => {
      const x = blueExplain(world, id, ctx);
      setExplained(x);
      setReply(x ? null : blueAnswer(world, id, ctx));
      setThinking(false);
    }, 280);
  };
  const note = world.log.find((l) => l.kind === 'blue');
  const noteText = note ? note.text.replace(/^Blue(, week \d+)?:\s*/i, '') : '';

  return (
    <aside aria-label="Blue, your guide" className="flex flex-col">
      <div className="flex items-center gap-3">
        <BlueOrb size={44} speaking={thinking} />
        <div>
          <div className="font-display text-[1.05rem] font-semibold leading-tight">Blue</div>
          <div className="text-[0.84rem] leading-snug text-ink-3">
            {bp
              ? `Reading your Blueprint DNA: ${bp.roles.join(', ')}`
              : 'Explains from the simulation\u2019s own records'}
          </div>
        </div>
      </div>
      <p className="mt-4 text-[0.98rem] leading-relaxed">{blueGreeting(world)}</p>
      {pairings > 0 && !reply && !explained && (
        <Link to="/match" className="btn-primary mt-4 self-start" onClick={onNavigate}>
          {pairings === 1 ? 'One pairing for you' : `${pairings} pairings for you`}
        </Link>
      )}
      {noteText && !reply && !explained && (
        <p className="mt-3 border-l-2 border-blue/60 pl-3 text-[0.92rem] leading-snug text-ink-2">
          {noteText}
        </p>
      )}
      {explained && (
        <div
          className="mt-4 rounded-[var(--radius-obj)] bg-card p-3.5 shadow-[0_1px_0_var(--color-rule)]"
          aria-live="polite"
        >
          <div className="mb-2 font-display text-[0.95rem] font-semibold">{explained.title}</div>
          <ExplanationView x={explained} onNavigate={onNavigate} />
        </div>
      )}
      {reply && (
        <div
          className="mt-4 rounded-[var(--radius-obj)] bg-card p-3.5 text-[0.95rem] leading-relaxed shadow-[0_1px_0_var(--color-rule)]"
          aria-live="polite"
        >
          <div className="prose-tight">
            {reply.text.split('\n\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
          {reply.links && reply.links.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {reply.links.map((l) => (
                <Link
                  key={l.to + l.label}
                  to={l.to}
                  className="btn-quiet !min-h-0 !py-1.5"
                  onClick={onNavigate}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      {prompts.length > 0 && (
        <nav aria-label="Ask Blue" className="mt-4">
          <ul className="divide-y divide-rule border-y border-rule">
            {prompts.map((p) => (
              <li key={p.id}>
                <button
                  className={`w-full py-2 text-left font-display text-[0.92rem] leading-snug ${active === p.id ? 'text-blue' : 'text-ink-2 hover:text-ink'}`}
                  aria-pressed={active === p.id}
                  onClick={() => ask(p.id)}
                >
                  {p.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {!world.player && (
        <Link to="/arrive" className="btn-primary mt-5 self-start" onClick={onNavigate}>
          Tell Blue about yourself
        </Link>
      )}
    </aside>
  );
}
