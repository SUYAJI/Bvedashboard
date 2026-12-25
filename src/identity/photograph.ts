// The photograph on the screen right now, shared with the words that are laid on it.
import { createStore } from '../lib/store.ts';
import { readTones, type Tones } from './legible.ts';

interface Shown {
  image: HTMLImageElement;
  tones: Tones;
}

export const photograph = createStore<Shown | null>(null);

/** Photographs already read, by address, so moving between screens does not read one again. */
const read = new Map<string, Tones | null>();

/** Fetch a photograph a screen is about to need. Settles when it is ready to be drawn. */
export async function fetched(src: string): Promise<void> {
  const image = new Image();
  image.src = src;
  await image.decode().catch(() => undefined);
}

/** Share a photograph once it has loaded. Returns the way to take it down again. */
export function onShow(image: HTMLImageElement): () => void {
  const share = () => {
    if (!read.has(image.src)) read.set(image.src, readTones(image));
    const tones = read.get(image.src);
    if (tones) photograph.set({ image, tones });
  };
  if (image.complete && image.naturalWidth > 0) share();
  else image.addEventListener('load', share, { once: true });
  return () => {
    image.removeEventListener('load', share);
    if (photograph.get()?.image === image) photograph.set(null);
  };
}
