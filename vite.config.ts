import { configDefaults, defineConfig } from 'vitest/config';

import { UNTESTED } from './coverage.untested.js';
import { searchReaders } from './search/testReaders.ts';
import { catalogue } from './vite.catalog.ts';
import { sitePolicy } from './vite.csp.ts';
import { fieldGuide } from './vite.guide.ts';
import { searchFiles } from './vite.search.ts';

export default defineConfig({
  // Served at https://histeclipse.limits.world/ (#240). Relative, so the build also works under
  // a path, as it once did at serroba.github.io/histeclipse/: the simulator lives at the
  // root and static pages link back to it with relative paths.
  base: './',
  // Writing the coverage report during development should not reload the simulator for each file.
  server: { watch: { ignored: ['**/coverage/**'] } },
  plugins: [searchFiles(), catalogue(), fieldGuide()],
  // The production preview, which the end-to-end suite tests, runs under the site's policy (#240).
  preview: { headers: { 'Content-Security-Policy': sitePolicy() } },
  // The galaxy build's worker (#2038) is a module, as the site's own are.
  worker: { format: 'es' },
  build: {
    rolldownOptions: { input: { index: 'index.html', comparison: 'compare/index.html' } },
    target: 'es2023',
    // check:bodies reads the maps before Pages moves them to a separate artifact (#1996).
    sourcemap: 'hidden',
    // three.js alone is ~500 kB minified (~140 kB gzipped); one chunk is fine for now.
    chunkSizeWarningLimit: 700,
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'e2e/**/*.unit.ts'],
          exclude: [...configDefaults.exclude, ...searchReaders],
        },
      },
      {
        extends: true,
        test: { name: 'search', include: searchReaders, globalSetup: './vitest.search.ts' },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'e2e/virtualDisplay.ts'],
      // Browser/WebGL glue the Playwright suite covers (#625): see coverage.untested.js.
      exclude: ['src/**/*.test.ts', ...UNTESTED],
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
    },
  },
});
