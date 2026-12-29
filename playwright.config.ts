import { defineConfig, devices } from '@playwright/test';

import type { DisplayOptions } from './e2e/support';

// With BASE_URL set (e.g. the live site, https://histeclipse.limits.world/) the suite tests that deployment.
// Without it, the suite builds the site and tests a local production preview.
const remoteBaseURL = process.env['BASE_URL'];
const localBaseURL = 'http://localhost:4173/';
const isCI = process.env['CI'] !== undefined;
const acceptance = process.env['E2E_SCOPE'] === 'acceptance';

/**
 * Against the live site, each browser says it is a test, so the site's analytics can tell the
 * suite from readers (#348). The device's own user agent stays in front, as sites read it.
 */
function device(name: string): (typeof devices)[string] {
  const profile = devices[name];
  if (profile === undefined) throw new Error(`No such device: ${name}`);
  return remoteBaseURL === undefined
    ? profile
    : { ...profile, userAgent: `${profile.userAgent} histeclipse-live-test` };
}

export const componentServer = {
  command: 'pnpm exec vite --config vite.components.config.ts',
  url: 'http://127.0.0.1:4174/e2e/components/sheet.html',
  reuseExistingServer: false,
};

export default defineConfig<DisplayOptions>({
  testDir: 'e2e',
  // The GPU checks, and the views compared between two builds (#628), have configs of their own.
  testIgnore: ['**/gpu/**', '**/views/**'],
  // Tests, not files, are shared out among workers and CI's shards: one long file (the smoke
  // tests) would otherwise keep a shard going long after the others.
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // A render on a busy machine (a full run's workers, or software WebGL) can take more than
  // the default 5 s; a check that fails still fails, only later (#306).
  expect: { timeout: remoteBaseURL === undefined ? 10_000 : 20_000 },
  // Twice Playwright's default. Against the live site each file comes over the network, often from
  // a cold edge (#1447). On CI's slower runners software WebGL held sound tests past 30 s, and
  // each needed a rerun (#2536). A passing test takes no longer.
  timeout: 60_000,
  reporter: isCI
    ? [
        ['github'],
        ['list'],
        ['html', { open: 'never' }],
        ['./e2e/timingReporter.ts'],
        // The nightly run against the live site lists what failed in one issue (#1447).
        ...(process.env['E2E_JSON'] === undefined
          ? []
          : [['json', { outputFile: process.env['E2E_JSON'] }] as const]),
      ]
    : remoteBaseURL === undefined && process.env['E2E_PHASES'] === '1'
      ? [['list'], ['./e2e/timingReporter.ts']]
      : 'list',
  use: {
    baseURL: remoteBaseURL ?? localBaseURL,
    // A trace copies the page's DOM before and after every step and keeps every response. On
    // software WebGL each copy waits for a busy page: a quarter of a test's time, which tipped
    // tests near their 30 s over it on slower runners. CI traces only a test's first retry,
    // after a failure; a local run, with no retries, keeps the trace of whatever failed.
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    // A first visit turns to the reader's time zone; UTC has no place, so the usual first view
    // holds wherever the suite runs. Scenarios about the time zone pick their own.
    timezoneId: 'UTC',
  },
  projects: [
    {
      name: 'desktop',
      ...(acceptance && { grep: /@acceptance/ }),
      use: { ...device('Desktop Chrome') },
    },
    // A Pixel 7's size, touch and user agent, at one pixel per point (#1963). On CI's software WebGL
    // its density of 2.625 draws each frame on about seven times the pixels, and walks ran out of
    // their 30 s waiting on frames. A file whose subject is drawing at the screen's density takes the
    // phone's own back with atPhoneDensity (e2e/support.ts).
    {
      name: 'mobile',
      ...(acceptance && { grep: /@mobile/ }),
      use: { ...device('Pixel 7'), deviceScaleFactor: 1 },
    },
    // Only two scheduling/wiring checks repeat at 120 Hz. Pace and edge cases run with
    // explicit frame timestamps in scheduledPlayback.test.ts, not whole spec files.
    {
      name: 'desktop-120hz',
      testMatch: /(history|playback)\.spec\.ts$/,
      grep: /playing history moves through the years and names the states that come and go|deep time plays at a pace, its speed following the part of time shown/,
      use: { ...device('Desktop Chrome'), refreshRate: 120 },
    },
  ],
  ...(remoteBaseURL === undefined && {
    webServer: [
      {
        command: 'node --experimental-strip-types --no-warnings e2e/preview.ts',
        url: localBaseURL,
        // CI sometimes spends the whole default minute building before preview starts.
        // This allowance is for startup only. Scenario and assertion limits stay unchanged.
        timeout: 120_000,
        // Never reuse a server that is already running: it may be serving an older build.
        reuseExistingServer: false,
      },
      componentServer,
    ],
  }),
});
