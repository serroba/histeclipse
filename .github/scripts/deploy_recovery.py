"""Follow an empty-file repair using existing GitHub Actions evidence, without probing the site."""
from __future__ import annotations

import argparse
from datetime import datetime
import json
import re
import subprocess

REPO = "serroba/histeclipse"
URL = f"https://github.com/{REPO}/actions/runs/"
ORIGIN = "Redeploy when GitHub serves empty files"
EDGE = "Purge the whole host and ask the edge again"
VERSION = "Wait until the new release is publicly served"
SMOKE = "Run browser scenarios"


def elapsed(start: str | None, end: str | None) -> float | None:
    if not start or not end:
        return None
    seconds = (datetime.fromisoformat(end) - datetime.fromisoformat(start)).total_seconds()
    return seconds if seconds >= 0 else None


def step(job: dict, name: str) -> dict:
    return next((s for s in job.get("steps", []) if s["name"] == name), {})


def request(log: str) -> tuple[str, int | None]:
    """Match the CLI response, never the shell command or the next run by time."""
    ids = re.findall(rf"^\S+ {re.escape(URL)}([1-9]\d*)\s*$", log, re.MULTILINE)
    if len(ids) == 1:
        return "dispatched", int(ids[0])
    if not ids and re.search(r"^.*(?:could not create workflow dispatch|failed to run workflow)", log,
                             re.IGNORECASE | re.MULTILINE):
        return "dispatch failed", None
    return "dispatch unconfirmed", None


def describe(run: dict, jobs: list[dict]) -> dict:
    build = next((j for j in jobs if j["name"] == "Build site"), {})
    live = next((j for j in jobs if j["name"].startswith("Verify live site / Browser checks")), {})
    check = step(live, VERSION)
    smoke = step(live, SMOKE)
    served = run["head_sha"] if check.get("conclusion") == "success" else None
    verified = (served and smoke.get("conclusion") == "success"
                and run.get("conclusion") == "success" and live.get("conclusion") == "success")
    start = run.get("run_started_at") if run["run_attempt"] > 1 else run["created_at"]
    return {
        "url": f"{URL}{run['id']}/attempts/{run['run_attempt']}",
        "sha": run["head_sha"], "result": run.get("conclusion"), "servedSha": served,
        "smoke": smoke.get("conclusion"), "verifiedAt": smoke.get("completed_at") if verified else None,
        "untilBuildCreatedSeconds": elapsed(start, build.get("created_at")),
        "buildQueueSeconds": elapsed(build.get("created_at"), build.get("started_at")),
        "buildStartToSmokeEndSeconds": elapsed(build.get("started_at"), smoke.get("completed_at")),
    }


def recovery(original: dict, jobs: list[dict], log: str, load) -> dict:
    repair = next((j for j in jobs if j["name"] == "Repair empty files"), {})
    origin, edge = step(repair, ORIGIN), step(repair, EDGE)
    first = describe(original, jobs)
    report = {"original": first, "outcome": "unknown", "requestAt": None,
              "requestToVerificationSeconds": None, "originalToVerificationSeconds": None}
    target = first
    if origin.get("conclusion") == "failure":
        report["requestAt"] = origin.get("started_at")
        status, run_id = request(log)
        report["dispatch"] = status
        if run_id is None:
            return report
        report["replacementUrl"] = f"{URL}{run_id}"
        replacement = load(run_id, 1)
        if replacement is None:
            return report
        run, other_jobs = replacement
        if (run["id"] != run_id or run["event"] != "workflow_dispatch" or run["head_branch"] != "main"
                or run["workflow_id"] != original["workflow_id"] or run["run_attempt"] != 1):
            return report
        target = report["replacement"] = describe(run, other_jobs)
    elif edge.get("conclusion") in {"success", "failure"}:
        report["requestAt"] = edge.get("started_at")
        report["dispatch"] = "edge only"
    else:
        return report
    if target["verifiedAt"]:
        report["outcome"] = ("superseded" if target["servedSha"] != first["sha"]
                             else "original verified")
        start = original.get("run_started_at") if original["run_attempt"] > 1 else original["created_at"]
        report["originalToVerificationSeconds"] = elapsed(start, target["verifiedAt"])
        report["requestToVerificationSeconds"] = elapsed(report["requestAt"], target["verifiedAt"])
    elif target["result"] == "failure":
        report["outcome"] = "verification failed"
    return report


def api(path: str) -> str:
    return subprocess.run(["gh", "api", f"repos/{REPO}/actions/{path}"], capture_output=True,
                          text=True, check=True, timeout=30).stdout


def attempt(run_id: int, number: int):
    path = f"runs/{run_id}/attempts/{number}"
    try:
        return json.loads(api(path)), json.loads(api(f"{path}/jobs?per_page=100"))["jobs"]
    except (subprocess.SubprocessError, ValueError):
        return None


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id", type=int, help="Original Deploy run number from its URL")
    parser.add_argument("--attempt", type=int, default=1)
    options = parser.parse_args()
    data = attempt(options.run_id, options.attempt)
    if not data or data[0]["path"] != ".github/workflows/deploy.yml":
        parser.error("Could not read that Deploy attempt. Check the run ID and gh Actions access.")
    run, jobs = data
    log = ""
    for job in jobs:
        if job["name"] == "Repair empty files" and step(job, ORIGIN).get("conclusion") == "failure":
            try:
                log = api(f"jobs/{int(job['id'])}/logs")
            except subprocess.SubprocessError:
                pass  # Expired logs leave the replacement unknown.
    print(json.dumps(recovery(run, jobs, log, attempt), indent=2))


if __name__ == "__main__":
    main()
