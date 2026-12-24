// Blue, as the member sees it. A still CSS sphere is always underneath, so there is something to
// look at before the first frame and wherever WebGL is missing.
import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { BlueOrb } from './BlueOrb.ts';
import type { OrbState, PaletteId } from './states.ts';
import './orb.css';

interface OrbProps {
  state?: OrbState;
  palette?: PaletteId;
  ground?: 'light' | 'dark';
  /** Empty when the orb sits beside Blue's name and adds nothing for a screen reader. */
  label?: string;
  className?: string;
}

const STILL_FRAME = 9;

export function Orb({
  state = 'idle',
  palette = 'blue',
  ground = 'dark',
  label = '',
  className = '',
}: OrbProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const orb = useRef<BlueOrb | null>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    if (!canvas.current) return;
    try {
      orb.current = new BlueOrb(canvas.current);
      wrap.current?.classList.add('is-live');
    } catch {
      /* no WebGL 2: the CSS sphere stays */
    }
    return () => {
      orb.current?.destroy();
      orb.current = null;
    };
  }, []);

  useEffect(() => {
    const o = orb.current;
    if (!o) return;
    o.setState(state);
    o.setPalette(palette);
    o.setGround(ground);
    if (still) {
      o.stop();
      o.drawAt(STILL_FRAME);
    } else o.start();
  }, [state, palette, ground, still]);

  return (
    <span
      ref={wrap}
      className={`cc-orb ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      <canvas ref={canvas} />
    </span>
  );
}
