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

export default defineConfig({
  plugins: [react(), ink()],
  build: {
    target: 'es2022',
    // Lists which files each screen loads, for the size budgets in .size-limit.js.
    manifest: true,
  },
  server: {
    port: 3000,
  },
});
