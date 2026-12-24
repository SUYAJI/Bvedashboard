# Origins

Blue Voice gives a working form to a framework Michkael Baker of Blue Voice Enterprises wrote in 2018 for a community platform called CACOON. This page lists what comes from that framework and what I added when I built the simulation.

## From the 2018 framework

In September 2018, Michkael sent me a 13-page document of user stories and UX ideas for CACOON. It describes what the platform should do for people rather than how it should compute anything. The ideas the simulation takes from it:

- **Resource exchange** : people say what they have and what they want, and the platform connects them.
- **Matching by preferences and constraints** : connections respect each person's time, budget, and location.
- **Blue**, an assistant with four jobs: schedule, budget, mentor, and match.
- **Community projects** that people can join and contribute to.
- **The Storehouse Foundation**, a shared source of basic needs.
- **Local pods**, small groups of neighbors within the wider network.
- **Analytics of individual choices**, so people can see what their decisions add up to.
- **User-controlled visibility** : each person decides what others can see about them.
- **Nine portals** : learning, connecting, community programs, enhancing life experiences, managing resources, creating projects, showcasing projects, analytics, and personal data privacy.

## What I added

**The setting**

- A version of Portland with its own neighborhoods, organizations, spaces, and projects.
- A seeded population with generated needs and offers.

**The rules**

- **Match scoring** : every possible pairing is scored on five weighted factors: fit of skills, items, or tags (40%), nearness (25%), schedule overlap (15%), budget (10%), and amount (10%). Each match shows its factors.
- **Production** : a running place produces each week in proportion to its scarcest input and pauses when any input falls below a quarter.
- **Shadow prices** : hours, goods, and money go on one comparison scale using nominal values. They're for comparing, not wages or market prices.
- **Momentum** : the chance that a neighbor joins a project rises as the project visibly moves forward.
- **Common random numbers** : each person, project, and event draws from its own random stream each week, so different futures share the same luck and can be compared.
- **Replay** : the save is a seed and a list of actions, so the world can be replayed with and without your choices.

**The systems built on top**

- **Visibility levels** : each person sets who can see their needs, skills, location, and budget (only me, my pod, or the whole network). Matching, proposals, and every list follow these settings, so a hidden need can't be answered and hidden skills can't be invited.
- **Trust**, earned by vouching and kept promises, which gates housing, care work, and larger pledges.
- **Community Credits**, a time-bank record of contribution with a starting line of credit and a slow fade above a working buffer.
- **The Cooperation Fund**, pooled dues allocated each month by a panel of seven members drawn by lot, with a reserve floor.
- **The Storehouse economy**, with bulk buying, pooled stock, spoilage, and tools returned after building.
- **Blue's explanations** : each claim is labeled as an observation, an assumption, a suggestion, or uncertain, and can be traced back to the world it describes.

Every number the model uses is listed with its reason in `src/sim/assumptions.ts`.

## How they connect

| From the framework | In the simulation |
|---|---|
| Resource exchange | Postings of needs and offers, proposals, and completed exchanges |
| Matching by preferences and constraints | Five-factor scoring with visible reasons, limited by visibility and trust |
| Blue's four jobs | Answers in `src/sim/blue.ts`, each with traceable evidence |
| Community projects | Stages, crews, readiness, production, condition, and running costs |
| Storehouse Foundation | The Storehouse as pooled stock and a bulk buyer |
| Local pods | Pods as a boundary for visibility and trust |
| User-controlled visibility | Three visibility levels per field, applied in matching and proposals |
| Analytics of individual choices | Personal contribution totals and the comparison with just watching |

## Earlier versions

This repository started as the dashboard prototype I designed for Blue Voice in late 2025, which is still in the commit history. The simulation replaced it and kept the idea of sharing surplus between places. The simulation's own pages have since given way to the current screens, and its model carries on in `src/sim`.
