"""The Moon's heights in tiles round its east limb, for Earthrise seen from lunar orbit (#1464).

From some 110 km over the Moon, Earth over the horizon, the ground in view is 250 to 620 km off
and the lens narrow: the Moon's own map (4096 pixels round, 2.7 km a pixel) is a blur there, and
its sphere a smooth arc where the real horizon has mountains. These tiles carry the ground's
heights at LOLA's full 118 m, for the site to shade under the Sun as it is at that moment and to
raise the horizon's mountains.

Where: Earth stands on the horizon only beyond the edge of the near side. The site puts the
camera east of the point under Earth, 108° round from it along the Moon's equator; the ground it
sees lies 88° to 100° from that point, and the Moon's libration moves the point by up to 7.9° in
longitude and 6.9° in latitude. That is the ground from ``WEST`` to ``EAST`` degrees east and
within ``SOUTH`` to ``NORTH`` of the equator (the camera's latitude is a third of the point's, and
a wide screen sees 2° either side), and only the tiles over it are cut.

The source is the USGS Astrogeology mosaic of LOLA's heights, 256 cells a degree (118 m), heights
in half metres from the Moon's 1737.4 km sphere, as 16-bit integers with no compression, one row
a strip: only the rows and columns needed are read, by range, not the whole 8.5 GB file. The file
is pinned by its ETag, and the cells read by their SHA-256. LOLA: Smith et al. 2010,
doi:10.1029/2010GL043751; NASA, public domain.

The tiles are the Earth tiles' pyramid (``earth_tiles.py``) on the Moon, longitude east from
180° W as the Moon's map has it: level 6 is 128 tiles across and 64 down, 2.8125° a side, and
with tiles of ``TILE_SIZE`` (720) cells each cell is exactly one of LOLA's. Around each is a
``BORDER`` of its neighbours' cells, so slopes are taken across a tile's edge without a seam.
Each cell is three bytes, written as a lossless WebP's red, green and blue: red and green the
height in half metres plus ``OFFSET``, high byte then low; blue unused (0).
"""

import hashlib
import json
import math
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np
import numpy.typing as npt

from histeclipse_pipeline.planet_maps import USER_AGENT
from histeclipse_pipeline.relief_tiles import save_tiles

if TYPE_CHECKING:
    from collections.abc import Iterator
    from pathlib import Path

type Cells = npt.NDArray[np.int16]

LDEM_URL = (
    "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/"
    "Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif"
)
#: The S3 object's ETag: the file as it was read, without downloading all of it to hash it.
LDEM_ETAG = '"722bebaeb337b9afc8b24ae5bd817aa3-1013"'
#: The cells read, checked once fetched (and again from the cache).
WINDOW_SHA256 = "090938fbdc474f81aeeef25f543981a80dec4c4b47e6aec0f9478198f06358c9"
SOURCE = "https://astrogeology.usgs.gov/search/map/moon_lro_lola_dem_118m"
CREDIT = (
    "LRO LOLA heights (Smith et al. 2010, doi:10.1029/2010GL043751), the USGS Astrogeology "
    "global mosaic at 118 m (2014); NASA, public domain"
)

#: LOLA's mosaic: cells a degree, its size, and the height of one step, metres.
CELLS_PER_DEGREE = 256
LDEM_WIDTH = 360 * CELLS_PER_DEGREE
LDEM_HEIGHT = 180 * CELLS_PER_DEGREE
HEIGHT_STEP = 0.5
NO_DATA = -32768

#: The ground cut, degrees: east longitude and latitude.
WEST, EAST = 78.0, 110.0
SOUTH, NORTH = -6.0, 6.0
#: The level cut, and its tiles' cells a side: one of LOLA's cells each.
LEVEL = 6
TILE_SIZE = 720
BORDER = 2
#: Added to a height in steps, so the deepest (-9.1 km) and highest (10.8 km) fit 16 bits.
OFFSET = 32768
#: Rows fetched at once, and how often one is tried before giving up (S3 resets some).
WORKERS = 8
TRIES = 5
MANIFEST = "manifest.json"
SCHEMA_VERSION = 1


@dataclass(frozen=True)
class Region:
    """Tiles ``x0`` to ``x1`` and ``y0`` to ``y1`` of a level, both ends included."""

    z: int
    x0: int
    x1: int
    y0: int
    y1: int

    @property
    def degrees(self) -> float:
        """A tile's side, degrees."""
        return 180.0 / (1 << self.z)


