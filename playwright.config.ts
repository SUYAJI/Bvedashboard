// Runs the built app in a real browser at the four widths every screen has to work at.
import { defineConfig } from '@playwright/test';

const PORT = 4173;
const WIDTHS = { phone: [390, 844], tablet: [820, 1180], laptop: [1440, 900], wide: [2560, 1440] } as const;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  projects: Object.entries(WIDTHS).map(([name, [width, height]]) => ({
    name,
    use: { browserName: 'chromium', viewport: { width, height } },
  })),
  webServer: { command: `vite preview --port ${PORT} --strictPort`, port: PORT },
});
