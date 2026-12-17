"""Tests for Grasses and grasslands' finds (#1781)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.grasslands import CARRIERS, CREDIT, SITES, carried, carriers
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_the_albian_to_today() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    assert len(SITES) == 25
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 0 < site.ma <= 113


def test_the_finds_run_oldest_first_from_the_dinosaurs_teeth_to_the_great_plains() -> None:
    ages = [site.ma for site in SITES]
    assert ages == sorted(ages, reverse=True)
    assert SITES[0].id == "mazongshan-equijubus-grass"
    assert SITES[-1].id == "bison-mammoth-c4-since-lgm"


def test_oregon_is_west_whatever_its_paper_prints() -> None:
    john_day = next(site for site in SITES if site.id == "john-day-bunch-to-sod-grassland")
    assert john_day.longitude < 0


def test_the_held_and_folded_finds_are_left_out_as_ruled() -> None:
    ids = {site.id for site in SITES}
    for left_out in ("tennessee", "oldest-grass-pollen", "grit-not-grass", "mollic"):
        assert not any(left_out in each for each in ids)


def test_the_file_keeps_the_grasslands_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-15", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("grasslands", data) == []


def test_a_drilling_site_is_carried_with_the_coast_it_lies_off() -> None:
    site = next(site for site in SITES if site.id == "somali-basin-plant-waxes")
    assert site.id in CARRIERS
    reconstructed = {each.id: each for each in carriers(SITES)}
    assert (reconstructed[site.id].latitude, reconstructed[site.id].longitude) == CARRIERS[site.id]
    moves = carried(site, [(2.0, 45.0), (1.0, 43.0), None])
    assert moves[0] == (site.latitude, site.longitude)
    assert moves[1] == (site.latitude - 1.0, site.longitude - 2.0)
    assert moves[2] is None
    assert carried(site, [None, (1.0, 2.0)]) == [None, None]
    land = next(site for site in SITES if site.id == "pikermi-c4-phytoliths")
    assert reconstructed[land.id] == land
