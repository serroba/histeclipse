"""Final energy used in a reporting year, for the energy metabolism map (#2566).

Keep each reported total even when the population is unknown. A rate for a subset of
countries needs both sums over exactly the same people. A separately reported world
balance stays outside that calculation.
"""

from dataclasses import dataclass
from datetime import date
from math import fsum, isfinite
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Mapping
    from collections.abc import Set as AbstractSet

TJ_PER_MWH = 0.0036
JOULES_PER_TJ = 10**12


def _check_energy(tj: float) -> None:
    if not isfinite(tj) or tj < 0:
        msg = f"Invalid final energy in TJ: {tj}"
        raise ValueError(msg)


def final_energy_tj(
    *, electricity: float | None, heat: float | None, direct_fuels: float | None
) -> float | None:
    """Sum a complete split of final deliveries in TJ, for energy uses only.

    Electricity includes imports delivered to users. Heat is heat delivered as such.
    A plant's fuel is an input to conversion. A home's electric heating is already
    in electricity. Neither adds a fourth term. Never fill a missing carrier with zero.
    """
    if electricity is None or heat is None or direct_fuels is None:
        return None
    for tj in (electricity, heat, direct_fuels):
        _check_energy(tj)
    return fsum((electricity, heat, direct_fuels))


def watts_per_person(
    year: int, final_tj: float | None, population: float | None, *, start_month: int = 1
) -> float | None:
    """Divide annual joules by the period's seconds and the matching population in people.

    The twelve months begin on the first day of ``start_month`` in ``year``. For the
    year ending in June 2024, use 2023 and start_month=7.
    """
    days = (date(year + 1, start_month, 1) - date(year, start_month, 1)).days
    if final_tj is None:
        return None
    _check_energy(final_tj)
    if population is None or not isfinite(population) or population <= 0:
        return None
    return final_tj * JOULES_PER_TJ / (days * 86_400) / population


@dataclass(frozen=True)
class Coverage:
    """The reporting areas contributing to both sums in a single year."""

    codes: frozenset[str]
    final_tj: float
    population: float


def covered_subset(
    final_tj: Mapping[str, float | None],
    population: Mapping[str, float | None],
    territories: Mapping[str, AbstractSet[str]],
) -> Coverage | None:
    """Match one year's selected reporting areas to disjoint population areas.

    Only codes in that year's territory map can contribute. For a former state made
    up of several population areas, include the whole state or omit it entirely.
    """
    seen: set[str] = set()
    matched: dict[str, float] = {}
    people: list[float] = []
    for code, areas in territories.items():
        if not areas or not seen.isdisjoint(areas):
            msg = f"Empty or overlapping territory for {code}"
            raise ValueError(msg)
        seen.update(areas)
        tj = final_tj.get(code)
        if tj is None:
            continue
        _check_energy(tj)
        counts = [
            n for area in areas if (n := population.get(area)) is not None and isfinite(n) and n > 0
        ]
        if len(counts) == len(areas):
            matched[code] = tj
            people.extend(counts)
    if not matched:
        return None
    return Coverage(frozenset(matched), fsum(matched.values()), fsum(people))
