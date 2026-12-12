"""Tests for the trees' finds (#1602)."""

from histeclipse_pipeline.feathers import finds_file
from histeclipse_pipeline.trees import CREDIT, SITES
from tests.contracts import breaches


def test_every_find_has_a_unique_id_a_place_and_an_age_from_the_first_forests_on() -> None:
    assert len({site.id for site in SITES}) == len(SITES)
    for site in SITES:
        assert -90 <= site.latitude <= 90
        assert -180 <= site.longitude <= 180
        assert 0 <= site.ma <= 395


def test_the_file_keeps_the_trees_credit_and_its_contract() -> None:
    first = SITES[0]
    data = finds_file(
        (first,), {first.id: [(first.latitude, first.longitude)]}, "2026-12-12", CREDIT
    )
    assert data["credit"] == CREDIT
    assert breaches("trees", data) == []
