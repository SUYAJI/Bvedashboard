// A listening session: transcript first, audio on request.
//
// Audio is made by the browser's own speech engine (the Web Speech API), one
// segment at a time. Nothing plays until the listener presses play. Where a
// browser has no voices, the transcript is the whole chapter.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { loadChapter, type Chapter, type Segment, type Voice, type Moment } from '../sim/podcast.ts';
import type { World } from '../sim/types.ts';
import {
  explainPlace,
  explainFundRound,
  explainCredits,
  explainWeek,
  type Explanation,
} from '../sim/explain.ts';
import { ExplanationView } from '../app/Explain.tsx';
import { Orb, Avatar, Empty } from '../app/ui.tsx';
import { useProgress, chapterProgress, setChapter } from '../app/progress.ts';
import { roleForAnswer } from '../app/blueprint.ts';
import { compareForChapter } from '../app/journeyRuns.ts';

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => synth?.getVoices() ?? []);
  useEffect(() => {
    if (!synth) return;
    const on = () => setVoices(synth.getVoices());
    synth.addEventListener('voiceschanged', on);
    on();
    return () => synth.removeEventListener('voiceschanged', on);
  }, []);
  return voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
}

/** Give each speaker a distinct voice where the browser has enough of them. */
function cast(
  voices: SpeechSynthesisVoice[],
  chapter: Chapter,
): Record<string, SpeechSynthesisVoice | undefined> {
  const out: Record<string, SpeechSynthesisVoice | undefined> = {};
  const pool = [...voices].sort(
    (a, b) => Number(b.localService) - Number(a.localService) || a.name.localeCompare(b.name),
  );
  chapter.voices.forEach((v, i) => {
    out[v.id] = pool.length ? pool[i % pool.length] : undefined;
  });
  return out;
}

const words = (s: string) => s.split(/\s+/).length;

export function ListenIndex() {
  const ch = loadChapter('winter-round');
  if (!ch) return <Empty title="No chapters yet">Listening sessions will appear here.</Empty>;
  return <ListenPage idOverride="winter-round" />;
}

export function ListenPage({ idOverride }: { idOverride?: string }) {
  const params = useParams();
  const id = idOverride ?? params.id ?? 'winter-round';
  const loaded = useMemo(() => loadChapter(id), [id]);
  if (!loaded)
    return (
      <Empty title="That chapter does not exist">
        Try{' '}
        <Link to="/listen/winter-round" className="underline">
          the winter round
        </Link>
        .
      </Empty>
    );
  return <Player chapter={loaded.chapter} world={loaded.world} />;
}

