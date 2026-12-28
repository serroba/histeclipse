import { expect, it } from 'vitest';
import { compare, galaxyHistory, history } from './history';

function profile(commit: string, values: (number | null)[] = [6, 4, 2]) {
  return {
    scenario: 'M51',
    project: 'phone',
    input: { width: 100, sha256: 'abc' },
    environment: {
      commit,
      host: { platform: 'lab', arch: 'arm64', cpu: 'device' },
      browser: 'chromium',
      gpu: 'metal',
      viewport: { width: 412, height: 915 },
      deviceScaleFactor: 2.625,
      cpuThrottle: 4,
      refreshHz: 60,
      cache: 'fresh then warm',
    },
    ...history('phone', { miss: values.map((ms) => ({ ms })), hit: [{ ms: 0 }] }),
  };
}

it('compares independent cache groups by median with their sample counts and range', () => {
  const report = compare(profile('one'), profile('two', [4, 0, 3, 1]));
  expect(report.issues).toEqual([]);
  expect(report.rows).toEqual([
    {
      metric: 'miss.ms',
      before: { count: 3, min: 2, median: 4, max: 6 },
      after: { count: 4, min: 0, median: 2, max: 4 },
      delta: -2,
    },
    expect.objectContaining({ metric: 'hit.ms', delta: 0 }),
  ]);
});

it('refuses to pool mismatched inputs, measurement conditions, devices or sources', () => {
  const a = profile('one'),
    b = profile('two');
  for (const run of [
    { ...b, scenario: 'M31' },
    { ...b, input: { width: 101 } },
    { ...b, device: 'physical phone' },
    { ...b, device: 'runner' },
    { ...b, environment: { ...b.environment, host: { ...b.environment.host, cpu: 'another' } } },
    { ...b, environment: { ...b.environment, cpuThrottle: 1 } },
    { ...b, environment: { ...b.environment, cache: 'warm' } },
    { ...b, environment: { ...b.environment, commit: 'unknown' } },
    { ...b, environment: { ...b.environment, refreshHz: null } },
    { ...b, ...history('phone', { hit: [{ ms: 1 }] }) },
  ]) {
    const report = compare(a, run);
    expect(report.rows).toEqual([]);
    expect(report.issues.length).toBeGreaterThan(0);
  }
});

it('reports absent or partial counters without discarding a good group', () => {
  const before = profile('one', [1, null]);
  expect(before.groups['miss']?.metrics['ms']).toEqual({
    count: 1,
    min: null,
    median: null,
    max: null,
  });
  const report = compare(before, profile('two'));
  expect(report.issues).toEqual(['Incomplete miss.ms']);
  expect(report.rows.map((row) => row.metric)).toEqual(['hit.ms']);
});

it('excludes skipped stages and raw traces but keeps unknown counters from a real build', () => {
  const rows = [
    { cache: 'hit', prepareCpuMs: null, lookupMs: 2, marks: [{ ts: 42 }] },
    { cache: 'miss', prepareCpuMs: null, lookupMs: 8, marks: [{ ts: 12 }] },
  ];
  const result = galaxyHistory('phone', rows);
  expect(result.device).toContain('emulated phone');
  expect(Object.keys(result.groups['hit']?.metrics ?? {})).toEqual(['lookupMs', 'replyLeadMs']);
  expect(result.groups['miss']?.metrics['prepareCpuMs']).toMatchObject({ count: 0, median: null });
});

it('separates profiled first visits and flags absent fields in nested measurements', () => {
  const run = profile('one');
  const a = {
    ...run,
    ...history('desktop', {
      first: [{ active: { ms: 1 } }],
      warm: [{ active: { ms: 5 } }, { active: {} }],
    }),
  };
  const b = {
    ...run,
    ...history('desktop', {
      profiledFirst: [{ active: { ms: 2 } }],
      warm: [{ active: { ms: 3 } }],
    }),
  };
  expect(compare(a, b).issues).toContain('Changed cache groups');
  expect(compare(a, a).issues).toContain('Incomplete warm.active.ms');
});

it('pairs worker and camera readings within each visit before taking medians', () => {
  const samples = [
    { afterReplyMs: 1, afterLandingMs: 10 },
    { afterReplyMs: 30, afterLandingMs: 20 },
    { afterReplyMs: 40, afterLandingMs: 2 },
  ].map((row) => ({ cache: 'miss', prepareMs: 12, prepareAfterZoomMs: 5, ...row }));
  const miss = galaxyHistory('phone', samples).groups['miss'];
  expect(miss?.metrics['replyLeadMs']).toEqual({ count: 3, min: -9, median: 10, max: 38 });
  expect(miss?.metrics['prepareBeforeZoomMs']?.median).toBe(7);
});
