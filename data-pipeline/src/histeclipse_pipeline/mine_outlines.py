"""The outlines of the world's largest mines, to draw close up (#2078).

One file for each square of 20 degrees that has any, for Histeclipse Earth, from the same archive
as ``mined_land.py``: [Xu et al. 2026](xu2026MinedLand), whose licence and steps of years are
told there. Only mines of 5 square kilometres or more are kept: they are 2,610 of the 74,726, with
68% of the land, and a smaller one is a speck even from the closest view.

**What an outline is.** All the land a mine is thought to have taken by about 2020, not what it
had taken in any earlier year. What of it was seen cleared in each step is given beside it, and
what was seen to turn green again (#2268), which ``mined_land.py`` tells the limits of.

**Simplified.** Corners less than 60 metres from the line are left out, and so are holes smaller
than 5 hectares. The closest view of the globe shows some 40 metres to a dot of the screen.
"""

import csv
import io
import json
import math
import zipfile
from collections import defaultdict
from dataclasses import dataclass
from itertools import pairwise
from typing import TYPE_CHECKING

from histeclipse_pipeline.archaeoglobe import dbf_rows, rings_by_record
from histeclipse_pipeline.empires import ring_area, simplify
from histeclipse_pipeline.header import header
from histeclipse_pipeline.mined_land import (
    ACCESSED,
    CREDIT,
    ENDS,
    FIRST_YEAR,
    HECTARES,
    LICENCE,
    SOURCES,
    TABLE,
    Mine,
    read_mines,
)

if TYPE_CHECKING:
    from collections.abc import Iterable, Iterator
    from pathlib import Path

    from histeclipse_pipeline.empires import Point
    from histeclipse_pipeline.sky import Json

SHAPES = "Global_mine_polygons_74726/Global_mine_polygons_74726"
#: The least land a mine has to be drawn, square kilometres.
LEAST = 5
#: How far a corner strays from the line to be kept, metres.
TOLERANCE = 60
#: The least land a hole has to be kept, square kilometres.
LEAST_HOLE = 0.05
#: Places are whole numbers of this many to a degree: 56 metres apart at most.
PER_DEGREE = 2000
#: Degrees of latitude and longitude to a square.
SQUARE = 20
KM_PER_DEGREE = 111.2
#: A ring that says where it starts and ends has at least a triangle's corners and its first again.
LEAST_CORNERS = 4


@dataclass(frozen=True)
class Outline:
    """One mine: its number in the data set, what is known of its land, and its rings."""

    number: int
    mine: Mine
    #: Each a list of longitudes and latitudes, first its edge, then its holes.
    rings: list[list[Point]]


def _simpler(ring: list[Point]) -> list[Point]:
    """Leave out the corners near the line: measured on the ground, not in degrees."""
    narrow = math.cos(math.radians(ring[0][1]))
    # A closed ring starts and ends at one point: cut it at the corner furthest from there.
    flat = [(x * narrow, y) for x, y in ring]
    far = max(range(len(flat)), key=lambda i: math.dist(flat[0], flat[i]))
    allowed = TOLERANCE / 1000 / KM_PER_DEGREE
    kept = [*simplify(flat[: far + 1], allowed), *simplify(flat[far:], allowed)[1:]]
    return [(x / narrow, y) for x, y in kept]


def _square_km(ring: list[Point]) -> float:
    return ring_area(ring) * KM_PER_DEGREE**2 * math.cos(math.radians(ring[0][1]))


def simpler(rings: list[list[Point]]) -> list[list[Point]]:
    """Simplify a mine's edge and the holes worth drawing."""
    edge, *holes = rings
    kept = (_simpler(hole) for hole in holes if _square_km(hole) >= LEAST_HOLE)
    return [_simpler(edge), *(hole for hole in kept if len(hole) >= LEAST_CORNERS)]


