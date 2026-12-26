"""The outlines of the largest mines (#2078)."""

import json
import struct
import zipfile
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.mine_outlines import (
    PER_DEGREE,
    SHAPES,
    build_outlines,
    packed,
    simpler,
    square_of,
)
from histeclipse_pipeline.mined_land import ENDS, PERIODS, TABLE, Mine
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

type Ring = list[tuple[float, float]]


def _box(west: float, south: float, size: float) -> Ring:
    """Clockwise from the south-west, closed, as a shapefile's edges are."""
    east, north = west + size, south + size
    return [(west, south), (west, north), (east, north), (east, south), (west, south)]


def _shp(*mines: list[Ring]) -> bytes:
    records = b""
    for number, rings in enumerate(mines, 1):
        points = [point for ring in rings for point in ring]
        starts = [sum(len(ring) for ring in rings[:i]) for i in range(len(rings))]
        body = struct.pack("<i4dii", 5, 0, 0, 0, 0, len(rings), len(points))
        body += struct.pack(f"<{len(rings)}i", *starts)
        body += b"".join(struct.pack("<2d", *point) for point in points)
        records += struct.pack(">ii", number, len(body) // 2) + body
    return bytes(100) + records


def _dbf(*numbers: int) -> bytes:
    field = b"Row".ljust(11, b"\0") + b"N" + bytes(4) + bytes([8]) + bytes(15)
    head = struct.pack("<4BIHH", 3, 0, 0, 0, len(numbers), 32 + len(field) + 1, 9) + bytes(20)
    return head + field + b"\r" + b"".join(b" " + str(n).rjust(8).encode() for n in numbers)


def _archive(path: Path) -> Path:
    """Three mines, their shapes in another order than the table's; the second is a small one."""
    cleared = [f"damage_area_km2_{period}" for period in PERIODS]
    grown = [f"reclamation_area_km2_{period}" for period in PERIODS]
    fields = [
        "polygon_id",
        "country_name",
        "centroid_latitude_deg",
        "centroid_longitude_deg",
        "area_km2_source",
        *cleared,
        *grown,
    ]
    first = ["2", *["0"] * (len(cleared) + len(grown) - 1)]
    rows = [
        ["7", "Chile", "-22.3", "-68.9", "124", *first],
        ["8", "Chile", "-22.3", "-68.9", "4.9", *first],
        ["9", "Chile", "-22.5", "-68.5", "200", *first[:-1], "0.5"],
    ]
    with zipfile.ZipFile(path, "w") as zipped:
        zipped.writestr(TABLE, "\ufeff" + "\n".join(",".join(row) for row in [fields, *rows]))
        zipped.writestr(
            f"{SHAPES}.shp",
            _shp(
                [_box(-68.6, -22.6, 0.2)], [_box(-68.9, -22.3, 0.01)], [_box(-68.95, -22.35, 0.1)]
            ),
        )
        zipped.writestr(f"{SHAPES}.dbf", _dbf(9, 8, 7))
    return path


def test_each_large_mine_has_its_own_shape_and_years_the_largest_first(tmp_path: Path) -> None:
    assert build_outlines(_archive(tmp_path / "mines.zip"), tmp_path / "out") == (2, 1)
    [path] = (tmp_path / "out").iterdir()
    assert path.name == "s40w080.json"
    made = cast("dict[str, object]", read_json(path))
    assert made["licence"] == "CC BY-SA 4.0"
    assert (made["square"], made["perDegree"], made["ends"]) == ("s40w080", 2000, list(ENDS))
    assert made["mines"] == [
        [9, 19800, [200, *[0] * 7], [*[0] * 7, 50], [[-45200, -137200, 400, 0, 0, 400, -400, 0]]],
        [7, 12200, [200, *[0] * 7], [0] * 8, [[-44700, -137900, 200, 0, 0, 200, -200, 0]]],
    ]
    assert json.dumps(made).isascii()


def test_corners_by_the_line_and_small_holes_are_left_out() -> None:
    edge = _box(10, 60, 0.1)
    # 50 metres off the line at 60 degrees north, where a degree of longitude is half as wide.
    edge.insert(1, (10 - 50 / 55_600, 60.05))
    # And 70 metres off it, which stays.
    edge.insert(4, (10.1 + 70 / 55_600, 60.05))
    hole, speck = _box(10.02, 60.02, 0.02), _box(10.06, 60.06, 0.002)
    simple = simpler([edge, hole, speck])
    assert [len(ring) for ring in simple] == [6, 5]
    assert simple[1][0] == pytest.approx(hole[0])


def test_a_ring_is_written_in_steps_without_the_corner_that_closes_it() -> None:
    step = 1 / PER_DEGREE
    ring = [(1.0, 2.0), (1.0, 2 + step), (1.0, 2 + 1.2 * step), (1 + step, 2.0), (1.0, 2.0)]
    assert packed(ring) == [2 * PER_DEGREE, PER_DEGREE, 1, 0, -1, 1]


@pytest.mark.parametrize(
    ("latitude", "longitude", "square"),
    [
        (-22.3, -68.9, "s40w080"),
        (0, 0, "n00e000"),
        (-0.1, 179.9, "s20e160"),
        (67.6, -100, "n60w100"),
    ],
)
def test_a_square_is_named_by_its_south_west_corner(
    latitude: float, longitude: float, square: str
) -> None:
    assert square_of(Mine("", latitude, longitude, 5, (), ())) == square
