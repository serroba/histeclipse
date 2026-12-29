/** Small timing artifacts, including successful runs, to guide the E2E reduction (#645). */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

import { phaseAnnotation, readPhases, stepCosts } from './phases';
import { publicBytes, readTransfer, sites, transferAnnotation, transferReport } from './transfer';

function scenario(test: TestCase, root: string) {
  return {
    id: test.id,
    project: test.parent.project()?.name ?? '',
    title: test.titlePath().slice(1).join(' › '),
    file: path.relative(root, test.location.file),
    line: test.location.line,
    outcome: test.outcome(),
    expectedStatus: test.expectedStatus,
    durationMs: test.results.reduce((sum, result) => sum + result.duration, 0),
    // The limit each attempt ran under, test.slow() included: read against durationMs (#1965).
    timeoutMs: test.timeout,
    attempts: test.results.map((result) => ({
      retry: result.retry,
      steps: stepCosts(result.steps),
      phases: readPhases(
        result.annotations.find((item) => item.type === phaseAnnotation)?.description,
      ),
      transfer: readTransfer(
        result.annotations.find((item) => item.type === transferAnnotation)?.description,
      ),
      startedAt: result.startTime.toISOString(),
      workerIndex: result.workerIndex,
      parallelIndex: result.parallelIndex,
      status: result.status,
      durationMs: result.duration,
    })),
  };
}

type Scenario = ReturnType<typeof scenario>;

