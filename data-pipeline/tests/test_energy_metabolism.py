"""Synthetic annual energy balances for the metabolism map (#2566)."""

import math

import pytest

from histeclipse_pipeline.energy_metabolism import (
    TJ_PER_MWH,
    Coverage,
    covered_subset,
    final_energy_tj,
    watts_per_person,
)


def test_power_uses_the_full_calendar_year() -> None:
    assert watts_per_person(1990, 8.76 * TJ_PER_MWH, 1) == pytest.approx(1000)
    assert watts_per_person(2000, 8.784 * TJ_PER_MWH, 1) == pytest.approx(1000)
    assert watts_per_person(2000, 8.76 * TJ_PER_MWH, 1) == pytest.approx(1000 * 365 / 366)


def test_year_ending_in_june_2024_includes_leap_day() -> None:
    assert watts_per_person(2023, 8.784 * TJ_PER_MWH, 1, start_month=7) == pytest.approx(1000)


def test_year_starting_in_april_2024_excludes_leap_day() -> None:
    assert watts_per_person(2024, 8.76 * TJ_PER_MWH, 1, start_month=4) == pytest.approx(1000)
    assert watts_per_person(2024, 0, 1, start_month=4) == 0


def test_rejects_invalid_start_month() -> None:
    with pytest.raises(ValueError, match="month"):
        _ = watts_per_person(2023, 100, 100, start_month=13)


def test_only_energy_delivered_to_users_counts() -> None:
    # A combined heat and power plant takes 100 TJ of fuel and sends out 30 TJ of
    # electricity and 50 TJ of heat. Networks lose 2 TJ and 5 TJ respectively.
    # Homes use 4 TJ of the electricity for heating. It stays in electricity.
    electricity = 30 - 2
    heat = 50 - 5
    imported_electricity = 7
    assert (
        final_energy_tj(electricity=electricity + imported_electricity, heat=heat, direct_fuels=10)
        == 90
    )


def test_an_incomplete_split_cannot_supply_a_total() -> None:
    assert final_energy_tj(electricity=15, heat=None, direct_fuels=10) is None
    assert final_energy_tj(electricity=15, heat=0, direct_fuels=10) == 25
    assert watts_per_person(1990, None, 100) is None
    assert watts_per_person(1990, 0, 100) == 0


@pytest.mark.parametrize("value", [-1, math.nan, math.inf])
def test_rejects_invalid_final_energy(value: float) -> None:
    with pytest.raises(ValueError, match="Invalid final energy"):
        _ = final_energy_tj(electricity=value, heat=5, direct_fuels=5)
    with pytest.raises(ValueError, match="Invalid final energy"):
        _ = watts_per_person(1990, value, 100)


@pytest.mark.parametrize("count", [None, 0, -1, math.nan, math.inf])
def test_no_rate_without_a_valid_population(count: float | None) -> None:
    assert watts_per_person(1990, 100, count) is None
    assert covered_subset({"A": 100}, {"A": count}, {"A": {"A"}}) is None


def test_matching_excludes_aggregates_and_weights_by_population() -> None:
    energy = {"A": 31.536, "B": 0, "C": None, "D": 90, "WORLD": 999}
    people = {"A": 1000, "B": 3000, "C": 800, "WORLD": 7000}
    subset = covered_subset(energy, people, {code: {code} for code in "ABCD"})
    assert subset is not None
    assert subset == Coverage(frozenset({"A", "B"}), 31.536, 4000)
    assert watts_per_person(1990, subset.final_tj, subset.population) == pytest.approx(250)


def test_a_former_state_requires_all_its_people_and_counts_once() -> None:
    united = {"CSK": {"CZE", "SVK"}}
    separate = {"CZE": {"CZE"}, "SVK": {"SVK"}}
    people = {"CZE": 10, "SVK": 5}
    energy = {"CSK": 120, "CZE": 80, "SVK": 40}
    assert covered_subset(energy, people, united) == Coverage(frozenset({"CSK"}), 120, 15)
    assert covered_subset(energy, {"CZE": 10}, united) is None
    assert covered_subset(energy, people, separate) == Coverage(frozenset(separate), 120, 15)
    with pytest.raises(ValueError, match="overlapping territory"):
        _ = covered_subset(energy, people, united | separate)
