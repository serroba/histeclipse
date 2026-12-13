"""Tests for First life's finds, the earliest traces of life (#1765)."""

from typing import TYPE_CHECKING

from histeclipse_pipeline.first_life import (
    AROUND_MA,
    CREDIT,
    SITES,
    STEP_MA,
    first_life_file,
    steps_needed,
    write_first_life,
)
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path


def test_every_find_has_a_unique_id_a_place_and_an_age_in_the_story() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 2400 < site.ma < 4400


def test_the_finds_run_oldest_first_from_jack_hills_to_the_whiff() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "jack-hills-zircon-graphite"
    assert SITES[-1].id == "mount-mcrae-whiff"


def test_each_place_is_today_s_at_every_step_to_the_one_past_when_it_is_marked() -> None:
    data = first_life_file(SITES, "2026-12-14")
    sites = data["sites"]
    assert isinstance(sites, list)
    for site, written in zip(SITES, sites, strict=True):
        assert isinstance(written, dict)
        then = written["then"]
        assert isinstance(then, list)
        assert len(then) == steps_needed(site)
        assert (len(then) - 1) * STEP_MA >= site.ma + AROUND_MA
        today = [round(site.latitude * 100), round(site.longitude * 100)]
        assert all(step == today for step in then)


def test_the_file_says_its_places_are_today_s_and_keeps_its_contract() -> None:
    data = first_life_file(SITES, "2026-12-14")
    assert data["credit"] == CREDIT
    assert "where it lies today" in CREDIT
    assert "no plate model" in str(data["changes"])
    assert breaches("first-life", data) == []


def test_writes_the_file_offline_with_every_find(tmp_path: Path) -> None:
    path = tmp_path / "data" / "first-life.json"
    assert write_first_life(path) == len(SITES)
    written = read_json(path)
    assert isinstance(written, dict)
    sites = written["sites"]
    assert isinstance(sites, list)
    assert [site["id"] for site in sites if isinstance(site, dict)] == [site.id for site in SITES]
    assert breaches("first-life", written) == []
