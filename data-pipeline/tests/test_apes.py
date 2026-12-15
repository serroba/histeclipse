"""Tests for Our ape ancestors before Homo's finds (#1786)."""

from histeclipse_pipeline.apes import CREDIT, LAETOLI, SITES, STERKFONTEIN
from histeclipse_pipeline.feathers import finds_file
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_danuvius_to_sediba() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    assert len(SITES) == 16
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 1.9 < site.ma <= 12


def test_the_finds_run_oldest_first_from_the_ape_outside_to_the_closing_pin() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "danuvius-hammerschmiede"
    assert SITES[-1].id == "sediba-malapa"


def test_the_held_and_left_out_finds_are_not_pinned_as_ruled() -> None:
    ids = " ".join(site.id for site in SITES)
    for left_out in ("kadabba", "kanapoi", "anamensis", "garhi", "17000", "black-skull", "abel"):
        assert left_out not in ids


def test_the_places_are_the_ruled_ones_not_the_paleobiology_databases() -> None:
    by_id = {site.id: site for site in SITES}
    taung = by_id["taung-child"]
    assert (taung.latitude, taung.longitude) == (-27.619, 24.633)
    toumai = by_id["toumai-tm266"]
    assert (toumai.latitude, toumai.longitude) == (16.2533, 17.4914)
    assert (by_id["burtele-foot"].latitude, by_id["burtele-foot"].longitude) == (11.4735, 40.5422)
    assert (by_id["ardi-aramis"].latitude, by_id["ardi-aramis"].longitude) == (10.479, 40.43767)
    for shared in ("little-foot", "stw-431", "sts-14"):
        assert (by_id[shared].latitude, by_id[shared].longitude) == STERKFONTEIN
    for shared in ("laetoli-g", "laetoli-s", "laetoli-a"):
        assert (by_id[shared].latitude, by_id[shared].longitude) == LAETOLI


def test_the_file_keeps_the_apes_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-15", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("apes", data) == []
