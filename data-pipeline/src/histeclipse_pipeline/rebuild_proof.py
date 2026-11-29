"""The weekly proof that the served data can be made again from its public sources (#1372).

A few small datasets, whose sources are fixed archives that need no account, are rebuilt from
nothing and compared with what the site serves. They must match exactly, but for ``accessed``:
a writer stamps the day it runs there. ``docs/rebuild.md`` says how every other file is made.
"""

import json
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

if TYPE_CHECKING:
    from pathlib import Path

#: The commands rebuilt, each with the file it writes under ``public/data``.
PROVED: dict[str, str] = {
    "atmosphere": "atmosphere.json",
    "eruptions": "eruptions.json",
    "ics": "ics-chart.json",
    "polarity": "polarity.json",
    "radiocarbon": "radiocarbon.json",
}
#: The header's day of access, which a rebuild sets to the day it runs.
STAMPED = "accessed"


@dataclass(frozen=True)
class Outcome:
    """What rebuilding one command gave: matching, or what differed or failed."""

    command: str
    file: str
    problem: str | None


def differences(built: Path, served: Path) -> list[str]:
    """List the top-level fields that differ between a rebuilt file and the served one."""
    if not built.exists():
        return ["the file was not written"]
    if built.suffix != ".json":
        return [] if built.read_bytes() == served.read_bytes() else ["its bytes"]
    new = cast("dict[str, object]", json.loads(built.read_text()))
    old = cast("dict[str, object]", json.loads(served.read_text()))
    fields = sorted((set(new) | set(old)) - {STAMPED})
    return [field for field in fields if new.get(field) != old.get(field)]


def outcome(command: str, file: str, built: Path, served: Path) -> Outcome:
    """Compare one rebuilt file with the served one."""
    differ = differences(built, served)
    return Outcome(command, file, None if not differ else "differs in " + ", ".join(differ))


def report(outcomes: list[Outcome]) -> str:
    """Write the Markdown report: one line for each command, the failures first."""
    failed = [each for each in outcomes if each.problem is not None]
    head = (
        f"{len(failed)} of {len(outcomes)} datasets did not rebuild as served."
        if failed
        else f"All {len(outcomes)} datasets rebuilt as served."
    )
    lines = [
        f"- `{each.command}` → `public/data/{each.file}`: {each.problem or 'matches'}"
        for each in sorted(outcomes, key=lambda each: (each.problem is None, each.command))
    ]
    return "\n".join([head, "", *lines, ""])
