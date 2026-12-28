"""Where forest has been lost since 2000, how much each year, and what cleared it (#503).

From [Global Forest Change](globalForestChange) v1.13 (Hansen et al., University of Maryland), CC
BY 4.0: for every 30 metres of land, the year its forest was lost, 2001 to 2025. It is lost where
the trees are gone, by saw, fire or storm, and may since have grown back.

The forest of 2000 is the same source's, where trees covered at least 30% of the ground, added up
to quarter degrees by [Kim, Ng and Wallace](forestExtentGrid). The causes are [Sims et al.'s map](
forestLossDrivers) of what cleared most of the forest lost in each square kilometre.

The makers ask that no area be worked out by counting the map's points, and warn that the years
before 2011 were read by an older method. So shares of each square are given, and no sums.
"""

import hashlib
import io
import json
import re
import struct
from typing import TYPE_CHECKING, NamedTuple, cast

import numpy as np
from PIL import Image

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.header import header
from histeclipse_pipeline.land_water import picture
from histeclipse_pipeline.netcdf3 import read_netcdf3
from histeclipse_pipeline.planet_maps import download

if TYPE_CHECKING:
    from collections.abc import Iterable, Mapping
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float64]
    type Bytes = npt.NDArray[np.uint8]
    type Counts = npt.NDArray[np.uint32]

ACCESSED = "2026-12-27"
LICENCE = "CC BY 4.0"
SOURCES = ["globalForestChange", "forestExtentGrid", "forestLossDrivers"]
CREDIT = (
    "Hansen/UMD/Google/USGS/NASA: Global Forest Change 2000-2025 v1.13 (Hansen et al. 2013, "
    "Science 342, 850, doi:10.1126/science.1244693); forest of 2000 on a quarter degree by Kim, Ng "
    "and Wallace 2026 (doi:10.5281/zenodo.21921989); causes by the World Resources Institute and "
    "Google DeepMind (Sims et al. 2025, Environ. Res. Lett. 20, doi:10.1088/1748-9326/add606; "
    "v1.3, doi:10.5281/zenodo.19485190); CC BY 4.0"
)
TILES = "https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/"
#: The SHA-256 over every tile's counts, once they are laid on the map.
DIGEST = "8c1cbac15462f1a5804ceccabee3eda8f89f994009f6239406fd019f584eaa8c"
FOREST = (
    "https://zenodo.org/api/records/21921989/files/hansen_2000_forestcover_025deg.nc/content",
    "e6b983efa9818b8bf1db10986a7dd07af10c64670a92559298c6342825e34434",
)
CAUSES = (
    "https://zenodo.org/api/records/19485190/files/drivers_forest_loss_1km_2001_2025_v1_3.tif/content",
    "07fa31af25c371dc8c345058ba93b5af01b369ad26ea864d73f5362ecacea342",
)
FIRST, LAST = 2001, 2025
YEARS = list(range(FIRST, LAST + 1))
#: The map: quarter degrees, from the north pole down and 180 degrees west eastwards.
PER_DEGREE = 4
ROWS, COLUMNS = 180 * PER_DEGREE, 360 * PER_DEGREE
#: A tile's side in degrees and in the map's cells, and the tiles' points in a degree.
SIDE = 10
CELLS = SIDE * PER_DEGREE
FINE = 4000
NAME = re.compile(r"_lossyear_(\d+)([NS])_(\d+)([EW])\.tif$")
#: A square with less of it forest in 2000 has too little to give a share of.
LEAST = 0.05
#: A square that lost less of its forest than this is given no cause.
LITTLE = 0.01
#: The causes' map: its north edge, its points in one of the map's cells, and its causes.
CAUSES_NORTH, COARSE = 84, 25
KINDS = 7
#: What a cause is worth in a picture's byte, so that each stands well apart.
WORTH = 30
#: The steps of a share, and of how far a cause leads, and what each is worth in a byte.
LEVELS, FINER = 63, 4
LEADS, LEAD = 8, 31


