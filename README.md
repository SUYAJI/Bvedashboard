# Blue Voice

A demonstration of a cooperation network for Portland, Oregon: what it would feel like to open it as a member of a pod, mid-cycle, with things waiting for you.

It opens on a boot sequence that brings up your agent, your perspective, your neighbourhood and Blue. Home shows the session that is live right now, the cards Blue has for you, the Portland cohort of 144 in its 12 pods, what the people around you are doing, and where the 90-day cycle stands. Each of Blue's cards is one signature on a flow that runs from intent to evidence, and credits are minted only when your pod co-signs.

The Studio is a live session of The Orchestrator Podcast. Four studio cameras are cut by a script, the room talks in the chat, and the hosts ask three things along the way: what you have, what would help, and whether you are in for the next 90 days. Your Blueprint DNA role decides how the question is put to you and which answers are offered. What you say is read out, the room replies, and it is saved to your perspective and waiting on Home when the session ends.

The Academy teaches the parts one at a time by having you do them: fill a pot from what neighbors already have, find your Blueprint DNA role in five choices, follow $100 through a chain store and then through three neighbors, and split a surplus that only stands once your pod signs it.

The older Portland simulation sits behind the Academy as the Simulator: a deterministic model of the same network where pairings, projects and a weekly tick change a shared world.

This is a prototype in development. Nothing talks to a server, and everyone but you is written. The How page lists what is staged against what a real build would run on.

[Live demo](https://bve-dash.vercel.app)

## Where it comes from

Blue Voice and the CACOON concept are Michkael Baker's. The session script follows his Stone Soup Ecosystem Session document: the story, the "I AM CREATOR" questions, the four cooperation networks, the 90-day cycle of Vision, Build, Test and Launch, and the first Portland cohort of 144. The nine Blueprint DNA roles come from his 2015 card, and the chain from intent to evidence comes from the Personal OS document. His own definition of the minimum product is the Orchestrator interactive podcast, which is why the Studio is the centre of this.

The real build is designed for the [ADAM Layer](https://coasys.org/ad4m) from Coasys: a member is an agent with their own perspective, a pod is a neighbourhood, a pod's rules are its social DNA, an agreement is a flow, and credits follow the design of [Synergy](https://coasys.org/synergy).

The interaction design, the identity, the broadcast engine and the simulation are mine. [docs/ORIGINS.md](docs/ORIGINS.md) lists which parts of the simulation come from the 2018 brief and which I added.

## Running it

```sh
npm install
npm run dev
npm run verify
```

`npm run verify` runs everything below in order: `typecheck`, `lint`, `test`, `check` and `build`.

`npm test` runs the Vitest suites. One covers the rules of the Academy experiences. The main one plays the whole broadcast from the first second to after the end, once with nobody answering and once as a member who takes part, and checks every moment of it.

`npm run check` runs six checks on the model without a browser (Node 22 or later):

- `simcheck` : the engine is deterministic, replays match, and limits and gates hold
- `econcheck` : accounts balance to zero, goods add up, and credits, the fund, and futures behave
- `explaincheck` : every claim Blue makes still matches the world it describes
- `insidecheck` : the traced week on the Inside page reproduces the engine, and its source links are current
- `stagecheck` and `roundcheck` : the animated home page and the round table match the engine's records

After editing `src/sim`, run `npm run sourcemap` to refresh the line numbers the Inside page links to.

## How it's built

The show is organised by feature, and each area is its own chunk that loads when it is opened.

- `src/show` : the frame around every area (rail, top bar, the perspective dialog) and what is remembered about the member
- `src/features/boot` : the boot sequence
- `src/features/orb` : Blue's orb, a three.js scene loaded on demand with a CSS sphere underneath it
- `src/features/home` : the live card, Blue's queue, the cohort field, the activity stream and the cycle
- `src/features/studio` : `episode.ts` is the session written as data, `broadcast.ts` is a pure function from a time and the member's actions to everything on screen, and the components only draw what it returns
- `src/features/academy` : four guided experiences (Stone Soup, Find your role, Where a dollar goes, Split a surplus). Each keeps its rules in a plain TypeScript file beside its component, and each loads only when opened
- `src/features/blue` : the conversation with Blue. `script.ts` holds what Blue can answer, by role and by what the member lets Blue read; the cards beside each answer are in `Cards.tsx`
- `src/features/adam` : the staged agent, and the flow from intent to evidence
- `src/features/blueprint` : the nine roles and the answers each one is offered
- `src/features/how` : the staged parts against a real build
- `src/lib`, `src/ui` : the clock, the store, sound, glyphs and avatars

The studio footage is free stock from one multi-camera shoot on Mixkit, compressed and served from the app.

### The Simulator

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
