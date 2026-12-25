// The token on the wheel. It is a lump while nothing has been said, finds its shape as the words
// say more, and comes round when it is minted. Through it is a photograph of what it is about.
import type { Page } from '../../show/live.ts';
import clay from '../portals/media/creator-lens.webp';
import { photoFor } from '../market/photos.ts';
import { photosOf } from '../projects/photos.ts';
import { KINDS } from './kinds.ts';
import { capital } from '../../lib/words.ts';

type Reading = Page<'creator'>;

/** How far along the shape is, from a lump to a circle. */
function shapeOf(reading: Reading | undefined, minted: boolean): 'raw' | 'rough' | 'near' | 'round' {
  if (minted) return 'round';
  if (!reading?.sector) return 'raw';
  return reading.about.length || (reading.kind === 'event' && reading.step) ? 'near' : 'rough';
}

/** What is seen through it: the thing it is about, or the clay while that is not known yet. */
function through(reading: Reading | undefined): string {
  if (!reading?.sector) return clay;
  if (reading.kind === 'event' && reading.room) {
    const kitchen = /kitchen/i.test(reading.room.name);
    return kitchen ? photosOf('pj-open-kitchen-montavilla').tall : photoFor([...reading.about, 'hall']);
  }
  return reading.about.length ? photoFor(reading.about) : clay;
}

export function Token({ reading, minted }: { reading: Reading | undefined; minted: boolean }) {
  const src = through(reading);
  const said = Boolean(reading?.sector);
  return (
    <figure className={`cr-token is-${shapeOf(reading, minted)}${minted ? ' is-minted' : ''}`}>
      <div className="cr-wheel" aria-hidden="true">
        <div className="cr-clay">
          <img key={src} src={src} alt="" />
        </div>
      </div>
      <figcaption>
        {said ? (
          <>
            <b>{reading!.text}</b>
            <span>
              {KINDS[reading!.kind].token} token · {capital(reading!.sector!)}
            </span>
          </>
        ) : (
          <span>It takes shape as you type.</span>
        )}
      </figcaption>
    </figure>
  );
}
