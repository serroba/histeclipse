"""Lead in Greenland's ice since 1100 BCE, against what natural dust brings (#2079).

One file, ``ice-lead.json``, from two ice cores measured at the Desert Research Institute and
published by the Arctic Data Center: [Renland](renlandCore2024), CC BY 4.0, whose clean ice shows
Rome's mines and ends in 1833, and [Hans Tausen](hansTausenCore2025), CC0, whose dusty ice hides
them and runs on to 1995. They are kept side by side, never joined.

Dust carries lead to the ice too, and cerium with it. Lead over cerium in ice older than 2000 BCE
is taken as the natural ratio, a core's own; ``times`` is how many times that ratio the ice of 25
years holds, the median of its samples. ``natural`` says how far such steps strayed from one
before 2000 BCE, nine in ten of them, so a reader can tell a rise from the ice's own scatter.
"""

import csv
import json
from collections import defaultdict
from dataclasses import dataclass
from statistics import median, quantiles
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

RESOLVE = "https://cn.dataone.org/cn/v2/resolve/urn:uuid:"
RENLAND = "RECAP_DRI_database_121824.csv"
HANS_TAUSEN = "HT95_database_DRI.csv"
#: Each file read: where it is kept, its address, and its SHA-256.
PINS = {
    RENLAND: (
        "renland",
        f"{RESOLVE}8cbe22e6-4c40-48a4-a4df-f82e8bcdb210",
        "511c6018433fe9ae32d2e6e8f7dfa181b0d0746e18bf924ebdedb600130a4446",
    ),
    HANS_TAUSEN: (
        "hans-tausen",
        f"{RESOLVE}2a37f8d5-482d-44b2-8610-fc5e4ecb5c8e",
        "dbb6676dd3ebab01ab820b3e1ba621ddc0ca79860f4e22a3f11430db47c35174",
    ),
}
ACCESSED = "2026-12-25"
CREDIT = (
    "McConnell & Chellman, RECAP ice core (Arctic Data Center, doi:10.18739/A26688M5X), CC BY "
    "4.0; Chellman & McConnell, Hans Tausen 1995 ice core (Arctic Data Center, "
    "doi:10.18739/A2Z31NR00), CC0 1.0"
)
LICENCE = "CC BY 4.0"
#: The first year shown, 1100 BCE, astronomical; and how many years a step covers.
FIRST, STEP = -1099, 25
#: Ice older than this year, 2000 BCE, is taken as natural.
BEFORE_MINING = -1999
#: The fewest samples a step is given from. Old ice is squeezed thin, with fewer to a step than any
#: since 1100 BCE, so its steps stray further: `natural` errs on the wide side.
LEAST = 8
#: What the cores' files write for a value not measured.
MISSING = -0.999
#: Renland's two age scales, in years before 1950.
NEWER, OLDER = "estimated age yb1950, DRI_NGRIP2", "estimated age yb1950, v.1/3-2018"


@dataclass(frozen=True)
class Sample:
    """A slice of ice: its year, astronomical, and its lead over its cerium."""

    year: float
    ratio: float


@dataclass(frozen=True)
class Core:
    """An ice core as the file names it."""

    id: str
    name: str
    source: str
    samples: list[Sample]


def _sample(year: str, lead: str, cerium: str) -> Sample | None:
    """Read one slice; None where lead or cerium was not measured."""
    values = [float(value) if value else MISSING for value in (lead, cerium)]
    if values[0] <= MISSING or values[1] <= 0:
        return None
    return Sample(float(year), values[0] / values[1])


def _rows(text: str) -> Iterable[dict[str, str]]:
    return csv.DictReader(text.removeprefix("\ufeff").splitlines())


def read_renland(text: str) -> list[Sample]:
    """Read Renland's core, whose ages are years before 1950.

    Its newer age scale stops 3,000 years back, where the older one it also gives is within a
    year of it: the older one carries on from there.
    """
    found = (
        _sample(
            str(1950 - float(row[NEWER] or row[OLDER])),
            row["Pb, ng/g"],
            row["Ce, ng/g"],
        )
        for row in _rows(text)
    )
    return [sample for sample in found if sample is not None]


def read_hans_tausen(text: str) -> list[Sample]:
    """Read Hans Tausen's core, whose ages are calendar years."""
    found = (_sample(row["Est_year"], row["Pb_ng_g"], row["Ce_ng_g"]) for row in _rows(text))
    return [sample for sample in found if sample is not None]


def _steps(samples: Iterable[Sample], natural: float) -> dict[int, list[Sample]]:
    """Gather samples by 25-year step, keyed by the step's first year, their ratios over natural."""
    steps: dict[int, list[Sample]] = defaultdict(list)
    for sample in samples:
        first = int((sample.year - FIRST) // STEP) * STEP + FIRST
        steps[first].append(Sample(sample.year, sample.ratio / natural))
    return {first: found for first, found in sorted(steps.items()) if len(found) >= LEAST}


def record(core: Core) -> dict[str, Json]:
    """Build a core's part of the file."""
    old = [sample for sample in core.samples if sample.year < BEFORE_MINING]
    natural = median(sample.ratio for sample in old)
    strayed = quantiles(
        [median(each.ratio for each in step) for step in _steps(old, natural).values()], n=20
    )
    steps = _steps((each for each in core.samples if each.year >= FIRST), natural)
    newest = int(max(sample.year for sample in core.samples))
    points: list[Json] = [
        [
            first,
            min(first + STEP - 1, newest),
            round(median(each.ratio for each in step), 2),
            len(step),
        ]
        for first, step in steps.items()
    ]
    return {
        "id": core.id,
        "name": core.name,
        "source": core.source,
        "ratio": round(natural, 4),
        "natural": [round(strayed[0], 2), round(strayed[-1], 2)],
        "columns": ["first", "last", "times", "samples"],
        "points": points,
    }


def lead_file(files: Mapping[str, str]) -> dict[str, Json]:
    """Build the file from the two cores' tables."""
    cores = [
        Core("renland", "Renland", "renlandCore2024", read_renland(files[RENLAND])),
        Core(
            "hans-tausen",
            "Hans Tausen",
            "hansTausenCore2025",
            read_hans_tausen(files[HANS_TAUSEN]),
        ),
    ]
    return {
        **header(
            version=1,
            sources=[core.source for core in cores],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Lead divided by cerium in each sample, then by the median of that ratio in the "
                "same core's ice older than 2000 BCE; the median of each 25 years, to two "
                f"decimals; steps of under {LEAST} samples left out"
            ),
            units={"times": "times the core's natural lead over cerium"},
        ),
        "cores": [record(core) for core in cores],
    }


def write_ice_lead(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Download both cores, checked against their SHA-256, and write the file; count its steps."""
    files = {
        name: cached(url, sha256, cache / folder / name).read_text(encoding="utf-8")
        for name, (folder, url, sha256) in PINS.items()
    }
    made = lead_file(files)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = out.write_text(body, encoding="utf-8")
    return sum(len(core["points"]) for core in cast("list[dict[str, list[Json]]]", made["cores"]))
