import { expect, it } from 'vitest';
import { readPhases, stepCosts } from './phases';

it('counts each API call inside a journey once, including nested assertions and setup', () => {
  const click = { category: 'pw:api', title: 'Click', duration: 4, steps: [] };
  expect(
    stepCosts([
      { category: 'hook', title: 'Before Hooks', duration: 40, steps: [click] },
      {
        category: 'test.step',
        title: 'Compare two years',
        duration: 52,
        steps: [
          { ...click, title: 'Navigate to "/"', duration: 9 },
          { ...click, title: 'page.reload', duration: 3 },
          { ...click, title: 'Wait for function', duration: 10 },
          { ...click, category: 'expect', duration: 22, steps: [click] },
          click,
          { ...click, duration: -1 },
        ],
      },
    ]),
  ).toEqual({ setupMs: 40, navigationMs: 12, actionMs: 4, waitMs: 10, assertionMs: 22 });
});

it('distinguishes absent readings, a single-page visit, and multiple document samples', () => {
  expect(readPhases(undefined)).toBeNull();
  expect(readPhases('{')).toBeNull();
  expect(readPhases('{"navigations":-1}')).toBeNull();
  expect(readPhases('{"navigations":1}')).toEqual({ navigations: 1 });
  const viewer = {
    samples: { 'viewer.boot': [70, 50] },
    taskMs: 130,
    scriptMs: 90,
    layoutMs: null,
    styleMs: 1,
  };
  const report = { navigations: 2, viewer };
  expect(readPhases(JSON.stringify(report))).toEqual(report);
  expect(
    readPhases(JSON.stringify({ navigations: 2, viewer: { ...viewer, taskMs: -1 } })),
  ).toBeNull();
  expect(
    readPhases(
      JSON.stringify({
        navigations: 2,
        viewer: { ...viewer, samples: { 'viewer.boot': ['oops'] } },
      }),
    ),
  ).toBeNull();
});
