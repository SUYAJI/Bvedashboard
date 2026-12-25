# Blue Voice

A demonstration of a cooperation network for Portland, Oregon: what it would feel like to open it as a member of a pod, mid-cycle, with things waiting for you.

It opens on a boot sequence that brings up your agent, your perspective, your neighbourhood and Blue. Home shows the session that is live right now, the cards Blue has for you, the Portland cohort of 144 in its 12 pods, what the people around you are doing, and where the 90-day cycle stands. Each of Blue's cards is one signature on a flow that runs from intent to evidence, and credits are minted only when your pod co-signs.

The Studio is a live session of The Orchestrator Podcast. Four studio cameras are cut by a script, the room talks in the chat, and the hosts ask three things along the way: what you have, what would help, and whether you are in for the next 90 days. Your Blueprint DNA role decides how the question is put to you and which answers are offered. What you say is read out, the room replies, and it is saved to your perspective and waiting on Home when the session ends.

The Academy teaches the parts one at a time by having you do them: fill a pot from what neighbors already have, find your Blueprint DNA role in five choices, follow $100 through a chain store and then through three neighbors, and split a surplus that only stands once your pod signs it.

Underneath is an engine in two layers. `src/sim` is a deterministic model of a Portland cohort of 144, in twelve pods of twelve, where pairings, projects and a weekly tick change a shared world. `src/network` says that world the way the ADAM Layer would hold it: every member is an agent with their own key, everything they offer, promise or give is an expression they sign, and what they share sits in the neighbourhoods they have joined. The engine has its own tests and checks and is being connected to the screens.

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

The browser tests need Chromium once: `npx playwright install chromium`.

`npm run verify` runs everything below in order and has to pass before a push:

- `typecheck` and `lint` : strict TypeScript, ESLint with the React hooks and accessibility rules, and formatting
- `unused` : no unused files, exports or packages
- `test` : the rules of the network (below), the rules of the Academy experiences, Blue's scripts, and the whole broadcast played from the first second to after the end, once with nobody answering and once as a member who takes part
- `check` : the model, without a browser (Node 22 or later). The engine is deterministic and replays match, accounts balance to zero, every claim Blue makes matches the world it describes, and a traced week agrees with the engine
- `build` and `size` : a first visit to Home stays under 100 kB of compressed JavaScript and 30 kB of CSS, and every other screen adds at most 60 kB
- `e2e` : every screen opens, fits and passes the automated WCAG 2.2 AA checks at 390, 820, 1440 and 2560 pixels wide, a visitor's way through works, and every line of text laid over a photograph or glass is compared with the pixels behind it

## How it's built

The app is organised by feature. Each area is its own chunk that loads when it is opened, with its styles beside it.

- `src/app` : the routes and the page defaults
- `src/identity` : the CACOON colours, type, glass, icons and top bar, and Blue's sphere, a WebGL 2 shader with a CSS sphere underneath it. `OnPhoto` is for words laid straight on a photograph : they measure what is behind them and turn white or ink to suit it
- `src/features/boot` : the boot sequence
- `src/features/home` : Blue's conversation, the live card, the stream around the member and the cycle
- `src/features/studio` : `episode.ts` is the session written as data, `broadcast.ts` is a pure function from a time and the member's actions to everything on screen, and the components only draw what it returns. `session.ts` holds the one session every screen shares
- `src/features/fund` : the bucket a pod fills together
- `src/features/academy` : four guided experiences (Stone Soup, Find your role, Where a dollar goes, Split a surplus). Each keeps its rules in a plain TypeScript file beside its component, and each loads only when opened
- `src/features/blue` : the conversation with Blue. `script.ts` holds what Blue can answer, by role and by what the member lets Blue read
- `src/features/adam` : the staged agent, and the flow from intent to evidence
- `src/features/blueprint` : the nine roles and the answers each one is offered
- `src/features/trace` : “Under the surface”, the panel any card opens to show the records, links, spaces and credits behind it
- `src/show` : what is remembered about the member, and the frame around the lessons and the How page
- `src/lib`, `src/ui` : the store, sound, glyphs and avatars

The studio footage is free stock from one multi-camera shoot on Mixkit, compressed and served from the app.

### The model

The simulation lives in `src/sim`, in plain TypeScript: one world object, `applyAction`, and a weekly `tick`.

- `world/portland.ts` : neighborhoods, organizations, spaces, and projects
- `world/generate.ts` : the seeded population and their postings
- `match.ts` : scoring, with the reason behind each factor
- `engine.ts` : actions and the weekly tick
- `metrics.ts` : neighborhood stats, the cooperation graph, and circulation
- `trace.ts` : one week of one place, with every input and result
- `blue.ts` : Blue's answers
- `assumptions.ts` : every number the model uses, with the reason for it
- `store.ts` : the save is a seed plus a list of actions, and the world is always rebuilt from them

The same seed and actions always give the same world. Each person, project, and event draws from its own random stream every week, so comparing your choices against just watching is a fair comparison.

