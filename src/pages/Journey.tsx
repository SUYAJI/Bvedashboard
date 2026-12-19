// The guided journey: one community problem, from first hearing about it to
// an explained result. It uses the same scenario world as the listening
// session and the futures lab, so every step looks at the same facts.

import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { loadChapter } from '../sim/podcast.ts';
import { explainPlace, explainFundRound, explainWeek } from '../sim/explain.ts';
import { ExplanationView } from '../app/Explain.tsx';
import { Orb, Empty } from '../app/ui.tsx';
import { useProgress, journeyProgress, setJourney, chapterProgress, setChapter } from '../app/progress.ts';
import { compareForChapter } from '../app/journeyRuns.ts';

const STEPS = [
  { title: 'The problem', short: 'Problem' },
  { title: 'Hear from the people involved', short: 'Listen' },
  { title: 'Look at the places', short: 'Examine' },
  { title: 'Make a choice', short: 'Choose' },
  { title: 'Run the futures', short: 'Compare' },
  { title: 'What happened, and why', short: 'Explain' },
  { title: 'Carry on exploring', short: 'Explore' },
];

const PLACES = [
  { id: 'pj-open-kitchen-montavilla', label: 'The Montavilla kitchen' },
  { id: 'pj-haus-kenton', label: 'The Kenton duplex' },
  { id: 'pj-haus-sellwood', label: 'The Sellwood bungalow' },
];

