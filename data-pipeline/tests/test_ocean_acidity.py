"""The sea's acidity (#504): whole years only, and pH averaged by its hydrogen ions."""

import hashlib
import io
import json
import math
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.ocean_acidity import (
    build,
    by_month,
    packed,
    world,
    yearly,
)

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

MONTHS = 43 * 12
#: A coarse stand-in for the source's grid: rows of 10 degrees, the south first.
ROWS, COLUMNS = 18, 3


def months(value: float) -> npt.NDArray[np.float32]:
    """Every month from 1982 with one value at three places, and land everywhere else."""
    made = np.full((MONTHS, ROWS, COLUMNS), np.nan, dtype=np.float32)
    made[:, [9, 9, 15], [0, 1, 0]] = value
    return made


def test_given_a_month_missing_then_only_its_year_is_unknown() -> None:
    """A place read for eleven months of 1990 has no mean for 1990; 1982 is not used at all."""
    aragonite = months(3)
    aragonite[:12] = np.nan
    aragonite[8 * 12 + 1, 9, 0] = np.nan
    made = yearly(aragonite, months(8.1))["aragonite"]
    assert made.shape == (42, ROWS, COLUMNS)
    assert np.isnan(made[7, 9, :1]).all()
    assert made[[0, 6, 8, 41], 9, 0].tolist() == [3, 3, 3, 3]


def test_given_two_ph_then_their_ions_are_averaged() -> None:
    """Half a year at 8 and half at 7.9 is not 7.95, and the change is told from the ions."""
    ph = months(8)
    ph[-6:] = 7.9
    made = yearly(months(3), ph)
    ions = (1e-8 + math.pow(10, -7.9)) / 2
    assert made["ph"][-1, 9, 0] == pytest.approx(-math.log10(ions), abs=1e-6)
    assert made["change"][-1, 9, 0] == pytest.approx((ions / 1e-8 - 1) * 100, abs=1e-3)
    assert made["change"][0, 9, 0] == pytest.approx(0, abs=1e-9)


def test_given_another_length_then_the_record_is_refused() -> None:
    """The months are read by their place, so a file with more or fewer would shift them."""
    with pytest.raises(ValueError, match="to the end of 2024"):
        _ = by_month(months(1)[:-12])


def test_given_values_then_bytes_run_along_the_scale_north_first() -> None:
    """Land is 0, the least 1 and the most 255, with what lies beyond held at the ends."""
    grid = np.array([[0, 2.5, 5], [np.nan, 9, -1]])
    assert packed(grid, (0, 5)).tolist() == [[0, 255, 1], [1, 128, 255]]


def test_given_cells_then_the_world_is_their_mean_by_area() -> None:
    """A cell not known in every year counts in none, and one far north counts for less."""
    aragonite = months(4)
    aragonite[:, 15, 0] = 1
    aragonite[20 * 12, 9, 1] = np.nan
    made = world(yearly(aragonite, months(8)))
    near, far = math.cos(math.radians(5)), math.cos(math.radians(65))
    expected = (4 * near + far) / (near + far)
    assert made["aragonite"] == pytest.approx([round(expected, 3)] * 42)
    assert (made["ph"], made["change"]) == ([8.0] * 42, [0.0] * 42)


def test_given_the_record_then_the_list_pins_each_picture(tmp_path: Path) -> None:
    """Each year has its picture, listed by size and SHA-256; the site keeps the last."""
    out, site = tmp_path / "out", tmp_path / "site"
    size = build(months(2.5), months(8.05), out, site)
    index = cast(
        "dict[str, list[list[object]]]", json.loads((out / "ocean-acidity.json").read_text())
    )
    assert [row[0] for row in index["years"]] == list(range(1983, 2025))
    last = (out / "2024.webp").read_bytes()
    assert index["years"][-1] == [2024, len(last), hashlib.sha256(last).hexdigest()]
    assert (site / "2024.webp").read_bytes() == last
    assert size == sum(path.stat().st_size for path in out.glob("*.webp"))
    with Image.open(io.BytesIO(last)) as image:
        # Row 9 from the south is row 8 from the north.
        assert image.convert("RGB").getpixel((0, 8)) == (128, 128, 128)
        assert image.convert("RGB").getpixel((0, 9)) == (0, 0, 0)
    held = cast("dict[str, object]", json.loads((site / "index.json").read_text()))
    assert (held["first"], held["last"]) == (1983, 2024)
