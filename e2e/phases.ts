/** Keep labels and URLs out of timing artifacts. The actions can overlap each other. */
import type { TestStep } from '@playwright/test/reporter';
import type { Page } from '@playwright/test';
import { installProbe, type Probe } from './perf/probe';

interface Step extends Pick<TestStep, 'category' | 'duration' | 'title'> {
  steps: readonly Step[];
}

interface StepCosts {
  setupMs: number;
  navigationMs: number;
  actionMs: number;
  waitMs: number;
  assertionMs: number;
}

export function stepCosts(steps: readonly Step[]): StepCosts {
  const cost = { setupMs: 0, navigationMs: 0, actionMs: 0, waitMs: 0, assertionMs: 0 };
  function add(step: Step): void {
    const ms = Math.max(0, step.duration);
    // Count an expectation (including polling) or hook only once, even with nested API calls.
    if (step.category === 'hook' && step.title === 'Before Hooks') cost.setupMs += ms;
    else if (step.category === 'expect') cost.assertionMs += ms;
    else if (step.category === 'pw:api') {
      if (
        /^(?:Navigate|Reload|Go back|Go forward|page\.(?:goto|reload|goBack|goForward))\b/i.test(
          step.title,
        )
      )
        cost.navigationMs += ms;
      else if (/^(?:Wait|\w+\.waitFor)/i.test(step.title)) cost.waitMs += ms;
      else cost.actionMs += ms;
    } else step.steps.forEach(add);
  }
  steps.forEach(add);
  return cost;
}

export const phaseAnnotation = 'viewer-phases-v1';
export const profiling = process.env['E2E_PHASES'] === '1' && process.env['BASE_URL'] === undefined;

const sampleKey =
  /^viewer\.(boot|catalogues|globe|firstFrame|draw|features|fetch|frames|drawCalls|longFrames|blockingMs|activate\.[\w-]+)$/;
interface Viewer {
  samples: Record<string, number[]>;
  taskMs: number | null;
  scriptMs: number | null;
  layoutMs: number | null;
  styleMs: number | null;
}

/** Browser main-thread time in the primary tab. Durations overlap the Playwright steps. */
export async function profileViewer(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  const samples: Record<string, number[]> = {};
  await page.exposeFunction('reportViewerTimes', (entries: [string, number][]) => {
    for (const [key, value] of entries) {
      if (sampleKey.test(key) && Number.isFinite(value) && value >= 0)
        (samples[key] ??= []).push(Math.round(value));
    }
  });
  // Report completed measures as they arrive. A navigation can discard pagehide messages.
  await page.addInitScript(installProbe);
  await page.addInitScript(() => {
    if (window !== window.top) return;
    const report = Reflect.get(window, 'reportViewerTimes') as (
      rows: [string, number][],
    ) => Promise<void>;
    const flush = () => {
      const { draws, frameTimes, longFrames } = (
        Reflect.get(window, '__renderingProbe') as Probe
      ).take();
      return report([
        ['viewer.frames', frameTimes.length],
        ['viewer.drawCalls', Object.values(draws).reduce((sum, n) => sum + n, 0)],
        ['viewer.longFrames', longFrames.count],
        ['viewer.blockingMs', longFrames.blockingMs],
      ]);
    };
    new PerformanceObserver((list) => {
      const entries: [string, number][] = [];
      for (const item of list.getEntries()) {
        if (item.entryType === 'measure' && item.name.startsWith('viewer.'))
          entries.push([item.name, item.duration]);
        else if ((item as PerformanceResourceTiming).initiatorType === 'fetch')
          entries.push(['viewer.fetch', item.duration]);
      }
      if (entries.length > 0) void report(entries);
      if (entries.some(([key]) => key === 'viewer.firstFrame')) void flush();
    }).observe({ entryTypes: ['measure', 'resource'] });
    Object.defineProperty(window, 'flushViewerTimes', { value: flush });
    window.addEventListener('pagehide', () => void flush(), { once: true });
  });
  return async (): Promise<Viewer> => {
    await page
      .evaluate(() =>
        (Reflect.get(window, 'flushViewerTimes') as (() => Promise<void>) | undefined)?.(),
      )
      .catch(() => undefined);
    const result = await session.send('Performance.getMetrics').catch(() => null);
    function metric(name: string) {
      const value = result?.metrics.find((metric) => metric.name === name)?.value;
      return value === undefined ? null : Math.round(value * 1000);
    }
    return {
      samples,
      taskMs: metric('TaskDuration'),
      scriptMs: metric('ScriptDuration'),
      layoutMs: metric('LayoutDuration'),
      styleMs: metric('RecalcStyleDuration'),
    };
  };
}

interface Profile {
  navigations: number;
  viewer?: Viewer;
}

export function readPhases(raw: string | undefined): Profile | null {
  if (raw === undefined) return null;
  try {
    const data = JSON.parse(raw) as Profile;
    if (!Number.isSafeInteger(data.navigations) || data.navigations < 0) return null;
    const viewer = data.viewer;
    if (viewer === undefined) return { navigations: data.navigations };
    const { taskMs, scriptMs, layoutMs, styleMs, samples } = viewer;
    if (
      ![taskMs, scriptMs, layoutMs, styleMs].every(
        (ms) => ms === null || (Number.isFinite(ms) && ms >= 0),
      )
    )
      return null;
    if (
      !Object.entries(samples).every(
        ([key, values]) =>
          sampleKey.test(key) &&
          Array.isArray(values) &&
          values.every((ms) => Number.isFinite(ms) && ms >= 0),
      )
    )
      return null;
    return {
      navigations: data.navigations,
      viewer: { taskMs, scriptMs, layoutMs, styleMs, samples },
    };
  } catch {
    return null;
  }
}
