// The ground an experience is played on. The photograph itself is always underneath, still and
// misted by CSS, so there is something to stand on before the first frame and wherever WebGL is
// missing.
import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../../lib/useReducedMotion.ts';
import { LivingGround, type Look, type Spot } from './LivingGround.ts';
import './ground.css';

export interface GroundPhoto extends Look {
  src: string;
  /** Width over height. */
  aspect: number;
}

interface GroundProps {
  photo: GroundPhoto;
  spots: readonly Spot[];
  /** How thick the mist lies where nothing is awake. 1 is the morning everyone starts in. */
  mist?: number;
}

export function Ground({ photo, spots, mist = 1 }: GroundProps) {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ground = useRef<LivingGround | null>(null);
  const latest = useRef({ spots, mist });
  const still = useReducedMotion();
  const moving = useRef(!still);

  useEffect(() => {
    const img = image.current!;
    let gone = false;
    void img.decode().then(
      () => {
        if (gone || !canvas.current) return;
        try {
          ground.current = new LivingGround(canvas.current, img, photo);
          ground.current.set(latest.current.spots, latest.current.mist);
          if (moving.current) ground.current.start();
          canvas.current.classList.add('is-live');
        } catch {
          /* no WebGL 2: the photograph under its mist stays */
        }
      },
      () => undefined,
    );
    return () => {
      gone = true;
      ground.current?.destroy();
      ground.current = null;
    };
  }, [photo]);

  useEffect(() => {
    latest.current = { spots, mist };
    ground.current?.set(spots, mist);
  }, [spots, mist]);

  useEffect(() => {
    moving.current = !still;
    if (still) {
      ground.current?.stop();
      ground.current?.settle();
    } else ground.current?.start();
  }, [still]);

  const awake = spots.reduce((most, spot) => Math.max(most, spot.life), 0);
  return (
    <div className="pg" aria-hidden="true" style={{ ['--awake' as string]: awake }}>
      <img
        ref={image}
        src={photo.src}
        alt=""
        style={{ objectPosition: `${photo.focus[0] * 100}% ${photo.focus[1] * 100}%` }}
      />
      <canvas ref={canvas} />
    </div>
  );
}