/** Plain table text: test titles must not become Markdown links, HTML or table columns. */
function cell(text: string): string {
  return text.replace(/[&<>|`[\]\r\n]/g, (character) => `&#${String(character.charCodeAt(0))};`);
}

function summary(tests: readonly Scenario[], result: FullResult): string {
  const executed = tests.filter((test) => test.attempts.some((run) => run.status !== 'skipped'));
  const attempts = tests.flatMap((test) => test.attempts);
  const seconds = (ms: number) => (ms / 1000).toFixed(1);
  const lines = [
    '## Browser test timings',
    '',
    `Status: **${result.status}**. Playwright wall time: **${seconds(result.duration)} s**.`,
    `Selected: **${String(tests.length)}**; executed: **${String(executed.length)}**; ` +
      `skipped/not run: **${String(tests.length - executed.length)}**; ` +
      `retry attempts: **${String(attempts.filter((run) => run.retry > 0).length)}**.`,
    '',
    '| Project | Selected | Flaky | Unexpected | Summed attempt seconds |',
    '| --- | ---: | ---: | ---: | ---: |',
  ];
  for (const project of new Set(tests.map((test) => test.project))) {
    const group = tests.filter((test) => test.project === project);
    lines.push(
      `| ${cell(project)} | ${String(group.length)} | ` +
        `${String(group.filter((test) => test.outcome === 'flaky').length)} | ` +
        `${String(group.filter((test) => test.outcome === 'unexpected').length)} | ` +
        `${seconds(group.reduce((sum, test) => sum + test.durationMs, 0))} |`,
    );
  }
  lines.push(
    '',
    '### Browser steps by spec and device (including retries)',
    '',
    '| Spec | Project | Attempts | Navigations | Setup s | Navigate s | Other actions s | Wait s | Expect s |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  );
  const groups = new Map<string, Scenario[]>();
  for (const test of executed) {
    const key = test.file + '/' + test.project;
    const group = groups.get(key) ?? [];
    group.push(test);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    const first = group[0];
    if (!first) continue;
    const runs = group.flatMap((test) => test.attempts.filter((run) => run.status !== 'skipped'));
    const totals = runs.every((run) => run.phases !== null)
      ? String(runs.reduce((sum, run) => sum + (run.phases?.navigations ?? 0), 0))
      : '—';
    const cost = (key: keyof ReturnType<typeof stepCosts>) =>
      seconds(runs.reduce((sum, run) => sum + run.steps[key], 0));
    lines.push(
      '| ' +
        [
          cell(first.file),
          cell(first.project),
          runs.length,
          totals,
          cost('setupMs'),
          cost('navigationMs'),
          cost('actionMs'),
          cost('waitMs'),
          cost('assertionMs'),
        ].join(' | ') +
        ' |',
    );
  }
  lines.push('', 'Concurrent calls overlap. A dash means missing navigation counters.');
  lines.push(
    '',
    '### Slowest scenarios (all attempts, including retries)',
    '',
    '| Project | Scenario | Seconds | Attempts | Outcome |',
    '| --- | --- | ---: | ---: | --- |',
  );
  for (const test of [...executed].sort((a, b) => b.durationMs - a.durationMs).slice(0, 20)) {
    lines.push(
      `| ${cell(test.project)} | ${cell(`${test.file}:${String(test.line)} — ${test.title}`)} | ` +
        `${seconds(test.durationMs)} | ${String(test.attempts.length)} | ${test.outcome} |`,
    );
  }
  lines.push(
    '',
    'Summed attempt time includes parallel work; it is neither wall time nor billed runner time.',
    'Wall time excludes runner setup and queueing. Combine shard artifacts by run, OS and project;',
    'use Actions job timestamps for runner-minutes and workflow latency.',
    '',
  );
  return lines.join('\n');
}

function transferSummary(
  tests: readonly Scenario[],
  report: ReturnType<typeof transferReport>,
): string {
  const mb = (n: number) => (n / 1_000_000).toFixed(3);
  const lines = [
    '## Browser transfer',
    '',
    'Measured public MB **' +
      mb(report.publicBytes) +
      '** of **' +
      mb(report.publicLimit) +
      '** per job including retries. Attempts missing counters **' +
      String(report.missing) +
      '**.',
    ...report.warnings.map((message) => '**Warning** ' + message),
    '',
    '| Site | First MB | Retry MB | Measured | Cached | Unverified | Failed | Pending |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const site of sites) {
    const { bytes, measured, cached, unverified, failed, pending } = report.totals[site];
    const retries = report.retryBytes[site];
    lines.push(
      '| ' +
        [
          site,
          mb(bytes - retries),
          mb(retries),
          measured,
          cached,
          unverified,
          failed,
          pending,
        ].join(' | ') +
        ' |',
    );
  }
  lines.push(
    '',
    '### Largest transfers by attempt',
    '',
    '| Scenario | Retry | Public MB | Local MB |',
    '| --- | ---: | ---: | ---: |',
  );
  const ranked = tests.flatMap((test) =>
    test.attempts.flatMap(({ transfer, retry }) =>
      transfer === null
        ? []
        : [
            {
              test,
              retry,
              remote: publicBytes(transfer),
              local: transfer.localhost.bytes,
            },
          ],
    ),
  );
  ranked.sort((a, b) => b.remote - a.remote || b.local - a.local);
  for (const { test, retry, remote, local } of ranked.slice(0, 10)) {
    lines.push(
      '| ' +
        [
          cell(test.file + ':' + String(test.line) + ' — ' + test.title),
          retry,
          mb(remote),
          mb(local),
        ].join(' | ') +
        ' |',
    );
  }
  lines.push(
    '',
    'Chromium response bytes only. Localhost and responses without a verified network endpoint (including fixtures) are excluded from public MB. Incomplete requests and API probes may be missed. See e2e/CI-BUDGET.md.',
    '',
  );
  return lines.join('\n');
}

export default class TimingReporter implements Reporter {
  private suite: Suite | undefined;
  private config: FullConfig | undefined;

  onBegin(config: FullConfig, suite: Suite): void {
    this.config = config;
    this.suite = suite;
  }

  onEnd(result: FullResult): void {
    if (this.suite === undefined || this.config === undefined) return;
    const tests = this.suite.allTests().map((test) => scenario(test, this.config?.rootDir ?? ''));
    const mode = process.env['BROWSER_MODE'] ?? null;
    const transfer = transferReport(
      tests.flatMap((test) => test.attempts.map((attempt) => ({ ...attempt, file: test.file }))),
      process.env['BASE_URL'] !== undefined,
      mode === 'full-production',
    );
    for (const message of transfer.warnings)
      console.warn('::warning title=Browser transfer::' + message);
    const directory = path.join(
      path.dirname(this.config.configFile ?? path.join(process.cwd(), 'playwright.config.ts')),
      'test-results',
    );
    const name = process.env['TIMING_REPORT_NAME'] ?? 'timings';
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      path.join(directory, `${name}.json`),
      JSON.stringify(
        {
          schemaVersion: 1,
          runId: process.env['GITHUB_RUN_ID'] ?? null,
          runAttempt: process.env['GITHUB_RUN_ATTEMPT'] ?? null,
          commit: process.env['GITHUB_SHA'] ?? null,
          platform: process.platform,
          shard: this.config.shard,
          partition: process.env['PART'] ?? process.env['SHARD'] ?? null,
          workflow: process.env['GITHUB_WORKFLOW'] ?? null,
          job: process.env['GITHUB_JOB'] ?? null,
          mode,
          transfer,
          startedAt: result.startTime.toISOString(),
          wallTimeMs: result.duration,
          workers: this.config.workers,
          status: result.status,
          tests,
        },
        null,
        2,
      ) + '\n',
    );
    const markdown = transferSummary(tests, transfer) + '\n' + summary(tests, result);
    writeFileSync(path.join(directory, `${name}.md`), markdown);
    const stepSummary = process.env['GITHUB_STEP_SUMMARY'];
    if (stepSummary !== undefined) appendFileSync(stepSummary, markdown);
  }
}
