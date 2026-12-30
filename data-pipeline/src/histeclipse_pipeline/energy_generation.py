"""Production in UNdata's Energy Statistics Database, distinct from the balances (#2570).

Read gross and net output and the sources of electricity. Preserve only exact
reporting area and year matches. Never add a thermal plant's fuel breakdown to
its total. The commodity series use different units and status codes from SDMX
Energy Balances. The dates, requests and definitions are in docs/energy-metabolism.md.
"""

import csv
import io
from math import isfinite
from typing import TYPE_CHECKING

from histeclipse_pipeline.energy_balances import Balances, FinalEnergy
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

PINS = {
    "structure.xml": "0d7766e1661860bb2329507cc334c7ad63d94ae53268b0a4a37cb7a551091a30",
    "output.csv": "a7064445a44226976fec25f41f8eabe79f1651d1a962e471d99438ee9df9315b",
    "powerSources.csv": "b893ebc2d82ddefb4f5c3fdf44103dcd3b085467dd466cf89a10111604601d7c",
    "combustion.csv": "95cbb63c7ba0c757b231510fafea533494cca3b10d803acdd8b614f091db7dc2",
}
FIELDS = {
    ("7000", "01"): "grossElectricity",
    ("7000", "019"): "netElectricity",
    ("8000", "01"): "grossHeat",
    ("8000", "019"): "netHeat",
    ("7000H", "01"): "hydroElectricity",
    ("7000N", "01"): "nuclearElectricity",
    ("7000W", "01"): "windElectricity",
    ("7000S", "01"): "solarElectricity",
    ("7000G", "01"): "geothermalElectricity",
    ("7000O", "01"): "oceanElectricity",
    ("7000T", "01"): "thermalElectricity",
    ("8000T", "01"): "combustibleHeat",
}


def _production(row: dict[str, str]) -> FinalEnergy:
    unit, factor = ("GWHR", 3.6) if row["COMMODITY"].startswith("7") else ("TJ", 1.0)
    status = row["OBS_STATUS"]
    if (
        row["DATAFLOW"] != "UNSD:DF_UNDATA_ENERGY(1.2)"
        or row["FREQ"] != "A"
        or row["UNIT_MULT"] != "0"
        or row["UNIT_MEASURE"] != unit
        or float(row["CONVERSION_FACTOR"]) != factor
        or status not in {"A", "E"}
    ):
        msg = f"Unexpected generation metadata for {row['COMMODITY']}"
        raise ValueError(msg)
    tj = float(row["OBS_VALUE"]) * factor
    if tj < 0 or not isfinite(tj):
        msg = f"Invalid production in TJ: {tj}"
        raise ValueError(msg)
    return FinalEnergy(tj, estimated=status == "E", multiplier="0", footnote=None)


def read_generation(data: bytes, *, allowed: set[tuple[str, str]]) -> dict[str, Balances]:
    """Convert only requested series to TJ, retaining estimate flags and reported zeros."""
    series: dict[str, Balances] = {}
    for row in csv.DictReader(io.StringIO(data.decode("utf-8-sig"))):
        area, year = row["REF_AREA"], row["TIME_PERIOD"]
        name = FIELDS.get((row["COMMODITY"], row["TRANSACTION"]))
        if name is None or (area, year) not in allowed:
            continue
        values = series.setdefault(name, {}).setdefault(int(year), {})
        if area in values:
            msg = f"Duplicate {name} for {area} in {year}"
            raise ValueError(msg)
        values[area] = _production(row)
    return series


def generation(archive: Path, final: Balances) -> dict[str, Balances]:
    """Use only areas and years present in the final energy file."""
    allowed = {(area, str(year)) for year, rows in final.items() for area in rows}
    series: dict[str, Balances] = {}
    for name, pin in PINS.items():
        data = verified((archive / name).read_bytes(), pin, name)
        if name.endswith(".csv"):
            series.update(read_generation(data, allowed=allowed))
    return series
