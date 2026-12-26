"""The land's water (#506): the seasons out before a year is averaged, and gaps left as gaps."""

import datetime as dt
import hashlib
import io
import json
import math
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.land_water import (
    area,
    build,
    dates,
    packed,
    trend,
    without_seasons,
    world,
    yearly,
    years_held,
)

if TYPE_CHECKING:
    from pathlib import Path

#: Every month from 2003 to 2025 but those between the two missions.
WHEN = [
    dt.date(year, month, 15)
    for year in range(2003, 2026)
    for month in range(1, 13)
    if not dt.date(2017, 6, 30) < dt.date(year, month, 15) < dt.date(2018, 8, 1)
]
YEARS = [year for year in range(2003, 2026) if year not in {2017, 2018}]


def test_given_days_then_they_count_from_the_first_map() -> None:
    """The source counts days from 18 April 2002."""
    assert dates([0, 22.0]) == [dt.date(2002, 4, 18), dt.date(2002, 5, 10)]


def test_given_the_gap_between_the_missions_then_its_years_are_left_out() -> None:
    """Half of 2017 and five months of 2018 are too few; a year outside the maps is not asked."""
    assert years_held([dt.date(2002, 12, 1), *WHEN]) == YEARS


def test_given_a_year_without_its_wet_months_then_it_does_not_look_dry() -> None:
    """A place wet each January stays level, though 2010 has no months from January to March."""
    when = [day for day in WHEN if not (day.year == 2010 and day.month < 4)]
    turn = [2 * math.pi * (day.year + (day.timetuple().tm_yday - 1) / 365.25) for day in when]
    water = np.full((len(when), 1, 2), np.nan)
    water[:, 0, 0] = 5 + 20 * np.cos(turn)
    made = yearly(without_seasons(water, when), when, YEARS)
    assert made[:, 0, 0] == pytest.approx([5.0] * len(YEARS), abs=1e-6)
    assert np.isnan(made[:, 0, 1]).all()


def test_given_a_steady_loss_then_it_is_clear_and_a_wobble_is_not() -> None:
    """The slope is through the years held, gap and all."""
    at = np.array(YEARS, dtype=np.float64)
    noise = np.where(np.arange(len(at)) % 4 < 2, 9.0, -9.0)
    maps = np.stack([-2 * at + noise / 90, noise, np.full(len(at), np.nan)], axis=1)[:, None, :]
    slope, clear = trend(maps, YEARS)
    assert slope[:, 0] == pytest.approx([-2.0], abs=0.01)
    assert [bool(one) for one in clear.flat] == [True, False, False]
    assert np.isnan(slope).ravel().tolist() == [False, False, True]


def test_given_values_then_bytes_run_along_the_scale_from_the_far_west() -> None:
    """The source starts at Greenwich and the pictures at 180 west; sea is 0."""
    assert packed(np.array([[0.0, np.nan, -9, 9]]), (-1, 1)).tolist() == [[1, 255, 128, 0]]


def test_given_cells_then_the_land_adds_up_by_area() -> None:
    """The whole Earth is 510 million square kilometres; a gap year has no total."""
    assert float(np.sum(area(np.ones((180, 360), dtype=np.bool_)))) == pytest.approx(
        5.1e8, rel=1e-3
    )
    slope = np.array([[-1.0, 1.0], [np.nan, -1.0]])
    clear = np.array([[True, True], [False, False]])
    corrected = np.full((len(YEARS), 2, 2), 1.0)
    made = world(corrected, slope, clear, YEARS)
    assert (made["drying"], made["wetting"]) == (33.3, 33.3)
    total = cast("list[float | None]", made["total"])
    assert (len(total), total[14:16]) == (23, [None, None])
    assert total[0] == pytest.approx(5.1e8 * 0.75 * 1e-5, rel=1e-3)


def test_given_the_record_then_the_list_pins_each_picture(tmp_path: Path) -> None:
    """Each year held has its picture; the site keeps the trend and the total, leakage off."""
    out, site = tmp_path / "out", tmp_path / "site"
    water = np.full((len(WHEN), 18, 4), np.nan)
    since = np.array([day.year + day.timetuple().tm_yday / 365.25 for day in WHEN]) - 2014
    water[:, 8, 0] = -3 * since
    size = build(water, np.where(np.isfinite(water), 1.0, np.nan), WHEN, out, site)
    index = cast("dict[str, list[list[object]]]", json.loads((out / "land-water.json").read_text()))
    assert [row[0] for row in index["years"]] == YEARS
    last = (out / "2025.webp").read_bytes()
    assert index["years"][-1] == [2025, len(last), hashlib.sha256(last).hexdigest()]
    assert size == sum(path.stat().st_size for path in out.glob("*.webp"))
    with Image.open(io.BytesIO((site / "trend.webp").read_bytes())) as image:
        # Minus three on a scale from -15 to 5, and clear; the first column is now the third.
        assert image.convert("RGB").getpixel((2, 8)) == (153, 255, 0)
        assert image.convert("RGB").getpixel((0, 8)) == (0, 0, 0)
    held = cast("dict[str, list[float]]", json.loads((site / "index.json").read_text()))
    # One of 18 rows, just south of 90 - 8 x 10 degrees, and one of 4 columns.
    cell = 5.1e8 / 2 * (math.sin(math.radians(10)) - 0) / 4
    assert held["total"][0] == pytest.approx((33 - 1.5 - 1) * cell * 1e-5, rel=0.01)
