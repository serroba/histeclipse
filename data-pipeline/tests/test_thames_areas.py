import json
import zipfile
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.thames_areas import (
    AREAS,
    from_grid,
    middle,
    thames_areas,
    to_wgs84,
    write_areas,
)
from tests.contracts import breaches
from tests.json_values import json_round_trip, read_json

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.empires import Point
    from histeclipse_pipeline.sky import Json


def degrees(whole: int, minutes: int, seconds: float) -> float:
    return whole + minutes / 60 + seconds / 3600


def box(east: float, north: float, side: float) -> list[Point]:
    return [
        (east, north),
        (east + side, north),
        (east + side, north + side),
        (east, north + side),
        (east, north),
    ]


def feature(name: str, policy: str, *pieces: list[list[Point]]) -> dict[str, Json]:
    one, *others = pieces
    shape: dict[str, Json] = {
        "type": "MultiPolygon" if others else "Polygon",
        "coordinates": json_round_trip(pieces if others else one),
    }
    told: dict[str, Json] = {"pmu": name, "policy": policy, "policy_def": "", "local_auth": ""}
    return {"properties": told, "geometry": shape}


def source() -> dict[str, Json]:
    """The plan's areas in a row down the river, the last three of other kinds."""
    plain = [feature(f"Area {i}", "P4", [box(520000 + 3000 * i, 180000, 2000)]) for i in range(20)]
    split = feature("Twickenham ", "P5/P3", [box(510000, 170000, 200)], [box(512000, 170000, 3000)])
    marsh = feature("Marsh", "P3", [box(590000, 180000, 4000), box(591000, 181000, 1000)])
    islet = feature("City", "P5", [box(505000, 180000, 2000)], [box(509000, 180000, 100)])
    return {"features": [*plain, marsh, split, islet]}


def test_ordnance_survey_s_own_example_comes_out_as_they_print_it() -> None:
    # Their guide's worked example, on the National Grid's own ellipsoid.
    lon, lat = from_grid(651409.903, 313177.270)
    assert lat == pytest.approx(degrees(52, 39, 27.2531), abs=1e-7)
    assert lon == pytest.approx(degrees(1, 43, 4.5177), abs=1e-7)


def test_a_place_moves_to_the_ellipsoid_maps_of_the_world_use() -> None:
    # The Airy transit circle at Greenwich, the old meridian: 0 on the grid's ellipsoid, and 102 m
    # west of 0 on the other (5.3 seconds).
    lon, lat = to_wgs84(from_grid(538882, 177322))
    assert lon == pytest.approx(-degrees(0, 0, 5.3), abs=2e-4)
    assert lat == pytest.approx(degrees(51, 28, 40.1), abs=2e-4)


def test_a_name_goes_inside_the_land_and_clear_of_its_holes() -> None:
    x, y = middle([box(0, 0, 100), box(20, 20, 60)])
    assert 0 < x < 100
    assert 0 < y < 100
    assert not (20 < x < 80 and 20 < y < 80)


def test_the_areas_run_from_west_to_east_each_with_what_the_plan_means_for_it() -> None:
    areas = thames_areas(source(), "2026-12-26")["areas"]
    assert isinstance(areas, list)
    rows = [row for row in areas if isinstance(row, dict)]
    assert [rows[0]["name"], rows[1]["name"], rows[-1]["name"]] == ["City", "Twickenham", "Marsh"]
    assert [(row["tide"], row["river"]) for row in (rows[0], rows[1], rows[2], rows[-1])] == [
        ("lower", "lower"),
        ("lower", "higher"),
        ("same", "same"),
        ("higher", "higher"),
    ]
    # The islet, a hectare, is left out; the larger one, four, too. The marsh keeps its hole.
    pieces = [row["pieces"] for row in (rows[0], rows[1], rows[-1])]
    assert [len(each) for each in pieces if isinstance(each, list)] == [1, 1, 1]
    assert isinstance(pieces[2], list)
    assert isinstance(pieces[2][0], list)
    assert len(pieces[2][0]) == 2


def test_the_file_keeps_its_contract(tmp_path: Path) -> None:
    zipped = tmp_path / "areas.zip"
    with zipfile.ZipFile(zipped, "w") as archive:
        archive.writestr("areas.geojson", json.dumps(source()))
    out = tmp_path / "data" / "thames-areas.json"
    assert write_areas(zipped, out, "2026-12-26") == out.stat().st_size
    assert breaches("thames-areas", read_json(out)) == []


def test_another_number_of_areas_is_another_plan() -> None:
    with pytest.raises(ValueError, match=f"has {AREAS} areas, not 1"):
        _ = thames_areas({"features": [feature("One", "P4", [box(520000, 180000, 2000)])]}, "")