### The network

`src/network` is plain TypeScript too. It grows from the model one step at a time and never changes what has been said.

- `keys.ts` : an Ed25519 key for every agent, made with the browser's [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API), and a `did:key` identifier that is its public half
- `expression.ts` : expressions and links, each signed by its author. A change is a new revision that supersedes the last
- `languages.ts` : how the model's records are said, in the [Valueflows](https://www.valueflo.ws) vocabulary: intents, commitments and economic events
- `neighbourhood.ts` : pods, places and the cohort as shared perspectives that only their members can read
- `resource-tree.ts` : the Community Resource Tree. Every thing, skill, service and block of time is a token with one owner, nested by sector and kind
- `credits.ts` : Community Credits as mutual credit, with a limit that follows trust
- `cycle.ts`, `engine.ts` : the 90-day cycle, and the engine a visitor runs, rebuilt from a seed and the steps taken. Every visitor starts on day 1, as the newest member of their pod
- `say.ts` : turns what a member types into an offer or a request the model can match
- `select/` : what each screen reads, gathered into one plain record in `select/view.ts`
- `worker.ts` : runs all of it in a [Web Worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API), off the page's own thread

Each rule is a test: an identifier never changes, an expression is never edited, both ends of every link exist, a neighbourhood is read only by its members, every token has exactly one owner, and credits always come to zero. The keys of the 144 are derived from the seed, so the same visit always gives the same signatures. A real member's key would be made on their own device.

### How the screens read it

No figure on Home, the episode, Blue's page or the funding bucket is written in the interface. The engine starts in a worker, beside the first frame and not ahead of it, and sends the page a view: the member, the cycle, the pod, what Blue has waiting, the stream, the gatherings, the bucket and the cohort's totals. `src/show/live.ts` holds the last view and nothing else of the engine.

Everything a visitor does is a step: saying yes to an invitation, answering a request, putting credits in a bucket, a typed answer in the session, a lesson finished. The page posts the step to the worker, the engine applies it or refuses it, and a new view comes back. The save in the browser is the seed and the list of steps, so a return visit replays into the same world.

A day of the cycle goes by every twenty seconds while the page is in front, until day 90, and the strip at the foot of Home holds or releases it. Opening any address with `?hold` keeps the day still.

A browser without Ed25519 (before 2025 for Chromium) runs the same world with the same identifiers and no signatures.

### Under the surface

Every card has the same button. It names what the card stands on (a post, an invitation, a gathering, a place, the member's credits) and the worker answers with a trace from `select/trace.ts`: the expressions that were said, newest first, with each revision; the links that tie them to people, and which perspectives and neighbourhoods hold a copy; who can read it, and whether the member is one of them; and the credit movements, with what every account in the cohort comes to. Each signature shown is verified against the key its author's identifier names at the moment the panel opens, so a record changed after signing shows as not matching.

What the member has just done is said the same day. What a week's turn produced is said on its own day of that week.

The panel is one native `<dialog>`, loaded the first time it is opened. It traps focus, closes on Escape and hands focus back to the card.

## Built with

Something is added here when the app needs it and it does the job better than writing it by hand.

| | What it does here | Why |
|---|---|---|
| [React](https://react.dev) and [React Router](https://reactrouter.com) | The screens and the addresses they live at | Every screen can be linked to and loads by itself |
| [Vite](https://vite.dev) and [TypeScript](https://www.typescriptlang.org) | The build, and types across the app and the model | One quick build for both, with the model running as it is in Node |
| [ink](https://www.inklestudios.com/ink/), through [inkjs](https://github.com/y-lohse/inkjs) | Blue's conversation on Home | A branching conversation stays readable as text. It is compiled at build time, so only the player ships, after the first paint |
| [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) | Text | Served from the app through [Fontsource](https://fontsource.org), so nothing is asked of another server |
| [Valueflows](https://www.valueflo.ws) | The field names of everything said on the network | An open vocabulary for offers, promises and exchanges that the Holochain world already uses, so nothing had to be invented |
| [Vitest](https://vitest.dev) | Tests of the rules and scripts | Shares the app's build, so `.ink` files work in tests |
| [fast-check](https://fast-check.dev) | The rule that credits always come to zero | Tries the rule against seeds and sequences of moves nobody would think to write by hand |
| [Playwright](https://playwright.dev) with [axe-core](https://github.com/dequelabs/axe-core) | Every screen at four widths, with accessibility checks | Replaces checking each one by hand after every change |
| [Knip](https://knip.dev) and [Size Limit](https://github.com/ai/size-limit) | Unused code and download budgets | Neither can creep back without failing `verify` |

Two parts follow designs that already work elsewhere, without using their code: the bucket a pod fills together follows [Cobudget](https://cobudget.com), and the offers, requests and events around the member follow [Hylo](https://www.hylo.com).

The sphere's shader, the player controls, the icons, the sound and the glass are written for this app.
