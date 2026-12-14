"""Tests for Horses, not a straight line's finds (#1772)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.horses import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_the_petm_to_today() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    assert len(SITES) == 25
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 0 < site.ma <= 56


def test_the_finds_run_oldest_first_from_the_petm_to_the_plains() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "sifrhippus-sandrae-petm"
    assert SITES[-1].id == "plains-horses-17th-century"


def test_the_dropped_finds_are_left_out_as_ruled() -> None:
    ids = {site.id for site in SITES}
    for dropped in ("mesohippus", "wallys-beach", "thistle-creek"):
        assert not any(dropped in each for each in ids)


def test_the_file_keeps_the_horses_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-14", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("horses", data) == []
