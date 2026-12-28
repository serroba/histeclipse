# CI cost and partition investigation — 14 November 2026

## Decision

Refresh scenario costs from seven recent full PR runs. Retain the deterministic greedy
partitioner, two Linux jobs, two workers per job and all 80 acceptance executions. Do not add
runners or relax checks. Partitioning can reduce the slower job's tail; it does not remove test
work or guarantee lower runner usage.

Add per-attempt start/worker metadata and a per-job cost/gap table to the existing reports. These
are read-only diagnostics, without a new CI job, dependency or timing threshold.

## Cohorts and limits

Baseline: five successful full PR runs before #697, already using the reduced acceptance suite:
43568056843, 43567800340, 43567711313, 43566351505, 43564753343.

Recent: seven successful full PR runs after #701:
43582672874, 43582772774, 43582807773, 43583864722, 43584874570, 43585473293, 43587576141.
The Python-only dependency PR is excluded. All sampled Linux reports have zero retries; the
baseline selected 79 executions, the recent cohort 80. These are different changes, dependency
versions and hosted machines, not a controlled before/after experiment. Costs below are elapsed
job/test time, not CPU time or billing-adjusted credits. Artifact retention is limited.

## Partition finding

The old weights came from five runs predating the history split and the sheet/tree fixtures.
Three renamed cases still used the 10 s default:

| Scenario                     | Old estimate | Recent median |
| ---------------------------- | -----------: | ------------: |
| Rendered-camera Back/Forward |         10 s |        25.6 s |
| Isolated mobile sheet        |         10 s |         3.6 s |
| Tree navigation fixture      |         10 s |         6.3 s |

Other costs also drifted: desktop drag/URL 19.3 → 24.1 s, 120 Hz history playback 16.8 → 21.4 s.
The recent median observed Linux **job** gap was 33 s, despite almost equal predicted work.

A leave-one-run-out diagnostic trains refreshed medians on six runs and scores the held-out
run using its recorded durations. Median **summed test-work** gap falls from 72.3 to 7.2 s.
All seven held-out runs reduce the maximum assigned work. That is not a wall-time prediction:
test durations may change with co-location; startup, ordering and idle worker slots are not
replayed. Actual CI is the validation of the changed assignment.

| Held-out run | Old assigned work (s) | Refreshed assigned work (s) |
| ------------ | --------------------- | --------------------------- |
| 43582672874  | 328.6 / 410.2         | 369.1 / 369.8               |
| 43582772774  | 412.9 / 316.9         | 351.2 / 378.6               |
| 43582807773  | 240.4 / 320.7         | 284.1 / 276.9               |
| 43583864722  | 330.6 / 351.3         | 340.0 / 342.0               |
| 43584874570  | 334.0 / 406.4         | 372.3 / 368.1               |
| 43585473293  | 413.6 / 402.4         | 411.9 / 404.1               |
| 43587576141  | 354.2 / 405.4         | 384.3 / 375.3               |

## Runner-cost finding

Use means here so the per-phase contributions add up; this differs from the earlier median
latency comparison. Exclude report-only jobs and initial queueing.

| Job group                                  | Baseline mean seconds | Recent mean seconds |
| ------------------------------------------ | --------------------: | ------------------: |
| Both Linux acceptance jobs                 |                 426.2 |               441.0 |
| Mac GPU job                                |                 143.6 |               167.1 |
| Web checks                                 |                 160.0 |               138.6 |
| Main Python pipeline                       |                  44.8 |                58.1 |
| Plates, workflow checks, selector and gate |                  40.0 |                50.7 |
| Total                                      |                 814.6 |               855.5 |

That is roughly 13.6 → 14.3 unweighted runner-minutes on average. The new selector averages
5.3 s; the gate averages 5.3 s versus 2.6 s. Most of the observed increase is elsewhere, partly
offset by faster web checks. In particular, the GPU production-smoke step's median rises from
54 to 73 s while its component step stays at 42 s; main Python checks also take longer. This
locates the cost but does not establish why the hosted executions differ.

Across the 75 scenario keys common to both cohorts, mean summed test work rises from 568.3 to
660.0 s. The replaced/new cases together fall from 118.3 to 58.2 s, despite including an extra
focused camera check. Total mean test work therefore rises by 31.6 s. The combined Linux job
time above the idealised two-worker work bound is essentially flat (82.9 → 81.9 s); there is
no evidence here that fixture-server startup dominates the increase.

Do not claim the broader runtime regression is solved by a partition refresh. Investigate
shared app startup and GPU smoke on matched code/hardware if the higher cost persists. New
attempt timestamps and worker slot indices allow future reports to distinguish worker gaps,
restarts and slow scenarios without enabling expensive tracing for every test.

## Reproducing the partition diagnostic

Download both `timings-ci-1` and `timings-ci-2` artifacts per recent run into separate directories.
Keep old weights for comparison before refreshing:

```sh
git show 3e37fa3:.github/e2e-costs.json > /tmp/old-e2e-costs.json
python .github/scripts/evaluate_e2e_balance.py /path/to/recent/*/*/timings.json \
  --weights /tmp/old-e2e-costs.json > /tmp/balance-evaluation.json
python .github/scripts/refresh_e2e_costs.py /path/to/recent/*/*/timings.json \
  --output .github/e2e-costs.json
```

