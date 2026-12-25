// The frame every experience sits in: the ground it is played on, how far along it is, and Blue,
// who says one thing at a time. When it is over, the same place holds what came of it.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { Orb } from '../../identity/orb/Orb.tsx';
import type { OrbState } from '../../identity/orb/states.ts';
import { TopBar } from '../../identity/TopBar.tsx';
import { sound } from '../../lib/sound.ts';
import { take, useView } from '../../show/live.ts';
import { tokensOf } from '../me/modules.ts';
import { LiveBar } from '../studio/LiveBar.tsx';
import { Under } from '../trace/Under.tsx';
import type { Say } from './blue/narrate.ts';
import { useBlue } from './blue/useBlue.ts';
import { EXPERIENCES, keyOf, nextAfter, playPath, type PlayId } from './catalog.ts';
import { Ground } from './ground/Ground.tsx';
import { coverOf, type Spot } from './ground/LivingGround.ts';
import { FrameContext, type Frame } from './frame.ts';
import '../../identity/identity.css';
import './play.css';

interface Act {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** A second choice beside the main one. */
  quiet?: boolean;
}

interface ExperienceProps {
  id: PlayId;
  /** Where the ground is awake, in the field's own measure. Keep it the same function until that changes. */
  spots: (frame: Frame) => Spot[];
  mist?: number;
  /** Which part this is, counted from 0. */
  part: number;
  /** What Blue is saying. A new object each time there is something new to say. */
  say: Say;
  /** Something is happening by itself, and Blue is following it. */
  busy?: boolean;
  acts?: Act[];
  /** Set once it is finished: what came of it, in a few words. */
  result?: { title: string; line: string };
  onReplay: () => void;
  children: ReactNode;
}

function SoundSwitch() {
  const on = useSyncExternalStore(
    (listener) => sound.subscribe(listener),
    () => sound.on,
  );
  return (
    <button
      type="button"
      className="pl-sound"
      onClick={() => sound.set(!on)}
      aria-pressed={on}
      aria-label="Sounds"
      title={on ? 'Sounds are on' : 'Sounds are off'}
    >
      <Icon name={on ? 'sound' : 'mute'} size={18} />
    </button>
  );
}

/** Once it is finished, all of the ground is awake. */
const WHOLE: Spot = { x: 0.5, y: 0.5, reach: 2, life: 1 };

/** What Blue says, word by word. */
function Words({ text }: { text: string }) {
  return (
    <p className="pl-line" key={text}>
      <span className="cc-sr">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, i) => (
          <span key={`${word}-${i}`} style={{ ['--i' as string]: i }}>
            {word}{' '}
          </span>
        ))}
      </span>
    </p>
  );
}

function Result({
  id,
  result,
  onReplay,
}: {
  id: PlayId;
  result: { title: string; line: string };
  onReplay: () => void;
}) {
  const view = useView();
  const info = EXPERIENCES[id];
  const next = EXPERIENCES[nextAfter(id)];
  const heading = useRef<HTMLHeadingElement>(null);
  const token = view && tokensOf(view.me, 'learning').find((t) => t.name === info.title);

  // The end replaces what the member was using, so the keyboard and the screen reader go with it.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest('section')?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, []);

  return (
    <div className="pl-end">
      <span className="pl-token" aria-hidden="true">
        <img src={info.card} alt="" />
      </span>
      <div className="pl-end-text">
        <h2 ref={heading} tabIndex={-1}>
          {result.title}
        </h2>
        <p>{result.line}</p>
        <p className="pl-kept">
          <b>{view?.pays.lesson ?? 10} credits</b> and a token in <Link to="/me">your Blueprint</Link>
          {token && <Under subject={token.subject} about={`your ${info.title} token`} compact />}
        </p>
      </div>
      <div className="pl-acts">
        <Link className="cc-pill is-voice" to={playPath(next.id)}>
          {next.title}
        </Link>
        <button type="button" className="cc-pill" onClick={onReplay}>
          Play it again
        </button>
      </div>
    </div>
  );
}

