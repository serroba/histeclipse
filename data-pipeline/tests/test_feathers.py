"""Tests for the feathered finds' places (#1575)."""

from histeclipse_pipeline.feathers import SITES, Site, feathers_file
from tests.contracts import breaches

NOMINGIA = Site("nomingia", "Bugin Tsav, Gobi, Mongolia", 43.87, 100.01, 71.0)


def test_the_file_keeps_each_find_with_its_age_and_places_in_hundredths() -> None:
    then = {"nomingia": [(43.87, 100.01), None, (40.123, 95.0)]}
    data = feathers_file((NOMINGIA,), then, "2026-12-12")
    assert breaches("feathers", data) == []
    assert data["stepMa"] == 5
    assert data["aroundMa"] == 5
    assert data["sites"] == [
        {
            "id": "nomingia",
            "name": "Bugin Tsav, Gobi, Mongolia",
            "ma": 71.0,
            "then": [[4387, 10001], None, [4012, 9500]],
        }
    ]


def test_every_find_has_a_unique_id_a_place_on_the_globe_and_an_age_with_feathers() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        # From the oldest argued feathers' time (~250 Ma) to the last non-avian dinosaurs.
        assert 66 <= site.ma <= 250


def test_the_gobi_is_in_it() -> None:
    gobi = {site.id for site in SITES if "Gobi" in site.name}
    assert gobi == {"shuvuuia", "citipati", "nomingia"}
