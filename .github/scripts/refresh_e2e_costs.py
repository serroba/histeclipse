"""Refresh scenario estimates from downloaded Linux timing artifacts, without learning retries."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from statistics import median


def validate(reports: list[dict], partitions: int) -> None:
    """Do not infer completeness from the highest numbered artifact we happened to receive."""
    runs: dict[str, list[dict]] = {}
    for report in reports:
        if (report.get("status") != "passed" or str(report.get("runAttempt")) != "1"
                or not report.get("tests") or not report.get("commit") or report.get("workers") != 2):
            raise ValueError("Use successful first workflow attempts with two workers and nonempty reports")
        runs.setdefault(str(report["runId"]), []).append(report)
    expected = list(range(1, partitions + 1))
    if partitions < 2 or not runs:
        raise ValueError("Need a complete Linux matrix")
    for run, batch in runs.items():
        if (sorted(int(r["partition"]) for r in batch) != expected
                or len({r["commit"] for r in batch}) != 1):
            raise ValueError(f"Run {run} needs one report per partition at one revision")


def successful_samples(reports: list[dict]) -> dict[str, dict[str, float]]:
    """Unrounded seconds by scenario and run, using only clean passes."""
    samples: dict[str, dict[str, float]] = {}
    seen: set[tuple[str, str]] = set()
    for report in reports:
        if report.get("schemaVersion") != 1 or report.get("platform") != "linux":
            raise ValueError("Expected Linux timingReporter schema 1 artifacts")
        run = str(report["runId"])
        for test in report["tests"]:
            project = test["project"]
            title = test["title"].removeprefix(f"{project} › ")
            key = f"[{project}] › {title}"
            if (run, key) in seen:
                raise ValueError("Duplicate scenario in a run: provide each partition once")
            seen.add((run, key))
            attempts = test["attempts"]
            if (test["outcome"] != "expected" or test["expectedStatus"] != "passed"
                    or len(attempts) != 1 or attempts[0]["status"] != "passed"
                    or attempts[0].get("retry", 0) != 0):
                continue
            samples.setdefault(key, {})[run] = attempts[0]["durationMs"] / 1000
    return samples


def estimates(reports: list[dict], minimum: int = 3) -> dict:
    samples = successful_samples(reports)
    runs = {str(report["runId"]) for report in reports}
    costs = {key: round(median(values.values()), 1) for key, values in sorted(samples.items())
             if len(values) >= minimum}
    if not costs:
        raise ValueError("Not enough successful first-attempt samples")
    return {"schemaVersion": 2, "sourceRuns": sorted(map(int, runs), reverse=True),
            "estimator": "median of successful, non-retried attempts by scenario; unseen scenarios use defaultSeconds",
            "defaultSeconds": 10, "scenarioCosts": costs}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reports", type=Path, nargs="+")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--partitions", type=int, default=14, help="Expected number of input partitions per run")
    options = parser.parse_args()
    reports = [json.loads(path.read_text()) for path in options.reports]
    validate(reports, options.partitions)
    result = estimates(reports)
    options.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
