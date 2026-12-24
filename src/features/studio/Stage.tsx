// The picture: four studio cameras cut by the script, with the live badge, the speaker's name,
// captions and the room's signals drawn over it. Only the camera on air plays; the next one is
// loaded just before its cut.
import { memo, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { PEOPLE } from '../../show/people.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { CAMERAS, CAMERA_IDS } from './cameras.ts';
import { SHOW, SPEAKERS, type Camera, type Signal } from './episode.ts';
import type { View } from './broadcast.ts';

interface StageProps {
  camera: Camera;
  next: Camera | null;
  caption: View['caption'];
  bursts: View['bursts'];
  /** Signals the member has sent, newest last, so each one floats up once. */
  sent: Array<{ id: string; signal: Signal }>;
  viewers: number;
  clock: string;
  running: boolean;
  ended: boolean;
  onToggle: () => void;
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
    x: 8 + ((i * 37 + id.length * 13) % 84),
    delay: i * 0.14,
  }));
}

export const Stage = memo(function Stage({
  camera,
  next,
  caption,
  bursts,
  sent,
  viewers,
  clock,
  running,
  ended,
  onToggle,
}: StageProps) {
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
      if (id === camera && running && !reduced) void video.play().catch(() => undefined);
      else video.pause();
    }
  }, [camera, running, reduced, loaded]);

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
      fresh.push({ id: mine.id, signal: mine.signal, x: 86, delay: 0 });
    }
    if (fresh.length) setFloats((prev) => [...prev, ...fresh]);
  }, [bursts, sent, reduced]);

  const speaker = caption ? PEOPLE[SPEAKERS[caption.who].person] : null;

  return (
    <figure className="onair" aria-label={`${SHOW.series}, live from ${SHOW.place}`}>
      <div className="onair-picture" aria-hidden="true">
        {CAMERA_IDS.map((id) => (
          <video
            key={id}
            ref={(el) => {
              videos.current[id] = el;
            }}
            className={id === camera ? 'is-on' : ''}
            src={loaded.includes(id) ? CAMERAS[id].clip : undefined}
            poster={CAMERAS[id].still}
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
          />
        ))}
      </div>

      <div className="onair-top">
        {ended ? (
          <span className="onair-off bv-note">Session ended</span>
        ) : (
          <span className="bv-live">Live</span>
        )}
        <span className="onair-clock bv-note">{clock}</span>
        <span className="onair-cam bv-note">{CAMERAS[camera].label}</span>
        <span className="onair-viewers">
          <Glyph name="you" size={14} />
          <b className="bv-num">{viewers}</b>
          <span className="bv-sr">watching</span>
        </span>
      </div>

      <div className="onair-floats" aria-hidden="true">
        {floats.map((f) => (
          <span
            key={f.id}
            className={`onair-float is-${f.signal}`}
            style={{ left: `${f.x}%`, animationDelay: `${f.delay}s` }}
            onAnimationEnd={() => setFloats((prev) => prev.filter((p) => p.id !== f.id))}
          >
            <Glyph name={f.signal} size={18} stroke={2} />
          </span>
        ))}
      </div>

      <figcaption className="onair-bottom">
        {speaker && (
          <p className="onair-name" key={speaker.id}>
            <b>{speaker.name}</b>
            <span>
              {speaker.role} · {speaker.hood}
            </span>
          </p>
        )}
        <p className="onair-caption" aria-live="polite">
          {caption?.text}
        </p>
      </figcaption>

      <button
        className="onair-toggle"
        onClick={onToggle}
        aria-label={running ? 'Pause the broadcast' : 'Resume the broadcast'}
      >
        <Glyph name={running ? 'pause' : 'play'} size={18} stroke={2} />
      </button>
      {!running && !ended && <p className="onair-paused bv-note">Paused · behind live</p>}
    </figure>
  );
});
