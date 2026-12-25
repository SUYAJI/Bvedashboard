// Where things are on the window an experience is played in.
import { createContext, useContext } from 'react';
import type { Point } from './weave/thread.ts';

export interface Frame {
  /** The window is taller than it is wide, as on a phone. */
  tall: boolean;
  /** How wide and how deep the field is, in the size of its own text. */
  across: number;
  down: number;
  /** Where a point of the photograph falls on the field, from 0 to 1 across and down. */
  fromPhoto: (at: Point) => Point;
}

export const FrameContext = createContext<Frame>({
  tall: false,
  across: 85,
  down: 32,
  fromPhoto: (at) => at,
});
export const useFrame = () => useContext(FrameContext);
