"""The land built and paved over, a map for every fifth year from 1985 to 2020 (#2349).

From [GISD30](gisd30), CC BY 4.0: in tiles of five degrees, a number for every 30 metres of land
says whether it was built or paved over by 1985, in which five years since, or not at all. The
satellites are Landsat. Roads and paving count as much as roofs.

Its makers hold that what is once built over stays so, so nothing is ever seen to be taken down
([Zhang et al. 2022](zhang2022Gisd30)). Where the satellites have no picture for a step they take
the land to be as it was, and what was built then shows in a later step.
"""

import hashlib
import io
import json
import math
import re
import subprocess
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import TYPE_CHECKING, NamedTuple, cast

import numpy as np
from PIL import Image, TiffImagePlugin

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable, Iterator

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

ACCESSED = "2026-12-27"
CREDIT = (
    "Liu, Zhang, Zhao, Gao, Chen and Mi (2021), GISD30: global 30-m impervious surface dynamic "
    "dataset from 1985 to 2020 using time-series Landsat imagery on the Google Earth Engine "
    "platform (Zenodo, doi:10.5281/zenodo.5220816), CC BY 4.0"
)
LICENCE = "CC BY 4.0"
FILES = "https://zenodo.org/api/records/5220816/files/"
#: Each archive, by the longitudes it spans, and its SHA-256.
PINS: dict[str, str] = {
    "E0_E30": "ae08d5e72b84115acab52edf924bae410a7587b5e7120a8ff42be8ae96659054",
    "E125_E150": "960f2bc76aecf5e0a8af94863b30712cd57a9a271132bce069cbc00e930d3470",
    "E155_E175": "863e1d2988d131ac219e0faf0653405c06fd2edcbb5fcfcd2ada61f240aefbf3",
    "E35_E60": "ff46ac582a3cf8e3c2ee144667ebf9496b651883bd9f31ef2713bdbc756e3518",
    "E65_E90": "03ce0b0997600a7b429058b9f72e5a84aca4767e9ee9994a5768ac7bcf9aa96f",
    "E95_E120": "48512948af9ec228b1500d4d0161c2ef6ce1aad7c9d35ef1d54b45287c4d7917",
    "W125_W150": "f91cc332038dde2f39c0e89bc4aed64076502d1a10e6aa79054fbe039c7f5902",
    "W155_W180": "3532b0ee6b8906a675a28e966e3d85bfa1fbd805cfbd86900e6f0b44b9b6ad9e",
    "W35_W60": "787e4d87927e8414b0612a6800a777dc46877da768d4968f9df7fcd13b42ae0f",
    "W5_W30": "ed46256739d06061429b83e49dd3869b4dd67bc9e1a8e7bfedacbaabfe9b80af",
    "W65_W90": "4a20677ef68fc884abacf2a96819e48d1cf51b61ffc2ead2a8249265dcdf52bc",
    "W95_W120": "d0b26d736925c8cd129374bed83e0ec5e744cf4fe34330ef1092b733813893ab",
}
#: The years the maps are for; the source's numbers 1 to 8 stand for them in turn.
YEARS = (1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020)
#: A tile's side in degrees, and the map's cells in a degree: a tenth of one, about 11 km.
SIDE, PER_DEGREE = 5, 10
CELLS = SIDE * PER_DEGREE
#: The Earth's mean radius, in kilometres.
RADIUS = 6371.0088
#: A tile's name gives its north-west corner.
NAME = re.compile(r"_([EW])(\d+)([NS])(\d+)\.tif$")
#: The tags of a GeoTIFF that give a point's size and the corner's place.
SCALE_TAG, CORNER_TAG = 33550, 33922
#: The map's edges: every tile lies between them.
NORTH, SOUTH = 85, -60
ROWS, COLUMNS = (NORTH - SOUTH) * PER_DEGREE, 360 * PER_DEGREE
#: The map's steps of cover, and what each is worth in a picture's byte.
LEVELS, WORTH = 63, 4
#: The world's built land is given to the thousand square kilometres.
THOUSAND = 1000
#: How far a tile's corner may lie from the one it is named for, in degrees: ten of its points.
NEAR = 0.003


