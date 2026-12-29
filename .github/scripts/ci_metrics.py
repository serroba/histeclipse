"""Read-only CI latency and runner-time summary; never executes downloaded artifacts."""
from __future__ import annotations

import json
from html import escape
import math
import os
import re
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

import browser_work

GPU_JOB = "GPU on macOS (production smoke and scene components)"
# Required checks, from the first job's start to CI OK (e2e/CI-BUDGET.md).
TARGET_SECONDS = 600
SHARD = re.compile(r"balanced acceptance, (\d+)/(\d+)\)")


def shards(names: set[str]) -> int | None:
    """How many acceptance shards the matrix has, if every one of them is there."""
    found = [(int(match[1]), int(match[2])) for name in names if (match := SHARD.search(name))]
    counts = {count for _, count in found}
    if len(counts) != 1:
        return None
    count = counts.pop()
    return count if count >= 2 and sorted(shard for shard, _ in found) == list(range(1, count + 1)) else None


def seconds(start: str, end: str) -> float:
    return max(0, (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds())


REPORTS = {"CI metrics", "Folders touched (report only)", "Tests near their limit (report only)"}


def last_dependency(jobs: list[dict]) -> list[str]:
    active = [job for job in jobs if job["name"] not in REPORTS | {"CI OK"}
              and job["conclusion"] != "skipped"]
    if not active or not all(j.get("completed_at") and j.get("started_at") for j in active):
        return ["Last dependency unknown. Job timestamps are incomplete.", ""]
    end = max(j["completed_at"] for j in active)
    lines = []
    for job in active:
        if job["completed_at"] != end:
            continue
        name = escape(job["name"]).replace("`", "&#96;")
        queue = (f'{seconds(job["created_at"], job["started_at"]):.0f} s'
                 if job.get("created_at") else "unknown")
        elapsed = seconds(job["started_at"], end)
        lines.append(f"Last dependency **{name}** · queue {queue} · execution {elapsed:.0f} s.")
    return lines + [""]


def measure(run: dict, jobs: list[dict]) -> dict | None:
    """Compare only the bounded matrix, with its required aggregate successful."""
    names = {job["name"] for job in jobs}
    count = shards(names)
    if GPU_JOB not in names or count is None:
        return None
    aggregate = next((job for job in jobs if job["name"] == "CI OK"), None)
    if aggregate is None or aggregate["conclusion"] != "success":
        return None
    required = [job for job in jobs if job["name"] not in REPORTS]
    # Selective PRs are a different cohort: skipped browser jobs must not look like fast runs.
    if any(job.get("conclusion") != "success" for job in required
           if "balanced acceptance" in job["name"] or job["name"] == GPU_JOB):
        return None
    if any(not job.get("completed_at") for job in required):
        return None
    required = [job for job in required if job["conclusion"] != "skipped"]
    first = min(job["started_at"] for job in required)
    browsers = [job for job in required if "balanced acceptance" in job["name"] or job["name"] == GPU_JOB]
    acceptance = [job for job in browsers if "balanced acceptance" in job["name"]]
    if len(acceptance) != count:
        return None
    acceptance_times = [seconds(job["started_at"], job["completed_at"]) for job in acceptance]
    return {
        "id": run["id"],
        "shards": count,
        "wall": seconds(first, aggregate["completed_at"]),
        "queue": seconds(run["created_at"], first),
        "browser_minutes": sum(seconds(job["started_at"], job["completed_at"]) for job in browsers) / 60,
        "runner_minutes": sum(seconds(job["started_at"], job["completed_at"]) for job in required) / 60,
        "attempt": run.get("run_attempt", 1),
        "acceptance_gap": max(acceptance_times) - min(acceptance_times),
        "job_seconds": {job["name"]: seconds(job["started_at"], job["completed_at"])
                        for job in required if job["conclusion"] == "success"},
    }


def comparable(rows: list[dict], sample: dict | None) -> list[dict]:
    """For selective PRs, use the latest successful full matrix as the reference."""
    if not rows:
        return []
    count = (sample or rows[0])["shards"]
    return [row for row in rows if row["shards"] == count]


def percentile(values: list[float], fraction: float) -> float | None:
    if not values:
        return None
    return sorted(values)[max(0, math.ceil(len(values) * fraction) - 1)]


def main() -> None:
    repo = os.environ["GITHUB_REPOSITORY"]
    current = int(os.environ["GITHUB_RUN_ID"])
    token = os.environ["GH_TOKEN"]

    def get(path: str) -> dict:
        request = Request(f"https://api.github.com/repos/{repo}/{path}", headers={
            "Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        })
        with urlopen(request, timeout=20) as response:
            return json.load(response)

    run = get(f"actions/runs/{current}")
    jobs = get(f"actions/runs/{current}/jobs?per_page=100")["jobs"]
    sample = measure(run, jobs)
    recent = get("actions/workflows/ci.yml/runs?event=pull_request&per_page=20")["workflow_runs"]
    rows = []
    for previous in recent:
        if previous["id"] == current or previous["status"] != "completed" or previous["conclusion"] != "success":
            continue
        row = measure(previous, get(f"actions/runs/{previous['id']}/jobs?per_page=100")["jobs"])
        if row is not None:
            rows.append(row)
    if sample is not None and run["event"] == "pull_request":
        rows.insert(0, sample)
    rows = comparable(rows, sample)
    p95 = percentile([row["wall"] for row in rows], 0.95)
    lines = ["## CI budget", "", f"Target: required checks within **{TARGET_SECONDS} s**, queue time reported separately.", ""]
    if sample is not None:
        lines += [f"This run: **{sample['wall']:.0f} s** required span; **{sample['queue']:.0f} s** initial queue; "
                  f"**{sample['browser_minutes']:.1f}** browser runner-minutes, "
                  f"**{sample['runner_minutes']:.1f}** total required runner-minutes.", ""]
    else:
        lines += ["This run is incomplete, unsuccessful, selective, or uses the older matrix; excluded from the latency cohort.", ""]
    if sample is not None:
        lines += [f"Linux acceptance job gap: **{sample['acceptance_gap']:.0f} s** (setup, suite and cleanup included).", "",
                  "| Required job | Seconds |", "| --- | ---: |"]
        for name, duration in sorted(sample["job_seconds"].items()):
            label = escape(name).replace("|", "&#124;").replace("`", "&#96;")
            lines.append(f"| {label} | {duration:.0f} |")
        lines.append("")
    lines += last_dependency(jobs)
    count = shards({j["name"] for j in jobs if j["conclusion"] != "skipped"})
    try:
        lines += browser_work.summary(Path(os.environ["RUNNER_TEMP"]) / "acceptance", count or 0,
                                      current, int(os.environ["GITHUB_RUN_ATTEMPT"]),
                                      os.environ["GITHUB_SHA"], os.environ.get("BASE_REVISION", ""), repo)
    except (OSError, KeyError, ValueError, TypeError):
        lines += ["Invalid or incomplete browser report. Browser work is unknown.", ""]
    if rows:
        under = sum(row["wall"] <= TARGET_SECONDS for row in rows)
        lines += [f"With **{rows[0]['shards']} acceptance shards**, **{under}/{len(rows)}** successful full PR runs "
                  f"finished required checks within {TARGET_SECONDS // 60} minutes.", ""]
    lines += [f"Comparable successful PR runs in the last 20: **{len(rows)}**. " +
              (f"Nearest-rank p95: **{p95:.0f} s**." if p95 is not None else "No p95 yet."), "",
              "A sample under 20 is preliminary; do not claim long-term p95 from one green run.",
              "Failed runs are excluded from this percentile; inspect their results too. Test retries/flaky outcomes remain in the per-job timing artifacts.", "",
              "| Run | Required span (s) | Initial queue (s) | Browser runner-minutes | All required runner-minutes | Run attempt |",
              "| --- | ---: | ---: | ---: | ---: | ---: |"]
    for row in rows:
        lines.append(f"| [{row['id']}](https://github.com/{repo}/actions/runs/{row['id']}) | {row['wall']:.0f} | "
                     f"{row['queue']:.0f} | {row['browser_minutes']:.1f} | {row['runner_minutes']:.1f} | {row['attempt']} |")
    lines += ["", "Runner-minutes are unweighted elapsed job time, not platform billing credits. The reporting job is outside the required CI gate.", ""]
    with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a") as summary:
        summary.write("\n".join(lines))


if __name__ == "__main__":
    main()
