# CI budget and measurement

Target: required PR checks within ten minutes, with fewer total runner-minutes and no added
retry dependence. Queueing is reported separately. A green run is evidence of the current change,
not a statistically established long-term p95.

## Reading the PR report

The **CI metrics** summary reports the last required dependency, ties included. Its queue is
job creation to start. Compare its execution with the required span and summed runner time.
The Linux discovery table compares Playwright declarations by profile, file and title against
the exact base commit on main, whose push lists them in `acceptance-list` without running them.
A cancelled push, expired artifact or older run without the list can leave the comparison unknown. A rename counts as an addition and removal.

For the 636 executions discovered on 29 December 2026, use the [acceptance command](ACCEPTANCE.md#selected-execution-counts)
to check the current counts. The estimates include the default for unseen cases. Measured
seconds sum the actual attempts, including retries, for the current workflow attempt.
Check for missing partitions before comparing totals. Skipped cases count towards selection.
Failure commands are offered only when the profile, title, file and line match discovery at
the tested revision. Check out that revision first. Follow the [nightly guide](README.md#choosing-a-rerun)
for live smoke cases. Reports run outside the required gate.

## Browser tests on main run in batches

Every PR runs the browser and GPU tests before it merges. A push to main runs the rest: format,
lint, types, unit coverage, build and the Python pipelines. The browser and GPU tests follow
every two hours, once for all that merged since the last batch, or not at all if main has not
moved. Deployment does not wait for them. It has its own [smoke checks](README.md#nightly-browser-suite).

GitHub shares a fixed number of concurrent jobs among all runs (20 on a Free account, 40 on
Pro), and one full run asks for about 20. From 17 to 29 December 2026, 219 of 500 runs on main
were cancelled, after taking runners that open PRs were waiting for. A replay of
eight days of pushes with 20 slots estimates 15% fewer runner-minutes and about a minute off the
median PR wait. It is a simulation. Compare actual queues before relying on it.

Two PRs can pass apart and fail together. A batch finds that up to about two hours later, and its
red run is on main's commit in Actions. The cause is among the commits since the last green batch.
Tests that failed or needed a retry are also listed in the near-limit issue. To check main at once:

```sh
gh workflow run ci.yml --ref main
```

On any other branch the same command runs every job, since **CI OK** is what lets a PR merge.

The limit for one test is 60 seconds, twice Playwright's default. Of 44 acceptance shards that
failed on PRs from 21 to 29 December, 19 had a test stopped at 30 seconds. Fifteen of the 35
failed runs passed on the same commit when rerun.

## Browser transfer budget

The Playwright timing reporter shows **Browser transfer** in each Actions job summary.
Open the corresponding `timings*.json` for `workflow`, `job`, `mode`, `runId`,
`runAttempt`, `partition`, `transfer` and each scenario's `attempts[].transfer`.
Join by run, attempt and shard. Count retries and rerun jobs when estimating
traffic. Use the latest successful attempts separately to compare regressions.
These new fields extend timing schema 1. Older artifacts have no transfer data.

| Job                                                     | Advisory public budget |
| ------------------------------------------------------- | ---------------------: |
| Local preview by default (exceptions below)             |                   0 MB |
| Production smoke, deploy or targeted live investigation |                 150 MB |
| Exceptional full production investigation               |     1,000 MB per shard |

Use decimal MB, including failed tests and retries. Live limits combine the three sites.
Local jobs have zero allowance for the public viewer. Two narrow exceptions for
provider detail keep the real-data coverage that the small fixtures cannot supply.
The [first rehearsal](https://github.com/serroba/histeclipse/actions/runs/50749876165)
measured 0.48 MB of Earth requests and 28.81 MB of Universe requests across eight local
shards. The busiest shard used 19.37 MB of Universe data.

- Only `yearsWindow.spec.ts` and `reliefTiles.spec.ts` can use Earth, up to 1 MB per job.
- Only `cosmicClock.spec.ts`, `cosmicJourney.spec.ts` and `cosmicWeb.spec.ts` can use
  Universe, up to 25 MB per job.

The summary adds applicable limits for display. Each provider is checked separately.
Other specs warn on any public transfer even if a permitted spec shares their shard.
Prefer small pinned fixtures for future behavior tests.
A warning preserves the test result. Investigate
the largest public attempts first. Check for accidental real requests in a local
test, broken fixtures, a cold reload or retries. Fix those before considering a
budget change. Never drop coverage, disable release checks or enable paid resources.
Revisit the limits after a month of successful runs and compare the marked
[Cloudflare traffic](../docs/telemetry.md#bandwidth-by-project) with the goal of
under 20 GB per 30 days. These warnings cannot enforce a monthly quota.

The shared page fixture observes Chromium network events without routing requests.
Use `await blockTelemetry(fresh)` before navigating an additional tab. Each network
response with a remote endpoint contributes its completed encoded byte count
(including protocol overhead reported by Chromium). Cached responses, unverified
responses such as fixtures, failures and requests still pending at teardown have
separate counts. Missing attempt counters are flagged. No request URLs or headers
are recorded by these counters. Requests made outside the instrumented pages
(such as Playwright API calls), other origins, and partial downloads are outside
the measurement. Local bytes help diagnose heavy scenarios but never count towards
public usage. This report uses existing artifacts and emits no telemetry.

## Observed before and after

| Measure                                    |   Original sample |                  First shortened matrix |
| ------------------------------------------ | ----------------: | --------------------------------------: |
| Workflow elapsed (including initial queue) |           13m 33s |                                  5m 01s |
| Linux browser jobs                         |                 4 |                                       2 |
| Linux scheduled executions                 |               538 |                                      78 |
| Required Mac checks                        | 24 long scenarios | 5 production smoke + 5 component probes |
| Browser runner-minutes, unweighted         |              55.4 |                                    12.3 |
| Longest Linux browser job                  |           13m 26s |                                  4m 55s |
| Mac GPU job                                |            6m 47s |                                  3m 41s |

Sources: [original run](https://github.com/serroba/histeclipse/actions/runs/43528173605) and
[first complete shortened run](https://github.com/serroba/histeclipse/actions/runs/43540292593).
The latter passed all 78 Linux and all 10 Mac checks without a flaky/retry summary. This is one
sample, not a claim that the retry rate or p95 is now established. The 88 browser executions are
6.4x fewer than the original 562 scheduled executions; browser runner-time fell about 78%.

## Balance work, not just test counts

The first shortened run assigned 39 executions to each Linux shard but took 3m 43s versus
4m 55s: file order left more expensive desktop and mobile checks together. CI now discovers the
current acceptance tests and partitions them using `.github/scripts/partition_e2e.py`, with
versioned per-scenario estimates in `.github/e2e-costs.json`. Assignment is deterministic,
longest-first, and new tests receive a default cost rather than disappearing. Two workers per
runner remain; no extra runners are needed.

The script uses Playwright's public `--test-list` interface. It never combines that selection
with native `--shard` (which would partition again and omit tests). Unit tests and actual
Playwright discovery verify that the 14 selections are disjoint and their union is all selected
executions. Timing estimates are summed attempt costs, not predicted wall time. Refresh the
estimates when reports show sustained imbalance; do not encode timings in application code.

## Synthetic display consistency

The virtual 120 Hz display batches callbacks by frame and gives them the same clock as
`performance.now()`. Cancellation removes pending work. Unit tests cover these fixture semantics;
a slow renderer must not make an animation's clock start ahead of its synthetic RAF timestamps.
This is test infrastructure only, not a change to production timekeeping.

## Keep measuring

The read-only **CI metrics** job runs after **CI OK**, outside its required gate. It reports:

- Required-check span, initial queue and unweighted browser/all-required runner-minutes.
- A rolling nearest-rank p95 over comparable successful PR runs in the last 20 runs.
- Run attempts and links; test-level retries and flaky outcomes remain in each timing artifact.

The cohort requires the balanced acceptance job names and the new GPU job, so it does not mix
the old full-matrix latency into the new p95. Samples under 20 are explicitly preliminary.
Unsuccessful runs are excluded from the percentile, not from operational review. Inspect them
and the retry artifacts before claiming a stable improvement. Mac minutes here are elapsed
job time, not billing multipliers.

Existing `@live` post-deploy checks remain focused on hosting/caching/release behaviour. Broader
regression suites run [on localhost nightly](README.md#nightly-browser-suite) and on demand; not every extended E2E has
been replaced. Follow [ACCEPTANCE.md](ACCEPTANCE.md) when adding coverage so the required suite
does not grow by another complete desktop/mobile cross-product.

## Compare the Air and Climate futures pilots

For [#2536](https://github.com/serroba/histeclipse/issues/2536), take successful full PR runs
before and after the change. Use separate folders for each run. Keep the 14 Linux artifacts
under `timings-ci-1/` through `timings-ci-14/` with their original names. Save the GitHub API
responses for `actions/runs/RUN/attempts/1` as `meta.json` and
`actions/runs/RUN/attempts/1/jobs?per_page=100` as `jobs.json` alongside those folders.

```sh
python3 -B .github/scripts/compare_browser_work.py --before before/* --after after/*
```

The command only reads local JSON. Compare `pilots.afterSeconds` with `goalSeconds` (30% less
than the baseline). Each side sums the median clean first passes per project, spec and nested
title. A match requires selection in every run and a clean sample on each side. See
`pilotCases` for sample counts. Added, removed and missing cases stay outside both sums.
Check changed coverage before interpreting a reduction. The report also lists the five slowest
matched cases outside the pilots, ranked by their median after the change.

The run rows separate Linux attempt minutes including retries, extra retry attempts and their
seconds, browser and total required runner-minutes, initial queue and required span through
CI OK. Navigation totals are unknown if any executed attempt lacks counters.
Without run metadata, event and queue are unknown. Review retries, failures and how the
runs were chosen. Even after 30 distinct follow-up PR runs, a sustained claim needs a
representative sample. The comparison makes no changes to selection or partitioning.

## Refreshing partition estimates

The checked-in estimates list their training runs under `sourceRuns` in
[`.github/e2e-costs.json`](../.github/e2e-costs.json). Scenario keys include the project, file and nested titles; file
line numbers and transient Playwright IDs do not affect assignments. Medians use at least three
successful, non-retried attempts per scenario. Flaky runs remain visible in timing reports,
but are not treated as normal execution costs. Renamed/new scenarios get the 10 s default.

Download all 14 Linux `timings-ci-1` through `timings-ci-14` artifacts for each run, extract their
`timings.json` files into separate directories, then run:

```sh
python .github/scripts/refresh_e2e_costs.py /path/to/cohort/*/*/timings.json \
  --output .github/e2e-costs.json
```

The refresh rejects non-Linux input, duplicate scenarios within a run and an empty usable cohort.
Scenario medians improve the assignment model; actual two-worker makespan and retries still
need checking on subsequent CI runs before claiming a speed-up.

## Conservative PR job selection

`ci_scope.py` reads the complete PR file list (including both sides of renames) and outputs an
explicit job plan. The policy is intentionally narrow:

| Changed paths                                                  | PR jobs retained           |
| -------------------------------------------------------------- | -------------------------- |
| Root Markdown, `docs/**/*.md`, `e2e/**/*.md` only              | Documentation formatting   |
| Python/project inputs under `data-pipeline/` outside `plates/` | Main Python pipeline       |
| Python/project inputs under `data-pipeline/plates/`            | Independent plate pipeline |
| A mixture of the above                                         | Union of those jobs        |
| Any other path, or an unavailable/incomplete file list         | Full integration suite     |

Python/project inputs are `.py`, `.pyi`, `.toml`, `.lock`, `.ini`, `.cfg` and `.python-version`.
Other pipeline assets (including JSON fixtures) keep repository-wide formatting checks.
Runtime Markdown under `public/`, generated data, source, lockfiles outside Python projects,
shared configuration and workflow/script changes all run the full suite. Documentation formatting
still checks Markdown on selective PRs. Pushes to main run every check except the browser
and GPU tests, which [run in batches](#browser-tests-on-main-run-in-batches).

The aggregate gate checks the selected plan against actual job results: an intentionally
unselected job may be skipped, but any selected job skipped/failed/cancelled, missing result,
malformed plan or failed selector prevents CI from passing. Unit tests exercise every nonempty
combination of selected jobs and negative gate outcomes. Selective PRs are excluded from the
full-suite latency cohort so a fast documentation run cannot make the browser SLO look better.

The tree navigation case has a new scenario name when adopting the PR fixture, so it receives
the default cost instead of inheriting the old full-dataset estimate. Refresh its measured cost
once three successful main-run samples are available.

## Partition drift and cost diagnosis

The [14 November investigation](CI-BALANCE.md) records the recent weight refresh, held-out
validation and runner-cost decomposition. Run `evaluate_e2e_balance.py` before a refresh to
separate fit improvements from actual wall-clock results. The timing reporter now records
worker slots and attempt start times; the CI budget report includes per-job duration and the
observed Linux job gap. No worker count, coverage boundary or timing threshold changed.
