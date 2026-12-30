"""Read archived UNdata Energy Balances for the global overview (#2567).

Request SDMX 2.1 structure-specific XML, one series per reporting area. This
reader defaults to total final energy in TJ. Specify an exact series and sign
convention for other parts of the balance. See docs/energy-metabolism.md.
"""

import re
from dataclasses import dataclass, field
from math import isfinite
from typing import TYPE_CHECKING
from xml.etree import ElementTree as ET

from histeclipse_pipeline.energy_metabolism import Coverage, covered_subset
from histeclipse_pipeline.energy_territories import calendar_territories
from histeclipse_pipeline.great_acceleration import read_wdi

if TYPE_CHECKING:
    from collections.abc import Mapping

FLOW = "UNSD,DF_UNData_EnergyBalance,1.0"
SERIES = ".B09_TE.B25_FEC.HSO"
FIRST = 1990
URL = f"https://data.un.org/WS/rest/data/{FLOW}/{SERIES}?startPeriod={FIRST}"
ACCEPT = "application/vnd.sdmx.structurespecificdata+xml;version=2.1"

# UNSD's CL_UNITMUL_ENERGY_UNDATA uses thousands, not powers of ten.
_SCALE = {"0": 1, "1": 1_000, "2": 1_000_000, "3": 1_000_000_000}


@dataclass(frozen=True)
class FinalEnergy:
    """A balance observation with its original estimate flag, scale code and note."""

    tj: float
    estimated: bool
    multiplier: str | None
    footnote: str | None


def _observation(obs: ET.Element, *, signed: bool) -> FinalEnergy:
    estimate = obs.get("ESTIMATE")
    multiplier = obs.get("UNIT_MULT")
    if estimate not in {"Y", "N"} or (multiplier is not None and multiplier not in _SCALE):
        msg = f"Unknown ESTIMATE or UNIT_MULT: {estimate!r}, {multiplier!r}"
        raise ValueError(msg)
    tj = float(obs.attrib["OBS_VALUE"]) * (1 if multiplier is None else _SCALE[multiplier])
    if not isfinite(tj) or (tj < 0 and not signed):
        msg = f"Invalid final energy in TJ: {tj}"
        raise ValueError(msg)
    return FinalEnergy(tj, estimate == "Y", multiplier, obs.get("FOOTNOTES"))


type Balances = dict[int, dict[str, FinalEnergy]]


def read_balances(data: bytes, *, series_key: str = SERIES, signed: bool = False) -> Balances:
    """Keep reporting codes intact and missing years absent. Reject ambiguous input."""
    root = ET.fromstring(data)  # noqa: S314 - pinned SDMX archive
    years: Balances = {}
    for series in root.iterfind(".//{*}Series"):
        area = series.attrib["REF_AREA"]
        key = "".join("." + series.attrib[field] for field in ("COMMODITY", "TRANSACTION", "UNIT"))
        if key != series_key or not re.fullmatch(r"[0-9]{3}", area):
            msg = f"Unexpected UNdata series {area}{key}"
            raise ValueError(msg)
        for obs in series.iterfind("{*}Obs"):
            year = int(obs.attrib["TIME_PERIOD"])
            by_area = years.setdefault(year, {})
            if year < FIRST or area in by_area:
                msg = f"Out of range or repeated observation for {area} in {year}"
                raise ValueError(msg)
            by_area[area] = _observation(obs, signed=signed)
    if not years:
        msg = "No final energy observations in UNdata response"
        raise ValueError(msg)
    return years


@dataclass(frozen=True)
class YearAudit:
    """Partition observed energy rows by whether they can support a per-person figure."""

    covered: Coverage | None
    unmatched: frozenset[str]
    missing_population: frozenset[str]
    people: dict[str, int] = field(default_factory=dict)
    world_population: float | None = None


def audit_coverage(
    balances: Balances, population_zip: bytes, area_to_iso: Mapping[str, str]
) -> dict[int, YearAudit]:
    """Report every year, including gaps, against reviewed UN area to WDI matches.

    Counts and totals cover only the intersection. Look up the other areas' energy
    in the original balances, including any estimates, notes and measured zeros.
    """
    indicator = read_wdi(population_zip, expected_indicator="SP.POP.TOTL")
    population = indicator.countries
    audit: dict[int, YearAudit] = {}
    for year in range(FIRST, max(balances) + 1):
        territories = calendar_territories(year, area_to_iso)
        energy = {area: obs.tj for area, obs in balances.get(year, {}).items()}
        people = {code: values.get(year) for code, values in population.items()}
        covered = covered_subset(energy, people, territories)
        matched = covered.codes if covered else frozenset[str]()
        audit[year] = YearAudit(
            covered,
            frozenset(energy.keys() - territories.keys()),
            frozenset((energy.keys() & territories.keys()) - matched),
            {
                area: sum(int(population[code][year]) for code in territories[area])
                for area in matched
            },
            world_population=indicator.world.get(year),
        )
    return audit