def region(z: int, west: float, east: float, south: float, north: float) -> Region:
    """Find the tiles of level ``z`` over some ground.

    The ground runs from ``west`` to ``east`` and ``south`` to ``north``, degrees east and north.
    """
    side = 180.0 / (1 << z)
    # A tile's left edge is x * side - 180; its top edge 90 - y * side.
    x0 = math.floor((west + 180.0) / side)
    x1 = math.ceil((east + 180.0) / side) - 1
    y0 = math.floor((90.0 - north) / side)
    y1 = math.ceil((90.0 - south) / side) - 1
    return Region(z, x0, x1, y0, y1)


@dataclass(frozen=True)
class Window:
    """The source's cells read, none wrapping round 180°.

    Rows ``top`` to ``top + rows`` and columns ``left`` to ``left + columns``.
    """

    top: int
    left: int
    rows: int
    columns: int


def window(cut: Region, tile_size: int, border: int) -> Window:
    """Find the source's cells a region's tiles take, with their borders, a cell for a cell."""
    if tile_size << (cut.z + 1) != LDEM_WIDTH:
        msg = f"level {cut.z} in {tile_size}-cell tiles is not {CELLS_PER_DEGREE} cells a degree"
        raise ValueError(msg)
    top = cut.y0 * tile_size - border
    left = cut.x0 * tile_size - border
    rows = (cut.y1 - cut.y0 + 1) * tile_size + 2 * border
    columns = (cut.x1 - cut.x0 + 1) * tile_size + 2 * border
    if top < 0 or left < 0 or top + rows > LDEM_HEIGHT or left + columns > LDEM_WIDTH:
        msg = "the region's tiles reach past the map's edge"
        raise ValueError(msg)
    return Window(top, left, rows, columns)


def strip_offsets(head: bytes) -> tuple[int, int]:
    """Where a little-endian BigTIFF's strip offsets are listed, and how many: from its header.

    The mosaic is one strip a row with no compression, so a row's offset is where its cells begin.
    """
    if head[:4] != b"II+\x00":
        msg = "not a little-endian BigTIFF"
        raise ValueError(msg)
    first = _number(head, 8, 8)
    found: dict[int, tuple[int, int, int]] = {}
    for index in range(_number(head, first, 8)):
        at = first + 8 + 20 * index
        found[_number(head, at, 2)] = (
            _number(head, at + 2, 2),
            _number(head, at + 4, 8),
            _number(head, at + 12, 8),
        )
    compression = found.get(259)
    if compression is None or compression[2] != 1:
        msg = "the mosaic is compressed"
        raise ValueError(msg)
    strips = found.get(273)
    if strips is None or found.get(278, (0, 0, 0))[2] != 1:
        msg = "the mosaic is not one strip a row"
        raise ValueError(msg)
    _, count, at = strips
    return at, count


def _number(data: bytes, at: int, size: int) -> int:
    """Read the little-endian unsigned number of ``size`` bytes at ``at``."""
    return int.from_bytes(data[at : at + size], "little")


def encode(cells: Cells) -> npt.NDArray[np.uint8]:
    """Heights in half metres to the tiles' bytes: red and green the height plus OFFSET."""
    if int(np.count_nonzero(np.equal(cells, NO_DATA))) > 0:
        msg = "the heights have a gap"
        raise ValueError(msg)
    value = (cells.astype(np.int32) + OFFSET).astype(np.uint16)
    high = (value >> 8).astype(np.uint8)
    low = (value & 0xFF).astype(np.uint8)
    return np.stack([high, low, np.zeros_like(high)], -1)


def decode(rgb: npt.NDArray[np.uint8]) -> npt.NDArray[np.float64]:
    """Read encoded bytes back as the site does: heights in metres."""
    value = rgb[..., 0].astype(np.int32) * 256 + rgb[..., 1].astype(np.int32)
    return (value - OFFSET).astype(np.float64) * HEIGHT_STEP


def tiles(
    cells: npt.NDArray[np.uint8], cut: Region, tile_size: int, border: int
) -> Iterator[tuple[int, int, npt.NDArray[np.uint8]]]:
    """Cut a window's encoded cells into the region's tiles, each with its border."""
    side = tile_size + 2 * border
    for x in range(cut.x0, cut.x1 + 1):
        for y in range(cut.y0, cut.y1 + 1):
            top, left = (y - cut.y0) * tile_size, (x - cut.x0) * tile_size
            yield x, y, cells[top : top + side, left : left + side]


def manifest(cut: Region, tile_size: int) -> dict[str, object]:
    """Describe how tiles are cut and read, which there are, and where they came from."""
    return {
        "schemaVersion": SCHEMA_VERSION,
        "credit": CREDIT,
        "source": SOURCE,
        "tileSize": tile_size,
        "border": BORDER,
        "path": "{z}/{x}/{y}.webp",
        "offset": OFFSET,
        "heightStep": HEIGHT_STEP,
        "radiusKm": 1737.4,
        "level": {"z": cut.z, "columns": 2 << cut.z, "rows": 1 << cut.z},
        "region": {"x0": cut.x0, "x1": cut.x1, "y0": cut.y0, "y1": cut.y1},
        "sources": [{"url": LDEM_URL, "etag": LDEM_ETAG, "windowSha256": WINDOW_SHA256}],
    }


