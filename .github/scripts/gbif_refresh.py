"""The monthly refresh of the living records from GBIF's snapshot (#1401), for its workflow.

`check` says whether the snapshot just counted is newer than the one the site serves (the
month in `living-birds.json`'s `download.key`). `issue` opens, or brings up to date, the one
issue that says a new month's files are on their branch, with a link that opens the pull
request already written: a person opens it, so CI runs on it as on any other, and the change
is looked at before it merges. Workflows here cannot open pull requests themselves (#1401).
"""

import json
import os
import subprocess
import sys
import urllib.parse
from pathlib import Path

SERVED = Path("public/data/life-stories/living-birds.json")
TITLE = "GBIF's snapshot of {month} is counted: living records ready for review"


def month_of(key: str) -> str:
    """Give the month of a snapshot's folder (`occurrence/2026-11-01`), or '' for none."""
    return key.rsplit("/", 1)[-1] if key else ""


def served_month(path: Path) -> str:
    """Give the month of the snapshot the site serves now, or '' if it names none."""
    if not path.exists():
        return ""
    download = json.loads(path.read_text()).get("download") or {}
    return month_of(str(download.get("key", "")))


def counted_month(snapshot_json: Path) -> str:
    """Give the month of the snapshot just counted, from `gbif-aggregate`'s `snapshot.json`."""
    return month_of(str(json.loads(snapshot_json.read_text())["folder"]))


def is_new(counted: str, served: str, *, force: bool) -> bool:
    """Whether to write the files: a later month than the one served, or when asked to."""
    return force or counted > served


def compare_url(repository: str, branch: str, title: str, body: str) -> str:
    """Give the link that opens the pull request from `branch`, its title and body written."""
    query = urllib.parse.urlencode({"expand": "1", "title": title, "body": body})
    return f"https://github.com/{repository}/compare/main...{urllib.parse.quote(branch)}?{query}"


def pull_request_body(month: str, issue: int, run_url: str) -> str:
    """Give the pull request's body: what it is, where it was made, and the issue it closes."""
    return (
        f"Living records from GBIF's snapshot of {month}, counted and written by the "
        f"[GBIF snapshot aggregates run]({run_url}).\n\n"
        "Check the counts in the issue, and that the stories at today look right; the files "
        "are only counts, so CI checks their shape and the site's tests.\n\n"
        f"Closes #{issue}.\n\n"
        "🤖 Made by the monthly GBIF snapshot workflow."
    )


def issue_body(month: str, summary: list[str], link: str, run_url: str) -> str:
    """Give the issue's body: the month, the genera found for each group, and how to go on."""
    lines = "\n".join(f"- {line}" for line in summary) or "- (no summary)"
    return (
        f"GBIF's occurrence snapshot of **{month}** has been counted, and each group's living "
        f"records written to the branch `gbif-snapshot/{month}` ([run]({run_url})).\n\n"
        f"{lines}\n\n"
        f"**[Open the pull request]({link})**, already written; opening it runs CI. "
        "It closes this issue when it merges.\n\n"
        "Made by the monthly GBIF snapshot workflow (#1401)."
    )


def summary_of(output: str) -> list[str]:
    """Pick, from `life-living`'s output, its line for each group."""
    return [line.strip() for line in output.splitlines() if line.startswith("living ")]


def _gh(*args: str) -> str:  # pragma: no cover - runs the GitHub CLI
    return subprocess.run(["gh", *args], capture_output=True, text=True, check=True).stdout


def _check() -> None:  # pragma: no cover - reads the workflow's environment
    counted = counted_month(Path(os.environ["COUNTED"]))
    served = served_month(SERVED)
    new = is_new(counted, served, force=os.environ.get("FORCE") == "true")
    with Path(os.environ["GITHUB_OUTPUT"]).open("a") as output:
        output.write(f"month={counted}\nnew={json.dumps(new)}\n")
    print(f"counted {counted}, served {served or 'none'}: {'new' if new else 'already served'}")


def _issue() -> None:  # pragma: no cover - opens or edits the issue through the GitHub CLI
    month = os.environ["MONTH"]
    repository = os.environ["GITHUB_REPOSITORY"]
    run_url = os.environ["RUN_URL"]
    summary = summary_of(Path(os.environ["SUMMARY"]).read_text())
    title = TITLE.format(month=month)
    found = json.loads(
        _gh("issue", "list", "--state", "open", "--search", f'"{title}" in:title', "--json", "number,title")
    )
    numbers = [item["number"] for item in found if item["title"] == title]
    if numbers:
        number = numbers[0]
    else:
        made = _gh("issue", "create", "--title", title, "--body", "Counting…")
        number = int(made.strip().rsplit("/", 1)[-1])
    branch = f"gbif-snapshot/{month}"
    link = compare_url(
        repository,
        branch,
        f"Living records from GBIF's snapshot of {month} (#1401)",
        pull_request_body(month, number, run_url),
    )
    _ = _gh("issue", "edit", str(number), "--body", issue_body(month, summary, link, run_url))
    print(f"issue #{number}: {link}")


if __name__ == "__main__":  # pragma: no cover
    {"check": _check, "issue": _issue}[sys.argv[1]]()
