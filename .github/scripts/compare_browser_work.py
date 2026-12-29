"""Compare the Air and Climate futures pilots from local CI downloads. Only read JSON."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
import json
from math import isfinite
from pathlib import Path
from statistics import median

from browser_work import inventory
from ci_metrics import measure
from evaluate_e2e_balance import scenario
from partition_e2e import description
from refresh_e2e_costs import successful_samples, validate

PILOTS = {"air.spec.ts", "climateFutures.spec.ts"}
METRICS = ("queueSeconds", "ciOkSeconds", "browserRunnerMinutes", "requiredRunnerMinutes",
           "attemptMinutes", "retries", "retrySeconds")


def job_metrics(directory: Path, run: int, partitions: int) -> dict:
    meta = directory / "meta.json"
    info = {}
    if meta.exists():
        info = json.loads(meta.read_text())
        if info["id"] != run or info["run_attempt"] != 1 or info["conclusion"] != "success":
            raise ValueError(f"Check workflow ID, attempt and result for {run}")
    data = json.loads((directory / "jobs.json").read_text())
    jobs = data["jobs"]
    if (not jobs or data["total_count"] != len(jobs)
            or any(j["run_id"] != run or j["run_attempt"] != 1 for j in jobs)):
        raise ValueError(f"Incomplete or mismatched jobs for {run}")
    # Older downloads omit the run start. Only queue depends on it, so discard that field below.
    start = info.get("created_at")
    row = measure({"id": run, "created_at": start or jobs[0]["started_at"]}, jobs)
    if not row or row["shards"] != partitions:
        raise ValueError(f"Run {run} needs a successful full matrix and CI OK")
    return {"id": run, "event": info.get("event"), "queueSeconds": row["queue"] if start else None,
            "ciOkSeconds": row["wall"], "browserRunnerMinutes": round(row["browser_minutes"], 3),
            "requiredRunnerMinutes": round(row["runner_minutes"], 3)}


def work(tests: list[dict]) -> dict:
    attempts = [a for test in tests for a in test["attempts"] if a["status"] != "skipped"]
    for attempt in attempts:
        ms, retry = attempt.get("durationMs"), attempt.get("retry")
        if (type(ms) not in (int, float) or not isfinite(ms) or ms < 0
                or type(retry) is not int or retry < 0):
            raise ValueError("Invalid attempt duration or retry")
    retries = [a for a in attempts if a["retry"] > 0]
    documents = [(a.get("phases") or {}).get("navigations") for a in attempts]
    measured = documents and all(type(n) is int and n >= 0 for n in documents)
    return {"cases": len(tests), "navigations": sum(documents) if measured else None,
            "retries": len(retries),
            "retrySeconds": sum(a["durationMs"] for a in retries) / 1000,
            "attemptMinutes": round(sum(a["durationMs"] for a in attempts) / 60000, 3)}


class Cohort:
    def __init__(self, directories: list[Path], partitions: int):
        self.runs = []
        self.cases = {}
        self.counts = Counter()
        self.samples = defaultdict(list)
        for directory in sorted(directories):
            reports = [json.loads(p.read_text()) for p in sorted(directory.glob("timings-ci-*/timings.json"))]
            validate(reports, partitions)
            if len(reports) != partitions:
                raise ValueError("Supply one workflow run per directory")
            run = int(reports[0]["runId"])
            commit = reports[0]["commit"]
            tests = [t for report in reports for t in report["tests"]]
            cases = {description(scenario(t)): (t["file"], t["project"]) for t in tests}
            listing = directory / "timings-ci-1/timings-list.json"
            if listing.exists():
                declared = inventory(json.loads(listing.read_text()), commit)
                if Counter(map(description, declared)) != Counter(cases.keys()):
                    raise ValueError(f"Run {run} disagrees with its discovery list")
            pilot = [t for t in tests if t["file"] in PILOTS]
            self.runs.append({**job_metrics(directory, run, partitions), "commit": commit,
                              **work(tests), "pilots": work(pilot) if pilot else None})
            self.cases.update(cases)
            self.counts.update(cases.keys())
            for key, costs in successful_samples(reports).items():
                self.samples[key].extend(costs.values())

    def summary(self) -> dict:
        def typical(key):
            values = [run[key] for run in self.runs]
            return None if None in values else round(median(values), 3)

        return {"runs": self.runs, "medians": {k: typical(k) for k in METRICS}}


def compare(before: Cohort, after: Cohort) -> dict:
    runs = before.runs + after.runs
    if not before.runs or not after.runs or len({r["id"] for r in runs}) != len(runs):
        raise ValueError("Need distinct workflow runs on both sides")
    cases = before.cases | after.cases
    pilots = {k for k, (file, _) in cases.items() if file in PILOTS}
    matched = {k for k in cases if all(c.counts[k] == len(c.runs) and k in c.samples
                                       for c in (before, after))}

    def totals(keys):
        common = keys & matched
        left = sum(median(before.samples[k]) for k in sorted(common))
        right = sum(median(after.samples[k]) for k in sorted(common))
        return {"matched": len(common), "added": len(keys - before.cases.keys()),
                "removed": len(keys - after.cases.keys()),
                "missing": len((keys & before.cases.keys() & after.cases.keys()) - common),
                "beforeSeconds": round(left, 4) if common else None,
                "afterSeconds": round(right, 4) if common else None,
                "reductionPercent": round(100 * (1 - right / left), 2) if left else None}

    def detail(key):
        row = {"case": key, "matched": key in matched}
        for side, c in [("before", before), ("after", after)]:
            samples = c.samples.get(key, [])
            row[side] = {"selectedRuns": c.counts[key], "cleanRuns": len(samples),
                         "medianSeconds": round(median(samples), 4) if samples else None}
        return row

    other = sorted(matched - pilots, key=lambda k: (-median(after.samples[k]), k))
    post = sum(r["event"] == "pull_request" for r in after.runs)
    complete = pilots <= matched and {cases[k][0] for k in pilots} == PILOTS
    review = post >= 30 and complete and all(r["event"] == "pull_request" for r in runs)
    combined = totals(pilots)
    baseline = combined["beforeSeconds"]
    return {"before": before.summary(), "after": after.summary(),
            "postPrRuns": post, "status": "review representativeness" if review else "preliminary",
            "goalReductionPercent": 30, "goalSeconds": round(baseline * 0.7, 4) if baseline else None,
            "pilots": combined,
            "bySpecAndProject": {f"{file}/{project}": totals({k for k in pilots if cases[k] == (file, project)})
                                 for file, project in sorted({cases[k] for k in pilots})},
            "allCases": totals(cases.keys()), "pilotCases": [detail(k) for k in sorted(pilots)],
            "otherExpensiveCases": [detail(k) for k in other[:5]]}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--before", type=Path, nargs="+", required=True)
    parser.add_argument("--after", type=Path, nargs="+", required=True)
    parser.add_argument("--partitions", type=int, default=14)
    args = parser.parse_args()
    try:
        result = compare(Cohort(args.before, args.partitions), Cohort(args.after, args.partitions))
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2, ensure_ascii=False, allow_nan=False))


if __name__ == "__main__":
    main()
