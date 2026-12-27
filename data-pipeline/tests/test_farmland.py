"""Farmland (#503): shares of each square's land, the world's totals, and which years are drawn."""

import hashlib
import io
import json
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.farmland import (
    COLUMNS,
    FINER,
    LAST,
    MAPPED,
    ROWS,
    YEARS,
    Step,
    build,
    cells,
    drawn,
    of_land,
)
from histeclipse_pipeline.land_water import area

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

SHAPE = (ROWS * FINER, COLUMNS * FINER)


def one_square(share: float) -> npt.NDArray[np.float64]:
    """Use a share of the one square of land, the second down and the third across."""
    used = np.full(SHAPE, np.nan)
    top, left = FINER, 2 * FINER
    each = area(np.ones(SHAPE, dtype=np.bool_))
    square = (slice(top, top + FINER), slice(left, left + FINER))
    used[square] = each[square] * share
    return used


def test_given_the_sources_steps_then_the_maps_are_a_decade_apart_at_the_end() -> None:
    """The source has 126; 60 are drawn from Histeclipse Earth, and the last from the site."""
    assert len(YEARS) == 126
    assert YEARS[:2] == [-9999, -8999]
    assert YEARS[9:12] == [-999, 1, 100]
    assert [YEARS[at] for at in (5, 27, 42, 52)] == [-4999, 1700, 1850, 1950]
    assert (len(MAPPED), MAPPED[-1], LAST) == (60, 2020, 2023)
    assert MAPPED[-9:-6] == [1940, 1950, 1960]


def test_given_a_square_partly_land_then_the_share_is_of_its_land() -> None:
    """One cell of nine is land and half of it is cropped: half, not an eighteenth."""
    used = np.full(SHAPE, np.nan)
    each = area(np.ones(SHAPE, dtype=np.bool_))
    used[0, 0] = each[0, 0] / 2
    used[0, FINER] = each[0, FINER] * 1.2  # a little more than the cell has
    share = of_land(used, each)
    np.testing.assert_allclose(share[0, :3], [0.5, 1, np.nan])


def test_given_a_step_then_its_picture_has_cropland_in_red_and_grazing_in_green() -> None:
    """Both are packed along their square root; the sea is nothing in either."""
    each = area(np.ones(SHAPE, dtype=np.bool_))
    body = drawn(Step(one_square(0.25), one_square(1)), each)
    with Image.open(io.BytesIO(body)) as image:
        assert image.size == (COLUMNS, ROWS)
        assert image.getpixel((2, 1)) == (32 * 4 + 1, 253, 0)
        assert image.getpixel((0, 0)) == (0, 0, 0)


def test_given_a_step_south_first_then_it_is_turned_and_its_gaps_are_not_land() -> None:
    """What the source has no figure for is negative."""
    values = np.array([[-9999, 1], [2, 3]], dtype=np.float32)
    down = cells(values, np.array([1.0, -1.0]))
    np.testing.assert_array_equal(down, [[np.nan, 1], [2, 3]])
    np.testing.assert_array_equal(cells(values, np.array([-1.0, 1.0])), [[2, 3], [np.nan, 1]])


def test_given_every_step_then_the_maps_their_list_and_the_totals_are_written(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The list names each map by its bytes, and the site keeps the last one."""
    monkeypatch.setattr("histeclipse_pipeline.farmland.drawn", _as_text)
    out, site = tmp_path / "out", tmp_path / "site"
    size = build(lambda at: Step(np.full(SHAPE, at / 2), np.full(SHAPE, float(at))), out, site)

    listed = cast("dict[str, Json]", json.loads((out / "farmland.json").read_text()))
    years = cast("list[tuple[int, int, str]]", listed["years"])
    assert [year for year, _, _ in years] == MAPPED
    assert size == sum(length for _, length, _ in years)
    for year, length, sha256 in years:
        body = (out / f"{year}.webp").read_bytes()
        assert (len(body), hashlib.sha256(body).hexdigest()) == (length, sha256)
    assert not (out / f"{LAST}.webp").exists()
    assert (site / f"{LAST}.webp").exists()

    world = cast("dict[str, list[float]]", json.loads((site / "index.json").read_text()))
    assert world["years"] == YEARS
    assert world["mapped"] == MAPPED
    assert len(world["cropland"]) == len(world["grazing"]) == len(YEARS)
    assert world["cropland"][0] == 0
    assert world["grazing"][-1] == pytest.approx(125 * ROWS * COLUMNS * 9 / 1e6, abs=0.001)


def _as_text(step: Step, each: npt.NDArray[np.float64]) -> bytes:
    """Stand in for a picture, which takes a second to pack."""
    return f"{np.nansum(step.cropland)} of {each.sum()}".encode()
