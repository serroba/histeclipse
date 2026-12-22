from math import nan

import pytest

from histeclipse_pipeline.rain_deficits import Deficits, rain_deficits


def rates(start: int, rate: float) -> dict[tuple[int, int], float]:
    return {(y, m): rate for y in range(start, start + 20) for m in range(1, 13)}


def test_crosses_years_but_clips_at_window_edges_and_skips_isolated_months() -> None:
    reference = rates(1995, 2)
    target = rates(2040, 2)
    for date in [(2039, 12), (2040, 1), (2040, 12), (2041, 1), (2041, 2), (2059, 11), (2059, 12)]:
        target[date] = 1
    assert rain_deficits(reference, target, 2040) == Deficits(1, 2.5, (90 + 61) / 2)


def test_threshold_depends_on_the_month_and_ties_do_not_count() -> None:
    reference = rates(1995, 0)
    for year in range(1995, 2015):
        reference[year, 1] = year - 1995
        reference[year, 2] = 2
    target = rates(2020, 0)
    target[2020, 1] = 3.8
    result = rain_deficits(reference, target, 2020)
    assert result is not None
    assert result.per_decade == 9.5
    assert result.months == 2
    assert result.shortfall == pytest.approx(3.8 * 31 + 2 * 28)


def test_more_severe_drought_can_be_one_longer_event() -> None:
    reference = rates(1995, 1)
    assert rain_deficits(reference, rates(2020, 0), 2020) == Deficits(0.5, 240, 7300)
    assert rain_deficits(reference, rates(2020, 2), 2020) == Deficits(0, None, None)
    assert rain_deficits(rates(1995, 0), rates(2020, 0), 2020) is None


@pytest.mark.parametrize("invalid", [nan, -1.0])
def test_a_gap_on_either_side_prevents_a_comparison(invalid: float) -> None:
    series = rates(1995, 1)
    bad = dict(series)
    bad[1996, 2] = invalid
    assert rain_deficits(bad, series, 1995) is None
    assert rain_deficits(series, bad, 1995) is None
    del bad[1996, 2]
    assert rain_deficits(series, bad, 1995) is None
