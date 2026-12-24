# Blue Voice

A working model of a cooperative community network, set in a version of Portland, Oregon.

You start with Blue, the guide. Eight short cards ask what you have, what you want, where you live and when you are free, and the answers become your Blueprint DNA: one of nine roles with a second and third behind it, your offers, and your asks. Blue then proposes pairings with simulated neighbors one at a time, each with the five factors behind its score, and nothing happens until you agree. When people commit, the shared state changes: projects gather what they need, open, and start producing things you can count. Each week the neighborhood responds to what's moving.

Everything runs in the browser. Your Blueprint DNA is stored on your device and exports as a file, the neighbors are invented, and Blue assembles every answer from the model's own records instead of a language model. The "How it works" page says what a real build would use for each part.

[Live demo](https://bve-dash.vercel.app)

## Where it comes from

Blue Voice and the CACOON concept are Michkael Baker's, from a 2018 brief for a community platform with a guide called Blue. Its nine portals are still the structure here: learning, connecting, community programs, enhancing life experiences, managing resources, creating projects, showcasing projects, analytics, and personal data privacy. Blue's four jobs (schedule, budget, mentor, and match) come from the same brief.

I built this simulation to give that idea a working form. The Portland setting, its invented population, the scoring weights, the rules for when a project is ready, the shadow prices, the momentum effect, and the replay of what would have happened without you are my own design. [docs/ORIGINS.md](docs/ORIGINS.md) lists which parts come from the brief and which I added.

## Running it

```sh
npm install
npm run dev
npm run build
npm run typecheck
npm run check
```

`npm run check` runs six checks on the model without a browser (Node 22 or later):

- `simcheck` : the engine is deterministic, replays match, and limits and gates hold
- `econcheck` : accounts balance to zero, goods add up, and credits, the fund, and futures behave
- `explaincheck` : every claim Blue makes still matches the world it describes
- `insidecheck` : the traced week on the Inside page reproduces the engine, and its source links are current
- `stagecheck` and `roundcheck` : the animated home page and the round table match the engine's records

After editing `src/sim`, run `npm run sourcemap` to refresh the line numbers the Inside page links to.

## How it's built

The simulation lives in `src/sim`, in plain TypeScript with no React: one world object, `applyAction`, and a weekly `tick`.

- `world/portland.ts` : neighborhoods, organizations, spaces, and projects
- `world/generate.ts` : the seeded population and their postings
- `match.ts` : scoring, with the reason behind each factor
- `engine.ts` : actions and the weekly tick
- `metrics.ts` : neighborhood stats, the cooperation graph, and circulation
- `blue.ts` : Blue's answers
- `assumptions.ts` : every number the model uses, with the reason for it
- `store.ts` : the save is a seed plus a list of actions, and the world is always rebuilt from them

The interface is in `src/app` (the shell, Blue's panel, shared pieces) and `src/pages`. `src/components/simulations` holds three short lessons from the first prototype.

The same seed and actions always give the same world. Each person, project, and event draws from its own random stream every week, so comparing your choices against just watching is a fair comparison. The `/inside` page walks through the architecture, the steps of a week, and the rules as written in the code, and traces one week with every formula recomputed against the engine.
