# Honeycomb telemetry

The site sends browser traces as `histeclipse-web`. Compare p95 duration for
`globe.first_render` and `app.start` by `service.version`. For slow interactions,
inspect `long-animation-frame` and INP attributes. With `app.names.when=observer`,
the browser buffered a frame before monitoring started. Screen names describe
the later observation and may differ from what was visible during the frame.

## Test traffic

Read the [Playwright transfer report](../e2e/CI-BUDGET.md#browser-transfer-budget) in Actions for per-test, per-attempt browser downloads from the viewer, Earth and Universe. Test telemetry stays blocked. Keep these measurements separate from reader spans, the mobile probe and viewer edge analytics. A missing counter means unknown usage.

## Bandwidth by project

Use the [daily mobile samples](scientific-providers.md#bandwidth-monitoring) alongside these two independent sources. Do not sum them.

### Browser fetches for all three sites

Open [histeclipse-web](https://ui.honeycomb.io/serroba/environments/histeclipse-web/datasets/histeclipse-web) or use the Honeycomb connector in that environment and dataset. Select the last 30 days, then compare the latest seven complete days to the preceding seven. Use the following query.

```text
WHERE bandwidth.site exists
GROUP BY bandwidth.site
SELECT SUM(bandwidth.body_bytes), COUNT(bandwidth.body_bytes), COUNT
```

Divide the sum by 1,000,000,000 for decimal GB. Divide measured count by total count for coverage. Break down by `bandwidth.format` for hotspots. The three site values are `viewer`, `earth` and `universe`. Earth includes shared objects, currents, ENSO and relief. If a row or column is missing, verify the deployed version, instrumented requests and selected time range. No historical backfill is possible.

Existing fetch spans receive only site, format and a valid Content-Length when available for a final 200 response on an approved path. No extra browser events or payload reads. Missing lengths stay absent. Cross-origin Resource Timing can report zero even on a successful download. Browser caches can repeat sizes. Early loads, other resource types, blocked telemetry, direct downloads and unsuccessful responses can be missed. Treat the sum as observed demand. It cannot establish origin usage or billing.

### Cloudflare viewer traffic

Use the read-only Cloudflare connector with the zone in the Deploy workflow. Query one UTC day at a time, using consecutive midnight bounds. Sum `edgeResponseBytes` across cache statuses for edge traffic. Report hits and misses separately. Record errors as gaps and check for sampling. A miss is only a proxy for origin load. Direct requests to the two GitHub provider sites bypass this zone. Automated tests can account for a large share of edge traffic. Keep them in capacity estimates. To measure the share from live checks, repeat the daily query with `userAgent_like: "%histeclipse-live-test%"` inside `filter`. Compare the marked subset with the total. Other automation can still be present in the remainder. See the [December baseline](https://github.com/serroba/histeclipse/issues/1996).

```graphql
query ViewerTraffic($zone: String!, $start: Time!, $end: Time!) {
  viewer {
    zones(filter: { zoneTag: $zone }) {
      httpRequestsAdaptiveGroups(
        limit: 20
        filter: {
          datetime_geq: $start
          datetime_lt: $end
          clientRequestHttpHost: "histeclipse.limits.world"
          requestSource: "eyeball"
        }
      ) {
        count
        dimensions {
          cacheStatus
        }
        sum {
          edgeResponseBytes
        }
      }
    }
  }
}
```

Do not put query tokens into browser builds or broaden the purge token. The scheduled job needs neither. Keep public summaries aggregate and omit individual request URLs and identifiers.

## GitHub Actions

Once `.github/workflows/telemetry.yml` is on the default branch, each listed
workflow completion starts a separate reporter. It uses the US Honeycomb endpoint
and the repository secret `HONEYCOMB_CI_INGEST_KEY`, falling back to the site's
ingest key `HONEYCOMB_INGEST_KEY_SECRET`. Prefer a dedicated ingest key in the
same environment with access to the `histeclipse-ci` dataset. If dataset creation
is disabled, create that dataset first. Never expose the CI key through Vite.

Check the **Pipeline telemetry** run after a deploy. A missing key produces a
warning and skips export. A rejected export fails only the reporter. In Honeycomb,
filter `service.name=histeclipse-ci` and select the matching `service.version`
(commit SHA) to compare with the web release.

- Filter `name=workflow` and group by `ci.pipeline.name`, `github.event` and
  `ci.result`. Compare p95 duration and `ci.first_job.delay_ms` to separate initial
  waiting time from execution. Retries start at the new attempt's start time.
- Filter `name=job` and group by `ci.job.name`. Open a slow trace to see which
  jobs overlap. Summing parallel job durations overstates wall time.
- Filter `name=step` and compare p95 duration by `ci.job.name` and `ci.step.name`.
  Use `ci.pipeline.run.url` and `ci.step.number` to locate failures. Give expensive
  steps explicit names. Most generated command names become step numbers.

The reporter skips skipped jobs and steps, entries without timestamps, and
successful steps shorter than a second. It reads no logs or artifacts. Keep
job and step labels free of sensitive data. Add new workflow names to the
reporter's trigger list. The workflow coverage test checks this list.

## Investigate CI performance

When asked how CI is doing, use the Honeycomb (HC) connector and
[GitHub Actions](https://github.com/serroba/histeclipse/actions/workflows/ci.yml)
together. Honeycomb shows trends across attempts. GitHub shows the dependency
graph, logs, individual test reports and checks still running.

### Find the slow runs

1. Call `get_workspace_context` and `get_environment`. Select team `serroba`,
   environment `histeclipse-web`, dataset [histeclipse-ci](https://ui.honeycomb.io/serroba/environments/histeclipse-web/datasets/histeclipse-ci).
   The similarly named web dataset holds browser spans.
2. Use `run_query` for the last seven days and compare with the preceding seven
   days. Filter `ci.pipeline.name = CI` and `github.event = pull_request`.
   For post-merge runs use `push` separately, and `schedule` for the batches of
   browser tests on main. For releases change the pipeline
   to `Deploy`. Use exactly one span level per query.

| Filter            | Calculate                                                           | Group by                                          |
| ----------------- | ------------------------------------------------------------------- | ------------------------------------------------- |
| `name = workflow` | COUNT, P50 and P95 of `duration_ms`, P95 of `ci.first_job.delay_ms` | `ci.result`, `ci.pipeline.run.attempt`, `ci.jobs` |
| `name = job`      | COUNT, P50, P95 and SUM of `duration_ms`                            | `ci.job.name`, `ci.result`                        |
| `name = step`     | COUNT, P50 and P95 of `duration_ms`                                 | `ci.job.name`, `ci.step.name`, `ci.step.number`   |

3. Compare successful first attempts separately from retries and failures.
   `ci.result` describes the current span. To restrict jobs or steps to
   successful workflows, select their run IDs and attempts first. Check that
   the same acceptance matrix and GPU job ran. Documentation-only PRs skip
   browser tests, and job count alone cannot identify the matrix.
4. Pick a slow run and a typical one. Group by `ci.pipeline.run.id` and
   `ci.pipeline.run.attempt` and open each trace by `trace.trace_id`. Follow
   `ci.pipeline.run.url` to GitHub. Check the last dependency to finish before
   **CI OK**, then inspect its steps. A short job that starts late can delay
   the merge. A long job overlapping a longer one may have time to spare.

### Separate workflow waits from runner queues

- On workflow spans, compare `ci.first_job.created_ms` (attempt start to the
  first active job being created) with `ci.first_job.delay_ms` (time to first
  job start). A large creation delay can indicate a workflow concurrency hold.
  Check for an overlapping earlier run on the same ref in Actions. The first
  created job and the first job to start can differ.
- Filter `name = job` and `ci.job.queue_ms exists`. Compare COUNT, P50 and
  P95 of `ci.job.queue_ms` by `ci.runner.labels` and `ci.job.name`. This is
  GitHub's job creation to start interval, including scheduling. Jobs that
  wait on dependencies are usually created only once those dependencies finish.
  Inspect **Select CI jobs**, the last acceptance shard to finish and **CI OK**
  separately. Parallel waits overlap.
- New pushes supersede older CI runs on the same ref. Track cancellations
  alongside successful runs, especially during bursts of merges. Deployments
  remain serialized. For older traces, compare GitHub timestamps directly.

```sh
gh api --paginate 'repos/serroba/histeclipse/actions/runs/RUN_ID/attempts/ATTEMPT/jobs?per_page=100' --jq '.jobs[] | [.name, .created_at, .started_at, .completed_at, .labels]'
```

### Explain the time

- **Required checks** have a target of 600 seconds. Use the **CI metrics**
  summary or [its calculation](../.github/scripts/ci_metrics.py) for the interval
  from the first required job start through **CI OK** completion. The workflow
  span includes initial waiting and can extend past the gate for report-only jobs.
- **Runner cost** is approximated by summing job durations and dividing
  milliseconds by 60,000 for runner-minutes. Parallel jobs overlap. Never add
  workflow, job and step spans together.
- **Playwright** exposes separate discovery and execution steps. In
  [one measured run](https://ui.honeycomb.io/serroba/environments/histeclipse-web/datasets/histeclipse-ci/result/sGvfMWxUnu7)
  discovery took 4 s on each shard and execution took 402–541 s. Repeat the
  query with a current run ID. If that gap persists, inspect the
  `timings-ci-*` artifacts, [cost estimates](../.github/e2e-costs.json)
  and [partitioner](../.github/scripts/partition_e2e.py) before changing workers.
  Compare the slowest and fastest shard **within each run**.

If HC is unavailable or a run is missing, check the **Pipeline telemetry**
workflow for export warnings. Only completed attempts since rollout have
traces. Use GitHub directly for earlier runs or to verify the timing.

```sh
gh run list --workflow ci.yml --event pull_request --limit 20
gh run view RUN_ID --attempt ATTEMPT --json jobs --jq '.jobs[] | {name, conclusion, startedAt, completedAt, steps}'
```

Report the time windows, comparable run counts, median and p95, queue delay,
failure and retry counts, the job and step delaying the gate, and links to the
evidence. Flag small samples. Recommend a change and say which measurement
should improve when the same comparison is repeated.

## Follow an empty-file repair

Run `python3 -B .github/scripts/deploy_recovery.py RUN_ID` with the number from the original
Deploy URL and a signed-in GitHub CLI with Actions read access. Add `--attempt N` for a retry
of the original deployment. This reads existing GitHub metadata and the repair job log.
It never contacts the viewer, dispatches a workflow or purges a cache.

When only the edge needs repair, look for smoke on the original attempt. When the origin
serves empty files, the repair job deliberately fails after dispatching a fresh deployment.
Follow only the run URL returned by the dispatch command. Another push can intervene.
The report checks the first replacement attempt and requires both the existing public
version check and successful browser smoke on a successful release. If a later revision
passes, **superseded** means the site recovered while the original SHA remains unverified.
Missing logs, ambiguous responses, cancelled runs and unconfirmed checks can leave recovery
unknown. A failed dispatch needs investigation even if an unrelated release went green.

Times are in seconds. Creation of the build job can wait for the serialized deployment slot.
This interval includes other scheduling delays. The queue starts at job creation and ends
when a runner starts the build. The span through smoke includes later job queues. Recovery
starts at the repair step and ends at the successful browser step. The replacement can start
before the original attempt finishes, so avoid adding the two workflow durations.
