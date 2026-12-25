import struct
import zlib
from pathlib import Path

import pytest
from fish_catch import axes, inputs, mean, write_tiles


def test_calendar_and_files():
    names = {path.name for path, _ in inputs()}
    hashes = Path(__file__).with_name("fish_catch.sha512").read_text().splitlines()
    assert len(names) == 6
    assert names == {line.split()[1] for line in hashes}
    lat = [89.5 - i for i in range(180)]
    lon = [i - 179.5 for i in range(360)]

    def months(first, last):
        return range((first - 1601) * 12, (last - 1601) * 12)

    assert list(axes(True, lat, lon, months(1950, 2015))) == [(1995, 540)]
    assert list(axes(False, lat, lon, months(2015, 2101))) == [
        (2020, 60),
        (2040, 300),
        (2060, 540),
        (2080, 780),
    ]
    with pytest.raises(ValueError, match="calendar"):
        list(axes(False, lat, lon, months(2016, 2102)))


def test_all_months_required():
    def read(i):
        return [i, 0, -99 if i == 60 else 0, -99 if i == 299 else 1]

    assert struct.unpack("<4f", mean(read, 60, -99)) == (179.5, 0, -1, -1)
    for bad in [0, 239]:
        with pytest.raises(ValueError, match="Invalid monthly"):
            mean(lambda i, bad=bad: [-2 if i == bad else 0], 0, -99)


def test_tile_layout(tmp_path):
    plane = struct.pack("<1600f", *range(1600))
    write_tiles([plane, bytes(len(plane))], tmp_path, 40, 40)
    tile = zlib.decompress((tmp_path / "0-1.bin").read_bytes())
    assert struct.unpack("<800f", tile)[::399] == (20, 799, 0)
