"""Rebuild the 1990–2024 globe supplements from private inputs.

See docs/energy-metabolism.md for URLs, credits, derivations and licences.
Run with uv run --with pyshp==2.3.1 python scripts/energy_gaps.py folder wpp.gz
"""
from datetime import date
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import shapefile

from energy_proxies import ROOT, populations

# Historical series keys are local, not current national codes.
SPLITS = {
    "XSD": ("SDN", 2011, ["SDN", "SSD"]),
    "ANT": ("CUW", 2011, ["CUW", "BES", "SXM"]),
    "XSM": ("SRB", 2004, ["SRB", "MNE"]),
    "XET": ("ETH", 1991, ["ETH", "ERI"]),
}
STARTS = "ARM AZE BLR BIH GEO KAZ KGZ MDA RUS TJK TKM UZB".split()
CODES = sorted(STARTS + ["YEM", "ETH", "ERI", "SDN", "CUW", "SRB"])
CITIES = dict(XSD="Khartoum", ANT="Willemstad", XSM="Belgrade", XET="Addis Ababa", GLP="Basse-terre",
              MYT="Dzaoudzi", GUF="Cayenne", MTQ="Fort-de-France", REU="St.-Denis",
              MHL="Majuro", LIE="Vaduz", VAT="Vatican City", MCO="Monaco", SMR="San Marino")
DEST = ROOT / "src/features/energy"


def checked(paths, fingerprint):
    if hashlib.sha256(b"".join(p.read_bytes() for p in paths)).hexdigest() != fingerprint:
        raise ValueError(f"Review source edition for {paths[0]}")


def tables(folder, fingerprint):
    files = [folder / f"{code}.json" for code in CODES]
    checked(files, fingerprint)
    return {path.stem: json.loads(path.read_text()) for path in files}


def values(rows, code, year, sector):
    result = {}
    for row in rows[code]:
        if int(row["year"]) != year:
            continue
        if row["country"] != code or row["units"] != "TJ" or row["value"] is None:
            raise ValueError((code, year, row))
        key = row["flow" if sector else "product"]
        if key in result or (row["product"] != "TOTAL" if sector else row["flow"] != "TFC"):
            raise ValueError(key)
        result[key] = row["value"]
    if not result:
        raise ValueError((code, year))
    return result


def history(directory, wpp):
    by_sector = tables(directory / "iea", "ebd1bbdebcc740807e1697eb0c180d8e174136bcc1548b4b4ab73f41d3c5d45c")
    by_fuel = tables(directory / "sources", "2b166583b1fec9b54a4d741a5c3645cf19c640906fc2a03510d69f33759b69eb")
    countries = json.loads((ROOT / "public/data/energy-metabolism.json").read_text())["countries"]
    countries["XKX"] = {"area": "412"}
    people = populations(wpp, countries, set(CODES + ["SSD", "BES", "SXM", "MNE", "XKX"]))
    out = {}
    errors = []
    for source in CODES:
        for year in range(1992 if source == "ERI" else 1990,
                          {"ERI": 1994, "ETH": 1994, "CUW": 2012, "SDN": 2012,
                           "SRB": 2005, "YEM": 1991}.get(source, 1992)):
            code, areas = source, [source]
            for key, (country, end, parts) in SPLITS.items():
                if source == country and year <= end:
                    code, areas = key, parts.copy()
            if code == "XSM" and year < 2000:
                areas.append("XKX")
            if any(countries["KSV" if c == "XKX" else c]["tj"][year - 1990] is not None
                   for c in areas):
                raise ValueError("Overlaps an independent balance")
            sectors = values(by_sector, source, year, True)
            fuel = values(by_fuel, source, year, False)
            delta = abs(sum(sectors.values()) - sum(fuel.values()))
            if delta > 4 or not sectors.keys() <= set(
                    "TOTIND TOTTRANS RESIDENT COMMPUB AGRICULT FISHING ONONSPEC NONENUSE".split()):
                raise ValueError((source, year, delta))
            errors.append(delta)
            tj = sum(v for k, v in sectors.items() if k != "NONENUSE")
            mid = sum(people[c][str(year)] for c in areas)
            month = 7 if source == "ETH" else 1
            days = (date(year + 1, month, 1) - date(year, month, 1)).days
            exposure = mid * days
            if month == 7:
                following = sum(people[c][str(year + 1)] for c in areas)
                exposure = round((mid + following) * days / 2)
            out.setdefault(code, []).append(dict(year=year, tj=tj, days=days, personDays=exposure))
    print(len(errors), "balances, max rounding difference", max(errors), "TJ")
    return out


def points(path):
    checked([path], "2963ee08f7743f13f37d5243acd77a2f7a510e26a36c7e04b920f1b381f2b251")
    data = {}
    with shapefile.Reader(str(path)) as reader:
        for item in reader.iterShapeRecords():
            for code, city in CITIES.items():
                if city == item.record.name:
                    if code in data:
                        raise ValueError(city)
                    lon, lat = item.shape.points[0]
                    data[code] = dict(latitude=round(lat, 5), longitude=round(lon, 5))
    if data.keys() != CITIES.keys():
        raise ValueError("Check missing locator")
    return data


def local(path):
    checked([path], "ec0d52c1a8155d760fb5411e0cad090be1fe954e99b4e3a9f2ad10ce1af5a831")
    data = json.loads(path.read_text(encoding="utf-8-sig"))["data"]
    # Code 0 is the published total in MWh. Subcategories overlap.
    totals = {row["key"][0]: int(row["values"][0]) for row in data if row["key"][1:] == ["0", "0"]}
    return [totals[str(y)] for y in range(1990, 2025)]


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    payload = {"balances": history(folder, Path(sys.argv[2])), "places": points(folder / "places.zip"),
               "liechtensteinMWh": local(folder / "liechtenstein.json")}
    target = DEST / "historicGaps.json"
    target.write_text(json.dumps(payload, indent=2) + "\n")
    subprocess.run(["pnpm", "exec", "prettier", "--write", str(target)], cwd=ROOT, check=True)
