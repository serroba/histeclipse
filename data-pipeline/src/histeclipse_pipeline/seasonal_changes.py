"""Compare 20-year regional climatologies for the location planner (#2052).

Inputs are monthly regional means, keyed by (year, month), for one model member.
Supply temperature in °C and precipitation in mm/day. Compare the same months
on a common 365-day calendar to avoid differences caused by calendar length.
December-February pools all 20 Decembers, Januaries and Februaries in each window.
"""

from collections.abc import Mapping
from dataclasses import dataclass
from math import fsum, isfinite
from statistics import median, quantiles
from typing import Literal

type Monthly = Mapping[tuple[int, int], float]
type Ensemble = Mapping[str, Monthly]
type Variable = Literal["temperature", "precipitation"]

_MINIMUM_PAIRS = 2
BASELINE = 1995
PERIODS = (2021, 2041, 2081)
SEASONS = {
    "Annual": tuple(range(1, 13)),
    "Dec-Feb": (12, 1, 2),
    "Mar-May": (3, 4, 5),
    "Jun-Aug": (6, 7, 8),
    "Sep-Nov": (9, 10, 11),
}
DAYS = (31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)


@dataclass(frozen=True)
class Change:
    """Distribution of paired changes, each model contributing one vote."""

    median: float
    p10: float
    p90: float
    rising: int
    falling: int
    models: int


def climatology(series: Monthly, start: int, season: str, variable: Variable) -> float | None:
    """Return mean °C or total mm per season, or None for an incomplete window."""
    months = SEASONS[season]
    totals: list[float] = []
    for month in months:
        values = [series.get((year, month), float("nan")) for year in range(start, start + 20)]
        if not all(map(isfinite, values)) or (variable == "precipitation" and min(values) < 0):
            return None
        totals.append(fsum(values) * DAYS[month - 1] / 20)
    amount = fsum(totals)
    if variable == "precipitation":
        return amount
    return amount / sum(DAYS[m - 1] for m in months)


def changes(
    historical: Ensemble,
    future: Ensemble,
    start: int,
    season: str,
    variable: Variable,
) -> Change | None:
    """Subtract within the same model member before summarising across models.

    Each key identifies a unique model and run. Count signs before rounding.
    Report the middle 80% of model changes when at least two pairs are complete.
    """
    if start not in PERIODS:
        message = f"Unsupported projection period starting in {start}"
        raise ValueError(message)
    deltas: list[float] = []
    for member in historical.keys() & future.keys():
        before = climatology(historical[member], BASELINE, season, variable)
        after = climatology(future[member], start, season, variable)
        if before is not None and after is not None:
            deltas.append(after - before)
    if len(deltas) < _MINIMUM_PAIRS:
        return None
    bounds = quantiles(deltas, n=10, method="inclusive")
    return Change(
        median(deltas),
        bounds[0],
        bounds[-1],
        sum(delta > 0 for delta in deltas),
        sum(delta < 0 for delta in deltas),
        len(deltas),
    )
