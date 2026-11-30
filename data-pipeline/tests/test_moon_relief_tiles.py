import struct
from typing import TYPE_CHECKING

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.arrays import as_floats, as_ints
from histeclipse_pipeline.moon_relief_tiles import (
    BORDER,
    CELLS_PER_DEGREE,
    EAST,
    LEVEL,
    NORTH,
    OFFSET,
    SOUTH,
    TILE_SIZE,
    WEST,
    Region,
    decode,
    encode,
    manifest,
    region,
    strip_offsets,
    tiles,
    window,
    write_tiles,
)
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path


def test_the_region_is_the_tiles_over_the_ground_named() -> None:
    cut = region(6, WEST, EAST, SOUTH, NORTH)
    # 2.8125° tiles: 78° E is in column 91 (75.94° to 78.75°), 110° E in 103; 6° N in row 29.
    assert cut == Region(6, 91, 103, 29, 34)
    assert cut.degrees == pytest.approx(2.8125)
    left = cut.x0 * cut.degrees - 180
    right = (cut.x1 + 1) * cut.degrees - 180
    top = 90 - cut.y0 * cut.degrees
    bottom = 90 - (cut.y1 + 1) * cut.degrees
    assert left <= WEST
    assert right >= EAST
    assert top >= NORTH
    assert bottom <= SOUTH
    # One tile's worth wider would be past the ground.
    assert left + cut.degrees > WEST
    assert right - cut.degrees < EAST


def test_each_cell_of_the_level_is_one_of_lolas() -> None:
    assert TILE_SIZE << (LEVEL + 1) == 360 * CELLS_PER_DEGREE
    cut = Region(LEVEL, 91, 92, 29, 29)
    area = window(cut, TILE_SIZE, BORDER)
    assert (area.top, area.left) == (29 * 720 - 2, 91 * 720 - 2)
    assert (area.rows, area.columns) == (720 + 4, 2 * 720 + 4)
    with pytest.raises(ValueError, match="cells a degree"):
        _ = window(cut, 675, BORDER)
    with pytest.raises(ValueError, match="past the map's edge"):
        _ = window(Region(LEVEL, 0, 0, 10, 10), TILE_SIZE, BORDER)


def bigtiff(entries: list[tuple[int, int, int, int]]) -> bytes:
    """A little-endian BigTIFF header with one directory of ``(tag, kind, count, value)``."""
    head = b"II+\x00" + struct.pack("<HHQ", 8, 0, 16)
    directory = struct.pack("<Q", len(entries))
    for entry in entries:
        directory += struct.pack("<HHQQ", *entry)
    return head + directory + struct.pack("<Q", 0)


def test_finds_where_the_rows_are_listed_in_the_mosaics_header() -> None:
    head = bigtiff([(256, 4, 1, 8), (259, 3, 1, 1), (273, 16, 46080, 369032), (278, 3, 1, 1)])
    assert strip_offsets(head) == (369032, 46080)
    with pytest.raises(ValueError, match="compressed"):
        _ = strip_offsets(bigtiff([(259, 3, 1, 5), (273, 16, 4, 64), (278, 3, 1, 1)]))
    with pytest.raises(ValueError, match="one strip a row"):
        _ = strip_offsets(bigtiff([(259, 3, 1, 1), (273, 16, 4, 64), (278, 3, 1, 16)]))
    with pytest.raises(ValueError, match="BigTIFF"):
        _ = strip_offsets(b"MM\x00*" + bytes(16))


def test_heights_are_written_in_half_metres_and_read_back() -> None:
    cells = np.array([[-18_300, 0], [1, 21_544]], dtype=np.int16)
    rgb = encode(cells)
    assert rgb.shape == (2, 2, 3)
    assert as_ints(rgb[:1, 1:2].astype(np.int64)) == [OFFSET >> 8, OFFSET & 0xFF, 0]
    # The deepest (-9.15 km) and the highest (10.77 km) ground, to the half metre.
    assert as_floats(decode(rgb).ravel()) == [-9150.0, 0.0, 0.5, 10_772.0]
    with pytest.raises(ValueError, match="gap"):
        _ = encode(np.array([[-32768]], dtype=np.int16))


def test_cuts_each_tile_with_its_neighbours_round_it() -> None:
    cut = Region(LEVEL, 10, 11, 20, 20)
    size, border = 3, 1
    cells = np.arange(5 * 8 * 3, dtype=np.uint8).reshape(5, 8, 3)
    out = {(x, y): tile for x, y, tile in tiles(cells, cut, size, border)}
    assert sorted(out) == [(10, 20), (11, 20)]
    assert out[10, 20].shape == (5, 5, 3)
    # The second tile starts a tile on, and shares its border with the first.
    assert np.array_equal(out[11, 20][:, :2], out[10, 20][:, 3:])


def test_writes_the_tiles_and_a_manifest_the_site_reads(tmp_path: Path) -> None:
    cut = Region(LEVEL, 91, 91, 29, 29)
    side = TILE_SIZE + 2 * BORDER
    heights = np.full((side, side), 200, dtype=np.int16)
    assert write_tiles(heights, tmp_path, cut) > 0
    with Image.open(tmp_path / "6" / "91" / "29.webp") as image:
        assert image.size == (side, side)
        back = decode(np.asarray(image.convert("RGB")))
    assert float(back.min()) == float(back.max()) == 100.0
    written = read_json(tmp_path / "manifest.json")
    assert written == manifest(cut, TILE_SIZE)
    assert isinstance(written, dict)
    assert written["region"] == {"x0": 91, "x1": 91, "y0": 29, "y1": 29}
    assert written["level"] == {"z": 6, "columns": 128, "rows": 64}
