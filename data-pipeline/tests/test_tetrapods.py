"""Tests for the four-limbed animals' finds (#1728)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.tetrapods import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_the_first_tetrapodomorphs_on() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 315 <= site.ma <= 410


def test_the_finds_run_oldest_first_from_tungsenia_to_hylonomus() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "tungsenia"
    assert SITES[-1].id == "hylonomus"


def test_the_file_keeps_the_tetrapods_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-13", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("tetrapods", data) == []
