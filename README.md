# Blue Voice

A working model of a cooperative community network, set in a fictional Portland, Oregon.

People say what they have and what they need. Blue, the guide, scores every possible pairing and every
place a person could help on a community project, and shows its reasons. Commitments change shared
state: projects gather readiness, start, and produce things you can count. Each week the simulated
neighborhood responds to what is moving.

Live: https://bve-dash.vercel.app

This is an independent 2026 project. It was not commissioned by Blue Voice Enterprises and is not a
client deliverable.

## Where this comes from

The nine portals of the 2018 CACOON brief by Michkael Baker (Blue Voice Enterprises) are the skeleton:
learning, connecting, community programs, enhancing life experiences, managing resources, creating
projects, showcasing projects, analytics, and personal data privacy. Blue's four jobs are from the same brief: schedule,
budget, mentor, and match.

The Portland setting, its invented population, the scoring weights, the readiness rule, the shadow
prices, the momentum assumption and the counterfactual replay are 2026 design proposals made to give
that idea a working form. They are not reconstructions of anyone's historical formulas. [Origins](docs/ORIGINS.md) sets out which
ideas come from the 2018 brief and which were designed in 2026.

## Running it

```
npm install
npm run dev        # http://localhost:3000
npm run build      # production build in dist/
npm run typecheck
npm run check      # the four model checks, no browser needed (Node 22+):
                   #   simcheck     engine: determinism, replay, limits, gates
                   #   econcheck    accounts sum to zero, goods audit, credits, fund, futures
                   #   explaincheck Blue's claims re-resolve against their worlds
                   #   insidecheck  the traced week reproduces the engine; source links are current
npm run sourcemap  # after editing src/sim: refresh the line numbers the Inside page links to
```

## Reading the model

`/inside` in the app explains the architecture, the entities, the twenty steps of a week, the rules as
written in the code, and traces one real week with the formulas recomputed against the engine. The
model itself is `src/sim`: pure TypeScript, no dependencies, one world object, `applyAction` and `tick`.

## How it is built

- `src/sim/` is the simulation, pure TypeScript with no React:
  - `world/portland.ts` curated neighborhoods, organizations, spaces and projects
  - `world/generate.ts` seeded population and postings
  - `match.ts` scoring with per-factor explanations
  - `engine.ts` the reducer and the weekly tick
  - `metrics.ts` neighborhood stats, the cooperation graph, circulation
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
