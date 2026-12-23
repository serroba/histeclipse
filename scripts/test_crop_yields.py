import struct
import zlib
from pathlib import Path

import pytest
from crop_yields import GAP, average, inputs, seasons, write_tiles


def test_crosswalk_and_checksums():
    rows = list(inputs())
    manifest = Path(__file__).with_name("crop_yields.sha512")
    assert [line.split()[1] for line in manifest.read_text().splitlines()] == [
        path.name for path, _, _ in rows
    ]
    assert len(rows) == 30
    assert [seasons(s)[1] for _, _, s in rows[:3]] == [
        [1995],
        [2020, 2040, 2060, 2080],
        [2020, 2040, 2060, 2080],
    ]


def test_complete_seasons_only():
    def read(i):
        return [0, i / 10, -1 if i == 23 else 1, -1 if i == 4 else 2]

    assert struct.unpack("<4H", average(read, 4, -1)) == (0, 135, GAP, GAP)
    with pytest.raises(ValueError, match="Invalid yield"):
        average(lambda i: [-2], 0, -1)


def test_tile_order(tmp_path):
    data = struct.pack("<1600H", *range(1600))
    write_tiles([data, bytes(3200)], tmp_path, 40, 40)
    tile = zlib.decompress((tmp_path / "1-0.bin").read_bytes())
    assert struct.unpack("<800H", tile)[::399] == (800, 1579, 0)