export function JourneyPage() {
  const { id = 'winter-round' } = useParams();
  const loaded = useMemo(() => loadChapter(id), [id]);
  const progress = useProgress();
  if (!loaded)
    return (
      <Empty title="That journey does not exist">
        Try{' '}
        <Link to="/journey/winter-round" className="underline">
          the winter round
        </Link>
        .
      </Empty>
    );
  const { chapter, world } = loaded;
  const j = journeyProgress(progress, id);
  const ch = chapterProgress(progress, chapter.id);
  const choiceMoment = chapter.segments.flatMap((s) => (s.moment?.kind === 'choice' ? [s.moment] : []))[0];
  const picked = choiceMoment?.options.find((o) => o.id === (ch.answers[choiceMoment.id] ?? j.choice));
  const step = Math.min(j.step, STEPS.length - 1);
  const go = (n: number) => {
    setJourney(id, (x) => ({
      ...x,
      step: n,
      done: x.done.includes(step) || n < step ? x.done : [...x.done, step],
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-[860px]">
      <div className="font-display text-[0.9rem] text-ink-3">A guided journey · {chapter.title}</div>
      <h1 className="mt-1">{STEPS[step].title}</h1>

      <ol className="mt-5 grid grid-cols-7 gap-1" aria-label="Steps">
        {STEPS.map((s, i) => {
          const reachable = i <= Math.max(step, ...j.done, 0) + 1 && (i < 4 || !!picked || i <= step);
          return (
            <li key={s.short}>
              <button
                className={`w-full border-t-[3px] pt-1.5 text-left font-display text-[0.78rem] leading-tight sm:text-[0.85rem] ${i === step ? 'border-blue text-ink' : j.done.includes(i) ? 'border-ink/40 text-ink-2' : 'border-rule text-ink-3'}`}
                aria-current={i === step ? 'step' : undefined}
                disabled={!reachable}
                onClick={() => go(i)}
              >
                <span className="num">{i + 1}</span> <span className="hidden sm:inline">{s.short}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-6">
        {step === 0 && (
          <Step blue="Here is a month in a fixed scenario of the simulated network. The same world every time, so you can come back to it and share it.">
            <BlueCard>
              <ExplanationView x={{ ...explainWeek(world), actions: [] }} />
            </BlueCard>
            <BlueCard title="And the decision coming up">
              <ExplanationView x={{ ...explainFundRound(world)!, actions: [] }} />
            </BlueCard>
          </Step>
        )}
        {step === 1 && (
          <Step blue="Three people with a stake in the round explain what they need and argue it out. About eight minutes; the transcript is complete if you would rather read.">
            <div className="panel p-5">
              <div className="font-display text-[0.9rem] text-ink-3">
                {chapter.series} · Chapter {chapter.number}
              </div>
              <div className="mt-1 font-display text-[1.3rem] font-semibold">{chapter.title}</div>
              <p className="mt-1 text-ink-2">{chapter.summary}</p>
              <p className="mt-2 text-[0.88rem] text-ink-3">
                {ch.finished
                  ? 'You have listened to the end.'
                  : ch.heard.length
                    ? `You have heard ${ch.heard.length} of ${chapter.segments.length} segments. It picks up where you left off.`
                    : 'Not started yet.'}
              </p>
              <Link to={`/listen/${chapter.id}`} className="btn-primary mt-3">
                {ch.heard.length ? 'Continue listening' : 'Listen or read'}
              </Link>
            </div>
          </Step>
        )}
        {step === 2 && (
          <Step blue="Before choosing, look at what each place is actually short of. Some gaps are money. Some are hours or materials, which money does not buy.">
            {PLACES.map((p) => {
              const x = explainPlace(world, p.id);
              return x ? (
                <BlueCard key={p.id} title={p.label}>
                  <ExplanationView
                    x={{ ...x, actions: x.actions.filter((a) => !a.to.startsWith('/places/')) }}
                  />
                </BlueCard>
              ) : null;
            })}
          </Step>
        )}
        {step === 3 && choiceMoment && (
          <Step blue="If you could fund only one thing first, which would it be? Each choice becomes a full draft for the round, filled in the way its name says.">
            <div className="flex flex-col gap-2" role="radiogroup" aria-label={choiceMoment.question}>
              {choiceMoment.options.map((o) => (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={picked?.id === o.id}
                  className={`rounded-[var(--radius-obj)] border p-3.5 text-left ${picked?.id === o.id ? 'border-blue bg-card shadow-[0_0_0_1px_var(--color-blue)]' : 'border-rule bg-paper hover:bg-card'}`}
                  onClick={() => {
                    setChapter(chapter.id, (c) => ({
                      ...c,
                      answers: { ...c.answers, [choiceMoment.id]: o.id },
                    }));
                    setJourney(id, (x) => ({ ...x, choice: o.id }));
                  }}
                >
                  <div className="font-display font-semibold">{o.label}</div>
                  {picked?.id === o.id && <p className="mt-1 text-[0.93rem] text-ink-2">{o.reply}</p>}
                </button>
              ))}
            </div>
          </Step>
        )}
        {step === 4 && picked && (
          <Compare
            world={world}
            preset={picked.preset}
            label={picked.label}
            chapterScenario={chapter.scenarioId}
          />
        )}
        {step === 5 && picked && (
          <Step blue="This is built from the two futures’ own records. Every figure can be opened; assumptions and unknowns are marked.">
            <BlueCard>
              <ExplanationView x={compareForChapter(world, picked.preset, picked.label, 12).explanation} />
            </BlueCard>
          </Step>
        )}
        {step === 6 && (
          <Step blue="The scenario stays as it is. Your own world in this app has its own fund rounds, places and people, and your choices there stay.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Next
                to="/economy/fund"
                title="Your world’s fund round"
                text="Put a draft to the members of your own round."
              />
              <Next
                to={`/economy/futures?scenario=${chapter.scenarioId}${picked ? `&draft=${picked.preset}` : ''}`}
                title="The full futures lab"
                text="Build drafts line by line, run up to five futures, 8 to 24 weeks."
              />
              <Next
                to="/learn/fund-round"
                title="Lesson: a fund round"
                text="Be one member choosing between two drafts."
              />
              <Next
                to="/learn/fading-credits"
                title="Lesson: why credits fade"
                text="What happens to a ring of neighbors when balances never fade."
              />
              <Next
                to="/learn/three-shortages"
                title="Lesson: three kinds of short"
                text="Why money cannot buy hours, and hours cannot stand in for materials."
              />
              <Next
                to="/learn/model"
                title="Every assumption"
                text="The rules and numbers behind all of this, each with a reason."
              />
            </div>
          </Step>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-rule pt-4">
        <button className="btn-quiet" onClick={() => go(step - 1)} disabled={step === 0}>
          Back
        </button>
        {step < STEPS.length - 1 && (
          <button className="btn-primary" onClick={() => go(step + 1)} disabled={step === 3 && !picked}>
            {step === 3 && !picked
              ? 'Choose one to continue'
              : `Next: ${STEPS[step + 1].short.toLowerCase()}`}
          </button>
        )}
      </div>
    </div>
  );
}

function Step({ blue, children }: { blue: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <Orb size={36} />
        <p className="max-w-[62ch] pt-1 text-[1.05rem] text-ink-2">{blue}</p>
      </div>
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </div>
  );
}

function BlueCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="panel p-4 sm:p-5">
      {title && <h2 className="mb-3 !text-[1.15rem]">{title}</h2>}
      {children}
    </section>
  );
}

function Next({ to, title, text }: { to: string; title: string; text: string }) {
  return (
    <Link to={to} className="obj block p-4 hover:shadow-[0_0_0_1.5px_var(--color-ink)]">
      <div className="font-display font-semibold">{title}</div>
      <div className="mt-1 text-[0.92rem] text-ink-2">{text}</div>
    </Link>
  );
}

function Compare({
  world,
  preset,
  label,
  chapterScenario,
}: {
  world: import('../sim/types.ts').World;
  preset: string;
  label: string;
  chapterScenario: string;
}) {
  const [res, setRes] = useState<ReturnType<typeof compareForChapter> | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    setBusy(true);
    setTimeout(() => {
      setRes(compareForChapter(world, preset, label, 12));
      setBusy(false);
    }, 20);
  };
  const rows: Array<[string, keyof ReturnType<typeof compareForChapter>['a']['totals'], boolean]> = [
    ['Meals shared', 'meals', false],
    ['Room-weeks lived in', 'roomWeeks', false],
    ['Place-weeks running', 'runningWeeks', false],
    ['Place-weeks stopped', 'pausedWeeks', false],
    ['Volunteers who stepped back', 'steppedBack', false],
    ['Fund at the end', 'fundEnd', true],
  ];
  return (
    <Step blue="Twelve weeks forward, twice: once with the panel’s draft and once with yours. Same people, same needs, same luck. Only the allocation differs, and what follows from it.">
      {!res ? (
        <button className="btn-primary self-start" onClick={run} disabled={busy}>
          {busy ? 'Running both futures…' : 'Run both futures'}
        </button>
      ) : (
        <div className="panel overflow-x-auto p-4">
          <table className="w-full text-[0.95rem]">
            <thead>
              <tr className="text-left text-[0.82rem] text-ink-3">
                <th className="py-1 pr-3 font-normal">Over 12 weeks</th>
                <th className="py-1 pr-3 text-right font-normal">{res.a.spec.label}</th>
                <th className="py-1 text-right font-normal">{res.b.spec.label}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([l, k, usd]) => (
                <tr key={k} className="border-t border-rule/70">
                  <td className="py-1.5 pr-3">{l}</td>
                  <td className="num py-1.5 pr-3 text-right">
                    {usd ? `$${res.a.totals[k]}` : res.a.totals[k]}
                  </td>
                  <td className="num py-1.5 text-right">{usd ? `$${res.b.totals[k]}` : res.b.totals[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[0.84rem] text-ink-3">
            Measured in the two simulated futures. Neither is best on every row.{' '}
            <Link className="underline" to={`/economy/futures?scenario=${chapterScenario}&draft=${preset}`}>
              Open in the full lab
            </Link>{' '}
            to change lines, add futures or run longer.
          </p>
        </div>
      )}
    </Step>
  );
}
