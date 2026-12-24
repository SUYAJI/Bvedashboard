// The guided run. Five stops in one scene: You, Pod, Match, Kitchen, Episode. Blue says one thing
// at a time; the visitor sets the pace, and the dock lets them go back or skip ahead.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import { ROLES, blueprintOf, nudgesOf, roleForAnswer } from '../app/blueprint.ts';
import { setChapter, useProgress } from '../app/progress.ts';
import type { Reach, Scene, Stage } from './scene.ts';
import { Glyph } from './glyphs.tsx';
import { sound } from './sound.ts';
import { Orb } from './parts.tsx';
import {
  GIVES,
  WANTS,
  agree,
  arrive,
  episode,
  kitchen,
  markStop,
  me,
  pairingLine,
  pairings,
  podNames,
  podPeople,
  type Pairing,
} from './data.ts';

type Stop = 'you' | 'pod' | 'match' | 'kitchen' | 'episode';
const STOPS: Array<{ id: Stop; label: string }> = [
  { id: 'you', label: 'You' },
  { id: 'pod', label: 'Pod' },
  { id: 'match', label: 'Match' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'episode', label: 'Episode' },
];

function Sheet({ line, speaking, children }: { line: string; speaking: boolean; children?: ReactNode }) {
  return (
    <div className="nv-glass" aria-live="polite">
      <p className="nv-say" key={line}>
        {line}
      </p>
      {children && (
        <div className="nv-body" key={line + 'b'}>
          {children}
        </div>
      )}
      <span hidden>{speaking ? 'Blue is speaking' : ''}</span>
    </div>
  );
}

/** Speak a line when it changes, and report while the voice is running. */
function useVoice(line: string, opts?: { pitch?: number; voice?: number }) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!line) return;
    setSpeaking(true);
    const words = line.split(/\s+/).length;
    const began = performance.now();
    let after = 0;
    const safety = window.setTimeout(() => setSpeaking(false), words * 430 + 2500);
    sound.say(line, {
      ...opts,
      onend: () => {
        window.clearTimeout(safety);
        // With sound off, or a browser with no voice, hold the line for as long as it takes to read.
        const spoke = performance.now() - began > words * 110;
        after = window.setTimeout(() => setSpeaking(false), spoke ? 0 : words * 300 + 900);
      },
    });
    return () => {
      window.clearTimeout(safety);
      window.clearTimeout(after);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);
  return speaking;
}

