"""Build the annual overview from the approved UNdata and WDI archive (#2567).

The SDMX XML envelope says Test=true. Require the corresponding public CSV
export to corroborate every observation, including status and scale. Keep both
responses because message IDs and earlier years can change on a fresh request.
"""

import csv
import io
import json
from dataclasses import replace
from typing import TYPE_CHECKING

from histeclipse_pipeline.energy_balances import (
    FIRST,
    SERIES,
    audit_coverage,
    read_balances,
)
from histeclipse_pipeline.energy_territories import AREAS, includes_timor_leste, rate_hold
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.energy_balances import Balances, YearAudit
    from histeclipse_pipeline.energy_metabolism import Coverage
    from histeclipse_pipeline.sky import Json


PINS = {
    "final.csv": "f5e99c4a03c0e35199dd02fad30ef79a59761e6c8310b89c89f0f58e1941e48e",
    "final.xml": "66e99172a2a17ca4050411c0ab490ad44269a36bd27e5521562396b58718fb57",
    "population.zip": "49c4d1d14aca1ec98f91ae420efcf8294f47455226e6cc0fb1d3fd58daba68bd",
    "structure.xml": "1c849b0532e65844b2514e6966ace6274d2c69584b8fb3b3a3266ca335227f6b",
}


def check_csv(data: bytes, balances: Balances, *, series_key: str = SERIES) -> None:
    """Require the exact set of observations, in unscaled TJ, in both exports."""
    remaining = {(area, year): obs for year, rows in balances.items() for area, obs in rows.items()}
    for row in csv.DictReader(io.StringIO(data.decode("utf-8-sig"))):
        key = row["REF_AREA"], int(row["TIME_PERIOD"])
        obs = remaining.pop(key, None)
        series = ".".join(("", row["COMMODITY"], row["TRANSACTION"], row["UNIT"]))
        if (
            obs is None
            or series != series_key
            or row["UNIT_MULT"] != "0"
            or obs.multiplier != "0"
            or float(row["OBS_VALUE"]) != obs.tj
            or row["ESTIMATE"] != ("Y" if obs.estimated else "N")
            or row["FOOTNOTES"] != (obs.footnote or "")
        ):
            msg = f"UNdata CSV disagrees with XML for {key}"
            raise ValueError(msg)
    if remaining:
        msg = f"Missing {len(remaining)} UNdata CSV records"
        raise ValueError(msg)


def _country(area: str, balances: Balances, audit: dict[int, YearAudit]) -> dict[str, Json]:
    values = {year: rows[area] for year, rows in balances.items() if area in rows}
    notes: dict[str, Json] = {}
    reason = rate_hold(area)
    for year, obs in values.items():
        scope = None if reason else rate_hold(area, year)
        if includes_timor_leste(area, year):
            scope = "The balance includes Timor-Leste."
            if area in audit[year].missing_population:
                scope += " Both population estimates are needed."
        note = " ".join(text for text in (obs.footnote, scope) if text)
        if note:
            notes[str(year)] = note
    row: dict[str, Json] = {
        "area": area,
        "name": AREAS[area][1],
        "tj": [values[y].tj if y in values else None for y in audit],
        "population": [a.people.get(area) for a in audit.values()],
        "estimates": [y for y in audit if y in values and values[y].estimated],
        "notes": notes,
    }
    if reason:
        row["reason"] = reason
    return row


def overview(balances: Balances, population: bytes) -> dict[str, Json]:
    """Round to GJ before summing so the covered figures match the published rows."""
    rows = {
        year: {k: replace(obs, tj=round(obs.tj, 3)) for k, obs in annual.items()}
        for year, annual in balances.items()
    }
    areas = sorted({area for annual in rows.values() for area in annual})
    codes = {area: AREAS[area][0] for area in areas}
    audit = audit_coverage(rows, population, codes)
    totals: list[Coverage] = []
    world: list[Json] = []
    for year, annual in audit.items():
        if annual.covered is None:
            msg = "Each overview year needs at least one matched area"
            raise ValueError(msg)
        people = annual.world_population
        if people is None or not people.is_integer() or people < annual.covered.population:
            msg = f"Missing or invalid WDI world population for {year}"
            raise ValueError(msg)
        totals.append(annual.covered)
        world.append(int(people))
    return {
        **header(
            version=1,
            sources=["unEnergyBalances", "worldBankWdi"],
            credit=(
                "UNdata, United Nations Statistics Division, Energy Balances. World Bank, "
                "World Development Indicators, SP.POP.TOTL (16 December 2026), from the "
                "UN Population Division, national statistical offices, Eurostat and UNSD."
            ),
            licence="UNdata with attribution. World Bank population under CC BY 4.0.",
            accessed="2026-12-30",
            changes=(
                "Final energy consumption rounded to 0.001 TJ. The UNdata CSV agrees with the "
                "XML marked as a test message. Estimates refer to energy. Population is a "
                "midyear estimate. Covered sums include only areas matched in that year."
            ),
            units={"tj": "TJ", "population": "people", "count": "reporting areas"},
        ),
        "first": FIRST,
        "last": max(rows),
        "worldPopulation": world,
        "countries": {code: _country(area, rows, audit) for area, code in codes.items()},
        "covered": {
            "tj": [round(t.final_tj, 3) for t in totals],
            "population": [int(t.population) for t in totals],
            "count": [len(t.codes) for t in totals],
        },
    }


def write_overview(out: Path, archive: Path) -> int:
    """Check the archived edition before writing any public figures."""
    files = {k: verified((archive / k).read_bytes(), pin, k) for k, pin in PINS.items()}
    balances = read_balances(files["final.xml"])
    check_csv(files["final.csv"], balances)
    result = overview(balances, files["population.zip"])
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(result, separators=(",", ":"), ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    return len({area for annual in balances.values() for area in annual})
