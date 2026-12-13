"""Tests for the dinosaurs' finds (#1767)."""

from histeclipse_pipeline.dinosaurs import CREDIT, SITES
from histeclipse_pipeline.feathers import SITES as FEATHER_SITES
from histeclipse_pipeline.feathers import finds_file
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_the_first_tracks_to_tanis() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    assert len(SITES) == 36
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 65 < site.ma <= 250


def test_the_finds_run_oldest_first_from_the_polish_tracks_to_the_tanis_deposit() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "prorotodactylus-tracks"
    assert SITES[-1].id == "tanis-event-deposit"


def test_the_senckenberg_psittacosaurus_keeps_the_feathered_animals_id_and_place() -> None:
    ours = next(site for site in SITES if site.id == "psittacosaurus")
    theirs = next(site for site in FEATHER_SITES if site.id == "psittacosaurus")
    assert (ours.latitude, ours.longitude, ours.ma) == (
        theirs.latitude,
        theirs.longitude,
        theirs.ma,
    )


def test_giganotosaurus_is_left_out_as_ruled() -> None:
    assert not any("giganotosaurus" in site.id for site in SITES)


def test_the_file_keeps_the_dinosaurs_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-14", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("dinosaurs", data) == []
