import { it, expect } from 'vitest';
import { timings, type Mark } from './galaxyProbe';

function events(...names: string[]): Mark[] {
  return names.map((name, index) => ({
    name: 'm51:' + name,
    pid: 1,
    tid: 2,
    ts: index * 1000,
    tts: index * 500,
  }));
}

const cold = events(
  'start',
  'request',
  'loaded',
  'lookup',
  'decode',
  'prepare',
  'zoom',
  'store',
  'post',
  'detached:4096',
  'received',
  'landed',
  'frame',
);
const warm = events(
  'start',
  'zoom',
  'request',
  'loaded',
  'lookup',
  'post',
  'detached:4096',
  'received',
  'landed',
  'frame',
);

it('separates worker CPU, elapsed preparation, work after zoom and handoff', () => {
  expect(timings(cold, 'miss')).toMatchObject({
    visitMs: 12,
    zoomMs: 6,
    zoomMainCpuMs: 3,
    afterLandingMs: 1,
    loadMs: 1,
    hashMs: 1,
    lookupMs: 1,
    decodeMs: 1,
    prepareMs: 2,
    prepareCpuMs: 1,
    prepareAfterZoomMs: 1,
    storeMs: 1,
    handoffMs: 2,
    transferBytes: 4096,
    afterReplyMs: 2,
  });
});

it('does not infer CPU from elapsed time, another thread, or a hit', () => {
  expect(
    timings(
      cold.map(({ ts, pid, tid, name }) => ({ ts, pid, tid, name })),
      'miss',
    ),
  ).toMatchObject({ prepareCpuMs: null });
  expect(
    timings(
      cold.map((e) => (e.name === 'm51:store' ? { ...e, tid: 3 } : e)),
      'miss',
    ),
  ).toMatchObject({ prepareCpuMs: null });
  expect(timings(warm, 'hit')).toMatchObject({
    lookupMs: 1,
    decodeMs: null,
    prepareMs: null,
    prepareCpuMs: null,
    storeMs: null,
  });
  expect(timings(events('start', 'zoom', 'landed', 'frame'), 'stellar')).toMatchObject({
    visitMs: 3,
    zoomMs: 2,
  });
});

it('rejects the wrong path, missing transfers or ambiguous timings', () => {
  expect(() => timings(warm, 'miss')).toThrow('cache state');
  expect(() => timings(cold, 'hit')).toThrow('cache state');
  expect(() => timings(cold, 'stellar')).toThrow('fallback');
  expect(() =>
    timings(
      warm.filter((e) => !e.name.includes('detached')),
      'hit',
    ),
  ).toThrow('transfer');
  expect(() => timings([...cold, ...events('store')], 'miss')).toThrow('store');
});
