# Blue Voice

A demonstration of a cooperation network for Portland, Oregon: what it would feel like to open it as a member of a pod, mid-cycle, with things waiting for you.

It opens on a boot sequence that brings up your agent, your perspective, your neighbourhood and Blue. Home shows the session that is live right now, the cards Blue has for you, the Portland cohort of 144 in its 12 pods, what the people around you are doing, and where the 90-day cycle stands. Each of Blue's cards is one signature on a flow that runs from intent to evidence, and credits are minted only when your pod co-signs.

The Studio is a live session of The Orchestrator Podcast. Four studio cameras are cut by a script, the room talks in the chat, and the hosts ask three things along the way: what you have, what would help, and whether you are in for the next 90 days. Your Blueprint DNA role decides how the question is put to you and which answers are offered. What you say is read out, the room replies, and it is saved to your perspective and waiting on Home when the session ends.

Eight portals open from Home, each a lens onto another place: the people around you, the city's pods from the air, a wheel where what you say becomes a token, the community's resources as a tree, the places being built, the exchange, and your own week. What you do in one is there in the others.

The Console is the same community seen from above, for the people who look after it, sponsor it or want to start one. Portland lies there at night on its real streets, asleep in blue, and wakes to gold where people help each other as the 90-day cycle plays. Its seven areas (Overview, Layers, Communities, Economics, Academy, Analytics and Settings) stand on that one map and share one line of time, and any part of the system can be taken away to see what the city loses.

Learn holds the series and the live episode, and its guided experiences teach the parts one at a time by having you do them: fill a pot from what neighbors already have, find your Blueprint DNA role in five choices, follow $100 through a chain store and then through three neighbors, and split a surplus that only stands once your pod signs it.

Underneath is an engine in two layers. `src/sim` is a deterministic model of a Portland cohort of 144, in twelve pods of twelve, where pairings, projects and a weekly tick change a shared world. `src/network` says that world the way the ADAM Layer would hold it: every member is an agent with their own key, everything they offer, promise or give is an expression they sign, and what they share sits in the neighbourhoods they have joined. The engine has its own tests and checks, and every screen reads from it.

This is a prototype in development. Nothing talks to a server, and everyone but you is written. “Under the surface”, on any card, shows the records and rules behind it.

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
- `test` : the rules of the network (below), the rules of the four experiences in the Ecosystem Simulator, Blue's scripts, and the whole broadcast played from the first second to after the end, once with nobody answering and once as a member who takes part
- `check` : the model, without a browser (Node 22 or later). The engine is deterministic and replays match, accounts balance to zero, every claim Blue makes matches the world it describes, and a traced week agrees with the engine
- `build` and `size` : a first visit to Home stays under 100 kB of compressed JavaScript and 30 kB of CSS, and every other screen adds at most 60 kB
- `e2e` : every screen opens, fits and passes the automated WCAG 2.2 AA checks at 390, 820, 1440 and 2560 pixels wide, a visitor's way through works, each experience is played to its end by mouse and keyboard, and every line of text laid over a photograph or glass is compared with the pixels behind it

## How it's built

The app is organised by feature. Each area is its own chunk with its styles beside it. The first screen loads alone, and the others are fetched once the browser is idle, so moving between them does not wait on the network.

