"""Tests for a story's finds carried on the Cao 2024 model before the elevation maps reach."""

import pytest

from histeclipse_plates.before_maps import CAO, MAPS_REACH_MA, before_maps
from histeclipse_plates.masks import Json


def place(latitude: int, longitude: int) -> Json:
    """A place, latitude and longitude x 100, as the file keeps it."""
    return [latitude, longitude]


def story(*then: Json) -> dict[str, Json]:
    """A story's file, one find, its places then as given, every 5 Myr, x 100."""
    return {
        "schemaVersion": 1,
        "sources": ["gplates", "paleodem", "pbdb"],
        "licence": "none stated (GPlates Web Service)",
        "changes": "Finds' places compiled for this site",
        "stepMa": 5,
        "scale": 100,
        "sites": [{"id": "weng-an-embryos", "then": list(then)}],
    }


def test_only_the_steps_older_than_the_maps_are_carried_from_today_s_place() -> None:
    steps: list[Json] = [place(2707, 10748)]
    steps += [place(0, 0) for _ in range(110)]
    steps += [None, None]
    # A made-up model: every place was 0.1° south for each million years back.
    data = before_maps(story(*steps), lambda lat, lon, ma: (lat - ma / 10, lon))
    sites = data["sites"]
    assert isinstance(sites, list)
    site = sites[0]
    assert isinstance(site, dict)
    then = site["then"]
    assert isinstance(then, list)
    assert len(then) == len(steps)
    # 540 Ma and younger: PALEOMAP's, untouched.
    assert then[MAPS_REACH_MA // 5] == [0, 0]
    # 545 Ma: carried, even where PALEOMAP had nothing.
    assert then[MAPS_REACH_MA // 5 + 1] == [round((27.07 - 54.5) * 100), 10748]
    assert then[-1] == [round((27.07 - 56.0) * 100), 10748]


def test_the_header_names_cao_et_al_once() -> None:
    data = before_maps(story(place(100, 100)), lambda lat, lon, _ma: (lat, lon))
    again = before_maps(data, lambda lat, lon, _ma: (lat, lon))
    assert again["sources"] == ["gplates", "paleodem", "pbdb", CAO]
    assert str(again["licence"]).count("Cao 2024 plate model") == 1
    assert str(again["changes"]).count("pyGPlates on the Cao 2024 plate model") == 1


BROKEN: list[dict[str, Json]] = [
    {"stepMa": "5"},
    {"sites": {}},
    {"sites": [{"id": "x", "then": {}}]},
    {"sites": [{"id": "x", "then": [None]}]},
]


@pytest.mark.parametrize("broken", BROKEN)
def test_a_file_not_shaped_as_a_story_s_finds_is_refused(broken: dict[str, Json]) -> None:
    with pytest.raises(TypeError):
        _ = before_maps({**story(place(0, 0)), **broken}, lambda lat, lon, _ma: (lat, lon))
