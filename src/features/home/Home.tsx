// The member's home. They arrive as someone already in a pod, mid-cycle, with things waiting.
import { useCallback, useEffect, useState } from 'react';
import { NEIGHBOURHOODS } from '../adam/agent.ts';
import { useMember } from '../../show/member.ts';
import { TopBar } from '../../show/TopBar.tsx';
import { Activity } from './Activity.tsx';
import { BlueQueue } from './BlueQueue.tsx';
import { CohortField } from './CohortField.tsx';
import { Cycle } from './Cycle.tsx';
import { Insights } from './Insights.tsx';
import { LiveCard } from './LiveCard.tsx';
import './home.css';

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.';
}

export default function Home() {
  const me = useMember();
  const [pulse, setPulse] = useState(0);
  const bump = useCallback(() => setPulse((p) => p + 1), []);
  const cohort = NEIGHBOURHOODS.find((n) => n.id === 'portland')!;
  const joined = me.session.committed ? cohort.of : cohort.peers;

  useEffect(() => {
    document.title = 'Blue Voice';
  }, []);

  return (
    <>
      <TopBar title={greeting()} />
      <div className="home">
        <LiveCard />
        <BlueQueue onSettled={bump} />
        <Insights />
        <section className="cohort bv-panel" aria-labelledby="cohort-title">
          <header>
            <h2 id="cohort-title">Portland cohort</h2>
            <span className="bv-mono">12 pods</span>
          </header>
          <div className="cohort-field">
            <CohortField joined={joined} pulse={pulse} />
            <p className="cohort-count">
              <b className="bv-num">{joined}</b>
              <span className="bv-mono">of {cohort.of}</span>
            </p>
          </div>
        </section>
        <Activity />
        <Cycle />
      </div>
    </>
  );
}
