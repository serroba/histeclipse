"""UN energy balance areas and synthetic WDI matches (#2566, #2567)."""

import pytest

from histeclipse_pipeline.energy_metabolism import Coverage, covered_subset
from histeclipse_pipeline.energy_territories import AREAS, calendar_territories, rate_hold


def test_all_balance_areas_have_distinct_viewer_identifiers_and_names() -> None:
    assert len(AREAS) == len({iso for iso, _ in AREAS.values()}) == 218
    assert len({name for _, name in AREAS.values()}) == len(AREAS)
    for area, (iso, name) in AREAS.items():
        assert len(area) == 3
        assert area.isdigit()
        assert len(iso) == 3
        assert iso.isalpha()
        assert iso.isupper()
        assert name.strip()
    assert AREAS["178"] == ("COG", "Republic of the Congo")
    assert AREAS["180"] == ("COD", "Democratic Republic of the Congo")
    assert AREAS["251"] == ("FRA", "France and Monaco")
    assert AREAS["412"] == ("KSV", "Kosovo")


def test_2024_matches_use_the_wdi_code_once_per_economy() -> None:
    identifiers = {area: iso for area, (iso, _) in AREAS.items()}
    selected = calendar_territories(2024, identifiers)
    assert selected["412"] == {"XKX"}
    assert all(len(pair) == 1 for pair in selected.values())
    assert len(selected) == len({iso for pair in selected.values() for iso in pair}) == 196
    missing = {"COK", "FLK", "MSR", "BES", "NIU", "BLM", "SHN", "AIA", "SPM", "WLF"}
    fiscal = {"AFG", "IRN", "AUS", "BGD", "BTN", "EGY", "NPL", "SWZ", "PAK", "IND", "JPN", "MMR"}
    unresolved = {"FRA", "ITA", "NOR", "CHE", "MDA", "GBR", "USA"}
    held = identifiers.keys() - selected.keys()
    assert {identifiers[area] for area in held} == fiscal | unresolved | {"TON", "RWA", "UKR"}
    assert {identifiers[area] for area in selected if rate_hold(area, 2024)} == missing
    assert all(rate_hold(area, 2024) for area in held)


@pytest.mark.parametrize(
    ("area", "first", "last"),
    [
        ("268", 1990, 2012),
        ("554", 1990, 1993),
        ("646", 2018, 2024),
        ("804", 2014, 2024),
        ("882", 2017, 2023),
    ],
)
def test_only_affected_years_lose_the_rate(area: str, first: int, last: int) -> None:
    assert rate_hold(area) is None
    for year in range(1990, 2025):
        selected = calendar_territories(year, {area: AREAS[area][0]})
        assert (area not in selected) == (first <= year <= last)
        assert bool(rate_hold(area, year)) == (first <= year <= last)


def test_denmark_excludes_greenland_and_the_faroes() -> None:
    territories = calendar_territories(1990, {"208": "DNK", "304": "GRL", "234": "FRO"})
    people = {"DNK": 100, "GRL": 2, "FRO": 3}
    assert covered_subset({"208": 20}, people, territories) == Coverage(frozenset({"208"}), 20, 100)
    assert covered_subset({"208": 20, "304": 1, "234": 4}, people, territories) == Coverage(
        frozenset(territories), 25, 105
    )


def test_successors_start_in_1992_and_no_predecessor_is_invented() -> None:
    successors = {"203": "CZE", "703": "SVK"}
    assert calendar_territories(1991, successors) == {}
    # Include the former state to simulate overlapping reports across editions.
    both = successors | {"200": "CSK"}
    energy = {"200": 120, "203": 80, "703": 40}
    people = {"CZE": 10, "SVK": 5}
    united = calendar_territories(1991, both)
    assert covered_subset(energy, people, united) == Coverage(frozenset({"200"}), 120, 15)
    assert covered_subset(energy, {"CZE": 10}, united) is None
    separate = calendar_territories(1992, both)
    assert covered_subset(energy, people, separate) == Coverage(frozenset(successors), 120, 15)


def test_withhold_mixed_periods_and_unresolved_territories() -> None:
    fiscal = {"036": "AUS", "356": "IND", "064": "BTN", "818": "EGY"}
    combined = {"251": "FRA", "382": "ITA", "757": "CHE", "840": "USA"}
    assert calendar_territories(2023, fiscal | combined | {"124": "CAN"}) == {"124": {"CAN"}}


def test_indonesia_requires_both_populations_until_separate_reporting() -> None:
    areas = {"360": "IDN", "626": "TLS"}
    people = {"IDN": 100, "TLS": 2}
    energy = {"360": 250, "626": 4}
    for year in range(1990, 2002):
        selected = calendar_territories(year, areas)
        assert selected == {"360": {"IDN", "TLS"}}
        assert covered_subset(energy, people, selected) == Coverage(frozenset({"360"}), 250, 102)
        assert covered_subset(energy, {"IDN": 100}, selected) is None
    assert calendar_territories(2002, areas) == {"360": {"IDN"}, "626": {"TLS"}}


def test_keep_the_world_total_out_of_the_subset() -> None:
    assert calendar_territories(1990, {"001": "WLD", "208": "DNK"}) == {"208": {"DNK"}}


@pytest.mark.parametrize("mapping", [{"208": ""}, {"208": "DNK", "304": "DNK"}, {"999": "ZZZ"}])
def test_reject_empty_duplicate_or_unreviewed_matches(mapping: dict[str, str]) -> None:
    with pytest.raises(ValueError, match="Invalid UN or population area"):
        _ = calendar_territories(2000, mapping)
