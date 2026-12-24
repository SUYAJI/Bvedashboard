// Blue, as the member sees it. A CSS sphere is drawn immediately; the three.js scene is fetched on
// demand and fades in over it once its first frame is ready. If WebGL is missing, the CSS sphere stays.
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import type { OrbScene } from './orbScene.ts';
import './orb.css';

interface OrbProps {
  /** 0 to 1: how active Blue looks. */
  energy?: number;
  /** 0 to 1: how much amber enters the core, used while people are speaking. */
  warmth?: number;
  /** Render with three.js. Small orbs pass false and keep the CSS sphere. */
  rendered?: boolean;
  label?: string;
  className?: string;
}

export function Orb({ energy = 0.3, warmth = 0, rendered = true, label = 'Blue', className = '' }: OrbProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<OrbScene | null>(null);
  const [ready, setReady] = useState(false);
  const still = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!rendered || !el) return;
    let cancelled = false;
    import('./orbScene.ts')
      .then(({ OrbScene }) => {
        if (cancelled) return;
        scene.current = new OrbScene(el, { still, onReady: () => setReady(true) });
      })
      .catch(() => {
        /* no WebGL: the CSS sphere stays */
      });
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    };
  }, [rendered, still]);

  useEffect(() => {
    scene.current?.setEnergy(energy);
    scene.current?.setWarmth(warmth);
  }, [energy, warmth, ready]);

  useEffect(() => {
    if (!rendered || still) return;
    const onMove = (e: PointerEvent) =>
      scene.current?.setTilt(
        (e.clientX / window.innerWidth) * 2 - 1,
        (e.clientY / window.innerHeight) * 2 - 1,
      );
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [rendered, still]);

  return (
    <span className={`bvorb ${ready ? 'is-ready' : ''} ${className}`} role="img" aria-label={label}>
      <span className="bvorb-glow" />
      <span className="bvorb-css" />
      {rendered && <canvas ref={canvas} className="bvorb-canvas" />}
    </span>
  );
}
