import { defineConfig } from 'vite';

/** Test-only source fixtures: no application startup or model downloads. */
export default defineConfig({
  // The Playwright fixture server must not replace the running simulator’s prebundled modules.
  cacheDir: 'node_modules/.vite-components',
  optimizeDeps: { entries: ['e2e/components/sheet.html'] },
  server: { host: '127.0.0.1', port: 4174, strictPort: true },
});