def packed(ring: list[Point]) -> list[Json]:
    """Write a ring: its first latitude and longitude, then each step on, closing itself."""
    places = [(round(y * PER_DEGREE), round(x * PER_DEGREE)) for x, y in ring[:-1]]
    row: list[Json] = [*places[0]]
    for (lat, lon), (next_lat, next_lon) in pairwise(places):
        if (lat, lon) != (next_lat, next_lon):
            row.extend((next_lat - lat, next_lon - lon))
    return row


def square_of(mine: Mine) -> str:
    """Name the square a mine's middle is in by its south-west corner, as ``s40w080``."""
    south = math.floor(mine.latitude / SQUARE) * SQUARE
    west = math.floor(mine.longitude / SQUARE) * SQUARE
    return f"{'s' if south < 0 else 'n'}{abs(south):02}{'w' if west < 0 else 'e'}{abs(west):03}"


def read_outlines(zipped: zipfile.ZipFile) -> Iterator[Outline]:
    """Match each large mine's shape to its row of the table by its number."""
    with zipped.open(TABLE) as table:
        text = io.TextIOWrapper(table, encoding="utf-8-sig", newline="").read()
    numbers = [int(float(row["polygon_id"])) for row in csv.DictReader(io.StringIO(text))]
    mines = dict(zip(numbers, read_mines(io.StringIO(text)), strict=True))
    shapes = rings_by_record(zipped.read(f"{SHAPES}.shp"))
    for row, rings in zip(dbf_rows(zipped.read(f"{SHAPES}.dbf")), shapes, strict=True):
        number = int(float(row["Row"]))
        if mines[number].area >= LEAST:
            yield Outline(number, mines[number], rings)


def outlines_file(square: str, outlines: Iterable[Outline]) -> dict[str, Json]:
    """Build a square's file: its largest mines first."""
    ordered = sorted(outlines, key=lambda each: (-each.mine.area, each.number))
    return {
        **header(
            version=2,
            sources=[source for source in SOURCES if source != "naturalEarth"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Only outlines of {LEAST} square kilometres or more, in squares of {SQUARE} "
                f"degrees by their middle; corners within {TOLERANCE} m of the line and holes "
                f"under {LEAST_HOLE * HECTARES:g} hectares left out; places rounded to "
                f"1/{PER_DEGREE} degree; land by steps of five years, in whole hectares"
            ),
            units={
                "undated": "hectares",
                "cleared": "hectares",
                "regrown": "hectares",
                "rings": f"1/{PER_DEGREE} degree",
            },
        ),
        "note": (
            "An outline is the land a mine had taken by about 2020, not in any earlier year. Its "
            "first ring is its edge, the rest holes. A ring is a latitude and a longitude, then "
            "the steps to each next corner. Undated land was never seen to be cleared. Regrown is "
            "land seen to turn from mine to plants or crops, each time it does: what covers the "
            "ground, not a mine put right, and far less sure than the clearing."
        ),
        "square": square,
        "perDegree": PER_DEGREE,
        "first": FIRST_YEAR,
        "ends": list(ENDS),
        "columns": ["number", "undated", "cleared", "regrown", "rings"],
        "mines": [
            [
                each.number,
                round(each.mine.undated * HECTARES),
                [round(area * HECTARES) for area in each.mine.cleared],
                [round(area * HECTARES) for area in each.mine.regrown],
                [packed(ring) for ring in simpler(each.rings)],
            ]
            for each in ordered
        ],
    }


def build_outlines(archive: Path, folder: Path) -> tuple[int, int]:
    """Write each square's file into ``folder``; return how many mines and squares there are."""
    squares: dict[str, list[Outline]] = defaultdict(list)
    with zipfile.ZipFile(archive) as zipped:
        for outline in read_outlines(zipped):
            squares[square_of(outline.mine)].append(outline)
    folder.mkdir(parents=True, exist_ok=True)
    for square, outlines in sorted(squares.items()):
        made = json.dumps(outlines_file(square, outlines), separators=(",", ":")) + "\n"
        _ = (folder / f"{square}.json").write_text(made, encoding="utf-8")
    return sum(map(len, squares.values())), len(squares)
