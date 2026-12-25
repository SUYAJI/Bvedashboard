// How words laid straight on a photograph stay readable. The photograph is read once at a small
// size. Any part of it can then be asked which text colour suits it, white or ink, and how strong
// a veil of the opposite tone that text still needs behind it.

export type Tone = 'white' | 'ink';
type Colour = readonly [number, number, number];

/** A photograph reduced to a grid of colours. */
export interface Tones {
  width: number;
  height: number;
  /** Red, green, blue and alpha for each cell, row by row. */
  rgba: ArrayLike<number>;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Part {
  x: number;
  y: number;
}

/** The text colours, and the colour of the veil behind each. Matches .cc-on-photo in identity.css. */
const TEXT: Record<Tone, Colour> = { white: [255, 255, 255], ink: [21, 22, 28] };
const VEIL: Record<Tone, Colour> = { white: [24, 19, 11], ink: [255, 250, 240] };

/** WCAG AA asks 4.5 to 1. The rest allows for detail finer than a cell. */
const CONTRAST = 5.7;
const ACROSS = 96;

const linear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]: Colour) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

export function contrast(a: Colour, b: Colour): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const mix = (from: Colour, to: Colour, amount: number): Colour => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];

export const veiled = (colour: Colour, tone: Tone, veil: number) => mix(colour, VEIL[tone], veil);

/** The weakest veil, from 0 to 1, that lets text of a tone be read on a colour. */
export function veilFor(colour: Colour, tone: Tone): number {
  for (let percent = 0; percent < 100; percent++) {
    if (contrast(veiled(colour, tone, percent / 100), TEXT[tone]) >= CONTRAST) return percent / 100;
  }
  return 1;
}

/** Read a loaded photograph, or nothing when the browser will not let a page read its pixels. */
export function readTones(photo: HTMLImageElement): Tones | null {
  const canvas = document.createElement('canvas');
  canvas.width = ACROSS;
  canvas.height = Math.round((ACROSS * photo.naturalHeight) / photo.naturalWidth);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const { width, height, data } = context.getImageData(0, 0, canvas.width, canvas.height);
  // A browser guarding against fingerprinting hands back one flat colour instead of the picture.
  return data.every((value, i) => value === data[i % 4]) ? null : { width, height, rgba: data };
}

/** Which part of a cropped photograph is kept, from 0 to 1 each way, out of its object-position. */
export function keptPart(photo: HTMLImageElement): Part {
  const [x = 0.5, y = 0.5] = getComputedStyle(photo)
    .objectPosition.split(' ')
    .map((side) => parseFloat(side) / 100);
  return { x, y };
}

/** The darkest and the lightest colour of a photograph behind some words, both placed on the screen. */
export function behind(
  tones: Tones,
  photo: Box,
  part: Part,
  words: Box,
): { darkest: Colour; lightest: Colour } {
  const scale = Math.max(photo.width / tones.width, photo.height / tones.height);
  const left = photo.left - (tones.width * scale - photo.width) * part.x;
  const top = photo.top - (tones.height * scale - photo.height) * part.y;
  const within = (cell: number, cells: number) => Math.max(0, Math.min(cells - 1, cell));
  const x0 = within(Math.floor((words.left - left) / scale), tones.width);
  const x1 = within(Math.ceil((words.left + words.width - left) / scale) - 1, tones.width);
  const y0 = within(Math.floor((words.top - top) / scale), tones.height);
  const y1 = within(Math.ceil((words.top + words.height - top) / scale) - 1, tones.height);

  const cells: Colour[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const at = (y * tones.width + x) * 4;
      cells.push([tones.rgba[at], tones.rgba[at + 1], tones.rgba[at + 2]]);
    }
  }
  cells.sort((a, b) => luminance(a) - luminance(b));
  return { darkest: cells[0], lightest: cells[cells.length - 1] };
}

/** The tone that needs the weaker veil over a stretch of photograph. */
export function toneFor({ darkest, lightest }: ReturnType<typeof behind>): Tone {
  return veilFor(lightest, 'white') < veilFor(darkest, 'ink') ? 'white' : 'ink';
}