export function Experience({
  id,
  spots,
  mist,
  part,
  say,
  busy = false,
  acts = [],
  result,
  onReplay,
  children,
}: ExperienceProps) {
  const info = EXPERIENCES[id];
  const { line, speaking, ask, answer } = useBlue(say);
  const claimed = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 1, height: 1, left: 0, top: 0, across: 1, down: 1, em: 16 });
  const pays = useView()?.pays.lesson;
  const done = result !== undefined;

  useEffect(() => {
    document.title = `${info.title} · CACOON`;
  }, [info.title]);

  // Finishing pays once. The engine refuses a second claim for the same experience.
  useEffect(() => {
    if (!done || !pays || claimed.current) return;
    claimed.current = true;
    void take({ type: 'earn', key: keyOf(id), credits: pays, learned: info.title });
  }, [done, pays, id, info.title]);

  useLayoutEffect(() => {
    const measure = () => {
      const [window, inner] = [root.current!.getBoundingClientRect(), field.current!.getBoundingClientRect()];
      setBox({
        width: window.width,
        height: window.height,
        left: inner.left - window.left,
        top: inner.top - window.top,
        across: inner.width,
        down: inner.height,
        em: parseFloat(getComputedStyle(field.current!).fontSize),
      });
    };
    const seen = new ResizeObserver(measure);
    seen.observe(root.current!);
    seen.observe(field.current!);
    return () => seen.disconnect();
  }, []);

  const frame = useMemo<Frame>(() => {
    const { width, height, left, top, across, down, em } = box;
    const [x, y, w, h] = coverOf(info.photo.aspect, width / height, info.photo.focus);
    return {
      tall: across < 700,
      across: across / em,
      down: down / em,
      fromPhoto: ([px, py]) => [
        (((px - x) / w) * width - left) / across,
        (((py - y) / h) * height - top) / down,
      ],
    };
  }, [box, info.photo]);

  const standing = useMemo(
    () =>
      [...spots(frame), ...(done ? [WHOLE] : [])].map((spot) => ({
        ...spot,
        x: (spot.x * box.across + box.left) / box.width,
        y: (spot.y * box.down + box.top) / box.height,
      })),
    [spots, frame, box, done],
  );

  const state: OrbState = speaking ? 'speaking' : busy ? 'thinking' : 'listening';

  return (
    <div className={`cc cc-day play is-${id}${done ? ' is-over' : ''}`} ref={root}>
      <Ground photo={info.photo} spots={standing} mist={mist} />
      <TopBar tone="day" current="learn" />
      <LiveBar tone="day" />
      <main className="pl-main" id="main-content">
        <header className="pl-head cc-glass-thin">
          <Link to="/learn/play" className="pl-back" aria-label="All experiences">
            <Icon name="back" size={18} />
          </Link>
          <h1>{info.title}</h1>
          <ol className="pl-parts" aria-label={done ? 'Finished' : `Part ${part + 1} of ${info.parts}`}>
            {Array.from({ length: info.parts }, (_, i) => (
              <li key={i} className={done || i < part ? 'is-done' : i === part ? 'is-now' : ''} />
            ))}
          </ol>
          <SoundSwitch />
        </header>

        <div className="pl-field" ref={field}>
          <FrameContext.Provider value={frame}>{children}</FrameContext.Provider>
        </div>

        <section className={`pl-blue cc-glass-day${done ? ' is-end' : ''}`} aria-label="Blue">
          <Orb state={state} ground="light" className="pl-orb" />
          <div className="pl-said" aria-live="polite">
            {line && <Words text={line} />}
          </div>
          {!done && (acts.length > 0 || ask) && (
            <div className="pl-acts">
              {acts.map((act) => (
                <button
                  key={act.label}
                  type="button"
                  className={`cc-pill${act.quiet ? '' : ' is-voice'}`}
                  onClick={act.onClick}
                  disabled={act.disabled}
                >
                  {act.label}
                </button>
              ))}
              {ask && (
                <button type="button" className="cc-pill is-bare pl-why" onClick={answer}>
                  {ask}
                </button>
              )}
            </div>
          )}
          {result && <Result id={id} result={result} onReplay={onReplay} />}
        </section>
      </main>
    </div>
  );
}
