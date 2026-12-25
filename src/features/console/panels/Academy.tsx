// The Orchestrator Academy as the people in it: four steps, and everyone standing on the one they
// have reached by being counted on. The member is among them.
import { Link } from 'react-router-dom';
import { weekOn } from '../figures.ts';
import { At } from '../StageView.tsx';
import { useTime } from '../time.ts';
import type { PanelProps } from './panels.ts';

const STEPS = [
  { name: 'Foundation', line: 'Has joined a pod.' },
  { name: 'Intermediate', line: 'Somebody has vouched for them.' },
  { name: 'Advanced', line: 'Keeps their word. Two people say so.' },
  { name: 'Master', line: 'Looks after others. Six people say so.' },
] as const;

export function Academy({ data, weeks }: PanelProps) {
  const { day } = useTime();
  const { levels } = weekOn(weeks, day);
  const on = (step: number) => levels.filter((level) => level === step).length;
  const { you } = data;
  return (
    <>
      <p className="co-lead">Training the next generation of community ecosystem leaders.</p>
      <ol className="co-steps" reversed>
        {[...STEPS.entries()].reverse().map(([i, step]) => (
          <li key={step.name} className={`is-step-${i}`} aria-current={you.level === i ? 'step' : undefined}>
            <b>{on(i)}</b>
            <div>
              <h2>
                {step.name}
                {you.level === i && <em>You</em>}
              </h2>
              <p>{step.line}</p>
            </div>
          </li>
        ))}
      </ol>
      {you.next && (
        <section>
          <h2>Your next step</h2>
          <p>
            {you.next} The courses are in <Link to="/learn">Learn</Link>.
          </p>
        </section>
      )}
      {STEPS.map((step, i) => (
        <At key={step.name} data={data} name={`step:${i}`} className={`is-step is-step-${i}`}>
          {step.name}
        </At>
      ))}
    </>
  );
}
