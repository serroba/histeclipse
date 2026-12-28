/** Compare two local rendering summaries. Never combine work from different
 * cache states, computers, input data, device profiles or measurement sources. */
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { median } from './summary.ts';

type Value = number | null;
interface Range {
  count: number;
  min: Value;
  median: Value;
  max: Value;
}
interface Group {
  samples: number;
  metrics: Record<string, Range>;
}
type Row = Record<string, Value>;

function spread(values: (Value | undefined)[]): Range {
  const valid = values.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const count = valid.length;
  if (count === 0 || count !== values.length) return { count, min: null, median: null, max: null };
  return { count, min: Math.min(...valid), median: median(valid), max: Math.max(...valid) };
}

function counters(result: object, prefix = ''): Row {
  const row: Row = {};
  for (const [name, value] of Object.entries(result) as [string, unknown][]) {
    if (typeof value === 'number' || value === null) row[prefix + name] = value;
    else if (typeof value === 'object' && !Array.isArray(value))
      Object.assign(row, counters(value, prefix + name + '.'));
  }
  return row;
}

function group(samples: object[]): Group {
  const rows = samples.map((sample) => counters(sample));
  const keys = new Set(rows.flatMap((row) => Object.keys(row)));
  return {
    samples: rows.length,
    metrics: Object.fromEntries(
      Array.from(keys, (key) => [key, spread(rows.map((row) => row[key]))]),
    ),
  };
}

export function history(
  project: string,
  rows: Record<string, object[]>,
): {
  device: string;
  groups: Record<string, Group>;
} {
  const source = process.env['CI'] === undefined ? 'local Chromium ' : 'CI Chromium ';
  return {
    device: source + (project === 'phone' ? 'emulated phone' : project),
    groups: Object.fromEntries(
      Object.entries(rows)
        .filter(([, samples]) => samples.length > 0)
        .map(([key, values]) => [key, group(values)]),
    ),
  };
}

/** A cache hit skips preparation. Leave those stages out of its comparison while
 * preserving unknown measurements (such as unsupported thread CPU clocks) on a miss. */
export function galaxyHistory(
  project: string,
  samples: { cache: string }[],
): ReturnType<typeof history> {
  const groups: Record<string, object[]> = {};
  const skipped = new Set([
    'decodeMs',
    'prepareMs',
    'prepareCpuMs',
    'prepareAfterZoomMs',
    'storeMs',
  ]);
  for (const sample of samples) {
    const key = sample.cache;
    const values = counters(sample);
    const difference = (total: string, part: string) => {
      const a = values[total],
        b = values[part];
      return typeof a === 'number' && typeof b === 'number' ? a - b : null;
    };
    // Subtract within a visit. The difference between two medians can be misleading.
    if (key === 'miss')
      values['prepareBeforeZoomMs'] = difference('prepareMs', 'prepareAfterZoomMs');
    if (key !== 'stellar') values['replyLeadMs'] = difference('afterReplyMs', 'afterLandingMs');
    const row =
      key === 'hit'
        ? Object.fromEntries(Object.entries(values).filter(([name]) => !skipped.has(name)))
        : values;
    (groups[key] ??= []).push(row);
  }
  return history(project, groups);
}

interface Profile {
  scenario: string;
  project: string;
  input: object;
  environment: Record<string, unknown>;
  device: string;
  groups: Record<string, Group>;
  setupQuiet?: boolean[];
}
interface Comparison {
  issues: string[];
  rows: { metric: string; before: Range; after: Range; delta: number }[];
}

function missing(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === 'unknown' ||
    value === '' ||
    (typeof value === 'object' && Object.values(value).some(missing))
  );
}

function complete(range: Range | undefined, samples: number): range is Range & { median: number } {
  return (
    range?.count === samples &&
    samples > 0 &&
    Number.isFinite(range.min) &&
    Number.isFinite(range.median) &&
    Number.isFinite(range.max)
  );
}

export function compare(before: Profile, after: Profile): Comparison {
  const issues: string[] = [];
  const rows: Comparison['rows'] = [];
  const check = (key: string, a: unknown, b: unknown) => {
    if (missing(a) || missing(b)) issues.push('Missing ' + key);
    else if (!isDeepStrictEqual(a, b)) issues.push('Changed ' + key);
  };
  for (const key of ['scenario', 'project', 'input', 'device'] as const)
    check(key, before[key], after[key]);
  const a = before.environment,
    b = after.environment;
  for (const key of [
    'host',
    'browser',
    'gpu',
    'viewport',
    'deviceScaleFactor',
    'cpuThrottle',
    'refreshHz',
    'cache',
  ])
    check(key, a[key], b[key]);
  for (const run of [before, after]) {
    const commit = run.environment['commit'];
    if (missing(commit)) issues.push('Missing revision');
    if (run.setupQuiet?.includes(false) === true) issues.push('Setup did not settle');
  }
  check('cache groups', Object.keys(before.groups).sort(), Object.keys(after.groups).sort());
  if (Object.keys(before.groups).length === 0) issues.push('Missing sample groups');
  if (issues.length > 0) return { issues, rows };
  for (const [key, first] of Object.entries(before.groups)) {
    const second = after.groups[key];
    if (!second) continue;
    const metrics = new Set([...Object.keys(first.metrics), ...Object.keys(second.metrics)]);
    for (const name of metrics) {
      const x = first.metrics[name],
        y = second.metrics[name],
        metric = key + '.' + name;
      if (!complete(x, first.samples) || !complete(y, second.samples))
        issues.push('Incomplete ' + metric);
      else rows.push({ metric, before: x, after: y, delta: y.median - x.median });
    }
  }
  return { issues, rows };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (path: string | undefined): Profile => {
    if (path === undefined) throw new Error('Provide baseline and candidate summary paths');
    const file = JSON.parse(readFileSync(path, 'utf8')) as Partial<Profile>;
    if (!file.groups || !file.environment)
      throw new Error('Use summaries made with the comparison recipe in e2e/perf/README.md');
    return file as Profile;
  };
  const before = read(process.argv[2]),
    after = read(process.argv[3]);
  const report = compare(before, after);
  process.stdout.write(
    JSON.stringify(
      { from: before.environment['commit'], to: after.environment['commit'], ...report },
      null,
      2,
    ) + '\n',
  );
}
