import { Compiler } from 'inkjs/full';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';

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
  plugins: [react(), tailwindcss(), ink()],
  build: {
    target: 'esnext',
    outDir: 'dist',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            /[\\/]node_modules[\\/](recharts|d3-[a-z-]+|victory-vendor|internmap|delaunator|robust-predicates|react-smooth|recharts-scale|fast-equals|decimal\.js-light|eventemitter3|lodash)[\\/]/.test(
              id,
            )
          )
            return 'vendor-charts';
          if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) return 'vendor-three';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 3000,
  },
});
