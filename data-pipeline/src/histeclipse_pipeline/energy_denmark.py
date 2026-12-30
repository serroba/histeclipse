"""Verify the global release against the separate Denmark query used in energy-1.1.0.

The national response contains multiple transactions per commodity. Verify both
formats for every observation, then compare all shared fields and gaps before
publishing any part of the global files.
"""

import csv
import io
from typing import TYPE_CHECKING
from xml.etree import ElementTree as ET

from histeclipse_pipeline.energy_balances import read_balances
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.energy_balances import Balances

AREA = "208"
PINS = {
    "dk-audit.csv": "b4d1eb0e224065808b6d1cfdb0ad6ba84eff36f65698e1a435eea0b72dd3ec63",
    "dk-audit.xml": "bca15723be07848c0cab773ea4cfa78e3b43d04c0c84a6d3b4df81cc1803cde0",
}


def _checked(xml: bytes, table: bytes) -> dict[str, Balances]:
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
    for row in csv.DictReader(io.StringIO(table.decode("utf-8-sig"))):
        index = row["COMMODITY"], row["TRANSACTION"], row["TIME_PERIOD"]
        _ = row.pop("DATAFLOW")
        if remaining.pop(index, None) != row:
            msg = f"Danish CSV disagrees with XML for {index}"
            raise ValueError(msg)
    if remaining:
        msg = f"Missing {len(remaining)} Danish CSV records"
        raise ValueError(msg)
    return series


def check_denmark(
    folder: Path,
    series: dict[str, Balances],
    keys: dict[str, str],
) -> None:
    """Match the global series to the national rows in both directions."""
    files = {k: verified((folder / k).read_bytes(), pin, k) for k, pin in PINS.items()}
    national = _checked(files["dk-audit.xml"], files["dk-audit.csv"])
    for name, key in keys.items():
        current = {year: {AREA: rows[AREA]} for year, rows in series[name].items() if AREA in rows}
        if national.get(key, {}) != current:
            msg = f"Danish national balance differs from archived {name}"
            raise ValueError(msg)
