"""Globe supplement from MOEA dataset 11158 (OGDL 1.0) and WPP 2024.

Keep the source archives private. See docs/energy-metabolism.md for credit,
release dates, sector identities, conversions and the limits of the series.
"""
import csv
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

from energy_proxies import ROOT, populations


def older(archive, people):
    files = [archive / f"tw-{i:02}.pdf" for i in range(9, 24)]
    if hashlib.sha256(b"".join(p.read_bytes() for p in files)).hexdigest() != (
        "b84846820b87e6c4d6f35cd0f9dcedeeffe4f6d33b7cb90c1f26b76e7640024d"
    ):
        raise ValueError("Review the 2021 MOEA OECD-format balance tables")
    for year, path in enumerate(files, 1990):
        text = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], encoding="utf8")
        if f"西元{year}年" not in text or "Grand Total" not in text:
            raise ValueError(year)
        # Column immediately before the repeated English row number is total toe.
        def total(label):
            value, = re.findall(r"([0-9,]+) +[0-9]+ +(?:= +)?" + label + r" *$", text, re.M)
            return int(value.replace(",", ""))

        energy = total("Energy Consumption")
        sectors = sum(total(label + " Sector") for label in
                      ("Industrial", "Transport", "Agriculture", "Service", "Residential"))
        if (abs(energy - sectors) > 3 or
                abs(total("Total Final Consumption") - total("Non-Energy Use") - energy) > 1):
            raise ValueError("Review rounded sector balance for " + str(year))
        tj = round(energy * Decimal("0.041868"), 3)
        yield {"year": year, "tj": float(tj), "residents": people[str(year)]}


def build(annual, wpp, archive):
    if hashlib.sha256(annual.read_bytes()).hexdigest() != (
        "5c1f38b8fb254c6f33c0cb7067f17c6363c3a724211596a610891c84d041ca96"
    ):
        raise ValueError("Review MOEA Annual Domestic Energy Consumption Data, December 2026")
    people = populations(wpp, {"TWN": {"area": "158"}}, {"TWN"})["TWN"]
    records = list(older(archive, people))
    with annual.open(encoding="utf-8-sig", newline="") as source:
        rows = csv.reader(source)
        next(rows)
        for row in rows:
            year, unit = row[:2]
            if int(year) > 2024:
                continue
            if int(year) != 1990 + len(records) or unit != "千公噸油當量":
                raise ValueError((year, unit))
            domestic, own, final, *sectors, other = map(Decimal, row[2:11])
            consumption = sum(sectors)
            if (len(sectors) != 5 or min(sectors) < 0
                    or abs(domestic - own - final) > Decimal("0.000001")
                    or abs(final - other - consumption) > Decimal("0.000001")):
                raise ValueError("Review sector balance for " + year)
            tj = round(consumption * Decimal("41.868"), 3)
            records.append({"year": int(year), "tj": float(tj), "residents": people[year]})
    if len(records) != 35:
        raise ValueError("Expected 1990 through 2024")
    (ROOT / "src/features/energy/taiwan.json").write_text(json.dumps(records, indent=2) + "\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
