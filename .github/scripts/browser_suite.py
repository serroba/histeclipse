"""Select the production smoke tests or one complementary localhost shard."""
from collections import Counter
import json
import os
import subprocess
import sys

from partition_e2e import description, discover

SITE = "https://histeclipse.limits.world/"
LOCAL = tuple(str(i) for i in range(1, 9))
NIGHTLY = ("smoke", *LOCAL)


def plan(part: str) -> tuple[list[str], dict[str, str]]:
    env = os.environ.copy()
    for key in ("E2E_SCOPE", "BASE_URL", "ENSO_LIVE", "RELIEF_LIVE", "CURRENTS_LIVE"):
        env.pop(key, None)
    args = ["pnpm", "exec", "playwright", "test"]
    if part == "smoke":
        env["BASE_URL"] = SITE
        args += ["--grep", "@live"]
    elif part in LOCAL:
        # An absent BASE_URL starts both the production preview and component server.
        args += ["--grep-invert", "@live", f"--shard={part}/{len(LOCAL)}"]
    else:
        raise ValueError("Unknown browser partition")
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
        command, environment = plan(part)
        environment["E2E_JSON"] = f"test-results/results-{part}.json"
        sys.exit(subprocess.call([*command, "--global-timeout=2100000"], env=environment))