class Tile(NamedTuple):
    """A tile's north-west corner, and how much of each cell was built over in each step."""

    west: int
    north: int
    #: Of all a cell's points, the share with each of the source's numbers: step, row, column.
    shares: npt.NDArray[np.float32]


def corner_of(name: str) -> tuple[int, int]:
    """Give the west and north edges a tile is named for."""
    found = NAME.search(name)
    if found is None:
        message = f"built-up land: a tile named {name}"
        raise ValueError(message)
    east, longitude, north, latitude = found.groups()
    return (
        int(longitude) * (1 if east == "E" else -1),
        int(latitude) * (1 if north == "N" else -1),
    )


def cells_along(start: float, step: float, count: int) -> npt.NDArray[np.int64]:
    """Give the cell each point's middle falls in, along a side; the tiles overlap by a point.

    ``start`` is how far the first point's edge lies inside the tile's own, in degrees.
    """
    return np.floor((start + (np.arange(count) + 0.5) * step) * PER_DEGREE).astype(np.int64)


def shares_of(
    numbers: npt.NDArray[np.uint8], rows: npt.NDArray[np.int64], columns: npt.NDArray[np.int64]
) -> npt.NDArray[np.float32]:
    """Count each cell's points by the source's number, as a share of all the cell's points."""
    if numbers.max(initial=0) > len(YEARS):
        message = f"built-up land: a point numbered {numbers.max()}"
        raise ValueError(message)
    down, along = np.nonzero(numbers)
    row, column = rows[down], columns[along]
    inside = (row >= 0) & (row < CELLS) & (column >= 0) & (column < CELLS)
    step = numbers[down, along][inside].astype(np.int64) - 1
    at = (step * CELLS + row[inside]) * CELLS + column[inside]
    counted = np.bincount(at, minlength=len(YEARS) * CELLS * CELLS)
    held = [
        np.bincount(each[(each >= 0) & (each < CELLS)], minlength=CELLS) for each in (rows, columns)
    ]
    points = np.outer(*held)
    return (counted.reshape(len(YEARS), CELLS, CELLS) / points).astype(np.float32)


def _opened(data: bytes) -> tuple[npt.NDArray[np.uint8], tuple[float, ...], tuple[float, ...]]:
    """Give a tile's numbers, its points' size and its corner's place."""
    # The tiles are larger than Pillow takes from strangers; their archives are pinned.
    usual, Image.MAX_IMAGE_PIXELS = Image.MAX_IMAGE_PIXELS, None
    try:
        with TiffImagePlugin.TiffImageFile(io.BytesIO(data)) as image:
            tags = cast("dict[int, tuple[float, ...]]", cast("object", image.tag_v2))
            return np.asarray(image, dtype=np.uint8), tags[SCALE_TAG], tags[CORNER_TAG]
    finally:
        Image.MAX_IMAGE_PIXELS = usual


def read_tile(name: str, data: bytes) -> Tile:
    """Read a tile, and share its points out among the map's cells."""
    west, north = corner_of(name)
    numbers, (across, down, *_), (_, _, _, left, top, *_) = _opened(data)
    if not numbers.any():
        # Two such tiles, of Greenland's ice, lie a degree or two aside: nothing to misplace.
        return Tile(west, north, np.zeros((len(YEARS), CELLS, CELLS), dtype=np.float32))
    # The line at 180 degrees is written as east in tiles that are named for the west.
    aside = (left - west + 180) % 360 - 180
    if max(abs(aside), abs(top - north)) > NEAR:
        message = f"built-up land: {name} lies at {left}, {top}"
        raise ValueError(message)
    height, width = cast("tuple[int, int]", numbers.shape)
    rows = cells_along(north - top, down, height)
    return Tile(west, north, shares_of(numbers, rows, cells_along(aside, across, width)))


def cell_area(latitude: float) -> float:
    """Give the square kilometres of a cell whose middle lies at ``latitude``."""
    side = math.radians(1 / PER_DEGREE)
    return 2 * RADIUS**2 * side * math.sin(side / 2) * math.cos(math.radians(latitude))