def write_tiles(cells: Cells, folder: Path, cut: Region) -> int:
    """Write the region's tiles from its window's heights, and the manifest; return the bytes."""
    written = save_tiles(tiles(encode(cells), cut, TILE_SIZE, BORDER), folder, cut.z)
    text = json.dumps(manifest(cut, TILE_SIZE), indent=2) + "\n"
    _ = (folder / MANIFEST).write_text(text, encoding="utf-8")
    return written


def _ranged(url: str, start: int, length: int) -> bytes:  # pragma: no cover - needs network access
    """Bytes ``start`` to ``start + length`` of ``url``, tried again after a dropped connection."""
    for attempt in range(TRIES):
        try:
            return _ranged_once(url, start, length)
        except OSError:
            if attempt == TRIES - 1:
                raise
            time.sleep(float(1 << attempt))
    msg = "no tries"
    raise AssertionError(msg)


def _ranged_once(url: str, start: int, length: int) -> bytes:  # pragma: no cover - network
    """Bytes ``start`` to ``start + length`` of ``url``."""
    request = urllib.request.Request(  # noqa: S310
        url, headers={"User-Agent": USER_AGENT, "Range": f"bytes={start}-{start + length - 1}"}
    )
    with urllib.request.urlopen(request, timeout=120) as response:  # noqa: S310  # pyright: ignore[reportAny]
        data: bytes = response.read()  # pyright: ignore[reportAny]
    if len(data) != length:
        msg = f"asked for {length} bytes at {start}, got {len(data)}"
        raise OSError(msg)
    return data


def _etag(url: str) -> str:  # pragma: no cover - needs network access
    """Read the object's ETag, from a HEAD request."""
    request = urllib.request.Request(url, method="HEAD", headers={"User-Agent": USER_AGENT})  # noqa: S310
    with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310  # pyright: ignore[reportAny]
        return str(response.headers["ETag"])  # pyright: ignore[reportAny]


def read_window(area: Window) -> Cells:  # pragma: no cover - needs network access
    """Read the window's heights row by row from the mosaic, by range."""
    if (found := _etag(LDEM_URL)) != LDEM_ETAG:
        msg = f"the mosaic changed: ETag {found}, pinned {LDEM_ETAG}"
        raise OSError(msg)
    at, count = strip_offsets(_ranged(LDEM_URL, 0, 1 << 16))
    if count != LDEM_HEIGHT:
        msg = f"the mosaic has {count} rows, not {LDEM_HEIGHT}"
        raise ValueError(msg)
    rows = range(area.top, area.top + area.rows)
    first, last = rows[0], rows[-1]
    listed = _ranged(LDEM_URL, at + 8 * first, 8 * (last - first + 1))
    offsets = [_number(listed, 8 * index, 8) for index in range(last - first + 1)]

    def row(index: int) -> bytes:
        return _ranged(LDEM_URL, offsets[index] + 2 * area.left, 2 * area.columns)

    with ThreadPoolExecutor(WORKERS) as pool:
        read = list(pool.map(row, range(area.rows)))
    return np.frombuffer(b"".join(read), dtype="<i2").reshape(area.rows, area.columns)


def cached_window(area: Window, cache: Path) -> Cells:  # pragma: no cover - needs network access
    """Read the window's heights once into ``cache``, checked against ``WINDOW_SHA256``."""
    path = cache / f"ldem-118m-{area.top}-{area.left}-{area.rows}-{area.columns}.i16"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        partial = path.with_suffix(".part")
        _ = partial.write_bytes(read_window(area).tobytes())
        _ = partial.replace(path)
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if WINDOW_SHA256 and digest != WINDOW_SHA256:
        msg = f"the heights read have SHA-256 {digest}, pinned {WINDOW_SHA256}"
        raise OSError(msg)
    if not WINDOW_SHA256:
        print(f"heights read: SHA-256 {digest} (pin it as WINDOW_SHA256)")  # noqa: T201
    return np.frombuffer(data, dtype="<i2").reshape(area.rows, area.columns)


def fetch_moon_relief_tiles(folder: Path, cache: Path) -> int:  # pragma: no cover - network
    """Read LOLA's heights round the east limb once into ``cache``, and tile them."""
    cut = region(LEVEL, WEST, EAST, SOUTH, NORTH)
    return write_tiles(cached_window(window(cut, TILE_SIZE, BORDER), cache), folder, cut)
