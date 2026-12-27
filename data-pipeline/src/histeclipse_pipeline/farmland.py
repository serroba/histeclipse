"""How much of the land was cropped and grazed, from 10,000 BCE to 2023 (#503).

From the [HYDE 3.3 database](hyde33) of Klein Goldewijk and colleagues, Utrecht University, CC BY
3.0:
the square kilometres of cropland and of grazing land in each cell of 5 arc minutes. It is a
reconstruction. From 1960 it follows what countries report to the FAO; before that it is worked
out from how many people are thought to have lived where, and how much land each needed.

The source has a map for each thousand years to 1000 BCE, each century from 1 CE, each decade from
1700 and each year from 1950. The maps drawn are those to 2020 a decade apart, and the last; the
world's totals keep every step.
"""

import hashlib
import json
from typing import TYPE_CHECKING, NamedTuple

import h5py
import numpy as np

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.forest_loss import packed_root
from histeclipse_pipeline.header import header
from histeclipse_pipeline.land_water import area, picture

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float64]

ACCESSED = "2026-12-27"
#: As the files themselves state it; the record of the copy says 4.0.
LICENCE = "CC BY 3.0"
SOURCES = ["hyde33"]
CREDIT = (
    "HYDE 3.3, baseline (Klein Goldewijk et al. 2017, Earth Syst. Sci. Data 9, 927, "
    "doi:10.5194/essd-9-927-2017), Utrecht University, doi:10.24416/UU01-94FNH0, from the copy "
    "kept by Manica 2026 (doi:10.5281/zenodo.23208896), CC BY 3.0"
)
FILES = "https://zenodo.org/api/records/23208896/files/{}/content"
#: Each file, the name of its variable, and the SHA-256 of the archived copy.
CROPLAND = (
    "cropland.nc",
    "cropland",
    "b674015c90c9c297efbe1ba39e4f8f1b72ce706169f9928e14420983834add86",
)
GRAZING = (
    "grazing_land.nc",
    "grazing_land",
    "5d4b0be3074c80954edf6d3e57a27bdc482dc6edf75c044a87996528501af56b",
)
#: The source's steps, as astronomical years: 10,000 BCE is -9999.
YEARS = [
    *range(-9999, 0, 1000),
    1,
    *range(100, 1701, 100),
    *range(1710, 1951, 10),
    *range(1951, 2024),
]
LAST = YEARS[-1]
#: The year after which the source has a step for each. The maps drawn from Histeclipse Earth are
#: every step to then, and one a decade after. The last is the site's own.
YEARLY = 1950
MAPPED = [year for year in YEARS if year <= YEARLY or (year % 10 == 0 and year != LAST)]
#: The map: quarter degrees, each of three cells a side, from the north pole down.
ROWS, COLUMNS, FINER = 720, 1440, 3


class Step(NamedTuple):
    """A year's square kilometres of cropland and of grazing land by cell; nan is not land."""

    cropland: Grid
    grazing: Grid


def of_land(used: Grid, each: Grid) -> Grid:
    """Give the share of each square's land in use; nan where it has none."""

    def squares(cells: Grid) -> Grid:
        return cells.reshape(ROWS, FINER, COLUMNS, FINER).sum(axis=(1, 3))

    land = squares(np.where(np.isfinite(used), each, 0))
    total = squares(np.nan_to_num(used, nan=0))
    return np.where(land > 0, np.minimum(total / np.where(land > 0, land, 1), 1), np.nan)


def drawn(step: Step, each: Grid) -> bytes:
    """Make a year's picture: red the cropland, green the grazing land."""
    bands = [packed_root(of_land(used, each)) for used in step]
    return picture([*bands, np.zeros_like(bands[0])])


def millions(used: Grid) -> float:
    """Add up square kilometres, in millions of them."""
    return round(float(np.nansum(used)) / 1e6, 3)


