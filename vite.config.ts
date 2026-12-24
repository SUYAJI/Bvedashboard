import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
