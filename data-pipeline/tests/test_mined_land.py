"""Land cleared for mines, in steps of five years (#2078)."""

import csv
import io
import json
import zipfile
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.mined_land import ENDS, PERIODS, TABLE, build, read_mines, tally
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

PLACES = json.dumps({"countries": [{"iso": "CHL", "name": "Chile", "at": [-33.0, -71.0]}]})
FIELDS = [
    "country_name",
    "centroid_latitude_deg",
    "centroid_longitude_deg",
    "area_km2_source",
    *(f"{kind}_area_km2_{period}" for period in PERIODS for kind in ("damage", "reclamation")),
]


def _table(*mines: dict[str, object]) -> str:
    out = io.StringIO()
    writer = csv.DictWriter(out, FIELDS, restval=0)
    writer.writeheader()
    writer.writerows(mines)
    return out.getvalue()


def _mine(country: str, at: tuple[float, float], area: float, **more: float) -> dict[str, object]:
    return {
        "country_name": country,
        "centroid_latitude_deg": at[0],
        "centroid_longitude_deg": at[1],
        "area_km2_source": area,
        **{f"damage_area_km2_{period[1:]}": value for period, value in more.items()},
    }


MINES = _table(
    _mine("Chile", (-23.1, -68.1), 3, _1985_1990=0.5, _2001=0.25, _2005=0.25),
    _mine("Chile", (-23.14, -68.14), 1, _2022=0.5) | {"reclamation_area_km2_2021": 0.1},
    # Cleared more than once: more than its own land, so none of it is undated.
    _mine("Fiji", (-17.6, 177.9), 0.01, _2006=0.02),
    _mine("Fiji", (-17.9, 178.4), 0),
)


def test_every_period_falls_in_one_step() -> None:
    assert len(PERIODS) == 25
    [mine] = read_mines(
        io.StringIO(_table(_mine("Chile", (0, 0), 30, **{f"_{p}": 1 for p in PERIODS})))
    )
    assert list(mine.cleared) == [1, 1, 1, 5, 5, 5, 5, 2]
    assert mine.undated == 5


def test_land_is_added_up_by_cell_and_country_and_the_rest_has_no_year() -> None:
    counted = tally(read_mines(io.StringIO(MINES)))
    assert len(counted.cells) == 2
    chile = counted.countries["Chile"]
    assert chile.area == pytest.approx(4)
    assert chile.undated == pytest.approx(2.5)
    assert chile.middle == (-23.11, -68.11)
    assert counted.world.regrown == pytest.approx([0, 0, 0, 0, 0, 0, 0, 0.1])
    assert counted.countries["Fiji"].undated == 0


def test_the_file_counts_hectares_and_names_the_countries_with_the_most(tmp_path: Path) -> None:
    archive = tmp_path / "mines.zip"
    with zipfile.ZipFile(archive, "w") as zipped:
        zipped.writestr(TABLE, "\ufeff" + MINES)
    assert build(archive, PLACES, tmp_path / "out") == 2
    made = cast("dict[str, object]", read_json(tmp_path / "out" / "mined-land.json"))
    assert made["licence"] == "CC BY-SA 4.0"
    assert made["ends"] == list(ENDS)
    assert made["outlines"] == 401
    assert made["cells"] == [
        [-23.11, -68.11, 250, 0, 50, 0, 0, 50, 0, 0, 0, 50],
        [-17.6, 177.9, 0, 4, 2],
    ]
    # What turned green again, in the cells' order, from the first step any did.
    assert made["cellsRegrown"] == [[7, 10], []]
    assert made["countries"] == [
        {
            "code": "CHL",
            "name": "Chile",
            "at": [-33.0, -71.0],
            "undated": 250,
            "cleared": [50, 0, 0, 50, 0, 0, 0, 50],
        }
    ]