def covered(tiles: Iterable[Tile]) -> npt.NDArray[np.float32]:
    """Lay the tiles on the map: the share of each cell built over by each of ``YEARS``."""
    made = np.zeros((len(YEARS), ROWS, COLUMNS), dtype=np.float32)
    for west, north, shares in tiles:
        row, column = (NORTH - north) * PER_DEGREE, (west + 180) * PER_DEGREE
        if row < 0 or row + CELLS > ROWS:
            message = f"built-up land: a tile from {north} degrees north is off the map"
            raise ValueError(message)
        made[:, row : row + CELLS, column : column + CELLS] = shares
    return np.cumsum(made, axis=0)


def built_land(cover: npt.NDArray[np.float32]) -> int:
    """Add up the land built over, in thousands of square kilometres."""
    rows = cast("list[float]", cover.sum(axis=1, dtype=np.float64).tolist())
    land = sum(each * cell_area(NORTH - (row + 0.5) / PER_DEGREE) for row, each in enumerate(rows))
    return round(land / THOUSAND)


def picture(cover: npt.NDArray[np.float32]) -> bytes:
    """Pack a year's map as a lossless WebP.

    The bytes follow the square root of the cover, so villages keep steps of their own.
    """
    cells = (np.round(np.sqrt(np.minimum(cover, 1)) * LEVELS) * WORTH).astype(np.uint8)
    out = io.BytesIO()
    Image.fromarray(cells).convert("RGB").save(out, "WEBP", lossless=True, quality=100, method=6)
    return out.getvalue()


def index_file(pictures: dict[int, bytes]) -> dict[str, Json]:
    """Build the list of the years' maps: each one's size and SHA-256."""
    return {
        **header(
            version=1,
            sources=["gisd30"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Shrunk from 30 metres to 0.1 degrees: each cell holds the share of its points "
                "built or paved over by the year; packed as pictures, a byte following the square "
                "root of the share"
            ),
            units="share of the ground built or paved over, 0 to 1, as (byte / 252) squared",
        ),
        "north": NORTH,
        "south": SOUTH,
        "columns": COLUMNS,
        "rows": ROWS,
        "years": [
            [year, len(each), hashlib.sha256(each).hexdigest()] for year, each in pictures.items()
        ],
    }


def world_file(land: dict[int, int]) -> dict[str, Json]:
    """Build the world's built and paved land, for the site."""
    return {
        **header(
            version=1,
            sources=["gisd30"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes="Added up here: the land built or paved over by each of the source's years",
            units="thousand square kilometres",
        ),
        "years": list(land),
        "built": list(land.values()),
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(cover: npt.NDArray[np.float32], folder: Path, world: Path) -> int:
    """Write the pictures and their list into ``folder``, and the world's file; count the bytes."""
    folder.mkdir(parents=True, exist_ok=True)
    maps = dict(zip(YEARS, cast("list[npt.NDArray[np.float32]]", list(cover)), strict=True))
    made = {year: picture(each) for year, each in maps.items()}
    for year, each in made.items():
        _ = (folder / f"{year}.webp").write_bytes(each)
    _write(folder / "built-up.json", index_file(made))
    land = {year: built_land(each) for year, each in maps.items()}
    _write(world, world_file(land))
    return sum(map(len, made.values()))


def _tile(path: Path) -> Tile:
    return read_tile(path.name, path.read_bytes())


def tiles_in(archive: Path) -> Iterator[Tile]:  # pragma: no cover - needs the source's archives
    """Unpack an archive for as long as it takes to read its tiles."""
    with tempfile.TemporaryDirectory(dir=archive.parent) as folder:
        _ = subprocess.run(  # noqa: S603 - fixed program, a pinned archive
            ["/usr/bin/bsdtar", "-xf", str(archive), "-C", folder], check=True
        )
        with ProcessPoolExecutor(4) as pool:
            yield from pool.map(_tile, sorted(Path(folder).rglob("*.tif")))


def write_built_up(out: Path, cache: Path, world: Path) -> int:  # pragma: no cover - needs network
    """Bring the archives into ``cache``, checked against their SHA-256, and write the maps."""
    archives = [
        cached(f"{FILES}{name}/content", sha, cache / name)
        for name, sha in ((f"GISD30_1985-2020_{part}.rar", sha) for part, sha in PINS.items())
    ]
    return build(covered(tile for each in archives for tile in tiles_in(each)), out, world)