class Tile(NamedTuple):
    """A tile's north-west corner, and how many points of each cell were lost in each year."""

    west: int
    north: int
    #: By year, row and column.
    lost: Counts


def corner_of(name: str) -> tuple[int, int]:
    """Give the west and north edges a tile is named for."""
    found = NAME.search(name)
    if found is None:
        message = f"forest loss: a tile named {name}"
        raise ValueError(message)
    latitude, north, longitude, east = found.groups()
    return (
        int(longitude) * (1 if east == "E" else -1),
        int(latitude) * (1 if north == "N" else -1),
    )


def counted(points: Bytes) -> Counts:
    """Count each cell's points by the year their forest was lost."""
    height, width = cast("tuple[int, int]", points.shape)
    if height != width or height % CELLS or int(points.max(initial=0)) > len(YEARS):
        message = f"forest loss: a tile of {height} by {width} points, up to {points.max()}"
        raise ValueError(message)
    side = height // CELLS
    made = np.zeros((len(YEARS), CELLS, CELLS), dtype=np.uint32)
    for row in range(CELLS):
        band = points[row * side : (row + 1) * side]
        column = np.broadcast_to(np.arange(width) // side, band.shape)
        at = band.astype(np.int64) * CELLS + column
        counts = np.bincount(at.ravel(), minlength=(len(YEARS) + 1) * CELLS)
        made[:, row] = counts.reshape(-1, CELLS)[1:]
    return made


def read_tile(name: str, data: bytes) -> Tile:
    """Read a tile of the years forest was lost."""
    west, north = corner_of(name)
    # The tiles are larger than Pillow takes from strangers; what is read of them is pinned.
    usual, Image.MAX_IMAGE_PIXELS = Image.MAX_IMAGE_PIXELS, None
    try:
        with Image.open(io.BytesIO(data), formats=["TIFF"]) as image:
            return Tile(west, north, counted(np.asarray(image, dtype=np.uint8)))
    finally:
        Image.MAX_IMAGE_PIXELS = usual


def laid(tiles: Iterable[Tile]) -> Counts:
    """Lay the tiles on the map: the points lost in each year, cell by cell."""
    made = np.zeros((len(YEARS), ROWS, COLUMNS), dtype=np.uint32)
    for west, north, lost in tiles:
        row, column = (90 - north) * PER_DEGREE, (west + 180) * PER_DEGREE
        made[:, row : row + CELLS, column : column + CELLS] = lost
    return made


def digest(lost: Counts) -> str:
    """Give the checksum over the map's counts."""
    return hashlib.sha256(lost.astype("<u4").tobytes()).hexdigest()


def read_forest(data: bytes) -> Grid:
    """Read how much of each square was forest in 2000, once its grid is found to be the map's."""
    held, _ = read_netcdf3(data)
    forest = held["band_data"].values
    side = 1 / PER_DEGREE
    if not (
        forest.shape == (ROWS, COLUMNS)
        and np.allclose(held["lat"].values, 90 - side * (np.arange(ROWS) + 0.5))
        and np.allclose(held["lon"].values, -180 + side * (np.arange(COLUMNS) + 0.5))
        and np.isfinite(forest).all()
    ):
        message = "the forest of 2000 is not on the grid expected"
        raise ValueError(message)
    return forest


def of_forest(lost: Grid, forest: Grid) -> Grid:
    """Give the share of each square's forest of 2000 that was lost; unknown where it had little.

    The source counts loss where trees were sparser than the forest of 2000 is drawn, so the most
    a share can be is all of it.
    """
    enough = forest >= LEAST
    return np.where(enough, np.minimum(lost / np.where(enough, forest, 1), 1), np.nan)


_SHORT, _LONG = 3, 4


def _tags(data: bytes) -> dict[int, tuple[int, ...]]:
    """Read a little-endian TIFF's first list of tags, those that are whole numbers."""
    order, version, at = struct.unpack_from("<2sHI", data)
    if (order, version) != (b"II", 42):
        message = "the causes are not the TIFF expected"
        raise ValueError(message)
    (count,) = struct.unpack_from("<H", data, at)
    made: dict[int, tuple[int, ...]] = {}
    for each in range(count):
        place = at + 2 + 12 * each
        tag, kind, size = struct.unpack_from("<HHI", data, place)
        if kind not in {_SHORT, _LONG}:
            continue
        letter, width = ("H", 2) if kind == _SHORT else ("I", 4)
        start = place + 8
        if width * size > 4:  # noqa: PLR2004 - what a tag holds in place
            (start,) = struct.unpack_from("<I", data, start)
        made[tag] = cast("tuple[int, ...]", struct.unpack_from(f"<{size}{letter}", data, start))
    return made


def _wrapped(packed: bytes, width: int, height: int) -> bytes:
    """Make a grey TIFF of one LZW run of bytes, which Pillow can open."""
    entries = [(256, width), (257, height), (258, 8), (259, 5), (262, 1), (273, 0), (277, 1)]
    entries += [(278, height), (279, len(packed))]
    start = 8 + 2 + 12 * len(entries) + 4
    listed = b"".join(
        struct.pack("<HHII", tag, _LONG, 1, start if tag == 273 else value)  # noqa: PLR2004
        for tag, value in entries
    )
    return struct.pack("<2sHIH", b"II", 42, 8, len(entries)) + listed + bytes(4) + packed


def read_causes(data: bytes) -> Bytes:
    """Read the causes, the first of the map's eight bands, which Pillow does not open together."""
    tags = _tags(data)
    (width,), (height,), (bands,) = tags[256], tags[257], tags[277]
    (across,), (down,) = tags[322], tags[323]
    made = np.zeros((height, width), dtype=np.uint8)
    beside = -(-width // across)
    for at, (start, size) in enumerate(zip(tags[324], tags[325], strict=True)):
        if size == 0:
            continue
        packed = data[start : start + size]
        with Image.open(io.BytesIO(_wrapped(packed, across * bands, down))) as image:
            block = np.asarray(image, dtype=np.uint8)[:, ::bands]
        row, column = at // beside * down, at % beside * across
        fits = block[: height - row, : width - column]
        made[row : row + down, column : column + across] = fits
    return made


def main_cause(causes: Bytes, forest: Grid) -> tuple[Bytes, Grid]:
    """Give the cause that leads in most of each square's kilometres, and in what share of them.

    Squares that had little forest are left out, as they are of the maps of loss.
    """
    down, along = np.nonzero((causes >= 1) & (causes <= KINDS))
    row = down // COARSE + (90 - CAUSES_NORTH) * PER_DEGREE
    kind = causes[down, along].astype(np.int64) - 1
    at = (kind * ROWS + row) * COLUMNS + along // COARSE
    each = np.bincount(at, minlength=KINDS * ROWS * COLUMNS).reshape(KINDS, ROWS, COLUMNS)
    most = np.asarray(each.max(axis=0), dtype=np.float64)
    whole = np.asarray(each.sum(axis=0), dtype=np.float64)
    held = (whole > 0) & (forest >= LEAST)
    leading = np.where(held, each.argmax(axis=0) + 1, 0).astype(np.uint8)
    return leading, np.where(held, most / np.maximum(whole, 1), 0.0)


def packed_root(share: Grid) -> Bytes:
    """Pack shares as bytes along their square root, so small ones keep steps of their own."""
    known = np.isfinite(share)
    steps = np.round(np.sqrt(np.where(known, share, 0)) * LEVELS) * FINER + 1
    return np.where(known, steps, 0).astype(np.uint8)


_ROOT = "share, 0 to 1, as ((byte - 1) / 252) squared; byte 0 is unknown"
_LOSS = (
    "Counted from 30 metres to a quarter degree here, and given as a share of the forest each "
    "square had in 2000; unknown where that was under 5% of it"
)
_CAUSE = (
    "the cause that leads in most of each square's kilometres with loss, where at least 1% of its "
    "forest was lost"
)
_GRID: dict[str, Json] = {"north": 90, "south": -90, "columns": COLUMNS, "rows": ROWS}


def _header(changes: str, units: str | dict[str, str]) -> dict[str, Json]:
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
    """Build the list of the yearly maps: each one's size and SHA-256, and how to read it."""
    return {
        **_header(
            f"{_LOSS}; packed as pictures", f"of the forest of 2000 lost in the year: {_ROOT}"
        ),
        **_GRID,
        "years": [[year, len(one), hashlib.sha256(one).hexdigest()] for year, one in made.items()],
    }


def world_file() -> dict[str, Json]:
    """Say how to read the site's two maps."""
    return {
        **_header(
            f"{_LOSS}; {_CAUSE}",
            {
                "lost": f"of the forest of 2000 lost since: {_ROOT}",
                "cause": (
                    "red: the cause's number times 30, 0 where none is known; green: the share of "
                    "the square's kilometres it leads in, 0 to 1, as byte / 248"
                ),
            },
        ),
        **_GRID,
        "first": FIRST,
        "last": LAST,
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def _share_picture(share: Grid) -> bytes:
    band = packed_root(share)
    return picture([band, band, band])


def build(lost: Counts, forest: Grid, causes: Bytes, out: Path, site: Path) -> int:
    """Write the yearly maps and their list, and the site's two maps; count the bytes."""
    points = (FINE // (CELLS // SIDE)) ** 2
    shares = {
        year: of_forest(cast("Counts", lost[at]) / points, forest) for at, year in enumerate(YEARS)
    }
    made = {year: _share_picture(share) for year, share in shares.items()}
    _write(out / "forest-loss.json", index_file(made))
    for year, one in made.items():
        _ = (out / f"{year}.webp").write_bytes(one)
    _write(site / "index.json", world_file())
    since = of_forest(np.sum(lost, axis=0, dtype=np.float64) / points, forest)
    _ = (site / "lost.webp").write_bytes(_share_picture(since))
    leading, share = main_cause(causes, np.where(since >= LITTLE, forest, 0))
    sure = (np.round(share * LEADS) * LEAD).astype(np.uint8)
    cause = picture([(leading * WORTH).astype(np.uint8), sure, np.zeros_like(sure)])
    _ = (site / "cause.webp").write_bytes(cause)
    return sum(len(one) for one in made.values())


def counts_of(name: str, folder: Path) -> Tile:  # pragma: no cover - needs network access
    """Count a tile once, and keep the counts and the tile's SHA-256 in place of the tile."""
    kept = folder / f"{name}.npy"
    if not kept.exists():
        raw = folder / name
        if not raw.exists():
            download(TILES + name, raw)
        body = raw.read_bytes()
        np.save(kept, read_tile(name, body).lost)
        _ = (folder / f"{name}.sha256").write_text(hashlib.sha256(body).hexdigest() + "\n")
        raw.unlink()
    return Tile(*corner_of(name), cast("Counts", np.load(kept)))


def write_forest_loss(
    out: Path, cache: Path, site: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the sources in, 9.5 GB, a tile at a time, and write the maps."""
    folder = cache / "forest"
    tiles = folder / "gfc-2025-v1.13"
    listed = tiles / "lossyear.txt"
    if not listed.exists():
        download(TILES + "lossyear.txt", listed)
    names = [line.rsplit("/", 1)[-1] for line in listed.read_text(encoding="utf-8").split()]
    lost = laid(counts_of(name, tiles) for name in names)
    found = digest(lost)
    if found != DIGEST:
        message = f"forest loss: the counts' SHA-256 {found} does not match the pinned one"
        raise ValueError(message)
    forest = read_forest(cached(*FOREST, folder / "extent").read_bytes())
    causes = read_causes(cached(*CAUSES, folder / "drivers").read_bytes())
    return build(lost, forest, causes, out, site)
