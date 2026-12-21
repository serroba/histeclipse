# Honeycomb telemetry

The site sends browser traces as `histeclipse-web`. Compare p95 duration for
`globe.first_render` and `app.start` by `service.version`. For slow interactions,
inspect `long-animation-frame` and INP attributes. With `app.names.when=observer`,
the browser buffered a frame before monitoring started. Screen names describe
the later observation and may differ from what was visible during the frame.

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
