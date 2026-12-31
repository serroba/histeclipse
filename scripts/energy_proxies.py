"""Build globe-only person-days from World Bank WDI and UN WPP 2024.

Use the CC BY 4.0 WDI release and CC BY 3.0 IGO WPP medium series. Keep the
matched population series, aggregate coverage and energy totals unchanged.
"""
import csv
from datetime import date
from decimal import Decimal
import gzip
import hashlib
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SHA256 = "49c4d1d14aca1ec98f91ae420efcf8294f47455226e6cc0fb1d3fd58daba68bd"
# Start relative to the UN label year, month, day. See docs/energy-metabolism.md.
FISCAL = {
    "AUS": (-1, 7, 1), "BGD": (-1, 7, 1), "NPL": (-1, 7, 1),
    "SWZ": (-1, 4, 1), "PAK": (0, 7, 1),
    "IND": (0, 4, 1), "JPN": (0, 4, 1),
    "SHN": (0, 4, 1),
    "AFG": (0, 3, 21), "IRN": (0, 3, 21),
}
# Fuel-specific periods, or no unambiguous year label (Myanmar).
MIXED = {"BTN", "EGY", "TON", "MMR", "NZL", "RWA", "WSM"}
TERRITORY = {"MDA", "GEO", "CHE", "FRA", "GBR", "ITA", "NOR", "USA"}


def person_days(code, year, row):
    """Integrate piecewise-linear population between successive July 1 observations."""
    if code in MIXED:
        return round(int(row[str(year)]) * 365.2425)
    if code not in FISCAL:
        return int(row[str(year)]) * (date(year + 1, 1, 1) - date(year, 1, 1)).days
    offset, month, day = FISCAL[code]
    start = date(year + offset, month, day)
    end = date(start.year + 1, month, day)
    total = 0
    for y in range(start.year - 1, end.year + 1):
        a, b = date(y, 7, 1), date(y + 1, 7, 1)
        left, right = max(a, start), min(b, end)
        if left < right:
            p, q = int(row[str(y)]), int(row[str(y + 1)])
            if min(p, q) <= 0:
                raise ValueError((code, year))
            mid = ((left - a).days + (right - a).days) / (2 * (b - a).days)
            total += (p + mid * (q - p)) * (right - left).days
    return round(total)


ISLANDS = {"AIA", "BES", "BLM", "COK", "FLK", "MSR", "NIU", "SHN", "SPM", "WLF"}


def populations(path, countries, codes):
    if hashlib.sha256(path.read_bytes()).hexdigest() != (
        "66b84489fd7875b62de9b40d960b803b8c8439367c98deab89c2f770970925b9"
    ):
        raise ValueError("Expected WPP 2024 Total Population by Sex")
    people = {c: {} for c in codes}
    with gzip.open(path, "rt", encoding="utf-8-sig") as raw:
        for row in csv.DictReader(raw):
            c, y = row["ISO3_code"], row["Time"]
            if c not in people or row["Variant"] != "Medium" or not 1989 <= int(y) <= 2025:
                continue
            n = Decimal(row["PopTotal"]) * 1000
            if (row["LocID"].zfill(3) != countries[c]["area"] or y in people[c]
                    or n <= 0 or n != int(n)):
                raise ValueError((c, y))
            people[c][y] = int(n)
    return people


def build(archive, wpp):
    raw = archive.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("Expected the 16 December 2026 WDI population archive")
    with ZipFile(io.BytesIO(raw)) as bundle:
        name, = (s for s in bundle.namelist() if s.startswith("API_SP.POP.TOTL_"))
        rows = csv.DictReader(bundle.read(name).decode("utf-8-sig").splitlines()[4:])
        wdi = {r["Country Code"]: r for r in rows if r["Indicator Code"] == "SP.POP.TOTL"}
    data = json.loads((ROOT / "public/data/energy-metabolism.json").read_text())
    if (data["first"], data["last"]) != (1990, 2024):
        raise ValueError("Review reporting periods before extending these estimates")
    wdi.update(populations(wpp, data["countries"], ISLANDS))
    results = {}
    for code in sorted(FISCAL.keys() | MIXED | TERRITORY | ISLANDS):
        area = data["countries"][code]
        days = {
            str(y): person_days(code, y, wdi[code])
            for y, (tj, pop) in enumerate(zip(area["tj"], area["population"], strict=True), 1990)
            if tj is not None and pop is None
        }
        if not days or min(days.values()) <= 0:
            raise ValueError(code)
        method = "fiscal" if code in FISCAL else "mixed" if code in MIXED else "territory"
        if code in ISLANDS:
            method = "wpp"
        results[code] = {"method": method, "personDays": days}
    dest = ROOT / "src/features/energy/proxyDays.json"
    dest.write_text(json.dumps(results, indent=2) + "\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(sys.argv[2]))
