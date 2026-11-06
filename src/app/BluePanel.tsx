import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import { BLUE_PROMPTS, blueAnswer, blueGreeting, type BlueReply } from '../sim/blue.ts';
import { Orb } from './ui.tsx';

export function BluePanel({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const world = useWorld();
  const [active, setActive] = useState<string | null>(null);
  const [reply, setReply] = useState<BlueReply | null>(null);
  const [thinking, setThinking] = useState(false);

  // A new week or a new action invalidates the previous answer.
  useEffect(() => {
    setReply(null);
    setActive(null);
  }, [world.week, world.commitments.length, world.postings.length]);

  const ask = (id: string) => {
    setActive(id);
    setThinking(true);
    const t = setTimeout(() => {
      setReply(blueAnswer(world, id));
      setThinking(false);
    }, 350);
    return () => clearTimeout(t);
  };

  const blueNotes = world.log.filter((l) => l.kind === 'blue').slice(0, 1);

  return (
    <aside aria-label="Blue, your guide" className={`flex flex-col ${compact ? '' : 'h-full'}`}>
      <div className="flex items-start gap-3">
        <Orb size={44} thinking={thinking} />
        <div>
          <div className="font-display text-[1.05rem] font-semibold leading-tight">Blue</div>
          <div className="text-[0.85rem] text-ink-3">Answers from the network&rsquo;s data. Never guesses.</div>
        </div>
      </div>
      <p className="mt-4 text-[0.98rem] leading-relaxed">{blueGreeting(world)}</p>
      {blueNotes.length > 0 && !reply && (
        <p className="mt-3 rounded-[var(--radius-obj)] bg-blue-tint/60 px-3 py-2 text-[0.92rem] leading-snug text-ink-2">{(() => { const t = blueNotes[0].text.replace(/^Blue,? ?(week \d+)?:?\s*/i, ''); return t.charAt(0).toUpperCase() + t.slice(1); })()}</p>
      )}
      {world.player && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {BLUE_PROMPTS.map((p) => (
            <button key={p.id} className="pick" aria-pressed={active === p.id} onClick={() => ask(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      )}
      {reply && (
        <div className="prose-tight mt-4 border-t border-rule pt-4 text-[0.98rem] leading-relaxed" aria-live="polite">
          {reply.text.split('\n\n').map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          {reply.links && reply.links.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {reply.links.map((l) => (
                <Link key={l.to + l.label} to={l.to} className="btn-quiet" onClick={onNavigate}>
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      {!world.player && (
        <Link to="/arrive" className="btn-primary mt-5 self-start" onClick={onNavigate}>
          Tell Blue about yourself
        </Link>
      )}
    </aside>
  );
}
