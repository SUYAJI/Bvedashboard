// Download budgets, compressed. The files behind each screen come from Vite's build manifest, so the
// list follows the code.
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const ENTRY = 'index.html';
const HOME = 'src/features/home/Home.tsx';

/** Every chunk a module needs before it can run. */
function chunks(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const next of manifest[key].imports ?? []) chunks(next, seen);
  return seen;
}

const js = (keys) => [...keys].map((key) => `dist/${manifest[key].file}`);
const css = (keys) =>
  [...new Set([...keys].flatMap((key) => manifest[key].css ?? []))].map((f) => `dist/${f}`);

const entry = chunks(ENTRY);
const firstVisit = new Set([...entry, ...chunks(HOME)]);
const later = Object.keys(manifest).filter((key) => manifest[key].isDynamicEntry);

export default [
  { name: 'First visit to Home, scripts', path: js(firstVisit), limit: '100 kB', gzip: true },
  { name: 'First visit to Home, styles', path: css(firstVisit), limit: '30 kB', gzip: true },
  {
    name: 'The engine, loaded in its own thread',
    path: 'dist/assets/worker-*.js',
    limit: '140 kB',
    gzip: true,
  },
  ...later.map((key) => ({
    name: `${key.replace('src/', '')}, on top of the shared code`,
    path: js([...chunks(key)].filter((chunk) => !entry.has(chunk))),
    limit: '60 kB',
    gzip: true,
  })),
];
