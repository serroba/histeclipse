import { expect, test } from 'vitest';
import { emptyTransfer, PageTransfer, readTransfer, transferReport } from './transfer';

const viewer = 'https://histeclipse.limits.world/';
const earth = 'https://serroba.github.io/histeclipse-earth/';
const universe = 'https://serroba.github.io/histeclipse-universe/';

test('separates origins and tabs, counts redirects once, and retains no URLs', () => {
  const counts = emptyTransfer();
  const page = new PageTransfer(counts);
  const fresh = new PageTransfer(counts);
  page.start('1', viewer + '?private');
  fresh.start('1', 'http://127.0.0.1:4174/e2e/components/sheet.html');
  page.response('1', '203.0.113.42', false);
  page.start('1', earth, 101);
  page.response('1', '203.0.113.43', false);
  page.finish('1', 202);
  page.finish('1', 202);
  fresh.response('1', '127.0.0.1', false);
  fresh.finish('1', 303);
  for (const url of [
    viewer.replace('.world/', '.world.example/'),
    earth.slice(0, -1) + '-copy/',
    'data:text/plain,hello',
  ]) {
    page.start('1', url);
    page.response('1', '203.0.113.42', false);
    page.finish('1', 1000);
  }
  expect(counts.viewer.bytes).toBe(101);
  expect(counts.earth.bytes).toBe(202);
  expect(counts.localhost.bytes).toBe(303);
  expect(JSON.stringify(counts)).not.toContain('private');
  expect(readTransfer(JSON.stringify(counts))).toEqual(counts);
});

test('keeps cached, mocked, failed, unknown and in-flight requests distinct', () => {
  const counts = emptyTransfer();
  const page = new PageTransfer(counts);
  for (const id of ['cached', 'fixture', 'cancel', 'unknown', 'pending', 'zero'])
    page.start(id, universe);
  page.response('cached', undefined, true);
  page.response('cached', '203.0.113.42', false);
  page.finish('cached', 500);
  page.response('fixture', '', false);
  page.finish('fixture', 600);
  page.finish('cancel', undefined, true);
  page.response('unknown', '203.0.113.42', false);
  page.finish('unknown', -1);
  page.response('zero', '203.0.113.42', false);
  page.finish('zero', 0);
  expect(counts.universe).toEqual({
    bytes: 0,
    measured: 1,
    cached: 1,
    unverified: 2,
    failed: 1,
    pending: 1,
  });
});

test('public budget includes retries across providers and excludes localhost', () => {
  const first = emptyTransfer();
  first.localhost.bytes = 900_000_000;
  first.viewer.bytes = 149_000_000;
  const retry = emptyTransfer();
  retry.universe.bytes = 500_000;
  retry.earth.bytes = 500_000;
  const attempts = [
    { file: 'foo.spec.ts', status: 'failed', retry: 0, transfer: first },
    { file: 'foo.spec.ts', status: 'passed', retry: 1, transfer: retry },
  ];
  expect(transferReport(attempts, true, false).warnings).toEqual([]);
  retry.viewer.bytes = 1;
  const report = transferReport(attempts, true, false);
  expect(report.publicBytes).toBe(150_000_001);
  expect(report.retryBytes).toEqual({ viewer: 1, earth: 500_000, universe: 500_000, localhost: 0 });
  expect(report.warnings).toHaveLength(1);
  expect(transferReport(attempts, true, true).warnings).toEqual([]);
  expect(transferReport(attempts, false, false).publicLimit).toBe(0);
  expect(transferReport(attempts, false, false).warnings).toHaveLength(2);
});

test('missing or corrupt counters are visible, skips do not inflate the gap', () => {
  const bad = emptyTransfer();
  bad.viewer.bytes = -1;
  const attempts = [undefined, '{', '{}', JSON.stringify(bad)].map((raw) => ({
    file: 'foo.spec.ts',
    retry: 0,
    status: 'failed',
    transfer: readTransfer(raw),
  }));
  const report = transferReport(
    [...attempts, { file: 'foo.spec.ts', retry: 0, status: 'skipped', transfer: null }],
    false,
    false,
  );
  expect(report.missing).toBe(4);
  expect(report.warnings).toHaveLength(1);
});

test('local jobs only allow the measured provider integrations, with separate limits', () => {
  const cosmic = emptyTransfer();
  const earth = emptyTransfer();
  cosmic.universe.bytes = 25_000_000;
  earth.earth.bytes = 1_000_000;
  const attempts = [
    { file: 'cosmicClock.spec.ts', retry: 0, status: 'passed', transfer: cosmic },
    { file: 'yearsWindow.spec.ts', retry: 0, status: 'passed', transfer: earth },
  ];
  expect(transferReport(attempts, false, false).warnings).toEqual([]);
  const leak = emptyTransfer();
  leak.earth.bytes = 1;
  earth.earth.bytes = 1;
  expect(
    transferReport(
      [...attempts, { file: 'other.spec.ts', retry: 0, status: 'passed', transfer: leak }],
      false,
      false,
    ).warnings,
  ).toHaveLength(1);
  cosmic.universe.bytes++;
  expect(transferReport(attempts, false, false).warnings).toHaveLength(1);
  earth.earth.bytes = 1_000_001;
  expect(transferReport(attempts, false, false).warnings).toHaveLength(2);
});
