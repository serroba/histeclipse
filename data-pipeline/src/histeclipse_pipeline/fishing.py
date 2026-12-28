"""The wild fish landed from each of FAO's sea areas since 1950 (#2081), and the farmed (#2349).

**Catch.** FAO's Global Capture Production ([FAO 2026](fishstat), CC BY 4.0), as its yearbook
counts it: fish, crustaceans, molluscs and other water animals by live weight, without whales,
seals and crocodiles, which it counts by the head, or seaweed, pearls, corals and sponges.
Countries report it themselves, and what is thrown back at sea is not in it.

**Farmed.** The same animals raised in ponds, tanks, cages and beds, from FAO's Global Aquaculture
Production, for the whole world: most of it is inland, so it has no place in the sea areas.

**Areas.** FAO's major fishing areas ([FAO 2024](faoFishingAreas), CC BY 4.0), cut to the coast and
simplified. Lines drawn for counting, most of them straight: catch lies along the coasts and
shelves within them, not evenly. Each comes with how much sea is in it, from the outline before it
is simplified, so that a wide area and a narrow one can be compared.
"""

import csv
import hashlib
import io
import json
import math
import re
import urllib.request
import zipfile
from collections import defaultdict
from itertools import pairwise
from typing import TYPE_CHECKING, TypedDict, cast

from histeclipse_pipeline.empires import ring_area
from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.great_acceleration import PINS
from histeclipse_pipeline.groundwater import PER_DEGREE, outline
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.empires import Point
    from histeclipse_pipeline.sky import Json

    #: Tonnes by area and year.
    type Catch = dict[tuple[str, int], float]

#: The catches, shared with the Great Acceleration's curve of fish and pinned there.
CATCHES = "fishstat/Capture_2026.1.0.zip"
#: What farms raise, shared and pinned there too.
FARMED = "fishstat/Aquaculture_2026.1.0.zip"
#: The areas cut to a coarse coastline. The service stamps each answer with the time it was made,
#: so the pin is of the rest.
AREAS_URL = (
    "https://www.fao.org/fishery/geoserver/fifao/ows?service=WFS&version=1.0.0"
    "&request=GetFeature&typeName=fifao:FAO_AREAS_ERASE_LOWRES&outputFormat=json"
    "&CQL_FILTER=F_LEVEL=%27MAJOR%27"
)
AREAS_SHA256 = "a61c2659c6c39b041c1aca0dcbbb0100675ecfb5b7fde50ec8595af39c7e3a92"
STAMP = re.compile(rb'"timeStamp":"[^"]*"')
ACCESSED = "2026-12-26"
CREDIT = (
    "FAO, FishStat: Global Capture Production and Global Aquaculture Production, and FAO Major "
    "Fishing Areas for Statistical Purposes. Fisheries and Aquaculture Division, Rome, CC BY 4.0"
)
LICENCE = "CC BY 4.0"
SOURCES = ["fishstat", "faoFishingAreas"]
FIRST, LAST = 1950, 2024
#: Groups the yearbook leaves out, of the catch and of what is farmed.
LEFT_OUT = frozenset({"PLANTAE AQUATICAE", "MAMMALIA"})
#: Smaller groups it leaves out too, by the start of their names.
LEFT_OUT_KINDS = ("Crocodiles", "Pearls", "Corals", "Sponges")
#: Tonnes of live weight; the rest are counted by the head.
TONNES = "Q_tlw"
#: How far a corner strays from the line, in degrees, before it is kept.
TOLERANCE = 0.1
#: The least an outline covers, in square degrees: smaller lakes of sea and islands go.
LEAST_AREA = 0.1
#: Earth's mean radius, in kilometres.
RADIUS = 6371.0088


class Geometry(TypedDict):
    """An area's outline, as the service gives it: rings of longitude and latitude."""

    type: str
    coordinates: list[list[list[list[float]]]]


class Properties(TypedDict):
    """What the service says of an area, as far as it is used."""

    F_CODE: str
    NAME_EN: str


class Feature(TypedDict):
    """An area."""

    geometry: Geometry
    properties: Properties


class Areas(TypedDict):
    """The service's answer."""

    features: list[Feature]


def read_tonnes(archive: Path, table: str) -> Catch:
    """Add up the tonnes from each area in each year, of the animals the yearbook counts."""
    with zipfile.ZipFile(archive) as files:

        def rows(name: str) -> csv.DictReader[str]:
            return csv.DictReader(io.StringIO(files.read(name).decode("utf-8-sig")))

        counted = {
            row["3A_Code"]: row["Major_Group"] not in LEFT_OUT
            and not row["ISSCAAP_Group_En"].startswith(LEFT_OUT_KINDS)
            for row in rows("CL_FI_SPECIES_GROUPS.csv")
        }
        total: Catch = defaultdict(float)
        for row in rows(table):
            if row["MEASURE"] != TONNES or not counted[row["SPECIES.ALPHA_3_CODE"]]:
                continue
            total[row["AREA.CODE"], int(row["PERIOD"])] += float(row["VALUE"] or 0)
    return dict(total)


