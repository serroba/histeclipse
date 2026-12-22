"""Meteorological drought indicator for regional monthly precipitation (#2054).

This is a site-defined screening measure. Fit each member separately. A run
needs two consecutive months below their own 1995-2014 20th percentiles.
A window clips runs at its edges, never at a December/January boundary.
"""

from dataclasses import dataclass
from math import isfinite
from statistics import mean, quantiles

from .seasonal_changes import BASELINE, DAYS, Monthly

_YEARS = 20
_MIN_MONTHS = 2


@dataclass(frozen=True)
class Deficits:
    """Event rate per decade, mean months and mean missing mm per event."""

    per_decade: float
    months: float | None
    shortfall: float | None


def _window(series: Monthly, start: int) -> list[float] | None:
    """Regional rates in mm/day. Never count missing months as dry."""
    values = [
        series.get((year, month), float("nan"))
        for year in range(start, start + _YEARS)
        for month in range(1, 13)
    ]
    return values if all(isfinite(rate) and rate >= 0 for rate in values) else None


def rain_deficits(historical: Monthly, target: Monthly, start: int) -> Deficits | None:
    """Compare with the same calendar month, converting deficits to mm on a 365-day year."""
    reference = _window(historical, BASELINE)
    observations = _window(target, start)
    if reference is None or observations is None:
        return None
    limits = [quantiles(reference[m::12], n=5, method="inclusive")[0] for m in range(12)]
    if not any(limits):
        return None
    lengths: list[int] = []
    deficits: list[float] = []
    length, deficit = 0, 0.0
    # A final wet sentinel flushes any run still in progress in December.
    for i, rate in enumerate([*observations, float("inf")]):
        month = i % 12
        gap = limits[month] - rate
        if gap > 0:
            length += 1
            deficit += gap * DAYS[month]
        else:
            if length >= _MIN_MONTHS:
                lengths.append(length)
                deficits.append(deficit)
            length, deficit = 0, 0.0
    if not lengths:
        return Deficits(0.0, None, None)
    return Deficits(len(lengths) / 2, mean(lengths), mean(deficits))
