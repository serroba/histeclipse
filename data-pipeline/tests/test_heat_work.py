"""Heat and work (#2060): the archive averaged onto the map, its bytes, and the world's totals."""

import hashlib
import io
import json
from typing import TYPE_CHECKING, cast

import h5py
import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.heat_work import (
    COLUMNS,
    COOLEST,
    DAY,
    FINER,
    HOTTEST,
    LEVELS,
    ROWS,
    SOURCE_COLUMNS,
    SOURCE_ROWS,
    YEARS,
    Level,
    build,
    coarse_land,
    halved,
    packed,
    read_level,
    read_world,
)

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

#: 60.25 north, 20.25 east: the middle of a cell of the map, and one of the source's points.
POINT = (119, 81)
CELL = (59, 400)


def even(hours: float) -> npt.NDArray[np.float64]:
    """Make a map with the same hours everywhere."""
    return np.full((ROWS, COLUMNS), hours)


def archive(path: Path, rows: int = SOURCE_ROWS) -> Path:
    """Write a level's file: each hour of the day alike everywhere, more in the later years."""
    hours = {DAY: 100.0, HOTTEST: 20.0, COOLEST[0]: 2.0, COOLEST[1]: 3.0, COOLEST[2]: 4.0}
    with h5py.File(str(path), "w") as made:
        for hour, value in hours.items():
            # Half of the years above the mean and half as far below it.
            years = value + np.where(np.arange(YEARS) < YEARS // 2, -1.0, 1.0)
            grid = np.zeros((YEARS, rows, SOURCE_COLUMNS), dtype=np.float32) + years[:, None, None]
            _ = made.create_dataset(f"hours_lost_{hour}", data=grid.astype(np.float32))
    return path


def test_given_a_level_then_its_years_are_averaged_and_three_hours_moved(tmp_path: Path) -> None:
    """What is won back is the hottest hour three times, less the three coolest."""
    level = read_level(archive(tmp_path / "a.nc"))
    assert level.lost.shape == (ROWS, COLUMNS)
    np.testing.assert_allclose(level.lost, 100)
    np.testing.assert_allclose(level.won, 3 * 20 - 2 - 3 - 4)


def test_given_another_grid_then_it_is_refused(tmp_path: Path) -> None:
    """A file with another size is not read as if it were this one."""
    with pytest.raises(ValueError, match="unexpected grid"):
        _ = read_level(archive(tmp_path / "a.nc", rows=360))


def test_given_points_then_each_cell_is_put_from_180_west() -> None:
    """The point in a cell's middle counts a quarter; the first column follows the last."""
    points = np.zeros((SOURCE_ROWS, SOURCE_COLUMNS))
    points[POINT] = 8
    points[0, 0] = 16
    cells = halved(points)
    assert cells[CELL] == 2
    # Greenwich and the pole are a corner of two cells, one either side.
    assert (cells[0, 359], cells[0, 360]) == (1, 1)
    assert cells.sum() == 4


def test_given_a_small_island_then_its_cell_is_land() -> None:
    """Any land in a cell counts, so that people on small islands have a reading."""
    fine = np.zeros((2 * FINER, 3 * FINER), dtype=np.bool_)
    fine[FINER + 1, 2 * FINER + 5] = True
    assert coarse_land(fine).tolist() == [[False, False, False], [False, False, True]]


def test_given_a_level_then_the_bytes_say_both_hours_on_land_only() -> None:
    """None is 1, the most 255, and the sea 0; a quarter of the most is half way."""
    land = np.ones((ROWS, COLUMNS), dtype=np.bool_)
    land[CELL] = False
    lost = even(375)
    lost[60, 0], lost[60, 1] = 0, 1500
    cells = packed(Level(lost, even(360)), land)
    assert cells.shape == (280, COLUMNS, 3)
    assert cells[48, :3].tolist() == [[1, 255, 0], [255, 255, 0], [128, 255, 0]]
    assert cells[47:48, 400:401].tolist() == [[[0, 0, 0]]]


def test_given_more_hours_than_a_picture_can_say_then_they_are_refused() -> None:
    """They would be drawn, and said, as fewer than they are."""
    land = np.ones((ROWS, COLUMNS), dtype=np.bool_)
    with pytest.raises(ValueError, match="more than 1500"):
        _ = packed(Level(even(1501), even(0)), land)


def test_given_the_weighted_grids_then_the_world_is_added_up(tmp_path: Path) -> None:
    """The hours in billions, the share won back, and the money to the nearest ten billion."""
    hours, money = tmp_path / "hours.nc", tmp_path / "money.nc"
    each = {DAY: 114e9, HOTTEST: 14e9, COOLEST[0]: 2.4e9, COOLEST[1]: 2.6e9, COOLEST[2]: 2.9e9}
    with h5py.File(str(hours), "w") as lost, h5py.File(str(money), "w") as made:
        for warmer in LEVELS:
            end = "2001_2020_mean" if warmer == 0 else f"globalwarming_{warmer}C"
            for hour, value in each.items():
                grid = np.array([[value, value, np.nan]]) * (warmer + 1)
                _ = lost.create_dataset(f"annual_hours_lost_{hour}_{end}", data=grid)
            grid = np.array([[334e9, 334e9, np.nan]]) * (warmer + 1)
            _ = made.create_dataset(f"annual_productivity_lost_{DAY}_{end}", data=grid)
    world = read_world(hours, money)
    assert world[0] == {"lost": 228, "wonBack": 30, "money": 670}
    assert world[3] == {"lost": 912, "wonBack": 30, "money": 2670}


def test_given_levels_then_the_list_pins_each_picture(tmp_path: Path) -> None:
    """Each level has its picture's size and SHA-256 beside the world's totals."""
    land = np.ones((ROWS, COLUMNS), dtype=np.bool_)
    world: dict[int, dict[str, Json]] = {0: {"lost": 228}, 1: {"lost": 362}}
    size = build({0: Level(even(0), even(0)), 1: Level(even(1500), even(0))}, land, world, tmp_path)
    pictures = [(tmp_path / f"{warmer}.webp").read_bytes() for warmer in (0, 1)]
    assert size == sum(map(len, pictures))
    index = cast("dict[str, object]", json.loads((tmp_path / "heat-work.json").read_text()))
    assert index["levels"] == [
        {
            "warmer": warmer,
            "picture": [warmer, len(one), hashlib.sha256(one).hexdigest()],
            "lost": lost,
        }
        for warmer, one, lost in zip((0, 1), pictures, (228, 362), strict=True)
    ]
    assert (index["columns"], index["rows"], index["north"], index["south"]) == (720, 280, 84, -56)
    with Image.open(io.BytesIO(pictures[1])) as image:
        assert image.format == "WEBP"
        assert np.asarray(image)[:1, :1].tolist() == [[[255, 1, 0]]]
