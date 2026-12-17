"""Tests for the first animals' finds, from the Ediacaran to the Cambrian explosion (#1757)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.first_animals import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_ediacaran_or_cambrian_age() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 485 < site.ma < 635


def test_the_finds_run_oldest_first_from_weng_an_to_marble_canyon() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "weng-an-embryos"
    assert SITES[-1].id == "marble-canyon-mollisonia"


def test_the_base_of_the_cambrian_takes_the_site_clock_538_8_ma() -> None:
    fortune = next(site for site in SITES if site.id == "fortune-head-gssp")
    assert fortune.ma == 538.8


def test_the_file_keeps_the_first_animals_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-14", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("first-animals", data) == []