- `src/app` : the routes, the page defaults, and what is shown in place of a screen that fails
- `src/identity` : the CACOON colours, type, glass, icons and top bar, and Blue's sphere, a WebGL 2 shader with a CSS sphere underneath it. `OnPhoto` is for words laid straight on a photograph : they measure what is behind them and turn white or ink to suit it
- `src/features/boot` : the boot sequence, and the three questions a new member is asked at the end of it : what do you have, what do you want, what is your project
- `src/features/me` : Blueprint DNA, the member's own page. Six modules read from what the member holds, the Economic Identity Test, their branch of the Resource Tree, and who may see each part
- `src/features/home` : Blue's conversation, the live card, the stream around the member and the cycle
- `src/features/studio` : `episode.ts` is the session written as data, `broadcast.ts` is a pure function from a time and the member's actions to everything on screen, and the components only draw what it returns. `session.ts` holds the one session every screen shares
- `src/features/fund` : the bucket a pod fills together
- `src/features/learn` : the series shelf, the page of one series, and the address of an episode. `catalog.ts` is the seven series written as data, and `connect.ts` is a pure function from a series and a member's Blueprint to what Blue says about it and where it sits on the shelf
- `src/features/play` : the Ecosystem Simulator. `catalog.ts` lists its experiences, `Experience.tsx` is the frame they share, and each one keeps its rules in a plain TypeScript file beside its component and loads on its own. `ground` draws the photograph an experience is played on, `weave` the threads between people and places, and `blue/play.ink` is everything Blue says
- `src/features/portals` : the eight portals. `portals.ts` lists them, `Lens.tsx` is the round glass each one is seen through, `enter.ts` opens it, and `PortalPage.tsx` is the frame they share
- `src/features/connections`, `networks`, `creator`, `resources`, `projects`, `market`, `focus` : one folder for each portal, with its page, its styles and its photographs. Where something is laid out by rule (people around the member, pods on the map, the tree) the rule is a plain function in its own file with its own test
- `src/features/console` : the Console. `stage` is the one WebGL 2 scene behind its seven areas (the city, the four floors, the country, the steps of the Academy and the pods' ridges), `panels` holds the words for each area, and `time.ts` is the line of time they share
- `src/features/blue` : the conversation with Blue. `script.ts` holds what Blue can answer, by role and by what the member lets Blue read
- `src/features/adam` : the staged agent, and the flow from intent to evidence
- `src/features/blueprint` : the nine roles and the answers each one is offered
- `src/features/trace` : “Under the surface”, the panel any card opens to show the records, links, spaces and credits behind it
- `src/show` : the page's side of the engine, and what is remembered about the member
- `src/lib`, `src/ui` : the store, sound, the runner for Blue's ink stories, and the small pieces screens share

The studio footage is free stock from one multi-camera shoot on Mixkit, compressed and served from the app.

The series covers are free photographs from Unsplash, cropped and served from the app : [the long table](https://unsplash.com/photos/a-group-of-people-sitting-at-a-long-table-s3CrWglL_Uw) by Patty Zavala, [the circle by the tree](https://unsplash.com/photos/a-group-of-people-sitting-around-a-tree-jtWOuLOVeC0) by Anderson Schmig, [the seedling](https://unsplash.com/photos/two-pairs-of-hands-planting-a-small-green-seedling-OQC1dP2fL80) by Hammilton Ojijo, [the fruit stall](https://unsplash.com/photos/fruit-market-stall-with-peaches-KTNHEnBqXWI) by Filiz Elaerts and [the garden beds](https://unsplash.com/photos/people-tending-to-community-garden-b7wzLHZJ8-A) by Zoshua Colah. The Sovereign AI cover is Blue's own sphere.

The simulator is played on four more : [the wood](https://unsplash.com/photos/an-aerial-view-of-a-forest-with-lots-of-trees-JHIIuNDfmo0) by Bernd Dittrich, [the town](https://unsplash.com/photos/aerial-view-of-colorful-autumn-trees-in-a-residential-neighborhood-_lz_LjJDMdc) by Einar H. Reynis, [the ferns](https://unsplash.com/photos/green-leaves-F6Da4r2x5to) by Daniil Silantev and [the delta](https://unsplash.com/photos/winding-green-channels-in-mangroves-OOiygaquXZs) by Curioso Photography.

The portals open onto six : [the birds at dusk](https://unsplash.com/photos/AGPkZMTeGwA) by Nastia Petruk, [the potter](https://unsplash.com/photos/y3W0CzO063w) by Earl Wilcox, [the valley in mist](https://unsplash.com/photos/c2XYbsz-8pM) by Richard Fullbrook, [the workshop window](https://unsplash.com/photos/XfpcUoV49MY) by Daniel Khilchenko, [the harvest](https://unsplash.com/photos/6bykmLxy-3Y) by Alexander Schimmeck and [the still water](https://unsplash.com/photos/PkhnagqXW8k) by Liang Chuang. Networks stands on Portland itself, from [The National Map](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) : orthoimagery by the USDA and USGS, in the public domain, graded for the app.

The Console's city is drawn from [OpenStreetMap](https://www.openstreetmap.org/copyright) : its streets, rivers and parks, © OpenStreetMap contributors, read from the vector tiles of [OpenFreeMap](https://openfreemap.org) and drawn once into two pictures the shaders light. The country at night is [Black Marble](https://earthobservatory.nasa.gov/features/NightLights) by NASA's Earth Observatory, from the 2016 VIIRS survey, in the public domain.

The eleven places : [the long table](https://unsplash.com/photos/s3CrWglL_Uw) by Patty Zavala, [the farmhouse](https://unsplash.com/photos/rwj1DFYXquI) by Ella Wimer, [the duplex](https://unsplash.com/photos/M4ohqomVYAA) by Zachary Keimig, [the shelves](https://unsplash.com/photos/kyhdmNAIypY) by Jez Timms, [the tool wall](https://unsplash.com/photos/QpTeO43IAvc) by Matilda Alloway, [the repair](https://unsplash.com/photos/Aw33UesQ7ok) by Community Archives of Belleville and Hastings County, [the studio](https://unsplash.com/photos/nFNlgMWofZM) by Julia Taubitz, [the playroom](https://unsplash.com/photos/S76pM9zZrAE) by Camila Mofsovich, [the heron](https://unsplash.com/photos/ShY2H_y6itc) by Jordan Heinz, [the view over Portland](https://unsplash.com/photos/6Ucss20ITes) by Jonni Lundy and [the cargo bikes](https://unsplash.com/photos/wU5Wzj7jsPQ) by Marek Lumi.

The things on the stall : [the plane](https://unsplash.com/photos/_YtDmIAj8O4) by Bailey Alexander, [the lamp](https://unsplash.com/photos/MTh1jiJsnr4) by Alexandr Popadin, [the toy shelf](https://unsplash.com/photos/F6RAIkyW39c) by Ashwin Tanjore, [the guitars](https://unsplash.com/photos/w1v--EClvQY) by Chris Bair, [the pickup](https://unsplash.com/photos/y-dwPbhcjSw) by Gary Sandoz, [the road](https://unsplash.com/photos/FFX9JL01eJk) by Ruben Hanssen, [the desk](https://unsplash.com/photos/6Oph8hLV3P0) by Lena Polishko, [the room](https://unsplash.com/photos/OZiflZqq0N0) by nine koepfer, [the mending](https://unsplash.com/photos/5ZQn_gWKvLE) by Elio Santos, [the wheel](https://unsplash.com/photos/rPG-sZpJHQA) by Ricardo IV Tamayo, [the tea table](https://unsplash.com/photos/aLTIoR4Gx50) by Alexandra Fernandes, [the starts](https://unsplash.com/photos/E2LU2TGohZ4) by Lucas, [the paint](https://unsplash.com/photos/dw5fYCa8kFs) by henry perks, [the vegetable box](https://unsplash.com/photos/OqXXSSPs4zw) by Skön Communication, [the spare parts](https://unsplash.com/photos/S1xZ5GmpdM8) by Pablo Martinez, [the saws](https://unsplash.com/photos/i_0c77gV5V0) by Nicolas Picard, [the table and chairs](https://unsplash.com/photos/ozDFb-HMi6w) by mindeurle lee, [the instruments](https://unsplash.com/photos/BjgTiZnyrIA) by zai Dan, [the books](https://unsplash.com/photos/ldmOpLJbEQ4) by Annie Spratt, [the hall](https://unsplash.com/photos/HENymppT1LA) by Andreas Conrad, [the barn workshop](https://unsplash.com/photos/msAWUyOKfJI) by Max Ho, [the truck](https://unsplash.com/photos/uW0osvm6VZg) by Marco Antonio Casique Reyes, [the bench at night](https://unsplash.com/photos/rgSLzr82Kd8) by Alex Gruber, [the laid table](https://unsplash.com/photos/0hAdietsUrE) by Nadia Valko, [the towels](https://unsplash.com/photos/J9InyUzNMaA) by Doan Anh and [the conversation](https://unsplash.com/photos/g86airJZ4Gs) by Priscilla Du Preez.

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

The same seed and actions always give the same world. Each person, project, and event draws from its own random stream every week, so comparing your choices against just watching is a fair comparison.

### The network

`src/network` is plain TypeScript too. It grows from the model one step at a time and never changes what has been said.

- `keys.ts` : an Ed25519 key for every agent, made with the browser's [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API), and a `did:key` identifier that is its public half
- `expression.ts` : expressions and links, each signed by its author. A change is a new revision that supersedes the last
- `languages.ts` : how the model's records are said, in the [Valueflows](https://www.valueflo.ws) vocabulary: intents, commitments and economic events
- `neighbourhood.ts` : pods, places and the cohort as shared perspectives that only their members can read
- `resource-tree.ts` : the Community Resource Tree. Every thing, skill, service and block of time is a token with one owner, nested by sector and kind. What a member asks for, their project and their economic identity are tokens too
- `credits.ts` : Community Credits as mutual credit, with a limit that follows trust
- `cycle.ts`, `engine.ts` : the 90-day cycle, and the engine a visitor runs, rebuilt from a seed and the steps taken. Every visitor starts on day 1, as the newest member of their pod
- `say.ts` : turns what a member types into an offer or a request the model can match
- `forecast.ts` : the whole cycle a week at a time, for the Console. Weeks that have gone by are kept as they turned, and the rest are run ahead on a copy. It can also run the ninety days again from the first without the Storehouse, the Cooperation Fund, Community Credits or the member
- `social-dna.ts` : the pod's rules as a [Prolog](https://en.wikipedia.org/wiki/Prolog) program, run by [Tau Prolog](http://tau-prolog.org). It decides the order of an agreement and who may give which kind of help to whom
- `intelligence.ts` : why Blue brings one match before another, with each reason's share of the score and the Resource Tokens it would draw on
- `synergy.ts`, `fuel.ts` : a question is passed along a [Graphology](https://graphology.github.io) graph of who knows whom, a [breadth-first search](https://en.wikipedia.org/wiki/Breadth-first_search) four hops deep. The asker stakes SynergyFuel, which is paid to the one who answers and the people who passed it on, or returned
- `holo.ts` : three members with the most devices hold each shared space, and are paid HoloFuel a day at a time for the bytes they hold
- `ai.ts` : the four Blue roles (Personal, Community, Innovator, Orchestrator) and what each can read. The member's Blue reads their own perspective and their pod, and only the parts they have left open
- `select/` : what each screen reads, gathered into one plain record in `select/view.ts`
- `worker.ts` : runs all of it in a [Web Worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API), off the page's own thread

Each rule is a test: an identifier never changes, an expression is never edited, both ends of every link exist, a neighbourhood is read only by its members, every token has exactly one owner, and credits always come to zero. So do both fuels: every unit staked or paid leaves one account and reaches another. The Prolog rules are checked against the model's own trust rules across every combination of trust, pod and kind of help, and a property test confirms no agreement can skip a step. The keys of the 144 are derived from the seed, so the same visit always gives the same signatures. A real member's key would be made on their own device.

### How the screens read it

No figure on Home, the episode, Blue's page or the funding bucket is written in the interface. The engine starts in a worker, beside the first frame and not ahead of it, and sends the page a view: the member, the cycle, the pod, what Blue has waiting, the stream, the gatherings, the bucket and the cohort's totals. `src/show/live.ts` holds the last view and nothing else of the engine.

Everything a visitor does is a step: saying yes to an invitation, answering a request, putting credits in a bucket, a typed answer in the session, an experience finished. The page posts the step to the worker, the engine applies it or refuses it, and a new view comes back. The save in the browser is the seed and the list of steps, so a return visit replays into the same world.

A day of the cycle goes by every twenty seconds while the page is in front, until day 90, and the strip at the foot of Home holds or releases it. Opening any address with `?hold` keeps the day still.

A browser without Ed25519 (before 2025 for Chromium) runs the same world with the same identifiers and no signatures.

### The member's Blueprint

Each answer a member gives about themselves is a step the engine applies, and each one mints a token they own. Something they have becomes an offer, and when its words name a skill the member holds that skill too, with the offer nested under it. A talent adds a skill, in the engine's word for it or the member's own. Something they want becomes a request and goes round the cohort as a question. A project adds what it is about to what the member cares about. Matching reads skills and interests, so every answer changes what Blue brings.

Privacy is the model's own : five fields, each shared with only the member, their pod or the cohort. Narrowing a field withdraws the copies of its links from the spaces left out, and the trace of any token shows where it is held now. Nothing that was said is edited.

### Learn

The shelf leads with the episode that is live, then what the member has started or put on their list, what Blue recommends, what is new, and the guided experiences. A recommendation is scored from the member's project, economic identity, talents and role, in that order of weight, and the strongest reason is the line on the card.

An episode has interaction points of three kinds. A quiz checks what was just said. A data point asks the member for something of their own, which becomes a token they hold. A social point is something the room decides or does together. They are written in `episode.ts` with their times, and `pointsAt` in `broadcast.ts` says which are ahead, open, done or gone by. The timeline in the episode seeks to any of them, and a series page links to each one by name with `?point=`.

### Ecosystem Simulator

Four short experiences, each played on a photograph taken from above. It starts under cold mist, and the ground comes back where the member does something : a [fragment shader](https://en.wikipedia.org/wiki/Shader#Pixel_shaders) keeps a small map of where it is awake, lets that spread along the detail of the photograph, and draws the colour from it. Without WebGL 2 the photograph is shown under a still mist.

- **Cooperation Builder** : eight people of the member's own pod, with skills read from the engine. Each needs what exactly one of the others can do. The member makes three introductions, and everyone who was helped goes on to help
- **Local Economy** : $100 at a chain store, then the same $100 through a town whose lines the member draws. A fifth leaves at every place, and the rest is followed from hand to hand until less than a dollar is moving
- **Blueprint DNA** : six gifts, of which any two make one of fifteen parts to play. It sets the member's role, and shows who in their pod brings the rest
- **Value Distribution** : a $10,000 surplus, four rings with a floor each, and a pod of twelve that has to sign the split

A thread between two people is a curve scored against everyone it is not for, so it goes around them. Blue's side is one [ink](https://www.inklestudios.com/ink/) story : the page names the moment, and the story has the line and often a question to ask back. Finishing one pays ten credits, once, and mints a token in the member's branch of the Resource Tree. Four more are listed and locked.

The names of the people in the studio open their network: what they hold, who they are tied to and how, and the shortest way from the member to them, all from the engine's own graph. The session is held once for the whole app, so it carries on while the member moves between the shelf, a series and the episode.

### The eight portals

A portal is a round lens on Home that another place is seen through. It opens with the [View Transitions API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) : the screen and photograph behind it are fetched first, then the lens grows from where it stands until it is the window. Without that API, or for someone who prefers less motion, it is a plain link. The same eight open from the top bar of any screen.

- **Learn** : the shelf above
- **Connections** : the member in the middle, the people they know around them, and past each of those the two people that person could best introduce. Asking for something sends a question through it, and the way it went lights up. An introduction only stands through somebody who knows both sides
- **Networks** : the twelve pods on an aerial photograph, each where its neighborhood is. `city.ts` turns latitude and longitude into a point on the [Web Mercator](https://en.wikipedia.org/wiki/Web_Mercator_projection) image and fits all twelve to any window. A thread between two pods is as thick as the number of people who know each other across it
- **Creator** : an offer, a request or a gathering in the member's own words. While they type, the engine applies the words to a copy of the world to find who they already fit. Posting mints the token. A gathering takes a real room at a time it is free, people from the pod sign up at once, and more do each week until it is held
- **Resources** : the Community Resource Tree drawn as a tree. A seeded branching rule grows a limb for each sector, as strong as what it holds, and hangs a leaf for every token somebody has shared with the member. Their own leaves are blue
- **Projects** : every place, its photograph in colour as high as it has been built. Inside, the mist over the place lifts with its progress, and what it is waiting for can be given : seats of an hour a week, things, and credits
- **Marketplace** : what people and places give for Community Credits, and what people are looking for. Hours are taken a few at a time and the rest stays open. A place that has not opened shows what it will offer, and leads to helping it open
- **Focus** : the one thing to do next, the week with what stands on each day, and the member's hours, lit where they are promised

The view every screen shares holds one line for each portal and nothing more. A portal's own reading (`src/network/select/pages.ts`) is made in the worker only while somebody is looking at it, and again after everything that changes the world.

### The Console

One scene stands behind all seven areas, so going from one to another moves the camera and never cuts. The line of time at the foot plays the cycle or can be dragged to any day. Days that have gone by are what happened, and the ones ahead are the engine run forward from today.

- **Overview** : the city, its twelve pods and the places being built. A ring closes as a place is built and turns gold when it opens, and an arc crosses the city on the day something is given
- **Layers** : the four parts of the 2025 console (Restore, Train, Reinvest, Power) as four floors of the same city, each with what the network holds on it
- **Communities** : up from Portland to the ten communities of the 2025 console, and which place in Portland each could start from
- **Economics** : what has moved, by kind, and the switches that take a part of the system away
- **Academy** : the four steps of an orchestrator, with all 144 people standing on the one they have reached
- **Analytics** : a ridge for every pod across the ninety days, the seven measures the model keeps, and what Blue reads in them
- **Settings** : sound, the passing of the days, what Blue may read, and the state of the network

Someone who prefers less motion gets the same scene standing still, drawn again when the day changes. Without WebGL 2 the map is a still picture and every figure is still there in words.

### Asking around

A need typed to Blue is sent round the cohort as a question. It moves through people who have agreed before, vouched for each other, worked together, share a pod, met at a gathering or were introduced. When it reaches someone who holds what was asked for, the Social DNA is asked whether that help may pass between those two people. If it may, Blue brings the introduction to Home with the way the question went; if it may not, or nobody holds it, the stake comes back and Blue says so. Other members' needs travel the same way, a few each day.

### Under the surface

Every card has the same button. It names what the card stands on (a post, an invitation, a gathering, a place, the member's credits) and the worker answers with a trace from `select/trace.ts`: the expressions that were said, newest first, with each revision; the links that tie them to people, and which perspectives and neighbourhoods hold a copy; who can read it, and whether the member is one of them; and the credit movements, with what every account in the cohort comes to. A match shows why Blue brought it. A question shows each hand it passed through and the fuel staked, paid and returned. Anything a rule decided shows the goal put to the Social DNA, whether it held, the same thing in words, and the lines of the program that decided it. Each signature shown is verified against the key its author's identifier names at the moment the panel opens, so a record changed after signing shows as not matching.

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
| [Tau Prolog](http://tau-prolog.org) | Runs the pod's Social DNA | ADAM writes Social DNA in Prolog, so the rules here are a real program that can be read and changed, not conditions buried in the interface |
| [Graphology](https://graphology.github.io) | The graph of who knows whom, and the search a question makes through it | A tested graph and shortest-path search, so only the rules of the question are written here |
| [OGL](https://github.com/oframe/ogl) | The WebGL 2 scene behind the Console | It handles the camera, buffers and draw calls in a few kilobytes, and leaves the shaders to be written here |
| [Valueflows](https://www.valueflo.ws) | The field names of everything said on the network | An open vocabulary for offers, promises and exchanges that the Holochain world already uses, so nothing had to be invented |
| [Vitest](https://vitest.dev) | Tests of the rules and scripts | Shares the app's build, so `.ink` files work in tests |
| [fast-check](https://fast-check.dev) | The rule that credits always come to zero | Tries the rule against seeds and sequences of moves nobody would think to write by hand |
| [Playwright](https://playwright.dev) with [axe-core](https://github.com/dequelabs/axe-core) | Every screen at four widths, with accessibility checks | Replaces checking each one by hand after every change |
| [Knip](https://knip.dev) and [Size Limit](https://github.com/ai/size-limit) | Unused code and download budgets | Neither can creep back without failing `verify` |

Two parts follow designs that already work elsewhere, without using their code: the bucket a pod fills together follows [Cobudget](https://cobudget.com), and the offers, requests and events around the member follow [Hylo](https://www.hylo.com).

The sphere's shader, the player controls, the icons, the sound and the glass are written for this app.
