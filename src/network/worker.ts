// The engine runs here, off the page's own thread, so starting it and passing a day never hold up
// what the member is looking at. The page asks; this answers with the save that rebuilds the
// world and then the view the screens show.
import { replay, step, type Engine, type Step } from './engine.ts';
import { selectPage, type AnyPage, type PageAsk } from './select/pages.ts';
import { selectTrace, type Trace } from './select/trace.ts';
import { selectView, type Asides, type View } from './select/view.ts';

export interface Save {
  seed?: number;
  steps: Step[];
}

export type Ask =
  /** Start, from a save if there is one. */
  | { type: 'open'; save: Save | null; asides: Asides }
  /** Take steps in order. It stops at the first one the world refuses. */
  | { type: 'take'; id: number; steps: Step[]; asides: Asides }
  /** Look again: something the screen remembers has changed. */
  | { type: 'look'; asides: Asides }
  /** What is under the surface of one card. */
  | { type: 'trace'; id: number; subject: string }
  /** The portal the member is looking at, read now and again after everything that changes the world. */
  | { type: 'watch'; page: PageAsk | null };

export type Tell =
  /** What rebuilds the world as it now is. Sent before the world is shown, so leaving loses nothing. */
  | { type: 'save'; save: Required<Save> }
  | { type: 'view'; id?: number; ok: boolean; view: View }
  | { type: 'trace'; id: number; trace: Trace | null }
  | { type: 'page'; ask: PageAsk; page: AnyPage }
  | { type: 'failed'; reason: string };

let engine: Engine | null = null;
let watched: PageAsk | null = null;
let line: Promise<void> = Promise.resolve();

const tell = (message: Tell) => postMessage(message);

function showPage() {
  if (engine && watched) tell({ type: 'page', ask: watched, page: selectPage(engine, watched) });
}

function show(asides: Asides, ok = true, id?: number) {
  if (!engine) return;
  tell({ type: 'save', save: { seed: engine.seed, steps: engine.steps } });
  showPage();
  tell({ type: 'view', id, ok, view: selectView(engine, asides) });
}

async function open(save: Save | null) {
  try {
    return await replay(save?.seed, save?.steps ?? []);
  } catch {
    // A save from an earlier build may name things this one does not have. Start again.
    return replay(undefined, []);
  }
}

async function answer(ask: Ask) {
  if (ask.type === 'watch') {
    watched = ask.page;
    return showPage();
  }
  if (ask.type === 'open') {
    engine = await open(ask.save);
    return show(ask.asides);
  }
  if (!engine) return;
  if (ask.type === 'look') return show(ask.asides);
  if (ask.type === 'trace') {
    return tell({ type: 'trace', id: ask.id, trace: await selectTrace(engine, ask.subject) });
  }
  let ok = true;
  for (const next of ask.steps) {
    const after = await step(engine, next);
    if (after === engine) {
      ok = false;
      break;
    }
    engine = after;
  }
  show(ask.asides, ok, ask.id);
}

addEventListener('message', (event: MessageEvent<Ask>) => {
  line = line
    .then(() => answer(event.data))
    .catch((error: unknown) =>
      tell({ type: 'failed', reason: error instanceof Error ? error.message : String(error) }),
    );
});
