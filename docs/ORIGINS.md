# Origins

Blue Voice is an independent 2026 simulation by Sky Fuzell-Casey. It gives a working form to a
conceptual framework written by Michkael Baker of Blue Voice Enterprises in 2018. It was not
commissioned by Blue Voice Enterprises and is not a client deliverable.

This document separates what came from the 2018 framework from what was designed and built in 2026.

## The 2018 framework

In September 2018, Sky received a 13-page document of user stories and UX ideas for CACOON from
Michkael Baker. The document is a conceptual brief. It describes what the platform should do for people, not how it should compute
anything. It is kept privately as a historical reference and is not included in this repository.

The ideas this simulation takes from it:

- **Resource exchange.** People say what they have and what they want, and the platform connects
  the two.
- **Matching by individual preferences and constraints.** Connections should respect each person's
  circumstances, such as time, budget, and location.
- **Blue, an assistant with four jobs:** schedule, budget, mentor, and match.
- **Community projects** that people can join and contribute to.
- **The Storehouse Foundation**, a shared source of basic needs.
- **Local pods**, small groups of neighbors within the wider network.
- **Analytics of individual choices**, so people can see what their decisions add up to.
- **User-controlled data visibility.** Each person decides what others can see about them.
- **Nine portals** that organize the experience: learning, connecting, community programs,
  enhancing life experiences, managing resources, creating projects, showcasing projects,
  analytics, and personal data privacy.

## The 2026 simulation

Everything below was designed and implemented independently in 2026. None of it reconstructs
formulas, data, or software from Blue Voice Enterprises. The framework names the ideas; the rules
that make them run are new.

**Setting and population**

- A fictional Portland, Oregon, with curated neighborhoods, organizations, spaces, and projects.
- A seeded, invented population with generated needs and offers.

**Mathematical rules**

- **Match scoring.** Every possible pairing is scored on five weighted factors: fit of skills,
  items, or tags (40%), nearness (25%), schedule overlap (15%), budget (10%), and amount (10%).
  Each match shows its factors.
- **Production.** A running place produces each week in proportion to its scarcest input and
  pauses below a quarter of any input.
- **Shadow prices.** Hours, goods, and money are placed on one comparison scale using nominal
  values. They are estimates for comparison, not wages or market prices.
- **Momentum.** The chance that a neighbor joins a project rises with the project's visible
  progress.
- **Common random numbers.** Each person, project, and event draws from its own random stream per
  week, so alternative futures share the same luck and can be compared fairly.
- **Counterfactual replay.** The saved state is a seed and a list of actions, so the world can be
  replayed with and without a visitor's choices.

**Design proposals**

- **Visibility rules**, the 2026 implementation of the framework's user-controlled visibility. Each
  person sets who can see their needs, skills, location, and budget: only me, my pod, or the whole
  network. Matching, proposals, and every list obey these settings, so a hidden need cannot be
  answered and hidden skills cannot be invited. The three levels and their effects on matching are
  2026 design decisions.
- **Trust levels** earned by vouching and kept promises, which gate housing, care work, and larger
  pledges.
- **Community Credits**, a time-bank record of contribution with a starting line of credit and a
  slow fade above a working buffer.
- **The Cooperation Fund**, pooled dues allocated monthly by a panel of seven members drawn by lot,
  with a reserve floor.
- **A Storehouse economy** with bulk purchasing, pooled stock, spoilage, and tools returned after
  building.
- **Explained answers.** Blue labels each claim as an observation, an assumption, a suggestion, or
  uncertain, and every claim can be traced back to the world it describes.

Every number the model uses is listed with its reason in `src/sim/assumptions.ts` and shown in the
application. They are exploratory values for a demonstration, not validated economics.

## How the two relate

| 2018 framework idea | 2026 implementation |
|---|---|
| Resource exchange | Postings of needs and offers, proposals, and completed exchanges |
| Matching by preferences and constraints | Five-factor scoring with visible reasons, limited by visibility and trust |
| Blue's four jobs | Computed answers in `src/sim/blue.ts`, each with traceable evidence |
| Community projects | Stages, crews, readiness, production, condition, and running costs |
| Storehouse Foundation | The Storehouse as a pooled stock and bulk buyer |
| Local pods | Pods as a visibility and trust boundary |
| User-controlled data visibility | Three visibility levels per field, enforced in matching and proposals |
| Analytics of individual choices | Personal contribution totals and the counterfactual comparison |

## Earlier history

A first dashboard prototype, generated in Figma Make in November 2025, is preserved in this
repository's commit history. The November 2026 rebuild replaced it. Three instructional pieces and
the idea of sharing surplus between places were kept from it.