The evaluator requires complete Linux partition pairs at the same commit/workflow attempt,
rejects overlapping scenarios and mixed worker counts, and keeps recorded wall time separate
from counterfactual work bounds. Refreshed weights use successful, non-retried samples with at
least three runs per scenario; unknown scenarios retain the conservative default.

## 29 December 2026 · 14 partitions

The [weights](../.github/e2e-costs.json) list the 12 successful first attempts on main
used for this refresh. Each supplied all 14 Linux timing files with two workers and a
single commit. The selection ranged from 630 to 636 executions. The 17 additional attempts
count in observed work. Retried cases supply no training observation in that run.

We trained on 11 runs at a time and replayed the remaining run with each model.
For each partition we summed its actual attempt seconds, including retries. The columns
below are separate medians across the 12 replays.

| Estimates | Lightest partition | Busiest partition | Gap within a run |
| --------- | -----------------: | ----------------: | ---------------: |
| Previous  |              360 s |             703 s |            337 s |
| Refreshed |              491 s |             562 s |             96 s |

The busiest partition did less work in all 12 replays. With all 12 runs used for the
final estimates, 1 of the 636 currently selected cases uses the default, down from 257.
The 14 Playwright lists were checked against real discovery by project, file, nested
title and multiplicity. No case appeared in two lists.

The same attempts run in each replay. This change does not reduce local work.
Before claiming an improvement in Actions, compare actual job spread, runner-minutes,
queues, retries and required span on subsequent successful first attempts. Include failures
separately. Keep the same 14 partitions, two workers, retry policy and acceptance selection.

To reproduce, download the Linux artifacts named `timings-ci-1` through `timings-ci-14`
for each run into separate directories. Use a fresh cohort directory. Keep the comparison
weights separate and pass the recorded partition count even if replaying fewer shards.

```sh
git show fcab8aae6:.github/e2e-costs.json > /tmp/previous-weights.json
python3 -B .github/scripts/evaluate_e2e_balance.py /path/to/cohort/*/*/timings.json \
  --partitions 14 --weights /tmp/previous-weights.json
python3 -B .github/scripts/refresh_e2e_costs.py /path/to/cohort/*/*/timings.json \
  --partitions 14 --output .github/e2e-costs.json
pnpm exec prettier --write .github/e2e-costs.json
```

Use `--partitions 2` for the historical two-job example above.

### Should we reduce the number of runners?

**Retain 14 partitions for now.** We kept the current genome journeys in every replay.
With 12 partitions, the idealised median on PRs saves about 1.4 Linux runner-minutes
but adds about 46 seconds to the busiest job before queues. Reducing the matrix further
puts more pressure on the 300-second target. This does not rule out a better result under
contention. We cannot predict freed runner slots from a recording of the old queue.

For PRs, apply the new main weights to 35 separate successful full first attempts.
Five unsuccessful first attempts are outside this latency comparison. For main, use the
12 held-out replays above. Retain all attempt durations including the 45 PR and 17 main
retries. Within each run, subtract the acceptance execution step from each Linux job and
take the median remainder. That includes discovery, setup and cleanup. Add it to the busiest
partition's summed attempt seconds divided by two workers. For runner-minutes use total
work divided by two plus one such overhead per job. These estimates assume perfect worker
utilisation and omit queueing and worker restarts.

| Simulated partitions | PR busiest job (s) | PR Linux runner-min | Main busiest job (s) | Main Linux runner-min |
| -------------------: | -----------------: | ------------------: | -------------------: | --------------------: |
|                   14 |                314 |                66.9 |                  321 |                  69.8 |
|                   12 |                360 |                65.5 |                  372 |                  68.5 |
|                   10 |                418 |                64.2 |                  430 |                  67.2 |
|                    8 |                509 |                62.9 |                  518 |                  65.9 |

The table shows simulated medians. Repeat the main replay with `--partitions 14 --shards 12`
and change the latter to 10 or 8. For PRs use the refreshed file as `--weights` and read
the `checkedIn` variant to avoid training on PRs.

In the recorded jobs, discovery took about four seconds. A browser partition finished last
before CI OK on 33 of 35 PRs and 10 of 12 pushes. Compare job creation to start, not a sum
of parallel waits, and track the last dependency and CI OK separately. Every sampled run
overlapped a Deploy workflow. This establishes overlap, not which jobs occupied the runners.

Review cancellations independently. In the Actions window from 26 December at 22:31 until
28 December at 20:45 UTC, 38 cancelled pushes to main consumed about 1,710 unweighted job
minutes. Three cancelled PR runs consumed about 246. A later push arrived before 37 of those
cancelled main runs finished. Keep immediate cancellation of superseded runs, protection
for manual retries and serialized deployment. A fixed delay would slow isolated pushes too.

After the estimates settle, compare actual queue p95, runner time, retries and time to first
failure with the same selection. If queue pressure still dominates, test 12 on main only,
keeping PRs at 14. Restore 14 immediately if coverage changes or failures escape. End a trial
if matched samples show worse required p95, retry share, aggregate work or time to detect
a failure. Do not expand an inconclusive trial to PRs.
