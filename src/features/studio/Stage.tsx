// The picture: four studio cameras cut by the script, filling the screen behind the glass. Only
// the camera on air plays; the next one is loaded just before its cut. The room's signals float
// up over it.
import { memo, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { CAMERAS, CAMERA_IDS } from './cameras.ts';
import { type Camera, type Signal } from './episode.ts';
import type { View } from './broadcast.ts';
import './stage.css';

interface StageProps {
  camera: Camera;
  next: Camera | null;
  bursts: View['bursts'];
  /** Signals the member has sent, newest last, so each one floats up once. */
  sent: Array<{ id: string; signal: Signal }>;
  running: boolean;
  /** Listening: the picture is held still and softened so the words lead. */
  soft: boolean;
}

interface Float {
  id: string;
  signal: Signal;
  x: number;
  delay: number;
}

/** Spread a burst of signals into a handful of floating marks. */
function floatsFor(id: string, signal: Signal, count: number): Float[] {
  const n = Math.min(7, Math.max(1, Math.round(count / 4)));
  return Array.from({ length: n }, (_, i) => ({
    id: `${id}-${i}`,
    signal,
    x: 8 + ((i * 37 + id.length * 13) % 52),
    delay: i * 0.14,
  }));
}

export const Stage = memo(function Stage({ camera, next, bursts, sent, running, soft }: StageProps) {
  const reduced = useReducedMotion();
  const videos = useRef<Partial<Record<Camera, HTMLVideoElement | null>>>({});
  const [loaded, setLoaded] = useState<Camera[]>([camera]);
  const [floats, setFloats] = useState<Float[]>([]);
  const seen = useRef(new Set<string>());

  useEffect(() => {
    setLoaded((prev) => {
      const want = [camera, next].filter((c): c is Camera => c !== null && !prev.includes(c));
      return want.length ? [...prev, ...want] : prev;
    });
  }, [camera, next]);

  useEffect(() => {
    for (const id of CAMERA_IDS) {
      const video = videos.current[id];
      if (!video) continue;
      if (id === camera && running && !reduced && !soft) void video.play().catch(() => undefined);
      else video.pause();
    }
  }, [camera, running, reduced, soft, loaded]);

  useEffect(() => {
    if (reduced) return;
    const fresh: Float[] = [];
    for (const burst of bursts) {
      if (seen.current.has(burst.id)) continue;
      seen.current.add(burst.id);
      fresh.push(...floatsFor(burst.id, burst.signal, burst.count));
    }
    for (const mine of sent) {
      if (seen.current.has(mine.id)) continue;
      seen.current.add(mine.id);
      fresh.push({ id: mine.id, signal: mine.signal, x: 56, delay: 0 });
    }
    if (fresh.length) setFloats((prev) => [...prev, ...fresh]);
  }, [bursts, sent, reduced]);

  return (
    <div className={`ep-stage${soft ? ' is-soft' : ''}`} aria-hidden="true">
      {CAMERA_IDS.map((id) => (
        <video
          key={id}
          ref={(el) => {
            videos.current[id] = el;
          }}
          className={`is-${id}${id === camera ? ' is-on' : ''}`}
          src={loaded.includes(id) ? CAMERAS[id].clip : undefined}
          poster={CAMERAS[id].still}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
        />
      ))}
      <div className="ep-floats">
        {floats.map((f) => (
          <span
            key={f.id}
            className={`ep-float is-${f.signal}`}
            style={{ left: `${f.x}%`, animationDelay: `${f.delay}s` }}
            onAnimationEnd={() => setFloats((prev) => prev.filter((p) => p.id !== f.id))}
          >
            <Glyph name={f.signal} size={18} stroke={2} />
          </span>
        ))}
      </div>
    </div>
  );
});
