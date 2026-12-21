import math

import pytest

from histeclipse_pipeline.seasonal_changes import (
    BASELINE,
    PERIODS,
    SEASONS,
    Change,
    changes,
    climatology,
)


def constant(start: int, value: float) -> dict[tuple[int, int], float]:
    return {(year, m): value for year in range(start, start + 20) for m in range(1, 13)}


def test_annual_and_quarterly_totals_match_a_dry_baseline() -> None:
    rain = constant(2041, 1.0)
    assert [climatology(rain, 2041, season, "precipitation") for season in SEASONS] == [
        365,
        90,
        92,
        92,
        91,
    ]
    baseline = {model: constant(BASELINE, 0) for model in ("a", "b")}
    wet = dict.fromkeys(baseline, rain)
    assert changes(baseline, wet, 2041, "Dec-Feb", "precipitation") == Change(90, 90, 90, 2, 0, 2)


@pytest.mark.parametrize("start", PERIODS)
def test_opposite_seasons_use_the_same_month_labels(start: int) -> None:
    values = constant(start, 0)
    for year in range(start, start + 20):
        values[year, 12] = 9
        values[year, 6] = -9
    assert climatology(values, start, "Dec-Feb", "temperature") == pytest.approx(9 * 31 / 90)
    assert climatology(values, start, "Jun-Aug", "temperature") == pytest.approx(-9 * 30 / 92)


def test_pair_before_median_and_skip_unmatched_or_incomplete_members() -> None:
    past = {
        key: constant(BASELINE, v) for key, v in zip("abcdef", [0, 10, 11, 15, 8, 2], strict=True)
    }
    future = {
        key: constant(2021, v) for key, v in zip("abcdex", [10, 9, 11, 19, 18, 54], strict=True)
    }
    del past["d"][1995, 1]
    future["e"][2040, 12] = math.nan
    result = changes(past, future, 2021, "Annual", "temperature")
    assert result == Change(0, -0.8, 8, 1, 1, 3)
    assert changes(past, {"a": future["a"]}, 2021, "Annual", "temperature") is None


def test_invalid_rain_and_unsupported_windows_never_turn_into_zero() -> None:
    assert climatology(constant(2021, -1), 2021, "Mar-May", "precipitation") is None
    with pytest.raises(ValueError, match="2061"):
        _ = changes({}, {}, 2061, "Annual", "temperature")
