"""How far down the world's groundwater is, and where it is dropping (#2081).

From [Jasechko et al. 2024](jasechko2024Data), CC BY 4.0: the depth to water in wells, a figure for
each year measured, and the outlines of the 1,693 aquifers they study. One file for Histeclipse
Earth, with two parts.

**Aquifers.** Each one's outline and the middle trend of its wells from 2000 to 2022, as the makers
worked it out ([Jasechko et al. 2024](jasechko2024)): metres deeper each year, or shallower where
it is below nothing. Their wells are more than those they may share, so this part covers countries,
such as India and Iran, that the second does not.

**Years.** The wells whose readings are shared, by the square of one degree: how much deeper or
shallower the water was in each year since 1950 than in 2000. Wells start and stop, so a plain
middle depth would jump as they do. Each square's years are lined up through the wells they share:
the wells' own depths and the years' changes are found together, as those that leave the least
difference from the readings, added up. A broken well counts for little that way. Only years that
wells link to 2000 are kept, five or more to each link, if need be by way of other years.
Four squares in five are
in North America, most of the rest in Europe.
"""

import csv
import io
import json
import math
import zipfile
from dataclasses import dataclass
from itertools import pairwise
from typing import TYPE_CHECKING, cast

import numpy as np
from openpyxl import load_workbook

from histeclipse_pipeline.archaeoglobe import dbf_rows, rings_by_record
from histeclipse_pipeline.empires import simplify
from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.empires import Point
    from histeclipse_pipeline.sky import Json

    type Floats = npt.NDArray[np.float64]
    type Whole = npt.NDArray[np.int64]
    type Known = npt.NDArray[np.bool_]
    #: Each reading's well, year, depth, latitude and longitude.
    type Readings = tuple[Whole, Whole, Floats, Floats, Floats]

URL = "https://zenodo.org/api/records/10003697/files/{name}/content"
WELLS = "Jasechko_et_al_2024_GroundwaterLevelData.zip"
OUTLINES = "Jasechko_et_al_2024_AquiferSpatialData.zip"
TABLES = "Jasechko_et_al_2024_SupplementaryTables.zip"
PINS = {
    WELLS: "a0ccf8c4113abdb08da22c84be84e296224111a2f23421c049d8d0db52e6877b",
    OUTLINES: "780e52ee37c81396d582d6d2e516a839d512043215cea120928225ca889edcc4",
    TABLES: "925443016dca53999bf05acdaa0a7a2a4921b5fc2c157017016f1da8d18f394b",
}
ACCESSED = "2026-12-26"
SOURCES = ["jasechko2024Data", "jasechko2024"]
CREDIT = (
    "Jasechko et al. (2024), Groundwater level data, aquifer system boundaries, and supplementary "
    "tables (Zenodo, doi:10.5281/zenodo.10003697), CC BY 4.0"
)
LICENCE = "CC BY 4.0"
#: The wells' two tables: one counts metres down to the water, the other its height above the sea.
READINGS = {"AnnualDepthToGroundwater.csv": 1, "AnnualGroundwaterElevation.csv": -1}
SHAPES = "jasechko_et_al_2024_aquifers"
TRENDS = "Supplementary_Table_16.xlsx"
TREND_COLUMNS = ("Study area", "Area (km2)", "Number of monitoring wells")

FIRST, LAST, AGAINST = 1950, 2022, 2000
#: Readings a well needs, wells a square needs in a year, and years a square needs.
LEAST_READINGS, LEAST_WELLS, LEAST_YEARS = 10, 5, 20
#: Rounds of fitting, the change in metres that counts as settled, and the difference in metres
#: below which a reading is as good as right.
ROUNDS, SETTLED, NEAR = 500, 0.005, 0.1
#: How far a corner strays from the line to be kept, degrees, or as a share of a small aquifer's
#: width; places are hundredths of a degree, about a kilometre.
TOLERANCE, SHARE, PER_DEGREE = 0.05, 0.05, 100
LEAST_CORNERS = 4


@dataclass(frozen=True)
class Trend:
    """What the makers' table says of an aquifer."""

    #: The middle trend of its wells, metres deeper each year.
    slope: float
    wells: int
    #: Square kilometres.
    area: float


def whole(values: Floats | Whole | npt.NDArray[np.intp]) -> Whole:
    """Turn numbers known to be whole into integers, to count and pick by."""
    return np.asarray(values, dtype=np.int64)


