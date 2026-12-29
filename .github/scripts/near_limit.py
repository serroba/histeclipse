"""List the e2e tests that ran near their time limit, or needed a retry, on main's recent runs.

Reads the timing reports (timings.json, from e2e/timingReporter.ts) of a few CI runs on main,
one folder per run, and prints a Markdown issue body, or nothing when both lists are empty
(#1965). It only reads the reports' JSON; it never runs anything from them.

A test is near its limit when the median of its first attempts over those runs reaches two
thirds of the limit it ran under (test.slow() included). It is listed as retried when any of
those runs needed a second attempt, whether the retry passed or not.
"""

from __future__ import annotations

import argparse
import json
import statistics
from dataclasses import dataclass, field
from pathlib import Path

NEAR = 2 / 3


@dataclass
class Record:
    """One test across the runs read, newest first."""

    where: str = ""
    limit_ms: float | None = None
    first_ms: list[float] = field(default_factory=list)
    retried: int = 0
    runs: int = 0
    last_outcome: str = ""


def cell(text: str) -> str:
    """Plain table text: a test's title must not become Markdown, HTML or a table column."""
    return "".join(f"&#{ord(c)};" if c in "&<>|`[]\r\n" else c for c in text)


def reports(folder: Path) -> list[dict]:
    """The Linux timing reports in a run's folder: one per shard."""
    found = []
    for path in sorted(folder.rglob("timings.json")):
        report = json.loads(path.read_text())
        if isinstance(report, dict) and report.get("platform") == "linux":
            found.append(report)
    return found


def gather(runs: list[Path]) -> tuple[dict[str, Record], list[Path]]:
    """Each test's record over ``runs`` (newest first), and the runs that had any report."""
    records: dict[str, Record] = {}
    counted: list[Path] = []
    for folder in runs:
        tests = [test for report in reports(folder) for test in report.get("tests", [])]
        if not tests:
            continue
        counted.append(folder)
        for test in tests:
            attempts = [a for a in test.get("attempts", []) if a.get("status") != "skipped"]
            if not attempts:
                continue
            record = records.setdefault(test["title"], Record())
            record.runs += 1
            if not record.where:  # the newest run names the line and the limit
                record.where = f"{test['file']}:{test['line']}"
                record.last_outcome = test.get("outcome", "")
            if record.limit_ms is None and isinstance(test.get("timeoutMs"), (int, float)):
                record.limit_ms = float(test["timeoutMs"])
            first = min(attempts, key=lambda a: a.get("retry", 0))
            record.first_ms.append(float(first["durationMs"]))
            if len(attempts) > 1:
                record.retried += 1
    return records, counted


def near(record: Record) -> bool:
    return (
        record.limit_ms is not None
        and record.limit_ms > 0
        and statistics.median(record.first_ms) >= NEAR * record.limit_ms
    )


OUTCOMES = {"expected": "passed first time", "flaky": "passed on a retry", "unexpected": "failed"}


def seconds(ms: float) -> str:
    return f"{ms / 1000:.1f} s"


def name(title: str, where: str) -> str:
    """'project › file › title' as 'project › file:line › title'."""
    parts = title.split(" › ")
    if len(parts) >= 3:
        return " › ".join([parts[0], where, *parts[2:]])
    return f"{where} › {title}"


def body(runs: list[Path], url: str) -> str:
    """The issue's body, or an empty string when no test is near its limit or retried."""
    records, counted = gather(runs)
    close = sorted(
        (r for r in records.items() if near(r[1])),
        key=lambda r: statistics.median(r[1].first_ms) / (r[1].limit_ms or 1),
        reverse=True,
    )
    retried = sorted((r for r in records.items() if r[1].retried), key=lambda r: -r[1].retried)
    if not close and not retried:
        return ""
    links = ", ".join(f"[{p.name}]({url}{p.name})" if url else p.name for p in counted)
    lines = [
        f"End-to-end tests on main that ran near their time limit or needed a retry, over the last "
        f"{len(counted)} CI runs on main ({links}). Updated after each batch of browser tests on main; closed when both "
        "lists are empty (#1965).",
        "",
    ]
    if close:
        lines += [
            f"### Near their limit ({len(close)})",
            "",
            "The median of each test's first attempts is two thirds of its limit or more.",
            "",
            "| Test | Median | Slowest | Limit | Runs |",
            "| --- | ---: | ---: | ---: | ---: |",
        ]
        for title, r in close:
            lines.append(
                f"| {cell(name(title, r.where))} | {seconds(statistics.median(r.first_ms))} | "
                f"{seconds(max(r.first_ms))} | {seconds(r.limit_ms or 0)} | {r.runs} |"
            )
        lines.append("")
    if retried:
        lines += [
            f"### Retried ({len(retried)})",
            "",
            "| Test | Runs with a retry | Newest run |",
            "| --- | ---: | --- |",
        ]
        for title, r in retried:
            newest = OUTCOMES.get(r.last_outcome, r.last_outcome)
            lines.append(f"| {cell(name(title, r.where))} | {r.retried} of {r.runs} | {cell(newest)} |")
        lines.append("")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("runs", type=Path, nargs="+", help="one folder per run, any order")
    parser.add_argument("--url", default="", help="run links: this, then the run's id")
    args = parser.parse_args()
    # Run ids grow with time: the newest run names each test's line and limit.
    runs = sorted(args.runs, key=lambda p: int(p.name) if p.name.isdigit() else 0, reverse=True)
    print(body(runs, args.url), end="")


if __name__ == "__main__":
    main()