function Player({ chapter, world }: { chapter: Chapter; world: World }) {
  const [qs, setQs] = useSearchParams();
  const progress = useProgress();
  const mine = chapterProgress(progress, chapter.id);
  const voices = useVoices();
  const castMap = useMemo(() => cast(voices, chapter), [voices, chapter]);
  const startAt = qs.get('at') ?? mine.at ?? chapter.segments[0].id;
  const [cur, setCur] = useState(
    Math.max(
      0,
      chapter.segments.findIndex((s) => s.id === startAt),
    ),
  );
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const playingRef = useRef(false);
  const segRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const voiceOf = (s: Segment) => chapter.voices.find((v) => v.id === s.speaker)!;
  const totalWords = chapter.segments.reduce((n, s) => n + words(s.text), 0);
  const minutes = Math.max(1, Math.round(totalWords / 150));

  // Scroll to a linked segment once, on arrival.
  useEffect(() => {
    const at = qs.get('at');
    if (at) segRefs.current[at]?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop speaking when leaving the page.
  useEffect(() => () => synth?.cancel(), []);

  const remember = (i: number) => {
    const s = chapter.segments[i];
    setChapter(chapter.id, (c) => ({
      ...c,
      at: s.id,
      heard: c.heard.includes(s.id) ? c.heard : [...c.heard, s.id],
      finished: c.finished || i === chapter.segments.length - 1,
    }));
  };

  const speak = (i: number) => {
    if (!synth) return;
    synth.cancel();
    const s = chapter.segments[i];
    if (!s) {
      playingRef.current = false;
      setPlaying(false);
      return;
    }
    setCur(i);
    remember(i);
    segRefs.current[s.id]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const v: Voice = voiceOf(s);
    const u = new SpeechSynthesisUtterance(
      s.text.replace(/\$([\d,]+)/g, '$1 dollars').replace(/(\d+)%/g, '$1 percent'),
    );
    const sv = castMap[v.id];
    if (sv) {
      u.voice = sv;
      u.lang = sv.lang;
    } else u.lang = 'en-US';
    u.pitch = v.pitch;
    u.rate = v.rate * rate;
    u.onend = () => {
      if (!playingRef.current) return;
      // Pause at questions so the listener can answer.
      if (s.moment?.kind === 'choice' && !chapterProgress(readNow(), chapter.id).answers[s.moment.id]) {
        playingRef.current = false;
        setPlaying(false);
        return;
      }
      speak(i + 1);
    };
    u.onerror = () => {
      playingRef.current = false;
      setPlaying(false);
    };
    synth.speak(u);
  };

  const play = () => {
    playingRef.current = true;
    setPlaying(true);
    speak(cur);
  };
  const pause = () => {
    playingRef.current = false;
    setPlaying(false);
    synth?.cancel();
  };
  const jump = (i: number) => {
    const j = Math.max(0, Math.min(chapter.segments.length - 1, i));
    setCur(j);
    remember(j);
    if (playingRef.current) speak(j);
  };
  const share = async (s: Segment) => {
    const url = `${location.origin}/listen/${chapter.id}?at=${s.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied', { description: url });
    } catch {
      toast('Link to this moment', { description: url });
    }
    setQs(
      (p) => {
        p.set('at', s.id);
        return p;
      },
      { replace: true },
    );
  };

  const heard = new Set(mine.heard);
  const sections = chapter.segments.map((s, i) => ({ s, i })).filter((x) => x.s.section);

  return (
    <div className="mx-auto max-w-[860px]">
      <div className="font-display text-[0.9rem] text-ink-3">
        {chapter.series} · Chapter {chapter.number}
      </div>
      <h1 className="mt-1">{chapter.title}</h1>
      <p className="mt-2 max-w-[62ch] text-[1.05rem] text-ink-2">{chapter.summary}</p>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        {chapter.voices.map((v) => (
          <div key={v.id} className="flex items-center gap-2">
            {v.id === 'blue' ? (
              <Orb size={30} />
            ) : (
              <Avatar w={world} id={world.people.find((p) => p.name === v.name)?.id ?? v.name} size={30} />
            )}
            <div className="leading-tight">
              <div className="font-display text-[0.92rem] font-semibold">{v.name}</div>
              <div className="text-[0.8rem] text-ink-3">{v.role}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 max-w-[66ch] text-[0.86rem] text-ink-3">
        The speakers are invented neighbors from the simulated Portland. Audio is synthesized by your
        browser&rsquo;s speech engine, so the voices depend on your device. The world is a fixed scenario
        (seed 2018, week {chapter.week + 1}); every figure is read from it.
      </p>

      {/* Player */}
      <div
        className="sticky top-[62px] z-30 mt-6 rounded-[var(--radius-panel)] border border-rule bg-card/95 p-3 shadow-sm backdrop-blur"
        role="region"
        aria-label="Player"
      >
        <div className="flex flex-wrap items-center gap-2">
          {synth ? (
            <button
              className="btn-primary min-w-[96px]"
              onClick={playing ? pause : play}
              aria-label={playing ? 'Pause' : cur > 0 ? 'Resume' : 'Play'}
            >
              {playing ? 'Pause' : cur > 0 && heard.size ? 'Resume' : 'Play'}
            </button>
          ) : (
            <span className="text-[0.9rem] text-ink-2">
              This browser has no speech engine. The transcript below is the whole chapter.
            </span>
          )}
          <button
            className="btn-secondary !px-3"
            onClick={() => jump(cur - 1)}
            disabled={cur === 0}
            aria-label="Previous segment"
          >
            Back
          </button>
          <button
            className="btn-secondary !px-3"
            onClick={() => jump(cur + 1)}
            disabled={cur >= chapter.segments.length - 1}
            aria-label="Next segment"
          >
            Next
          </button>
          <label className="ml-auto flex items-center gap-2 text-[0.86rem] text-ink-2">
            Speed
            <select
              className="field !w-auto !py-1"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            >
              {[0.85, 1, 1.15, 1.3].map((r) => (
                <option key={r} value={r}>
                  {r}×
                </option>
              ))}
            </select>
          </label>
        </div>
        <div
          className="mt-2.5 flex h-1.5 gap-[2px]"
          aria-label={`Segment ${cur + 1} of ${chapter.segments.length}`}
        >
          {chapter.segments.map((s, i) => (
            <button
              key={s.id}
              className={`flex-1 rounded-full ${i === cur ? 'bg-blue' : heard.has(s.id) ? 'bg-ink/40' : 'bg-rule'}`}
              style={{ flexGrow: words(s.text) }}
              onClick={() => jump(i)}
              aria-label={`Go to segment ${i + 1}`}
            />
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[0.8rem] text-ink-3">
          <span>
            {voiceOf(chapter.segments[cur]).name}
            {chapter.segments[cur].section ? ` · ${chapter.segments[cur].section}` : ''}
          </span>
          <span>
            About {minutes} minutes{synth && !voices.length ? ' · loading voices' : ''}
          </span>
        </div>
      </div>

      <nav aria-label="Chapter sections" className="mt-5 flex flex-wrap gap-1.5">
        {sections.map(({ s, i }) => (
          <button
            key={s.id}
            className="pick"
            aria-pressed={i <= cur && (sections.find((x) => x.i > i)?.i ?? 999) > cur}
            onClick={() => {
              jump(i);
              segRefs.current[s.id]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }}
          >
            {s.section}
          </button>
        ))}
      </nav>

      {/* Transcript */}
      <ol className="mt-6 flex flex-col gap-5" aria-label="Transcript">
        {chapter.segments.map((s, i) => {
          const v = voiceOf(s);
          const active = i === cur;
          return (
            <li
              key={s.id}
              id={s.id}
              ref={(el) => {
                segRefs.current[s.id] = el;
              }}
              className={`scroll-mt-40 rounded-[var(--radius-obj)] p-3 transition-colors ${active ? 'bg-card shadow-[0_0_0_1.5px_var(--color-blue)]' : ''}`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <button
                  className="font-display text-[0.9rem] font-semibold text-ink hover:text-blue"
                  onClick={() => jump(i)}
                >
                  {v.name}
                </button>
                <button
                  className="text-[0.78rem] text-ink-3 hover:text-ink"
                  onClick={() => share(s)}
                  aria-label={`Copy a link to this moment`}
                >
                  Link
                </button>
              </div>
              <p
                className={`mt-1 text-[1.02rem] leading-relaxed ${s.speaker === 'blue' ? 'text-ink' : 'text-ink-2'}`}
              >
                {s.text}
              </p>
              {s.evidence && s.evidence.length > 0 && (
                <details className="mt-1 text-[0.82rem] text-ink-3">
                  <summary className="cursor-pointer">Figures in this line</summary>
                  <ul className="mt-1">
                    {s.evidence.map((e, k) => (
                      <li key={k}>
                        {e.ev.label}:{' '}
                        <span className="num text-ink">
                          {typeof e.ev.value === 'number'
                            ? e.ev.fmt === 'usd'
                              ? `$${Math.round(e.ev.value)}`
                              : e.ev.fmt === 'pct'
                                ? `${Math.round(e.ev.value * 100)}%`
                                : Math.round(e.ev.value)
                            : e.ev.value}
                        </span>
                        , read from the scenario world
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {s.moment && <MomentView m={s.moment} world={world} chapter={chapter} answers={mine.answers} />}
            </li>
          );
        })}
      </ol>

      <AfterTheLab chapter={chapter} world={world} answers={mine.answers} />

      <div className="mt-10 border-t border-rule pt-5 text-[0.9rem] text-ink-2">
        <p>
          Share the chapter:{' '}
          <code className="text-[0.85rem]">
            {typeof location !== 'undefined'
              ? `${location.origin}/listen/${chapter.id}`
              : `/listen/${chapter.id}`}
          </code>
          . Its scenario:{' '}
          <Link className="underline" to={`/economy/futures?scenario=${chapter.scenarioId}`}>
            the winter round in the futures lab
          </Link>
          .
        </p>
        <p className="mt-2">
          Prefer to be walked through it?{' '}
          <Link className="underline" to="/journey/winter-round">
            The guided journey
          </Link>{' '}
          uses this chapter, the same world and the futures lab, in order.
        </p>
      </div>
    </div>
  );
}

function readNow() {
  try {
    return JSON.parse(localStorage.getItem('bluevoice.progress.v1') ?? '{}');
  } catch {
    return { chapters: {}, journeys: {} };
  }
}

function explainerFor(m: Extract<Moment, { kind: 'explain' }>, w: World): Explanation | null {
  if (m.target === 'place' && m.id) return explainPlace(w, m.id);
  if (m.target === 'fund') return explainFundRound(w);
  if (m.target === 'credits') return explainCredits(w);
  return explainWeek(w);
}

function MomentView({
  m,
  world,
  chapter,
  answers,
}: {
  m: Moment;
  world: World;
  chapter: Chapter;
  answers: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  if (m.kind === 'explain') {
    const x = open ? explainerFor(m, world) : null;
    return (
      <div className="mt-3">
        <button
          className="inline-flex items-center gap-2 rounded-full border border-blue/40 bg-paper px-3 py-1.5 font-display text-[0.88rem] text-blue hover:bg-card"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Orb size={18} /> {open ? 'Close' : m.prompt.replace(/^Blue: /, 'Ask Blue: ')}
        </button>
        {open && x && (
          <div className="mt-2 rounded-[var(--radius-obj)] bg-card p-3.5 shadow-[0_1px_0_var(--color-rule)]">
            <p className="mb-2 text-[0.8rem] text-ink-3">
              From the scenario world, week {world.week + 1}. Links open your own world.
            </p>
            <ExplanationView x={{ ...x, actions: x.actions.filter((a) => !a.to.startsWith('/places/')) }} />
          </div>
        )}
      </div>
    );
  }
  if (m.kind === 'choice') {
    const picked = answers[m.id];
    const opt = m.options.find((o) => o.id === picked);
    return (
      <div className="mt-3 rounded-[var(--radius-obj)] border border-rule bg-paper p-3">
        <div className="font-display text-[0.9rem] font-semibold">{m.question}</div>
        <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={m.question}>
          {m.options.map((o) => (
            <button
              key={o.id}
              role="radio"
              aria-checked={picked === o.id}
              className="pick"
              aria-pressed={picked === o.id}
              onClick={() =>
                setChapter(chapter.id, (c) => ({ ...c, answers: { ...c.answers, [m.id]: o.id } }))
              }
            >
              {o.label}
            </button>
          ))}
        </div>
        {opt && <p className="mt-2.5 text-[0.95rem] text-ink-2">{opt.reply}</p>}
        {opt && (
          <p className="mt-1 text-[0.8rem] text-ink-3">
            There is no correct answer. Your choice is set up as a draft in the futures lab
            {roleForAnswer(opt.id) ? (
              <>
                , and it leans your Blueprint DNA toward{' '}
                <Link to="/you" className="text-blue underline">
                  {roleForAnswer(opt.id)}
                </Link>
              </>
            ) : null}
            .
          </p>
        )}
      </div>
    );
  }
  const choice = chapter.segments.flatMap((s) => (s.moment?.kind === 'choice' ? [s.moment] : []))[0];
  const preset =
    choice && answers[choice.id]
      ? choice.options.find((o) => o.id === answers[choice.id])?.preset
      : undefined;
  const to = preset && m.to.includes('/economy/futures') ? `${m.to}&draft=${preset}` : m.to;
  return (
    <div className="mt-3">
      <Link to={to} className="btn-secondary">
        {m.label}
      </Link>
    </div>
  );
}

/** When the listener has run the lab, Blue explains the comparison here. */
function AfterTheLab({
  chapter,
  world,
  answers,
}: {
  chapter: Chapter;
  world: World;
  answers: Record<string, string>;
}) {
  const [x, setX] = useState<Explanation | null>(null);
  const [busy, setBusy] = useState(false);
  const choice = chapter.segments.flatMap((s) => (s.moment?.kind === 'choice' ? [s.moment] : []))[0];
  const picked =
    choice && answers[choice.id] ? choice.options.find((o) => o.id === answers[choice.id]) : undefined;
  if (!picked) return null;
  const run = () => {
    setBusy(true);
    setTimeout(() => {
      setX(compareForChapter(world, picked.preset, picked.label, 12).explanation);
      setBusy(false);
    }, 20);
  };
  return (
    <section
      className="mt-10 rounded-[var(--radius-panel)] border border-rule bg-card p-5"
      aria-labelledby="after"
    >
      <div className="flex items-center gap-3">
        <Orb size={34} thinking={busy} />
        <h2 id="after" className="!text-[1.35rem]">
          What your choice led to
        </h2>
      </div>
      <p className="mt-2 max-w-[62ch] text-ink-2">
        You chose &ldquo;{picked.label.toLowerCase()}&rdquo;. Blue can run this world forward twelve weeks
        with that draft and with the panel&rsquo;s, using the same luck, and explain the difference.
      </p>
      {!x && (
        <button className="btn-primary mt-3" onClick={run} disabled={busy}>
          {busy ? 'Running both futures…' : 'Run and explain'}
        </button>
      )}
      {x && (
        <div className="mt-4">
          <ExplanationView x={x} />
        </div>
      )}
    </section>
  );
}
