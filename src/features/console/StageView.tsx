// The stage behind the console, and the names laid over it.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import type { AreaId, LayerId } from './areas.ts';
import type { ConsoleData, Week } from './figures.ts';
import country from './media/us-night.webp';
import land from './media/land.webp';
import streets from './media/streets.webp';
import { Stage, whereIs } from './stage/Stage.ts';
import { time } from './time.ts';

/** The room the names of an area take at either side of its subject, in pixels. */
const ROOM: Partial<Record<AreaId, readonly [left: number, right: number]>> = {
  layers: [8, 84],
  communities: [44, 30],
  academy: [12, 92],
  analytics: [12, 76],
};

interface OnStage {
  stage: Stage;
  /** Where the names are kept, clear of the scale the page is given on a very wide window. */
  names: HTMLElement;
}
const StageContext = createContext<OnStage | null>(null);

interface StageViewProps {
  area: AreaId;
  data: ConsoleData | undefined;
  weeks: Week[] | undefined;
  /** What stands in front of the stage, which its subject keeps clear of. */
  panel: RefObject<HTMLElement | null>;
  foot: RefObject<HTMLElement | null>;
  side: RefObject<HTMLElement | null>;
  children: ReactNode;
}

export function StageView({ area, data, weeks, panel, foot, side, children }: StageViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState<OnStage | null>(null);
  const stage = on?.stage;
  const still = useReducedMotion();
  const first = useRef(still);

  useEffect(() => {
    let gone = false;
    let opened: Stage | null = null;
    Stage.open(canvas.current!, { streets, land, country }, { day: time.day, still: first.current }).then(
      (ready) => {
        opened = ready;
        if (gone) return ready.destroy();
        frame.current?.classList.add('is-live');
        setOn({ stage: ready, names: names.current! });
      },
      () => undefined /* no WebGL 2, or no pictures: the still map under it stays */,
    );
    return () => {
      gone = true;
      opened?.destroy();
    };
  }, []);

  useEffect(() => stage?.setStill(still), [stage, still]);
  useEffect(() => stage?.visit(area), [stage, area]);
  useEffect(() => {
    if (data && weeks) stage?.show(data, weeks);
  }, [stage, data, weeks]);
  // Standing still, it is drawn again whenever the day being shown changes.
  useEffect(() => (stage ? time.follow(() => stage.draw()) : undefined), [stage]);

  useEffect(() => {
    const box = frame.current;
    if (!stage || !box) return;
    const fit = () => {
      const { clientWidth: width, clientHeight: height } = box;
      stage.resize(width, height);
      const words = panel.current?.getBoundingClientRect();
      const under = foot.current?.getBoundingClientRect();
      const areas = side.current?.getBoundingClientRect();
      const beside = words && words.width < width * 0.62;
      const names = ROOM[area]?.[1] ?? 0;
      if (beside)
        stage.leave({
          left: (words.right + (ROOM[area]?.[0] ?? 0)) / width,
          right: (names + (areas ? width - areas.left : 0)) / width,
          top: Math.min(0.4, (words.top + window.scrollY - 24) / height),
          bottom: under ? Math.max(0, height - under.top) / height : 0,
        });
      // On a narrow window the words come after the stage, which has what lies between the areas and
      // the line of time.
      else {
        const [left, right] = ROOM[area] ?? [24, 24];
        stage.leave({
          left: left / width,
          right: right / width,
          top: areas ? (areas.bottom + window.scrollY) / height : 0.3,
          bottom: under ? Math.max(0, height - under.top - window.scrollY) / height : 0.2,
        });
      }
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    if (panel.current) watch.observe(panel.current);
    return () => watch.disconnect();
  }, [stage, area, panel, foot, side]);

  return (
    <StageContext.Provider value={on}>
      <div ref={frame} className="co-stage" aria-hidden="true">
        <img src={streets} alt="" />
        <canvas ref={canvas} />
      </div>
      <div ref={names} className="co-names" aria-hidden="true" />
      {children}
    </StageContext.Provider>
  );
}

/** Something laid over a point of the stage that moves with it: `pod:`, `community:`, `layer:` and so on. */
export function At({
  data,
  name,
  className = '',
  children,
}: {
  data: ConsoleData;
  name: string;
  className?: string;
  children: ReactNode;
}) {
  const on = useContext(StageContext);
  const hold = useCallback(
    (el: HTMLSpanElement | null) => on?.stage.hold(name, el, whereIs(data, name) ?? undefined),
    [on, name, data],
  );
  if (!on) return null;
  return createPortal(
    <span ref={hold} className={`co-at ${className}`}>
      {children}
    </span>,
    on.names,
  );
}

/** Which of the four layers is being read about. */
export function useLitLayer(layer: LayerId | null) {
  const stage = useContext(StageContext)?.stage;
  useEffect(() => {
    stage?.light(layer);
    return () => stage?.light(null);
  }, [stage, layer]);
}
