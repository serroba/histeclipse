"""Report acceptance discovery and measured work. Only read JSON from artifacts."""
from __future__ import annotations

from collections import Counter
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys

from near_limit import cell
from partition_e2e import description, discover


def manifest(discovery: dict, commit: str) -> dict:
    # Keep config, paths outside the suite, environment and reporter output out of the artifact.
    return {"revision": commit, "tests": discover(discovery)}


def inventory(data: dict, revision: str) -> list[dict]:
    if not revision or data["revision"] != revision or not data["tests"]:
        raise ValueError("Missing or mismatched discovery")
    return data["tests"]


def baseline(repo: str, sha: str, directory: Path) -> list[dict]:
    """Use only discovery from the exact base revision, which each push to main lists (ci.yml's web job)."""
    if not re.fullmatch("[0-9a-f]{40}", sha):
        return []

    def gh(*args: str) -> str:
        return subprocess.run(["gh", "run", *args, "--repo", repo], check=True,
                              capture_output=True, text=True, timeout=20).stdout

    try:
        runs = json.loads(gh("list", "--workflow", "ci.yml", "--branch", "main", "--event", "push",
                             "--commit", sha, "--limit", "1", "--json", "databaseId"))
        if runs:
            gh("download", str(int(runs[0]["databaseId"])), "--name", "acceptance-list",
               "--dir", str(directory))
            return inventory(json.loads((directory / "timings-list.json").read_text()), sha)
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
        pass
    return []


def changes(current: list[dict], base: list[dict], weights: dict) -> list[str]:
    def counts(rows, project):
        return Counter(description(t) for t in rows if t["project"] == project)

    costs = weights["scenarioCosts"]
    lines = ["### Linux acceptance discovery", ""]
    if not base:
        lines += ["No matching base discovery. Additions and removals are unknown.", ""]
    lines += ["| Project | Selected | Added | Removed | Default estimate | Estimated seconds |",
              "| --- | ---: | ---: | ---: | ---: | ---: |"]
    for project in sorted({t["project"] for t in current + base}):
        now, before = counts(current, project), counts(base, project)
        added = (now - before).total() if base else "?"
        removed = (before - now).total() if base else "?"
        missing = sum(n for k, n in now.items() if k not in costs)
        estimated = sum(n * costs.get(k, weights["defaultSeconds"]) for k, n in now.items())
        label = re.sub("[^a-zA-Z0-9_-]", "?", project)
        lines.append(f"| {label} | {now.total()} | {added} | {removed} | {missing} | {estimated:.1f} |")
    # Keep each list compact. Lines locate declarations but do not define their identity.
    def details(label, rows, keys):
        if not keys:
            return
        lines.extend(["", f"<details><summary>{label} ({keys.total()})</summary>", ""])
        for test in rows:
            key = description(test)
            if keys[key] > 0:
                lines.append(f"- {cell(key)} (line {int(test['line'])})")
                keys[key] -= 1
        lines.extend(["", "</details>", ""])

    selected = Counter(map(description, current))
    if base:
        prior = Counter(map(description, base))
        details("Added", current, selected - prior)
        details("Removed", base, prior - selected)
    details("Without a measured estimate", current, Counter(k for k in selected.elements() if k not in costs))
    return lines


def rerun(test: dict, declared: set[tuple]) -> str:
    project, file, line, title = (test[key] for key in ("project", "file", "line", "title"))
    if (project, file, line, title) not in declared:
        return "Declaration not confirmed at this revision. Check the timing artifact."
    if (project not in {"desktop", "desktop-120hz", "mobile"} or type(line) is not int
            or not 0 < line <= 999999
            or not re.fullmatch(r"[A-Za-z0-9_-]+(?:[./][A-Za-z0-9_-]+)*\.spec\.ts", file)):
        return "Unrecognised target. Check the timing artifact."
    if "@live" in title:
        return f"Live smoke only · {project} · {file}:{line}. Use the nightly browser guide."
    args = ["env", "-u", "BASE_URL", "-u", "E2E_SCOPE", "-u", "ENSO_LIVE", "-u", "RELIEF_LIVE",
            "-u", "CURRENTS_LIVE", "pnpm", "exec", "playwright", "test", f"e2e/{file}:{line}",
            f"--project={project}", "--workers=1"]
    return f"{cell(title)} · `{shlex.join(args)}`"


def measured(reports: list[dict], tests: list[dict], count: int) -> list[str]:
    declared = {(t["project"], t["file"], t["line"], " › ".join([t["project"], t["file"], *t["titles"]]))
                for t in tests}
    rows = [test for report in reports for test in report["tests"]]
    attempts = [a for t in rows for a in t["attempts"] if a["status"] != "skipped"]
    missing = sum(all(a["status"] == "skipped" for a in t["attempts"]) for t in rows)
    retries = sum(a["retry"] > 0 for a in attempts)
    seconds = sum(a["durationMs"] for a in attempts) / 1000
    lines = ["", f"Linux reports received **{len(reports)}/{count}**. "
             f"Measured **{seconds:.1f} s** across {len(attempts)} attempts. Retries **{retries}**. "
             f"Skipped or unstarted in these reports **{missing}**."]
    if (len(reports) != count or not tests or
            Counter(t["title"] for t in rows) != Counter(" › ".join([t["project"], t["file"], *t["titles"]])
                                                        for t in tests)):
        lines.append("Partial or unmatched timing data. Missing work is unknown.")
    failures = [t for t in rows if t["outcome"] in ("unexpected", "flaky")]
    if failures:
        lines += ["", "### Reproduce at the tested revision", ""]
        for test in failures[:25]:
            lines.append("- " + rerun(test, declared))
        if len(failures) > 25:
            lines.append("See timing artifacts for remaining cases.")
    return lines


def summary(root: Path, count: int, run: int, attempt: int, revision: str, base_sha: str, repo: str) -> list[str]:
    if not count:
        return ["Linux acceptance was not scheduled or the matrix is incomplete.", ""]
    lines = [f"Tested revision `{revision}`.", ""]
    current = []
    listing = root / "timings-ci-1/timings-list.json"
    if listing.is_file():
        current = inventory(json.loads(listing.read_text()), revision)
        base = baseline(repo, base_sha, root / "base")
        lines += changes(current, base, json.loads(Path(".github/e2e-costs.json").read_text()))
    else:
        lines.append("No discovery for this revision. Changes and reproduction commands are unavailable.")
    reports = []
    for i in range(1, count + 1):
        path = root / f"timings-ci-{i}/timings.json"
        if path.is_file():
            data = json.loads(path.read_text())
            if (data["schemaVersion"] == 1 and data["platform"] == "linux" and data["commit"] == revision
                    and int(data["runId"]) == run and int(data["runAttempt"]) == attempt
                    and int(data["partition"]) == i):
                reports.append(data)
    return lines + measured(reports, current, count) + [""]


if __name__ == "__main__":
    data = manifest(json.loads(Path(sys.argv[1]).read_text()), os.environ["GITHUB_SHA"])
    Path(sys.argv[2]).write_text(json.dumps(data, ensure_ascii=False))