_ROOT = "share of the square's land, 0 to 1, as ((byte - 1) / 252) squared; byte 0 is not land"
_PACKED = {"red": f"cropland: {_ROOT}", "green": f"grazing land: {_ROOT}"}
_SHARES = (
    "Added up here from 5 arc minutes to a quarter degree, and given as a share of the area of "
    "the source's land cells in each square"
)
_GRID: dict[str, Json] = {"north": 90, "south": -90, "columns": COLUMNS, "rows": ROWS}


def _header(changes: str, units: dict[str, str]) -> dict[str, Json]:
    return header(
        version=1,
        sources=SOURCES,
        credit=CREDIT,
        licence=LICENCE,
        accessed=ACCESSED,
        changes=changes,
        units=units,
    )


def index_file(made: Mapping[int, bytes]) -> dict[str, Json]:
    """Build the list of the maps: each one's year, size and SHA-256, and how to read it."""
    return {
        **_header(f"{_SHARES}; packed as pictures", _PACKED),
        **_GRID,
        "years": [[year, len(one), hashlib.sha256(one).hexdigest()] for year, one in made.items()],
    }


def world_file(land: float, cropland: list[Json], grazing: list[Json]) -> dict[str, Json]:
    """Build the world's totals for the site, and how to read the last year's map beside them."""
    total = "million square kilometres"
    return {
        **_header(
            f"{_SHARES}; the world's totals added up here",
            {**_PACKED, "land": total, "cropland": total, "grazing": total},
        ),
        **_GRID,
        "land": land,
        "mapped": list(MAPPED),
        "years": list(YEARS),
        "cropland": cropland,
        "grazing": grazing,
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(step_of: Callable[[int], Step], out: Path, site: Path) -> int:
    """Write the maps and their list, and the site's totals and last map; count the maps' bytes.

    `step_of` gives the source's steps by their number, so that only one is held at a time.
    """
    made: dict[int, bytes] = {}
    cropland: list[Json] = []
    grazing: list[Json] = []
    land = 0.0
    site.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    for at, year in enumerate(YEARS):
        step = step_of(at)
        cropland.append(millions(step.cropland))
        grazing.append(millions(step.grazing))
        if year not in MAPPED and year != LAST:
            continue
        each = area(np.isfinite(step.cropland))
        if year == LAST:
            land = millions(each)
            _ = (site / f"{LAST}.webp").write_bytes(drawn(step, each))
            continue
        made[year] = drawn(step, each)
        _ = (out / f"{year}.webp").write_bytes(made[year])
    _write(out / "farmland.json", index_file(made))
    _write(site / "index.json", world_file(land, cropland, grazing))
    return sum(len(one) for one in made.values())


def cells(values: npt.NDArray[np.float32], latitudes: Grid) -> Grid:
    """Turn a step the north first, with nan where the source has no land."""
    turned = values if latitudes[0] > latitudes[-1] else values[::-1]
    return np.where(turned < 0, np.nan, turned.astype(np.float64))


def write_farmland(
    out: Path, cache: Path, site: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the two files in, 974 MB, checked against their SHA-256, and write the maps."""
    paths = [
        cached(FILES.format(name), sha256, cache / "hyde33" / name)
        for name, _, sha256 in (CROPLAND, GRAZING)
    ]
    with h5py.File(str(paths[0]), "r") as cropped, h5py.File(str(paths[1]), "r") as grazed:
        latitudes = [np.asarray(one["lat"][()], dtype=np.float64) for one in (cropped, grazed)]
        crops, grass = cropped[CROPLAND[1]], grazed[GRAZING[1]]
        steps = {np.asarray(one["time"][()], dtype=np.float64).size for one in (cropped, grazed)}
        if steps != {len(YEARS)}:
            message = f"farmland: {steps} steps, not {len(YEARS)}"
            raise ValueError(message)

        def step_of(at: int) -> Step:
            return Step(
                cells(crops[at], latitudes[0]),
                cells(grass[at], latitudes[1]),
            )

        return build(step_of, out, site)