def sea_area(rings: list[list[Point]]) -> float:
    """Measure an outline on the globe, in square kilometres: the first ring without its holes."""

    def one(ring: list[Point]) -> float:
        total = sum(
            math.radians(x2 - x1) * (2 + math.sin(math.radians(y1)) + math.sin(math.radians(y2)))
            for (x1, y1), (x2, y2) in pairwise(ring)
        )
        return abs(total) * RADIUS**2 / 2

    whole, *holes = map(one, rings)
    return whole - sum(holes)


def plain(name: str) -> str:
    """Put a name the way it is said: "Pacific, Northwest" is the Northwest Pacific."""
    return " ".join(reversed(name.split(", ")))


def areas(raw: bytes, catch: Catch) -> list[Json]:
    """Give each area's name, thousands of square kilometres of sea, catch by year and outline."""
    found = cast("Areas", json.loads(raw))
    made: list[Json] = []
    for feature in sorted(found["features"], key=lambda each: int(each["properties"]["F_CODE"])):
        code, name = feature["properties"]["F_CODE"], feature["properties"]["NAME_EN"]
        parts: list[list[list[Point]]] = [
            [[(point[0], point[1]) for point in ring] for ring in part]
            for part in feature["geometry"]["coordinates"]
        ]
        drawn = [
            simple
            for part in parts
            for ring in part
            if ring_area(ring) >= LEAST_AREA and (simple := outline(ring, TOLERANCE)) is not None
        ]
        tonnes: list[Json] = [
            round(catch.get((code, year), 0) / 1000) for year in range(FIRST, LAST + 1)
        ]
        sea = round(sum(map(sea_area, parts)) / 1000)
        made.append([plain(name), sea, tonnes, [*drawn]])
    return made


def yearly(tonnes: Catch, without: frozenset[str]) -> list[Json]:
    """Add up every area but those named, in thousand tonnes by the year."""
    return [
        round(
            sum(t for (code, at), t in tonnes.items() if at == year and code not in without) / 1000
        )
        for year in range(FIRST, LAST + 1)
    ]


def fishing_file(
    made: list[Json], catch: Catch, farmed: Catch, codes: frozenset[str]
) -> dict[str, Json]:
    """Build the file: each sea area, and beside them the catch inland and what is farmed."""
    return {
        **header(
            version=1,
            sources=SOURCES,
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Catches added up by area, and what is farmed over the world, without whales, "
                "seals, crocodiles, seaweed, pearls, corals and sponges, and rounded; the "
                f"outlines simplified to {TOLERANCE} degrees, islands and inlets of less than "
                f"{LEAST_AREA} square degrees left out; names put in their spoken order"
            ),
            units={
                "catch": "thousand tonnes, live weight",
                "sea": "thousand square kilometres",
                "outline": (
                    f"latitude and longitude in 1/{PER_DEGREE} of a degree, then each step on"
                ),
            },
        ),
        "first": FIRST,
        "last": LAST,
        "inland": yearly(catch, codes),
        "farmed": yearly(farmed, frozenset()),
        "areas": made,
    }


def codes_of(raw: bytes) -> frozenset[str]:
    """Name the sea areas by their codes."""
    found = cast("Areas", json.loads(raw))
    return frozenset(each["properties"]["F_CODE"] for each in found["features"])


def unstamped(raw: bytes) -> str:
    """Take the SHA-256 of the service's answer without the time it was made."""
    return hashlib.sha256(STAMP.sub(b"", raw)).hexdigest()


def _areas(path: Path) -> bytes:  # pragma: no cover - needs network access
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(AREAS_URL, headers={"User-Agent": "histeclipse-pipeline"})
        with urllib.request.urlopen(request, timeout=600) as response:  # noqa: S310  # pyright: ignore[reportAny]
            _ = path.write_bytes(cast("bytes", response.read()))  # pyright: ignore[reportAny]
    raw = path.read_bytes()
    if unstamped(raw) != AREAS_SHA256:
        message = f"{AREAS_URL}: SHA-256 {unstamped(raw)}, pinned {AREAS_SHA256}"
        raise ValueError(message)
    return raw


def write_fishing(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Bring the catch and the areas in, checked against their pins, and write the file."""
    folder = cache / "fishing"
    pinned = cache / "great-acceleration"
    catch = read_tonnes(cached(*PINS[CATCHES], pinned / CATCHES), "Capture_Quantity.csv")
    farmed = read_tonnes(cached(*PINS[FARMED], pinned / FARMED), "Aquaculture_Quantity.csv")
    raw = _areas(folder / "FAO_AREAS_ERASE_LOWRES.json")
    made = fishing_file(areas(raw, catch), catch, farmed, codes_of(raw))
    out.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    return out.write_text(body, encoding="utf-8")