export function Guided({ scene, onDone }: { scene: Scene; onDone: () => void }) {
  const world = useWorld();
  const progress = useProgress();
  const player = me(world);
  const [stop, setStop] = useState<Stop>('you');
  const [seen, setSeen] = useState<Stop[]>(['you']);
  // You
  const [q, setQ] = useState(player ? 3 : 0);
  const [gives, setGives] = useState<string[]>([]);
  const [wants, setWants] = useState<string[]>([]);
  const [name, setName] = useState('');
  // Pod
  const [reach, setReach] = useState<Reach>(12);
  // Match
  const [pair, setPair] = useState<Pairing | null>(null);
  const [agreed, setAgreed] = useState(false);
  // Episode
  const ep = useMemo(() => episode(), []);
  const [heard, setHeard] = useState(0);
  const [joined, setJoined] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);

  const bp = useMemo(() => blueprintOf(world, nudgesOf(progress)), [world, progress]);
  const roles = bp?.roles ?? [];
  const called = player?.name && player.name !== 'You' ? player.name : '';
  const k = useMemo(() => kitchen(world), [world]);
  const live = useMemo(() => pairings(world), [world]);
  const shown = pair ?? live[0] ?? null;

  const go = (next: Stop) => {
    if (!me(world) && next !== 'you') arrive(name, gives, wants);
    if (next !== 'you') setQ(3);
    if (next === 'pod') setReach(12);
    if (next === 'episode') {
      setHeard(0);
      setJoined(false);
    }
    sound.tone(STOPS.findIndex((s) => s.id === next) * 2);
    setSeen((s) => (s.includes(next) ? s : [...s, next]));
    setStop(next);
    markStop(next);
  };
  useEffect(() => markStop('you'), []);

  // Tell the scene how much of the screen is free above the sheet, so it composes itself there.
  const stageEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stageEl.current;
    if (!el) return;
    const measure = () =>
      scene.set({
        clear: { top: window.innerWidth < 700 ? 52 : 64, bottom: el.getBoundingClientRect().top - 6 },
      });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      scene.set({ clear: null });
    };
  }, [scene]);

  // Keep the scene in step with where we are.
  useEffect(() => {
    const stage: Stage = stop === 'you' ? (q < 3 ? 'you' : 'dna') : stop;
    scene.set({
      stage,
      reach,
      sparks: gives.length + wants.length + (name.trim() ? 1 : 0),
      roles: q >= 3 ? roles : [],
      pod: podPeople(world).map((p) => p.name.split(' ')[0]),
      pods: podNames(world),
      match: shown
        ? { name: shown.first, what: shown.near ? 'in your pod' : shown.hood, near: shown.near }
        : null,
      agreed,
      listening: stop === 'episode' && !joined,
      name: called,
    });
  }, [scene, stop, q, reach, gives, wants, name, roles, world, shown, agreed, joined, called]);

  const toggle = (list: string[], set: (v: string[]) => void, id: string, max: number) => {
    if (list.includes(id)) return set(list.filter((x) => x !== id));
    if (list.length >= max) return;
    sound.tone(list.length + (list === gives ? 0 : 3));
    set([...list, id]);
  };

  // ---- The line Blue is saying right now ----
  const core = ROLES.find((r) => r.id === roles[0]);
  const hood = bp?.podName ?? 'Montavilla';
  let line = '';
  let voice: { pitch?: number; voice?: number } | undefined;
  if (stop === 'you') {
    line =
      q === 0
        ? 'I\u2019m Blue. I introduce neighbors who can help each other. Three questions, and I\u2019ll show you where you fit.'
        : q === 1
          ? 'Good. And what could you use a hand with?'
          : q === 2
            ? 'Last one. What should your neighbors call you?'
            : `${called ? `${called}, this` : 'This'} is your Blueprint DNA. Your core role is ${roles[0] ?? 'Connector'}. ${core?.line ?? ''}`;
  } else if (stop === 'pod') {
    line =
      reach === 12
        ? `This is your pod in ${hood}: the people within a walk of you. A pod stays small, three to twelve people, so everyone in it knows everyone.`
        : reach === 48
          ? 'Four pods make a circle of 48. That is close enough to share a truck, a kitchen or a Saturday.'
          : 'Twelve pods, 144 people. Big enough that someone has what you need, small enough that they are never a stranger.';
  } else if (stop === 'match') {
    line = !shown
      ? 'Nobody fits what you have and want this week. Postings change as the weeks pass, and I will keep looking.'
      : agreed
        ? `Agreed. I have told ${shown.first}. Nothing moved until you said yes, and that is how every pairing works here.`
        : pairingLine(shown);
  } else if (stop === 'kitchen') {
    const cooks = k?.crew[0];
    line = k
      ? `This is the ${k.name.replace(/^Open Kitchen: /, 'Open Kitchen in ')}, one of the four kinds of hub a network builds. ${k.summary} ${
          k.stage === 'operating'
            ? `It is open, and seats up to ${k.capacity}.`
            : cooks
              ? `It is not open yet: the cooks have ${cooks.committed} of the ${cooks.needed} hours a week it needs.`
              : 'It is still being set up.'
        }`
      : 'This is the Open Kitchen, one of the four kinds of hub a network builds.';
  } else if (stop === 'episode' && ep) {
    const picked = ep.ask.options.find((o) => o.id === answer);
    if (joined && picked) line = picked.reply;
    else if (joined) line = ep.lead;
    else {
      const l = ep.lines[Math.min(heard, ep.lines.length - 1)];
      line = l.text;
      voice = l.speaker === 'blue' ? undefined : { voice: 1, pitch: 0.92 };
    }
  }
  const speaking = useVoice(line, voice);

  // The episode moves on by itself until someone joins.
  const timer = useRef(0);
  useEffect(() => {
    if (stop !== 'episode' || joined || !ep) return;
    if (speaking || heard >= ep.lines.length - 1) return;
    timer.current = window.setTimeout(() => setHeard((h) => h + 1), 600);
    return () => window.clearTimeout(timer.current);
  }, [stop, joined, speaking, heard, ep]);

  const leanRole = answer ? roleForAnswer(answer) : undefined;

  return (
    <>
      <div className="nv-skip">
        <button className="nv-link" onClick={onDone}>
          Skip to the network
        </button>
      </div>
      <div className="nv-stage" ref={stageEl}>
        <Sheet line={line} speaking={speaking}>
          {stop === 'you' && q === 0 && (
            <>
              <p className="nv-q">What can you give?</p>
              <p className="nv-hint">Pick up to three.</p>
              <div className="nv-chips">
                {GIVES.map((g) => (
                  <button
                    key={g.id}
                    className="nv-chip"
                    aria-pressed={gives.includes(g.id)}
                    onClick={() => toggle(gives, setGives, g.id, 3)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <div className="nv-acts">
                <button
                  className="nv-btn is-main"
                  disabled={!gives.length}
                  onClick={() => (setQ(1), sound.tone(3))}
                >
                  Next
                </button>
                <span className="nv-mono">1 of 3</span>
              </div>
            </>
          )}
          {stop === 'you' && q === 1 && (
            <>
              <p className="nv-hint">Pick one or two.</p>
              <div className="nv-chips">
                {WANTS.map((a) => (
                  <button
                    key={a.id}
                    className="nv-chip"
                    aria-pressed={wants.includes(a.id)}
                    onClick={() => toggle(wants, setWants, a.id, 2)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="nv-acts">
                <button
                  className="nv-btn is-main"
                  disabled={!wants.length}
                  onClick={() => (setQ(2), sound.tone(5))}
                >
                  Next
                </button>
                <span className="nv-mono">2 of 3</span>
              </div>
            </>
          )}
          {stop === 'you' && q === 2 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                arrive(name, gives, wants);
                sound.chord([0, 2, 4, 7]);
                setQ(3);
              }}
            >
              <input
                className="nv-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="A first name is plenty"
                maxLength={24}
                autoComplete="given-name"
                aria-label="Your first name"
              />
              <div className="nv-acts">
                <button className="nv-btn is-main" type="submit">
                  Show my Blueprint DNA
                </button>
                <span className="nv-mono">3 of 3</span>
              </div>
            </form>
          )}
          {stop === 'you' && q >= 3 && (
            <>
              <div className="nv-roles">
                {roles.map((r, i) => (
                  <div key={r} className={`nv-role${i === 0 ? ' is-core' : ''}`}>
                    <Glyph name={r} size={i === 0 ? 34 : 28} />
                    <div>
                      <strong>{r}</strong>
                      <span className="l">{ROLES.find((x) => x.id === r)?.line}</span>
                    </div>
                    <span className="nv-mono">{['Core', 'Second', 'Third'][i]}</span>
                  </div>
                ))}
              </div>
              <div className="nv-acts">
                <button className="nv-btn is-main" onClick={() => go('pod')}>
                  Meet my pod
                </button>
                <span className="nv-mono">3 of 9 roles. Yours to keep.</span>
              </div>
            </>
          )}

          {stop === 'pod' && (
            <div className="nv-acts" style={{ marginTop: 0 }}>
              {reach !== 144 ? (
                <button
                  className="nv-btn is-main"
                  onClick={() => (setReach(reach === 12 ? 48 : 144), sound.tone(reach === 12 ? 4 : 7))}
                >
                  {reach === 12 ? 'Pull back' : 'Pull back again'}
                </button>
              ) : (
                <button className="nv-btn is-main" onClick={() => go('match')}>
                  Who can help me?
                </button>
              )}
              <span className="nv-reach" aria-label={`Showing ${reach} people`}>
                <b className={reach === 12 ? 'is-on' : ''}>12</b>
                <span>/</span>
                <b className={reach === 48 ? 'is-on' : ''}>48</b>
                <span>/</span>
                <b className={reach === 144 ? 'is-on' : ''}>144</b>
              </span>
            </div>
          )}

          {stop === 'match' && shown && (
            <>
              <div className="nv-tri">
                <div>
                  <span className="nv-mono">{shown.side === 'need' ? `${shown.first} has` : 'You have'}</span>
                  <span>{shown.side === 'need' ? shown.theirs.title : shown.mine.title}</span>
                </div>
                <div>
                  <span className="nv-mono">
                    {shown.side === 'need' ? 'You want' : `${shown.first} wants`}
                  </span>
                  <span>{shown.side === 'need' ? shown.mine.title : shown.theirs.title}</span>
                </div>
                <div className={agreed ? 'is-agree' : ''}>
                  <span className="nv-mono">Agree</span>
                  <span>{agreed ? 'Both of you said yes.' : 'Waiting on you.'}</span>
                </div>
              </div>
              <div className="nv-acts">
                {agreed ? (
                  <button className="nv-btn is-main" onClick={() => go('kitchen')}>
                    Walk to the Open Kitchen
                  </button>
                ) : (
                  <>
                    <button
                      className="nv-btn is-royal"
                      onClick={() => {
                        setPair(shown);
                        if (agree(shown)) {
                          setAgreed(true);
                          sound.chord([0, 4, 7, 8]);
                        }
                      }}
                    >
                      Agree to this
                    </button>
                    <button className="nv-btn" onClick={() => go('kitchen')}>
                      Not now
                    </button>
                  </>
                )}
                <span className="nv-mono">Blue proposes. You decide.</span>
              </div>
            </>
          )}
          {stop === 'match' && !shown && (
            <div className="nv-acts" style={{ marginTop: 0 }}>
              <button className="nv-btn is-main" onClick={() => go('kitchen')}>
                Walk to the Open Kitchen
              </button>
            </div>
          )}

          {stop === 'kitchen' && (
            <>
              {k?.crew.map((c) => (
                <div className="nv-bar" key={c.label} style={{ ['--c' as string]: '#f2b866' }}>
                  <span>{c.label}</span>
                  <span className="nv-mono">
                    {c.committed} of {c.needed} hours a week
                  </span>
                  <i>
                    <span style={{ width: `${Math.min(100, (c.committed / c.needed) * 100)}%` }} />
                  </i>
                </div>
              ))}
              <p className="nv-hint" style={{ margin: '4px 0 0' }}>
                Hours given at a hub earn Community Credits. Credits are earned, never bought
                {k?.offer ? `, and they pay for things like ${k.offer.toLowerCase()}.` : '.'}
              </p>
              <div className="nv-acts">
                <button className="nv-btn is-main" onClick={() => go('episode')}>
                  Listen in
                </button>
                <span className="nv-mono">Hub 1 of 4</span>
              </div>
            </>
          )}

          {stop === 'episode' && ep && (
            <>
              <p className="nv-mono" style={{ marginBottom: 10 }}>
                Orchestrator Podcast. Episode {ep.number}: {ep.title}
                {!joined && ` \u00b7 ${ep.lines[Math.min(heard, ep.lines.length - 1)].name}`}
              </p>
              {joined && !answer && (
                <div className="nv-chips">
                  {ep.ask.options.map((o, i) => (
                    <button
                      key={o.id}
                      className="nv-chip"
                      onClick={() => {
                        setAnswer(o.id);
                        sound.tone(i * 2);
                        setChapter(ep.id, (c) => ({ ...c, answers: { ...c.answers, [ep.ask.id]: o.id } }));
                      }}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
              {joined && answer && leanRole && (
                <p className="nv-hint" style={{ margin: 0 }}>
                  That answer leans your Blueprint DNA toward {leanRole}. The episode reads who is listening,
                  which is what makes it yours.
                </p>
              )}
              <div className="nv-acts">
                {!joined ? (
                  <button
                    className="nv-btn is-royal"
                    onClick={() => (sound.hush(), setJoined(true), sound.tone(6))}
                  >
                    Join the conversation
                  </button>
                ) : (
                  answer && (
                    <button className="nv-btn is-main" onClick={onDone}>
                      Open the network
                    </button>
                  )
                )}
                {(!joined || answer) && (
                  <Link className="nv-link" to={`/listen/${ep.id}`}>
                    Hear the whole episode
                  </Link>
                )}
                {!joined && (
                  <button className="nv-link" onClick={onDone}>
                    Open the network
                  </button>
                )}
              </div>
            </>
          )}
        </Sheet>

        <div className="nv-under">
          <Orb size={50} speaking={speaking} />
          <nav className="nv-dock" aria-label="Stops in the guided run">
            {STOPS.map((s) => (
              <button
                key={s.id}
                className={`${stop === s.id ? 'is-on' : ''}${seen.includes(s.id) ? ' is-seen' : ''}`}
                aria-current={stop === s.id ? 'step' : undefined}
                aria-label={s.label}
                onClick={() => go(s.id)}
              >
                <Glyph name={s.id} size={16} />
                <span>{s.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
