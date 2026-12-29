"""Which CI jobs run. Pull requests: a conservative selection, where unknown or incomplete changes run
everything. Main: the fast jobs on each push, the browser and GPU tests in batches (#2536)."""
from __future__ import annotations

import json
import os
from pathlib import Path
import sys
from urllib.request import Request, urlopen

JOBS = ("web", "e2e", "gpu", "pipeline", "plates", "workflows", "docs")
# The workflow jobs each selection runs: unit tests with coverage run beside the rest of web (#1427).
JOB_IDS = {**{job: (job,) for job in JOBS}, "gpu": ("e2e-macos-gpu",), "web": ("web", "coverage")}
# The slow jobs, on nearly every runner there is: each pull request runs them before it merges.
BROWSERS = ("e2e", "gpu")


def full() -> dict[str, bool]:
    return {job: job != "docs" for job in JOBS}


def pushed() -> dict[str, bool]:
    return {job: enabled and job not in BROWSERS for job, enabled in full().items()}


def batch(tested: bool) -> dict[str, bool]:
    """Main's browser and GPU tests, unless an earlier batch already ran them on this commit."""
    return {job: job in BROWSERS and not tested for job in JOBS}


def documentation(path: str) -> bool:
    # public/ contains runtime sky-culture Markdown; never classify it as documentation.
    return path.endswith(".md") and ("/" not in path or path.startswith(("docs/", "e2e/")))


def select(files: list[dict], expected: int | None) -> dict[str, bool]:
    if not files or len(files) != expected:
        return full()
    plan = dict.fromkeys(JOBS, False)
    for file in files:
        # Renames affect both the old and new subsystem, including a runtime file renamed to docs.
        for path in [file["filename"], *([file["previous_filename"]] if "previous_filename" in file else [])]:
            if documentation(path):
                plan["docs"] = True
            elif path.startswith("data-pipeline/"):
                # Other assets (e.g. JSON fixtures) also need repository-wide formatting checks.
                if not (path.endswith((".py", ".pyi", ".toml", ".lock", ".ini", ".cfg"))
                        or Path(path).name == ".python-version"):
                    return full()
                plan["plates" if path.startswith("data-pipeline/plates/") else "pipeline"] = True
            else:
                return full()
    return plan


def validate(needs: dict, idle: bool = False) -> None:
    """``idle``: a scheduled batch may select nothing, when main has not moved. Nothing else may."""
    if needs.get("changes", {}).get("result") != "success":
        raise ValueError("Change selection failed: CI cannot pass")
    plan = json.loads(needs["changes"]["outputs"]["plan"])
    if set(plan) != set(JOBS) or any(type(value) is not bool for value in plan.values()):
        raise ValueError("Incomplete or invalid job plan")
    if not any(plan.values()) and not idle:
        raise ValueError("Empty job plan")
    for job, selected in plan.items():
        for job_id in JOB_IDS[job]:
            result = needs.get(job_id, {}).get("result")
            if selected and result != "success":
                raise ValueError(f"Selected job {job_id} did not succeed: {result}")
            if not selected and result not in ("success", "skipped"):
                raise ValueError(f"Unselected job {job_id} failed, was cancelled, or is missing: {result}")


def get(path: str, token: str):
    request = Request(f"https://api.github.com/repos/{path}",
                      headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
    with urlopen(request, timeout=20) as response:
        return json.load(response)


def pull_files(repo: str, number: int, token: str) -> list[dict]:
    files = []
    for page in range(1, 31):
        found = get(f"{repo}/pulls/{number}/files?per_page=100&page={page}", token)
        files.extend(found)
        if len(found) < 100:
            break
    return files


def already_tested(repo: str, sha: str, token: str) -> bool:
    """Whether a batch finished on this commit, green or red. A cancelled or timed-out one did not."""
    runs = get(f"{repo}/actions/workflows/ci.yml/runs?event=schedule&head_sha={sha}&per_page=20", token)
    return any(run["head_sha"] == sha and run["conclusion"] in ("success", "failure")
               for run in runs["workflow_runs"])


def main() -> None:
    if "--gate" in sys.argv:
        validate(json.loads(os.environ["NEEDS"]), idle=os.environ["GITHUB_EVENT_NAME"] == "schedule")
        return
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    name = os.environ["GITHUB_EVENT_NAME"]
    plan = full()  # Unknown event types retain the complete integration check.
    if name == "push":
        plan = pushed()
    elif name == "workflow_dispatch" and os.environ["GITHUB_REF"] == "refs/heads/main":
        # Only main: on a pull request's branch, CI OK would pass without lint, types or unit tests.
        plan = batch(tested=False)
    elif name == "schedule":
        try:
            tested = already_tested(os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_SHA"], os.environ["GH_TOKEN"])
        except Exception as error:
            print(f"Earlier batches unavailable ({type(error).__name__}); running the browser tests")
            tested = False
        plan = batch(tested)
    elif name == "pull_request":
        try:
            pr = event["pull_request"]
            files = pull_files(os.environ["GITHUB_REPOSITORY"], int(pr["number"]), os.environ["GH_TOKEN"])
            plan = select(files, pr.get("changed_files"))
        except Exception as error:
            print(f"Change list unavailable ({type(error).__name__}); running all jobs")
    with Path(os.environ["GITHUB_OUTPUT"]).open("a") as output:
        for job, selected in plan.items():
            output.write(f"{job}={json.dumps(selected)}\n")
        output.write(f"plan={json.dumps(plan, separators=(',', ':'))}\n")
    print("Selected:", ", ".join(job for job, selected in plan.items() if selected) or "nothing new to test")


if __name__ == "__main__":
    main()
