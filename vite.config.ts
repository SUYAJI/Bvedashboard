import { Compiler } from 'inkjs/full';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';

/** Compiles .ink story files at build time, so only the small ink runtime ships to the browser. */
function ink(): Plugin {
  return {
    name: 'ink',
    transform(source, id) {
      if (!id.endsWith('.ink')) return null;
      const story = new Compiler(source).Compile();
      return { code: `export default ${JSON.stringify(story.ToJson())};`, map: null };
    },
  };
}

/**
 * Tau Prolog can also run in Node, and names the Node modules it would use there. A browser never
 * reaches those lines, so in the build each of them is an empty module and none is shipped.
 */
function absent(names: string[]): Plugin {
  const mark = '\0absent:';
  return {
    name: 'absent',
    apply: 'build',
    enforce: 'pre',
    resolveId: (id) => (names.includes(id) ? mark + id : null),
    load: (id) => (id.startsWith(mark) ? 'export default {};' : null),
  };
}

const NODE_ONLY = ['readline-sync', 'fs', 'path'];

export default defineConfig({
  plugins: [react(), ink(), absent(NODE_ONLY)],
  worker: {
    plugins: () => [absent(NODE_ONLY)],
  },
  build: {
    target: 'es2022',
    // Lists which files each screen loads, for the size budgets in .size-limit.js.
    manifest: true,
  },
  server: {
    port: 3000,
  },
});
