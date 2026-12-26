"""The nitrogen and phosphorus spread on the world's fields, a map for each year since 1961 (#2081).

From [Lu & Tian's fertiliser maps](luTianFertiliser), CC BY 3.0: grams for each square metre of
cropland every half a degree. The makers share out each country's total over its fields, crop by
crop, so borders show. They take all of it to go on cropland, which overstates countries that
feed their pastures too, such as Ireland ([Lu & Tian 2017](luTian2017)).

The archive starts in 1900, but its years before 1961 are the 1961 map made smaller by a straight
line, not a record, so they are left out. Ten cells round Mexico and Belize jump to 445 grams in
2013 from 5 the year before: they are left out too.

The world's totals, for the site itself, are FAO's (CC BY 4.0), to the latest year.
"""

import hashlib
import io
import json
import zipfile
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from typing import TYPE_CHECKING

import numpy as np
from PIL import Image

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.great_acceleration import PINS, read_faostat
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float32]
    #: Each nutrient's pictures by the year.
    type Pictures = Mapping[str, Mapping[int, bytes]]

URL = "https://store.pangaea.de/Publications/Lu_Tian_2016/Lu-Tian_2016.zip"
SHA256 = "8ff1f0f0a75fe7d98a8c557e3cb13301c6884fd80bd04ea85e3adb4d2594fd3c"
#: FAO's world totals (https://bulks-faostat.fao.org/production/), shared with the Great
#: Acceleration's fertiliser and pinned there.
FAO = "faostat/Inputs_FertilizersNutrient_E_All_Data_Normalized.zip"
ACCESSED = "2026-12-26"
CREDIT = (
    "Lu and Tian (2016), Half-degree gridded nitrogen and phosphorus fertilizer use for global "
    "agriculture production during 1900-2013 (PANGAEA, doi:10.1594/PANGAEA.863323), CC BY 3.0"
)
LICENCE = "CC BY 3.0"
FAO_CREDIT = "FAO, FAOSTAT: Fertilizers by Nutrient, CC BY 4.0"
#: The years with a survey behind them.
FIRST, LAST = 1961, 2013
#: Each nutrient's letter in the archive, and the most a picture can say, in grams a square metre.
NUTRIENTS: dict[str, tuple[str, int]] = {"nitrogen": ("n", 75), "phosphorus": ("p", 18)}
#: The source's grid: half a degree, 88.5 north to 88.5 south, all round.
ROWS, COLUMNS, TOP = 354, 720, 88.5
HEAD = ("ncols 720", "nrows 354", "xllcorner -180", "yllcorner -88.5", "cellsize 0.5")
#: The rows with land on them: 84 north to 56 south.
NORTH, SOUTH = 84, -56
#: Steps in a picture's byte: 1 is none, 255 the most, and 0 the sea or an unknown cell.
LEVELS = 127
#: Grams in ten kilograms a hectare.
KILOGRAMS = 10
#: The phosphorus in a tonne of phosphate, P2O5, as FAO counts it.
PHOSPHORUS = 0.4364


def read_grid(text: str) -> Grid:
    """Read one of the archive's grids: grams for each square metre of cropland; the sea below 0."""
    lines = text.splitlines()
    head = tuple(" ".join(line.split()) for line in lines[: len(HEAD)])
    if head != HEAD:
        message = f"fertiliser: unexpected grid {head}"
        raise ValueError(message)
    cells = " ".join(lines[len(HEAD) + 1 :]).split()
    return np.array(cells, dtype=np.float32).reshape(ROWS, COLUMNS)


def packed(grid: Grid, most: int) -> npt.NDArray[np.uint8]:
    """Pack a year's grid as a picture's bytes, on the rows with land.

    The bytes follow the square root of the amount, so poor fields keep steps of their own. A cell
    above ``most`` is one of the source's broken ones, and is left out as the sea is.
    """
    land = grid[round((TOP - NORTH) * 2) : round((TOP - SOUTH) * 2)]
    known = (land >= 0) & (land <= most)
    steps = np.round(np.sqrt(np.where(known, land, 0) / most) * LEVELS) * 2 + 1
    return np.where(known, steps, 0).astype(np.uint8)


def picture(cells: npt.NDArray[np.uint8]) -> bytes:
    """Pack a map as a lossless WebP."""
    out = io.BytesIO()
    Image.fromarray(cells).convert("RGB").save(out, "WEBP", lossless=True, quality=100, method=6)
    return out.getvalue()


