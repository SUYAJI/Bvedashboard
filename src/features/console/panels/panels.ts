// What every panel of the console is given.
import type { Part } from '../../../network/forecast.ts';
import type { ConsoleData, Week } from '../figures.ts';

export type { Part };

export interface PanelProps {
  data: ConsoleData;
  /** The cycle on the stage: the member's own, or the same one with something taken away. */
  weeks: Week[];
  without: readonly Part[];
  setWithout: (parts: Part[]) => void;
}
