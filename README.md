# Blue Voice

A working model of a cooperative community network, set in a fictional Portland, Oregon.

People say what they have and what they need. Blue, the guide, scores every possible pairing and every
place a person could help on a community project, and shows its reasons. Commitments change shared
state: projects gather readiness, start, and produce things you can count. Each week the simulated
neighbourhood responds to what is moving.

Live: https://bve-dash.vercel.app

## Where this comes from

The nine portals of the 2018 CACOON brief by Michkael Baker (Blue Voice Enterprises) are the skeleton:
a private blueprint, learning, connections, community programs, what you have and want, your resources,
projects, a showcase, and analytics of your choices. Blue's four jobs are from the same brief: schedule,
budget, mentor and match.

The Portland setting, its invented population, the scoring weights, the readiness rule, the shadow
prices, the momentum assumption and the counterfactual replay are 2026 design proposals made to give
that idea a working form. They are not reconstructions of anyone's historical formulas.

## Running it

```
npm install
npm run dev        # http://localhost:3000
npm run build      # production build in dist/
node scripts/simcheck.ts   # engine sanity check, no browser needed (Node 22+)
```

## How it is built

- `src/sim/` is the simulation, pure TypeScript with no React:
  - `world/portland.ts` curated neighbourhoods, organisations, spaces and projects
  - `world/generate.ts` seeded population and postings
  - `match.ts` scoring with per-factor explanations
  - `engine.ts` the reducer and the weekly tick
  - `metrics.ts` neighbourhood stats, the cooperation graph, circulation
  - `blue.ts` the guide's computed answers
  - `assumptions.ts` every number the model uses, with a reason
  - `store.ts` event-sourced store: saved state is `(seed, actions[])`; the world is always a replay
- `src/app/` shell, Blue panel, shared UI
- `src/pages/` Home, Arrive, Portland (map, network, flows), Projects, Exchange, Learn, You
- `src/components/simulations/` the three instructional pieces kept from the first prototype
- `src/components/ui/` shadcn primitives from the original export

Deterministic: same seed and same actions always produce the same world. The weekly tick uses common
random numbers (one stream per person, project and event per week), so "if you had only watched" compares
like with like.

Everything here is demonstration data and a proposed model, not a forecast or a record of anything that happened.
