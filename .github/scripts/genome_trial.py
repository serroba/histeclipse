"""Replay the genome proposal against full Linux reports. This never selects a CI job."""
from __future__ import annotations

import argparse
from collections import Counter
import json
from pathlib import Path
import re

from evaluate_e2e_balance import scenario
from partition_e2e import description, discover

# Exact desktop declarations. Keep Gurgy, Winterborne, both multi-site journeys,
# Roopkund's two dates and the other stories in every proposal.
STORIES = {
    "the story of the tomb at Hazleton North is found in Explore and ends with its people",
    "the story of Mtwapa is found in Explore, goes south to the Swahili coast and ends with its people",
    "the story of Çatalhöyük is found in Explore and ends with its people",
    "the story “Cousins across the sea” is found in Explore and ends with its people",
}
CANDIDATES = {f"[desktop] › genomes.spec.ts › {title} (#2213) @acceptance" for title in STORIES}
CONTROLS = ("families at Gurgy", "two neighbouring cemeteries", "Roopkund Lake")


def proposed(tests: list[dict], files: list[dict], expected: int | None) -> list[dict]:
    """Only independent test inputs are eligible. Runtime dependencies can cross feature folders."""
    if not files or len(files) != expected or len({f.get("filename") for f in files}) != expected:
        return tests
    for change in files:
        name = change.get("filename") or ""
        if change.get("status") not in ("added", "modified") or "previous_filename" in change:
            return tests
        if not (re.fullmatch(r"e2e/perf/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(ts|md)", name)
                or re.fullmatch(r"e2e/(?:cosmicWeb|galaxyWide|climateFutures|exoplanets|nebulae)\.spec\.ts", name)):
            return tests
    keys = Counter(map(description, tests))
    if any(keys[key] != 1 for key in CANDIDATES):
        return tests
    for part in CONTROLS:
        if sum(n for k, n in keys.items() if k.startswith("[desktop] › genomes.spec.ts › ") and part in k) != 1:
            return tests
    return [test for test in tests if description(test) not in CANDIDATES]


def replay(reports: list[dict], diff: dict, current: list[dict], partitions: int = 14) -> dict:
    """GitHub commit comparison for the tested merge, first page requested with per_page=100."""
    if (len(reports) != partitions or sorted(int(r["partition"]) for r in reports) != list(range(1, partitions + 1))
            or len({r["runId"] for r in reports}) != 1
            or any(r["schemaVersion"] != 1 or r["platform"] != "linux" or str(r["runAttempt"]) != "1"
                   or r["workers"] != 2 or r["status"] not in ("passed", "failed")
                   or not r["tests"] for r in reports)):
        raise ValueError("Use every Linux partition from a completed first attempt")
    rows = [t for r in reports for t in r["tests"]]
    tests = [scenario(t) for t in rows]
    files = diff.get("files", [])
    # Fewer than one full API page at the tested two-parent merge. In ambiguous cases keep all.
    complete = (len(diff.get("parents", [])) == 2 and len(files) < 100 and diff.get("sha")
                and all(r["commit"] == diff["sha"] for r in reports))
    plan = proposed(tests, files, len(files) if complete else None)
    if proposed(current, files, len(files)) == current:
        plan = tests
    omitted = Counter(map(description, tests)) - Counter(map(description, plan))
    avoided = [t for t in rows if description(scenario(t)) in omitted]
    signals = [t for t in rows if t["outcome"] in ("unexpected", "flaky") or len(t["attempts"]) > 1]
    return {
        "run": reports[0]["runId"], "selected": len(rows), "omitted": len(avoided),
        "attemptMs": sum(t["durationMs"] for t in rows),
        "avoidedMs": sum(t["durationMs"] for t in avoided),
        "retries": sum(max(0, len(t["attempts"]) - 1) for t in rows),
        "signals": [t["title"] for t in signals],
        "missed": [t["title"] for t in avoided if t in signals or t["outcome"] != "expected"
                   or not t["attempts"] or t["attempts"][0]["status"] != "passed"],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("discovery", type=Path)
    parser.add_argument("runs", type=Path, nargs="+")
    options = parser.parse_args()
    current = discover(json.loads(options.discovery.read_text()))
    results = []
    for directory in options.runs:
        reports = [json.loads(p.read_text()) for p in sorted(directory.glob("timings-ci-*.json"))]
        diff = json.loads((directory / "diff.json").read_text())
        results.append(replay(reports, diff, current))
    if len({r["run"] for r in results}) != len(results):
        parser.error("Duplicate run")
    print(json.dumps({"runs": results, "eligible": sum(bool(r["omitted"]) for r in results),
                      "totals": {key: sum(r[key] for r in results)
                                 for key in ("selected", "omitted", "attemptMs", "avoidedMs", "retries")}},
                     indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
