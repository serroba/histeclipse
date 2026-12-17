"""Tests for Reef builders' finds (#1770)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.reefs import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_siberia_to_today() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    assert len(SITES) == 30
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 0 <= site.ma <= 525


def test_the_finds_run_oldest_first_from_the_archaeocyath_reefs_to_the_bleaching() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "siberia-archaeocyath-reefs"
    assert SITES[-1].id == "fourth-global-bleaching"
    assert SITES[-1].ma == 0


def test_the_dropped_finds_are_left_out_as_ruled() -> None:
    ids = {site.id for site in SITES}
    for dropped in ("leduc", "flinders", "morocco", "anti-atlas", "nama", "waulsort"):
        assert not any(dropped in each for each in ids)


def test_saiwan_takes_the_final_papers_latitude_not_the_preprints() -> None:
    saiwan = next(site for site in SITES if site.id == "saiwan-rudist-biostromes")
    assert (saiwan.latitude, saiwan.longitude, saiwan.ma) == (20.65, 57.5167, 75.0)


def test_the_file_keeps_the_reefs_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-14", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("reefs", data) == []
