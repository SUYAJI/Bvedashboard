// The four cameras of the studio shoot. Each is a short looping clip with a still for before it loads.
import maraClip from './media/mara.mp4';
import maraStill from './media/mara.webp';
import theoClip from './media/theo.mp4';
import theoStill from './media/theo.webp';
import twoClip from './media/two.mp4';
import twoStill from './media/two.webp';
import wideClip from './media/wide.mp4';
import wideStill from './media/wide.webp';
import type { Camera } from './episode.ts';

export const CAMERAS: Record<Camera, { clip: string; still: string }> = {
  wide: { clip: wideClip, still: wideStill },
  two: { clip: twoClip, still: twoStill },
  mara: { clip: maraClip, still: maraStill },
  theo: { clip: theoClip, still: theoStill },
};

export const CAMERA_IDS = Object.keys(CAMERAS) as Camera[];
