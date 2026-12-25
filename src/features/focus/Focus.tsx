// The member's week on still water: the one thing to do next, the days ahead with what stands on
// each, and the hours they have, lit where they are promised.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { take, usePage, useView, type Page, type View } from '../../show/live.ts';
import { pass } from '../../show/asides.ts';
import { Face } from '../../ui/Face.tsx';
import { PortalPage } from '../portals/PortalPage.tsx';
import { Under } from '../trace/Under.tsx';
import './focus.css';

type Week = Page<'focus'>;
type Task = Week['tasks'][number];

/** The engine keeps its week from Monday, with the last two days a weekend. */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** One thing, in large words: what Blue has brought, what a yes just did, or that nothing is waiting. */
function Next({ view }: { view: View }) {
  const [said, setSaid] = useState<string | null>(null);
  const next = view.waiting[0];
  return (
    <OnPhoto className="fc-next">
      <p className="fc-day">
        Day {view.cycle.day} of {view.cycle.length}
      </p>
      <div aria-live="polite">
        <h1>{said ? 'Done.' : next ? next.lines[0] : 'Nothing is waiting for you.'}</h1>
        <p>{said ?? next?.lines[1] ?? 'Everything you said yes to is below.'}</p>
      </div>
      {said ? (
        <div className="fc-do">
          <button className="cc-pill" onClick={() => setSaid(null)}>
            {next ? 'What’s next' : 'All right'}
          </button>
        </div>
      ) : (
        next && (
          <div className="fc-do">
            <button
              className="cc-pill is-voice"
              onClick={() => void take(next.yes.step).then((ok) => ok && setSaid(next.yes.said))}
            >
              {next.yes.label}
            </button>
            <button
              className="cc-pill"
              onClick={() => (next.no.step ? void take(next.no.step) : pass(next.id))}
            >
              {next.no.label}
            </button>
            <Under subject={next.trace} about={next.title} compact />
          </div>
        )
      )}
    </OnPhoto>
  );
}

/** "All 6 of your hours are free", "One of your 6 hours is free". */
function freeOf({ total, promised }: Week['hours']): string {
  const free = total - promised;
  if (free <= 0) return 'Every hour is promised';
  if (promised === 0) return `All ${total} of your hours are free`;
  return `${free === 1 ? 'One' : free} of your ${total} hours ${free === 1 ? 'is' : 'are'} free`;
}

/** Seven days along the waterline. What is on a day stands there with its reflection under it. */
function Water({ week }: { week: Week }) {
  return (
    <ol className="fc-water" aria-label="This week">
      {DAYS.map((name, day) => {
        const on = week.tasks.filter((task) => task.day === day);
        return (
          <li key={name} className={day === week.today ? 'is-today' : day < week.today ? 'is-past' : ''}>
            <div className="fc-over">
              {on.map((task) => (
                <span key={task.id} className="fc-light" title={task.what}>
                  <Face who={task.who} />
                </span>
              ))}
            </div>
            <div className="fc-under" aria-hidden="true">
              {on.map((task) => (
                <span key={task.id} className="fc-light">
                  <Face who={task.who} />
                </span>
              ))}
            </div>
            <b className="fc-day-name">{day === week.today ? 'Today' : name.slice(0, 3)}</b>
            {on.length > 0 && (
              <div className="fc-names">
                {on.map((task) => (
                  <span key={task.id}>{task.what}</span>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li>
      <Face who={task.who} />
      <p>
        {task.to ? <Link to={task.to}>{task.what}</Link> : <b>{task.what}</b>}
        <span>
          {task.hours !== null && `${task.hours === 1 ? 'One hour' : `${task.hours} hours`} this week`}
          {task.hours !== null && task.credits !== 0 && (task.credits > 0 ? ', brings in ' : ', costs ')}
          {task.credits !== 0 && `${Math.abs(task.credits)} credits`}
          {task.day !== null && DAYS[task.day]}
        </span>
      </p>
      {task.undo && (
        <button
          className="cc-pill"
          onClick={() => void take(task.undo!)}
          aria-label={`Hand back: ${task.what}`}
        >
          Hand back
        </button>
      )}
      <Under subject={task.trace} about={task.what} compact />
    </li>
  );
}

function Goal({ week }: { week: Week }) {
  const [text, setText] = useState('');
  return (
    <section className="fc-goal cc-glass-day" aria-labelledby="fc-goal">
      <h2 id="fc-goal">Working toward</h2>
      {week.goal && <p className="fc-aim">{week.goal}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          void take({ type: 'declare', what: 'project', text }).then((ok) => ok && setText(''));
        }}
      >
        <label className="cc-sr" htmlFor="fc-goal-text">
          What are you working toward this cycle?
        </label>
        <input
          id="fc-goal-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={week.goal ? 'Something else now?' : 'A garden for the block'}
          maxLength={110}
          autoComplete="off"
        />
        <button className="cc-pill" disabled={!text.trim()}>
          {week.goal ? 'Change' : 'Set it'}
        </button>
      </form>
      {week.wants.length > 0 && (
        <ul>
          {week.wants.map((want) => (
            <li key={want.id}>
              <p>
                <span>You asked for</span>
                <b>{want.title}</b>
              </p>
              <Under subject={want.trace} about={want.title} compact />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Focus() {
  const week = usePage({ name: 'focus' });
  const view = useView();

  return (
    <PortalPage portal="focus" className="fc">
      {view ? <Next view={view} /> : <div className="fc-next" aria-busy="true" />}
      {week && <Water week={week} />}
      {week && (
        <div className="fc-lower">
          <section className="fc-hours cc-glass-day" aria-labelledby="fc-hours">
            <h2 id="fc-hours">{freeOf(week.hours)}</h2>
            <div className="fc-lanterns" aria-hidden="true">
              {Array.from({ length: week.hours.total }, (_, i) => (
                <i key={i} className={i < week.hours.promised ? 'is-lit' : ''} />
              ))}
            </div>
            {week.tasks.length > 0 ? (
              <ul>
                {week.tasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </ul>
            ) : (
              <p>
                Nothing is promised yet. <Link to="/projects">Take a seat somewhere</Link>, or{' '}
                <Link to="/market">answer someone</Link>.
              </p>
            )}
            {week.later.length > 0 && (
              <p className="fc-later">
                Later: {week.later.map((g) => `${g.name}, ${g.when.toLowerCase()}`).join('. ')}.
              </p>
            )}
          </section>
          <Goal week={week} />
        </div>
      )}
    </PortalPage>
  );
}
