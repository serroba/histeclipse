"""Tests for Flight, four times' finds (#1763)."""

from histeclipse_pipeline.feathers import SITES as FEATHER_SITES
from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.flight import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_rhyniognatha_to_messel() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 40 < site.ma < 410


def test_the_finds_run_oldest_first_from_rhyniognatha_to_palaeochiropteryx() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "rhyniognatha-hirsti"
    assert SITES[-1].id == "palaeochiropteryx"


def test_microraptor_keeps_the_feathered_animals_id_and_place() -> None:
    ours = next(site for site in SITES if site.id == "microraptor")
    theirs = next(site for site in FEATHER_SITES if site.id == "microraptor")
    assert (ours.latitude, ours.longitude, ours.ma) == (
        theirs.latitude,
        theirs.longitude,
        theirs.ma,
    )


def test_the_file_keeps_the_flight_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-14", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("flight", data) == []
