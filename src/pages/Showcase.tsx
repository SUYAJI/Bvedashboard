// The public introduction, in three acts: the living city, the winter round on
// the table, and the doors to the deeper tools. Everything on the stage is read
// from simulation frames; nothing is staged by hand.
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SCENARIOS } from '../sim/scenarios.ts';
import { seedFrames } from '../stage/frames.ts';
import { WorldStage } from '../stage/WorldStage.tsx';
import { Round } from '../stage/Round.tsx';
import { NIGHT } from '../stage/palette.ts';
import { MigrationNotice } from './Home.tsx';

const WEEKS = 24;
const WEEK_SECONDS = 4.5;

const LEGEND: Array<{
  swatch: string;
  kind: 'dot' | 'ring' | 'square' | 'half';
  label: string;
  what: string;
}> = [
  {
    swatch: NIGHT.lantern,
    kind: 'dot',
    label: 'A place running',
    what: 'brighter the closer it gets to capacity',
  },
  {
    swatch: NIGHT.building,
    kind: 'ring',
    label: 'A stage being built',
    what: 'the arc fills as money and hours arrive',
  },
  {
    swatch: NIGHT.people,
    kind: 'dot',
    label: 'A neighbor',
    what: 'at home in their neighborhood; they move when they join a crew',
  },
  { swatch: NIGHT.goods, kind: 'dot', label: 'Goods', what: 'boxes of produce and supplies on the move' },
  { swatch: NIGHT.money, kind: 'dot', label: 'Money', what: 'dues, sponsorships, allocations, upkeep' },
  { swatch: NIGHT.credits, kind: 'dot', label: 'Community Credits', what: 'one an hour for crew time' },
  {
    swatch: NIGHT.hearth,
    kind: 'half',
    label: 'The Cooperation Fund',
    what: 'the fill is its balance; it flares when a round is decided',
  },
  { swatch: NIGHT.building, kind: 'square', label: 'The Storehouse', what: 'its stock level shows inside' },
];

const DOORS = [
  {
    to: '/arrive',
    t: 'Arrive and live there',
    p: 'Tell Blue your hours, skills and neighborhood. Join a crew, give things, post needs, and let your own Portland run for as long as you like.',
    primary: true,
  },
  {
    to: '/inside',
    t: 'Inside the simulation',
    p: 'The architecture, the rules as written in the code, a traced week you can change, and what the model cannot establish.',
  },
  {
    to: '/economy/futures',
    t: 'The futures lab',
    p: 'Build any allocation, run up to five futures 8 to 24 weeks ahead, and put a draft to the members of a real round.',
  },
  {
    to: '/listen/winter-round',
    t: 'The listening session',
    p: 'A cook, a steward and a builder argue the winter round. Every figure they say is read from the scenario.',
  },
  {
    to: '/learn',
    t: 'Six playable lessons',
    p: 'The scarcest input, hours that come back, pooling, a fund round, why credits fade, three kinds of short.',
  },
  {
    to: '/portland',
    t: 'Portland, week by week',
    p: 'Open your own timeline to explore the neighborhoods, flows and indicators. It starts at Week 1 when you first visit.',
  },
];

export function ShowcasePage() {
  const frames = useMemo(() => seedFrames(SCENARIOS[0].seed, WEEKS), []);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const endTimer = useRef(0);
  const last = frames.worlds.length - 1;
  const lastWorld = frames.worlds[last];
  const running = lastWorld.projects.filter((p) => p.stage === 'operating').length;
  const people = lastWorld.people.length;
  // Straight into the week-9 round: the starting conditions, then the choice.
  const tryDecision = () => {
    document.getElementById('round')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelector<HTMLButtonElement>('#round-choose .hand')?.focus({ preventScroll: true });
  };

  return (
    <div className="night">
      <MigrationNotice />

      {/* Act I: the city */}
      <section className="relative" aria-label="Prerecorded scenario">
        <WorldStage
          frames={frames}
          autoplay={false}
          weekSeconds={WEEK_SECONDS}
          height="var(--hero-h)"
          className="stage-hero"
          timelineLabel="Scenario playback"
          onWeek={(i) => {
            clearTimeout(endTimer.current);
            if (i >= last)
              endTimer.current = window.setTimeout(() => setEnded(true), WEEK_SECONDS * 1000 + 300);
            else setEnded(false);
          }}
          overlay={
            !started ? (
              <div className="stage-title">
                <div className="eyebrow-night">Blue Voice · a cooperation network, simulated</div>
                <h1>
                  Portland, <span>week by week.</span>
                </h1>
                <p>
                  Tell Blue what you have and what you want, and get matched with neighbors in a fictional
                  Portland. Or watch {WEEKS} weeks unfold as it grows to {people} neighbors and{' '}
                  {lastWorld.projects.length} shared places.
                </p>
                <div className="stage-ctas">
                  <Link to="/arrive" className="btn-light btn-blue">
                    Make my Blueprint DNA
                  </Link>
                  <button
                    className="btn-light btn-outline"
                    onClick={() => {
                      setStarted(true);
                      document.querySelector<HTMLButtonElement>('.stage-hero .stage-play')?.click();
                    }}
                  >
                    Watch the scenario
                  </button>
                  <a
                    className="btn-light btn-outline"
                    href="#round"
                    onClick={(e) => {
                      e.preventDefault();
                      tryDecision();
                    }}
                  >
                    Try one winter decision
                  </a>
                </div>
              </div>
            ) : ended ? (
              <div className="stage-title stage-end">
                <div className="eyebrow-night">
                  Week {lastWorld.week + 1} · after {WEEKS} weeks
                </div>
                <h1>
                  {running} of {lastWorld.projects.length} places running.
                </h1>
                <p>
                  That was the network left to itself, with the fund's panel deciding each round. Week 9 is
                  where it could have gone differently.
                </p>
                <a className="btn-light" href="#round">
                  Take the winter round
                </a>
              </div>
            ) : null
          }
        />
        <div className="legend" aria-label="How to read the stage">
          {LEGEND.map((l) => (
            <div key={l.label} className="legend-item" title={l.what}>
              <i className={`legend-${l.kind}`} style={{ ['--c' as string]: l.swatch }} />
              <span>{l.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Act II: the round */}
      <Round />

      {/* Act III: doors */}
      <section className="doors" aria-labelledby="doors-title">
        <div className="doors-inner">
          <div className="eyebrow-night">Act III · go deeper</div>
          <h2 id="doors-title">
            The stage is the surface. <span>Everything under it is open.</span>
          </h2>
          <div className="doors-grid">
            {DOORS.map((d) => (
              <Link key={d.to} to={d.to} className={`door ${d.primary ? 'is-primary' : ''}`}>
                <span className="door-title">{d.t}</span>
                <span className="door-text">{d.p}</span>
                <span className="door-arrow" aria-hidden>
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="provenance">
        <p>
          Blue Voice Enterprises and the CACOON concept are Michkael Baker’s, from a 2018 brief for a
          community platform with a guide called Blue. I built this simulation to give that idea a working
          form you can look inside. HAUS, reusing houses and spaces as connected places to live, work, and
          share, is my own idea. Open Kitchen and the Storehouse come from older community-building
          traditions. This Portland and its neighbors are invented, and every number is simulated.
        </p>
      </footer>
    </div>
  );
}