def picture_of(archive: Path, job: tuple[str, int]) -> bytes:
    """Make the picture of one nutrient's year."""
    nutrient, year = job
    letter, most = NUTRIENTS[nutrient]
    with zipfile.ZipFile(archive) as files:
        name = f"Lu-Tian_2016/{letter.upper()}fer_ASCII/{letter}fery{year}.asc"
        return picture(packed(read_grid(files.read(name).decode("ascii")), most))


def index_file(made: Pictures) -> dict[str, Json]:
    """Build the list of the maps: for each nutrient, each year's size and SHA-256."""
    nutrients: dict[str, Json] = {
        nutrient: {
            "most": NUTRIENTS[nutrient][1] * KILOGRAMS,
            "years": [
                [year, len(one), hashlib.sha256(one).hexdigest()] for year, one in years.items()
            ],
        }
        for nutrient, years in made.items()
    }
    return {
        **header(
            version=1,
            sources=["luTianFertiliser"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Years before 1961, which repeat the 1961 map made smaller, left out, and ten "
                "broken cells of 2013; packed as pictures, a byte following the square root of "
                "the amount"
            ),
            units=(
                "kilograms a year for each hectare of cropland, as ((byte - 1) / 254) squared "
                "times most; byte 0 is the sea or unknown"
            ),
        ),
        "north": NORTH,
        "south": SOUTH,
        "columns": COLUMNS,
        "rows": (NORTH - SOUTH) * 2,
        "nutrients": nutrients,
    }


def world_file(fao: bytes) -> dict[str, Json]:
    """Build the world's nitrogen and phosphorus by the year, in million tonnes, for the site."""
    totals = {
        "nitrogen": ("Nutrient nitrogen N (total)", 1.0),
        "phosphorus": ("Nutrient phosphate P2O5 (total)", PHOSPHORUS),
    }
    series = {
        nutrient: {
            year: round(tonnes * share / 1e6, 1)
            for year, tonnes in sorted(
                read_faostat(fao, frozenset({item}), "Agricultural Use").items()
            )
        }
        for nutrient, (item, share) in totals.items()
    }
    years = list(series["nitrogen"])
    if years != list(range(years[0], years[-1] + 1)) or years != list(series["phosphorus"]):
        message = "fertiliser: FAO's years have gaps"
        raise ValueError(message)
    return {
        **header(
            version=1,
            sources=["faostat"],
            credit=FAO_CREDIT,
            licence="CC BY 4.0",
            accessed=ACCESSED,
            changes=(
                f"The world's use in farming, rounded; phosphate (P2O5) given as the phosphorus "
                f"in it, {PHOSPHORUS} of its weight"
            ),
            units="million tonnes a year",
        ),
        "first": years[0],
        "last": years[-1],
        **{nutrient: list(values.values()) for nutrient, values in series.items()},
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(made: Pictures, folder: Path) -> int:
    """Write the pictures and their list into ``folder``; count the pictures' bytes."""
    for nutrient, years in made.items():
        (folder / nutrient).mkdir(parents=True, exist_ok=True)
        for year, one in years.items():
            _ = (folder / nutrient / f"{year}.webp").write_bytes(one)
    _write(folder / "fertiliser.json", index_file(made))
    return sum(len(one) for years in made.values() for one in years.values())


def write_fertiliser(
    out: Path, cache: Path, world: Path
) -> int:  # pragma: no cover - needs network access
    """Bring both archives in, checked against their SHA-256, and write the maps and the totals."""
    archive = cached(URL, SHA256, cache / "fertiliser" / "Lu-Tian_2016.zip")
    address, sha = PINS[FAO]
    fao = cached(address, sha, cache / "great-acceleration" / FAO)
    _write(world, world_file(fao.read_bytes()))
    jobs = [(nutrient, year) for nutrient in NUTRIENTS for year in range(FIRST, LAST + 1)]
    with ProcessPoolExecutor(6) as pool:
        made = dict(zip(jobs, pool.map(partial(picture_of, archive), jobs), strict=True))
    return build(
        {
            nutrient: {year: one for (which, year), one in made.items() if which == nutrient}
            for nutrient in NUTRIENTS
        },
        out,
    )