def read_wells(archive: Path) -> Readings:
    """Read every reading from 1950 on, as metres down to the water, more being deeper."""
    wells: dict[tuple[str, str], int] = {}
    rows: list[tuple[int, int, float, float, float]] = []
    with zipfile.ZipFile(archive) as files:
        for name, sign in READINGS.items():
            with files.open(name) as table:
                reader = csv.reader(io.TextIOWrapper(table, encoding="utf-8", errors="replace"))
                if next(reader)[:4] != ["StnID", "Lat", "Lon", "IntegerYear"]:
                    message = f"groundwater: unexpected columns in {name}"
                    raise ValueError(message)
                for station, lat, lon, year, level in reader:
                    if FIRST <= int(year) <= LAST:
                        well = wells.setdefault((name, station), len(wells))
                        rows.append((well, int(year), sign * float(level), float(lat), float(lon)))
    return (
        np.array([row[0] for row in rows], dtype=np.int64),
        np.array([row[1] for row in rows], dtype=np.int64),
        np.array([row[2] for row in rows], dtype=np.float64),
        np.array([row[3] for row in rows], dtype=np.float64),
        np.array([row[4] for row in rows], dtype=np.float64),
    )


def _linked(seen: Floats) -> Known:
    """Find the years that enough shared wells link to 2000, if need be by way of others."""
    links: Known = np.greater_equal(seen.T @ seen, LEAST_WELLS)
    reached: Known = links[:, AGAINST - FIRST]
    while True:
        further: Known = np.any(links[reached], axis=0)
        if np.array_equal(further, reached):
            return reached
        reached = further


def _fit(which: Whole, at: Whole, depth: Floats, shape: tuple[int, int]) -> Floats:
    """Find the years' changes that leave the least difference from the readings, added up.

    By least squares over and over, each reading counting for less the further off it was, down
    to ``NEAR``. The wells' own depths are worked out of the sums, which leaves one for each year.
    """
    weight: Floats = np.ones(depth.size)
    change: Floats = np.zeros(shape[1])
    for _ in range(ROUNDS):
        held: Floats = np.zeros(shape)
        held[which, at] = weight
        count: Floats = np.sum(held, axis=1)
        middle: Floats = np.bincount(which, weight * depth, shape[0]) / count
        years: Floats = np.diag(np.sum(held, axis=0)) - held.T @ (held / count[:, None])
        left: Floats = np.bincount(at, weight * (depth - middle[which]), shape[1])
        found: Floats = np.linalg.lstsq(years, left, rcond=None)[0]
        own: Floats = middle - (held @ found) / count
        off: Floats = np.abs(depth - own[which] - found[at])
        weight = 1 / np.maximum(off, NEAR)
        moved: Floats = found - float(cast("float", found[AGAINST - FIRST]))
        settled = np.allclose(moved, change, rtol=0, atol=SETTLED)
        change = moved
        if settled:
            break
    return change


def lined_up(well: Whole, year: Whole, depth: Floats) -> list[int | None] | None:
    """Work out how much deeper a square's water was each year than in 2000, tenths of a metre."""
    at = year - FIRST
    names, which = np.unique(well, return_inverse=True)
    seen: Floats = np.zeros((names.size, LAST - FIRST + 1))
    seen[which, at] = 1
    linked = _linked(seen)
    if np.count_nonzero(linked) < LEAST_YEARS:
        return None
    kept = linked[at]
    names, which = np.unique(well[kept], return_inverse=True)
    change = _fit(whole(which), at[kept], depth[kept], (names.size, linked.size))
    tenths = cast("list[int]", whole(np.round(change * 10)).tolist())
    there = cast("list[bool]", linked.tolist())
    return [metres if known else None for metres, known in zip(tenths, there, strict=True)]


def squares(readings: Readings) -> list[Json]:
    """Give each square's south-west corner, its wells, and its change in each year."""
    well, year, depth, lat, lon = readings
    south, west = whole(np.floor(lat)), whole(np.floor(lon))
    key = (south + 90) * 360 + west + 180
    long = np.flatnonzero(np.bincount(well)[well] >= LEAST_READINGS)
    order = long[np.argsort(key[long], kind="stable")]
    cuts = np.flatnonzero(np.diff(key[order])) + 1
    made: list[Json] = []
    for part in np.split(order, cuts):
        found = lined_up(well[part], year[part], depth[part])
        if found is not None:
            corner = [int(edge.min()) for edge in (south[part], west[part])]
            made.append([*corner, np.unique(well[part]).size, [*found]])
    return made


