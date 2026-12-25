// What the member decides about the app itself, and whether everything under it is well.
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { sound } from '../../../lib/sound.ts';
import { togglePermit, useAsides, type Asides } from '../../../show/asides.ts';
import { pauseDays, resumeDays, startOver, useLive } from '../../../show/live.ts';
import { time } from '../time.ts';
import type { PanelProps } from './panels.ts';

const READS: ReadonlyArray<{ id: keyof Asides['permits']; label: string }> = [
  { id: 'offers', label: 'What you offer and ask for' },
  { id: 'schedule', label: 'When you are free' },
  { id: 'credits', label: 'Your credits' },
];

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <li>
      <button type="button" role="switch" aria-checked={on} onClick={onChange}>
        <b>{label}</b>
      </button>
    </li>
  );
}

export function Settings({ data }: PanelProps) {
  const { running, view } = useLive();
  const { permits } = useAsides();
  const hearing = useSyncExternalStore(sound.subscribe, () => sound.on);
  const { under } = data;
  return (
    <>
      <section>
        <h2>The app</h2>
        <ul className="co-parts">
          <Switch label="Sound" on={hearing} onChange={() => sound.set(!hearing)} />
          <Switch label="Days go by on their own" on={running} onChange={running ? pauseDays : resumeDays} />
        </ul>
      </section>
      <section>
        <h2>What Blue may read</h2>
        <ul className="co-parts">
          {READS.map(({ id, label }) => (
            <Switch key={id} label={label} on={permits[id]} onChange={() => togglePermit(id)} />
          ))}
        </ul>
        <p>
          Who else can see you is set in <Link to="/me">your Blueprint</Link>.
        </p>
      </section>
      <section>
        <h2>The network</h2>
        <ul className="co-status">
          <li>
            {view ? view.ecosystem.inStep : under.agents} of {under.agents} members in step today
          </li>
          <li>
            {under.signed
              ? 'Every record is signed by whoever said it'
              : 'Records are kept, and this browser cannot sign them'}
          </li>
          <li>
            {under.spaces} shared spaces, held on {under.hosts} members’ devices
          </li>
        </ul>
      </section>
      <button
        type="button"
        className="cc-pill"
        onClick={() => {
          startOver();
          time.go(1);
        }}
      >
        Start again from day 1
      </button>
    </>
  );
}
