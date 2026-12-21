"""Select the production smoke tests or one complementary localhost shard."""
from collections import Counter
import json
import os
from pathlib import Path
import re
import subprocess
import sys

from partition_e2e import description, discover

SITE = "https://histeclipse.limits.world/"
LOCAL = tuple(str(i) for i in range(1, 9))
NIGHTLY = ("smoke", *LOCAL)


def target_args(target: str, project: str) -> list[str]:
    # Treat the dispatch input as a literal repository path, never CLI options
    # or a user-supplied regular expression. Empty matches fail in Playwright.
    if project not in ("all", "desktop", "mobile", "desktop-120hz"):
        raise ValueError("Unknown browser profile")
    file, sep, line = target.removeprefix("e2e/").partition(":")
    if (not re.fullmatch(r"[A-Za-z0-9_-]+(?:[./][A-Za-z0-9_-]+)*[.]spec[.]ts", file)
            or (sep and not re.fullmatch(r"[1-9][0-9]{0,5}", line))
            or not (Path("e2e") / file).is_file()):
        raise ValueError("Choose one e2e spec, optionally followed by :line")
    pattern = re.escape("/e2e/" + file) + "$" + sep + line
    return [pattern] + ([] if project == "all" else ["--project", project])


def plan(part: str, mode: str = "nightly", target: str = "", project: str = "all") -> tuple[list[str], dict[str, str]]:
    env = os.environ.copy()
    for key in ("E2E_SCOPE", "BASE_URL", "ENSO_LIVE", "RELIEF_LIVE", "CURRENTS_LIVE"):
        env.pop(key, None)
    args = ["pnpm", "exec", "playwright", "test"]
    if mode not in ("targeted", "targeted-live") and (target or project != "all"):
        raise ValueError("Target filters require targeted mode")
    if part == "smoke" and mode in ("nightly", "smoke"):
        env["BASE_URL"] = SITE
        args += ["--grep", "@live"]
    elif part == "target" and mode in ("targeted", "targeted-live"):
        args += target_args(target, project)
        if mode == "targeted-live":
            env["BASE_URL"] = SITE
    elif part in LOCAL and mode in ("nightly", "full-local", "full-production"):
        if mode == "nightly":
            args += ["--grep-invert", "@live"]
        if mode == "full-production":
            env["BASE_URL"] = SITE
        args.append(f"--shard={part}/{len(LOCAL)}")
    else:
        raise ValueError("Unknown browser partition or mode")
    return args, env


def selected(args: list[str], env: dict[str, str]) -> Counter:
    report = subprocess.check_output([*args, "--list", "--reporter=json"], env=env)
    return Counter(map(description, discover(json.loads(report))))


def verify() -> None:
    # Check actual Playwright discovery, including project filters and sharding.
    expected = selected(["pnpm", "exec", "playwright", "test"], plan("1")[1])
    actual = Counter()
    for part in NIGHTLY:
        cases = selected(*plan(part))
        print(f"{part}: {cases.total()} executions")
        actual.update(cases)
    if actual != expected:
        raise ValueError(f"Missing {expected - actual}, extra {actual - expected}")
    print(f"All {actual.total()} executions accounted for")


if __name__ == "__main__":
    if sys.argv[1:] == ["--verify"]:
        verify()
    else:
        part = os.environ["PART"]
        command, environment = plan(
            part, os.getenv("BROWSER_MODE", "nightly"), os.getenv("TARGET", ""),
            os.getenv("TARGET_PROJECT", "all"),
        )
        environment["E2E_JSON"] = f"test-results/results-{part}.json"
        sys.exit(subprocess.call([*command, "--global-timeout=2100000"], env=environment))