def read_trends(tables: Path) -> dict[str, Trend]:
    """Read each aquifer's middle trend, how many wells it is from, and its area."""
    with zipfile.ZipFile(tables) as files:
        book = load_workbook(io.BytesIO(files.read(TRENDS)), read_only=True, data_only=True)
    head, *rows = book.worksheets[0].iter_rows(values_only=True)
    if tuple(str(cell).strip() for cell in head[:3]) != TREND_COLUMNS:
        message = f"groundwater: unexpected columns {head}"
        raise ValueError(message)
    return {
        " ".join(str(row[0]).split()): Trend(
            slope=float(str(row[4])), wells=int(str(row[2])), area=float(str(row[1]))
        )
        for row in rows
        if row[0] is not None
    }


def _name(row: dict[str, str]) -> str:
    """Name an aquifer as the table does: with the larger one it is a part of, if any."""
    own, broader = (" ".join(row[key].split()) for key in ("Aquifer", "Broader"))
    return own if broader in {"", "-"} else f"{own} ({broader})"


def _wide(ring: list[Point]) -> float:
    """Measure the wider of a ring's two spans, in degrees."""
    lons, lats = [x for x, _ in ring], [y for _, y in ring]
    return max(max(lons) - min(lons), max(lats) - min(lats))


def outline(ring: list[Point], allowed: float) -> list[Json] | None:
    """Simplify a ring: its first latitude and longitude, then each step on; None if a speck."""
    # A closed ring starts and ends at one point: cut it at the corner furthest from there.
    far = max(range(len(ring)), key=lambda i: math.dist(ring[0], ring[i]))
    kept = [*simplify(ring[: far + 1], allowed), *simplify(ring[far:], allowed)[1:]]
    places = [(round(y * PER_DEGREE), round(x * PER_DEGREE)) for x, y in kept[:-1]]
    steps = [(b[0] - a[0], b[1] - a[1]) for a, b in pairwise(places)]
    moves = [step for step in steps if step != (0, 0)]
    if len(moves) < LEAST_CORNERS - 2:
        return None
    return [*places[0], *(part for step in moves for part in step)]


def aquifers(shapes: Path, trends: dict[str, Trend]) -> list[Json]:
    """Match each aquifer's outline to its trend by its name, the largest first."""
    with zipfile.ZipFile(shapes) as files:
        names = [_name(row) for row in dbf_rows(files.read(f"{SHAPES}.dbf"), "utf-8")]
        records = rings_by_record(files.read(f"{SHAPES}.shp"))
    if sorted(names) != sorted(trends):
        message = f"groundwater: names that do not match {sorted(set(names) ^ set(trends))[:9]}"
        raise ValueError(message)
    made: list[Json] = []
    for name, rings in sorted(
        zip(names, records, strict=True), key=lambda each: (-trends[each[0]].area, each[0])
    ):
        allowed = min(TOLERANCE, SHARE * max(map(_wide, rings)))
        drawn = [found for ring in rings if (found := outline(ring, allowed)) is not None]
        if not drawn:
            message = f"groundwater: nothing left of {name}"
            raise ValueError(message)
        made.append([name, round(trends[name].slope, 2), trends[name].wells, [*drawn]])
    return made


def groundwater_file(found: list[Json], years: list[Json]) -> dict[str, Json]:
    """Build the file: the aquifers' trends, then the squares' years."""
    return {
        **header(
            version=1,
            sources=SOURCES,
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Outlines simplified: corners within {TOLERANCE} degrees of the line, or less for "
                f"small aquifers, left out. Wells with {LEAST_READINGS} or more years since "
                f"{FIRST} put together by the square of one degree, each year's change worked out "
                f"through the wells the years share, against {AGAINST}; years with fewer than "
                f"{LEAST_WELLS} wells, or that no wells link to {AGAINST}, left out"
            ),
            units={
                "trend": f"metres deeper each year, {AGAINST} to {LAST}; below 0 is shallower",
                "years": f"tenths of a metre deeper than in {AGAINST}; below 0 is shallower",
                "outline": (
                    f"latitude and longitude in 1/{PER_DEGREE} of a degree, then each step on"
                ),
            },
        ),
        "first": FIRST,
        "last": LAST,
        "against": AGAINST,
        "aquifers": found,
        "squares": years,
    }


def write_groundwater(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Bring the three archives in, checked against their SHA-256, and write the file."""
    held = {
        name: cached(URL.format(name=name), sha, cache / "groundwater" / name)
        for name, sha in PINS.items()
    }
    made = groundwater_file(
        aquifers(held[OUTLINES], read_trends(held[TABLES])), squares(read_wells(held[WELLS]))
    )
    out.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    return (out / "groundwater.json").write_text(body, encoding="utf-8")
