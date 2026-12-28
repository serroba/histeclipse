import { expect, it } from 'vitest';
import { summarize } from './summary';

function visit(ms: number, scriptMs: number | null, activeCpuSamples: number | null = null) {
  const phase = {
    ms,
    taskMs: 13,
    scriptMs,
    layoutMs: 2,
    styleMs: 1,
    draws: { globe: 3, sky: 5 },
  };
  return {
    active: phase,
    activeCpuSamples,
    settle: { ...phase, ms: 500, quiet: ms < 100 },
    rest: { ...phase, ms: 2000, draws: {} },
  };
}

it('keeps the first profiled action separate from warm medians for each phase', () => {
  const report = summarize([visit(300, 20, 917), visit(80, 8), visit(110, 7), visit(70, 10)]);
  expect(report).toMatchObject({
    schemaVersion: 1,
    sampleCount: 4,
    firstVisit: { samples: 1, activeCpuSamples: 917, active: { elapsedMs: 300, mainScriptMs: 20 } },
    warmVisits: {
      samples: 3,
      settled: 2,
      active: {
        elapsedMs: 80,
        mainTaskMs: 13,
        mainScriptMs: 8,
        webglDraws: 8,
        layoutMs: 2,
        styleMs: 1,
      },
      settle: { elapsedMs: 500 },
      rest: { elapsedMs: 2000, webglDraws: 0 },
    },
  });
  expect(report.unmeasured).toContain('worker CPU');
  expect(report.unmeasured).toContain('GPU time');
});

it('distinguishes a missing counter or profile from measured zero', () => {
  const sample = visit(80, 0);
  const report = summarize([sample, sample, visit(90, null)]);
  expect(report.firstVisit.activeCpuSamples).toBeNull();
  expect(report.firstVisit.active.mainScriptMs).toBe(0);
  expect(report.warmVisits?.active).toMatchObject({ elapsedMs: 85, mainScriptMs: null });
  expect(summarize([sample]).warmVisits).toBeNull();
  expect(() => summarize([])).toThrow(/at least one/);
});
