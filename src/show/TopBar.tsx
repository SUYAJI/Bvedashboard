// The line across the top of every area: its title, where the 90-day cycle stands, the member's
// credit balance, and the member's own chip, which opens their perspective.
import { useState, type ReactNode } from 'react';
import { Glyph } from '../ui/glyphs.tsx';
import { useView } from './live.ts';
import { Perspective } from './Perspective.tsx';

export function TopBar({ title, eyebrow }: { title: ReactNode; eyebrow?: ReactNode }) {
  const view = useView();
  const [open, setOpen] = useState(false);
  return (
    <header className="bv-top">
      <div className="bv-top-title">
        {eyebrow && <p className="bv-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {view && (
        <>
          <span className="bv-chip is-cycle">
            Day <b className="bv-num">{view.cycle.day}</b> of {view.cycle.length} · {view.cycle.phase}
          </span>
          <span className="bv-chip" aria-live="polite">
            <b className="bv-num">{view.member.credits}</b> credits
          </span>
          <button className="bv-chip is-button" onClick={() => setOpen(true)} aria-haspopup="dialog">
            <Glyph name={view.member.role} size={18} />
            <b>{view.member.role}</b>
            <span className="bv-sr">Open your perspective</span>
          </button>
          {open && <Perspective view={view} onClose={() => setOpen(false)} />}
        </>
      )}
    </header>
  );
}
