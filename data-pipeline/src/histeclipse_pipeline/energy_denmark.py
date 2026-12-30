"""Signed Danish transactions from UNdata's complete national balance (#2572).

Keep the transaction signs. Statistical difference and non-energy use must be
subtracted in the final-use identity. Do not add CHP output to the plant total.
"""

import csv
import io
from typing import TYPE_CHECKING
from xml.etree import ElementTree as ET

from histeclipse_pipeline.energy_balances import SERIES, URL, read_balances
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.energy_balances import Balances
    from histeclipse_pipeline.sky import Json

AREA = "208"
PINS = {
    "dk-audit.csv": "b4d1eb0e224065808b6d1cfdb0ad6ba84eff36f65698e1a435eea0b72dd3ec63",
    "dk-audit.xml": "bca15723be07848c0cab773ea4cfa78e3b43d04c0c84a6d3b4df81cc1803cde0",
}
COLUMNS = {
    "primaryProduction": ".B09_TE.B01_01.HSO",
    "imports": ".B09_TE.B02_03.HSO",
    "exports": ".B09_TE.B03_04.HSO",
    "marineBunkers": ".B09_TE.B04_051.HSO",
    "aviationBunkers": ".B09_TE.B05_052.HSO",
    "stockChanges": ".B09_TE.B06_06.HSO",
    "supply": ".B09_TE.B07_GA.HSO",
    "statisticalDifference": ".B09_TE.B08_SD.HSO",
    "transfers": ".B09_TE.B09_07.HSO",
    "transformation": ".B09_TE.B10_08.HSO",
    "ownUse": ".B09_TE.B22_09.HSO",
    "losses": ".B09_TE.B23_101.HSO",
    "consumption": ".B09_TE.B24_NA.HSO",
    "nonEnergyUse": ".B09_TE.B52_11.HSO",
    "chpBalance": ".B09_TE.B12_08821.HSO",
    "chpPrimaryCoalPeat": ".B00_CL.B12_08821.HSO",
    "chpCoalPeatProducts": ".B01_CP.B12_08821.HSO",
    "chpPrimaryOil": ".B02_PO.B12_08821.HSO",
    "chpOilProducts": ".B03_OP.B12_08821.HSO",
    "chpGas": ".B04_NG.B12_08821.HSO",
    "chpBiofuelsWaste": ".B05_BW.B12_08821.HSO",
    "primaryElectricity": ".B07_EL.B01_01.HSO",
    "electricityOnly": ".B07_EL.B11_08811.HSO",
    "electricityToHeat": ".B07_EL.B13_08831.HSO",
    "electricityStatisticalDifference": ".B07_EL.B08_SD.HSO",
    "primaryHeat": ".B08_HT.B01_01.HSO",
    "heatOnly": ".B08_HT.B13_08831.HSO",
    "heatImports": ".B08_HT.B02_03.HSO",
    "heatStatisticalDifference": ".B08_HT.B08_SD.HSO",
    "heatOwnUse": ".B08_HT.B22_09.HSO",
    "heatLosses": ".B08_HT.B23_101.HSO",
}


def _checked(xml: bytes, table: bytes) -> tuple[dict[str, Balances], int]:
    """Match every national observation, including flags and notes, before selection."""
    root = ET.fromstring(xml)  # noqa: S314 - hash-pinned archive
    remaining: dict[tuple[str, str, str], dict[str, str]] = {}
    series: dict[str, Balances] = {}
    for node in root.iterfind(".//{*}Series"):
        fields = node.attrib
        key = f".{fields['COMMODITY']}.{fields['TRANSACTION']}.{fields['UNIT']}"
        if fields["REF_AREA"] != AREA or fields["UNIT"] != "HSO" or key in series:
            msg = f"Unexpected or repeated Danish series {key}"
            raise ValueError(msg)
        wrapper = ET.Element("Message")
        wrapper.append(node)
        series[key] = read_balances(ET.tostring(wrapper), series_key=key, signed=True)
        for obs in node.iterfind("{*}Obs"):
            index = fields["COMMODITY"], fields["TRANSACTION"], obs.attrib["TIME_PERIOD"]
            remaining[index] = {"FOOTNOTES": "", **fields, **obs.attrib}
    count = len(remaining)
    for row in csv.DictReader(io.StringIO(table.decode("utf-8-sig"))):
        index = row["COMMODITY"], row["TRANSACTION"], row["TIME_PERIOD"]
        _ = row.pop("DATAFLOW")
        if remaining.pop(index, None) != row:
            msg = f"Danish CSV disagrees with XML for {index}"
            raise ValueError(msg)
    if remaining:
        msg = f"Missing {len(remaining)} Danish CSV records"
        raise ValueError(msg)
    return series, count


def add_denmark(
    folder: Path,
    series: dict[str, Balances],
    keys: dict[str, str],
) -> dict[str, Json]:
    """Match the existing rows in both directions before adding new transactions."""
    files = {k: verified((folder / k).read_bytes(), pin, k) for k, pin in PINS.items()}
    national, count = _checked(files["dk-audit.xml"], files["dk-audit.csv"])
    for name, key in keys.items():
        old = {year: {AREA: rows[AREA]} for year, rows in series[name].items() if AREA in rows}
        if national.get(key, {}) != old:
            msg = f"Danish national balance differs from archived {name}"
            raise ValueError(msg)
    years = {year for year, rows in series["final"].items() if AREA in rows}
    for name, key in COLUMNS.items():
        if key not in national or national[key].keys() - years:
            msg = f"Missing or unmatched Danish transaction {name}"
            raise ValueError(msg)
        series[name] = national[key]
    return {
        "url": URL.replace(SERIES, "208...HSO"),
        "sha256": dict(PINS),
        "observations": count,
        "counts": {name: len(series[name]) for name in COLUMNS},
        "series": dict(COLUMNS),
    }
