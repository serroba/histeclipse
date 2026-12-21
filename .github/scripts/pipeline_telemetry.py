"""One OTLP trace per completed GitHub Actions attempt, from metadata only."""

import json
import os
import secrets
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

# Known generated labels only. Never forward free-form shell commands.
COMMANDS = {
    "Run pnpm install --frozen-lockfile": "Install dependencies",
    "Run pnpm lint": "Lint",
    "Run pnpm typecheck": "Typecheck",
    "Run pnpm build": "Build",
    "Run pnpm coverage": "Unit coverage",
    "Run pnpm exec playwright install chromium": "Install Chromium",
}


def timestamp(value):
    return int(datetime.fromisoformat(value).timestamp() * 1000)


def attributes(fields):
    return [
        {
            "key": key,
            "value": {
                "intValue" if isinstance(value, int) else "stringValue": str(value)
            },
        }
        for key, value in fields.items()
    ]


def payload(repo, run, jobs):
    trace_id = secrets.token_hex(16)
    spans = []
    common = {
        "vcs.repository.name": repo,
        "vcs.ref.head.revision": run["head_sha"],
        "ci.pipeline.name": run["name"],
        "ci.pipeline.run.id": str(run["id"]),
        "ci.pipeline.run.attempt": run["run_attempt"],
        "ci.pipeline.run.url": run["html_url"],
        "github.event": run["event"],
    }

    def add(name, item, start, end, fields, parent=None):
        result = item.get("conclusion") or "unknown"
        span = {
            "name": name,
            "traceId": trace_id,
            "spanId": secrets.token_hex(8),
            "startTimeUnixNano": str(start * 1_000_000),
            "endTimeUnixNano": str(max(start, end) * 1_000_000),
            "attributes": attributes({**common, **fields, "ci.result": result}),
        }
        if parent:
            span["parentSpanId"] = parent
        if result in {"failure", "timed_out", "startup_failure", "action_required"}:
            span["status"] = {"code": 2, "message": result}
        spans.append(span)
        return span["spanId"]

    active = [
        j
        for j in jobs
        if j.get("started_at")
        and j.get("completed_at")
        and j.get("conclusion") != "skipped"
    ]
    start = timestamp(
        run["created_at"] if run["run_attempt"] == 1 else run["run_started_at"]
    )
    fields = {"ci.jobs": len(active), "ci.jobs.total": len(jobs)}
    if active:
        fields["ci.first_job.delay_ms"] = max(
            0, min(timestamp(j["started_at"]) for j in active) - start
        )
    # Jobs are created as their dependencies clear. Only the first creation
    # measures time before dispatch, including any workflow concurrency hold.
    created = [timestamp(j["created_at"]) for j in active if j.get("created_at")]
    if created and min(created) >= start:
        fields["ci.first_job.created_ms"] = min(created) - start
    root = add("workflow", run, start, timestamp(run["updated_at"]), fields)
    for job in active:
        label = {"ci.job.name": job["name"]}
        # Keep queue time on the job alone. Repeating it on every step would
        # give jobs with many steps more weight in percentiles.
        timing = {}
        if job.get("created_at") and job.get("runner_name"):
            delay = timestamp(job["started_at"]) - timestamp(job["created_at"])
            if delay >= 0:
                timing["ci.job.queue_ms"] = delay
        if job.get("labels"):
            timing["ci.runner.labels"] = ",".join(job["labels"])
        job_id = add(
            "job",
            job,
            timestamp(job["started_at"]),
            timestamp(job["completed_at"]),
            {**label, **timing},
            root,
        )
        for step in job.get("steps", []):
            if (
                not step.get("started_at")
                or not step.get("completed_at")
                or step.get("conclusion") == "skipped"
            ):
                continue
            begin, end = timestamp(step["started_at"]), timestamp(step["completed_at"])
            if end - begin < 1000 and step.get("conclusion") == "success":
                continue
            # GitHub auto-generates names from shell commands. Keep those out of telemetry.
            name = step["name"]
            if name.startswith(("Run ", "Pre ", "Post ")):
                name = COMMANDS.get(name, "step " + str(step["number"]))
            add(
                "step",
                step,
                begin,
                end,
                {**label, "ci.step.name": name, "ci.step.number": step["number"]},
                job_id,
            )
    resource = attributes(
        {"service.name": "histeclipse-ci", "service.version": run["head_sha"]}
    )
    return {
        "resourceSpans": [
            {
                "resource": {"attributes": resource},
                "scopeSpans": [{"scope": {"name": "github-actions"}, "spans": spans}],
            }
        ]
    }


def fetch_jobs(repo, run, token):
    base = f"https://api.github.com/repos/{repo}/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs"
    jobs = []
    page = 1
    while True:
        request = Request(
            f"{base}?per_page=100&page={page}",
            headers={"Authorization": f"Bearer {token}"},
        )
        with urlopen(request, timeout=20) as response:
            batch = json.load(response)
        jobs.extend(batch["jobs"])
        if len(jobs) >= batch["total_count"]:
            return jobs
        if not batch["jobs"]:
            raise RuntimeError("Incomplete Actions jobs response")
        page += 1


def main():
    key = os.environ.get("HONEYCOMB_KEY")
    if not key:
        print(
            "::warning::Pipeline telemetry disabled because no ingest key is configured"
        )
        return
    run = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())["workflow_run"]
    repo = os.environ["GITHUB_REPOSITORY"]
    jobs = fetch_jobs(repo, run, os.environ["GH_TOKEN"])
    request = Request(
        "https://api.honeycomb.io/v1/traces",
        data=json.dumps(payload(repo, run, jobs)).encode(),
        headers={"Content-Type": "application/json", "x-honeycomb-team": key},
    )
    with urlopen(request, timeout=20) as response:
        result = json.loads(response.read() or b"{}")
    if int(result.get("partialSuccess", {}).get("rejectedSpans", 0)):
        raise RuntimeError("Honeycomb rejected pipeline spans")
    print(f"Exported attempt {run['run_attempt']} with {len(jobs)} jobs")


if __name__ == "__main__":
    main()
