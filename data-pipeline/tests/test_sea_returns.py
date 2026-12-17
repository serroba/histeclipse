"""Tests for the finds of the animals that went back to the sea (#1753)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.sea_returns import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_after_the_end_permian() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 0 < site.ma < 252


def test_the_finds_run_oldest_first_from_flowerdalen_to_thalassocnus() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "flowerdalen"
    assert SITES[-1].id == "thalassocnus"


def test_the_file_keeps_the_sea_returns_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-13", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("sea-returns", data) == []
