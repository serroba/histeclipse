"""Select retrospective territorial observations for otherwise missing years.

Eurostat nrg_bal_s, accessed 31 December 2026. See docs/energy-metabolism.md
for the query, geographic limits and WPP 2024 attribution.
"""
import hashlib
import json
from pathlib import Path
import sys

from energy_proxies import ROOT, populations

AREAS = {
    "CZ": "CZE", "DE": "DEU", "EE": "EST", "HR": "HRV", "LV": "LVA",
    "LT": "LTU", "MK": "MKD", "SI": "SVN", "SK": "SVK", "UA": "UKR",
}


def build(path, wpp):
    if hashlib.sha256(path.read_bytes()).hexdigest() != (
        "ca683acdc014767f0db7bc7bac517c9ae36fb98782bc86d1e478c34ef1b05d89"
    ):
        raise ValueError("Review Eurostat nrg_bal_s release and query")
    data = json.loads(path.read_text())
    dims = data["dimension"]
    if (data["source"] != "ESTAT" or data["id"] != ["freq", "nrg_bal", "siec", "unit", "geo", "time"]
            or data["size"] != [1, 1, 1, 1, 41, 35]):
        raise ValueError("Review JSON-stat dimensions")
    for key, code in zip(data["id"], ["A", "FC_E", "TOTAL", "TJ"]):
        if dims[key]["category"]["index"] != {code: 0}:
            raise ValueError(key)
    countries = json.loads((ROOT / "public/data/energy-metabolism.json").read_text())["countries"]
    people = populations(wpp, countries, set(AREAS.values()))
    result = {}
    for geo, iso in AREAS.items():
        start = 1991 if geo == "DE" else 1992
        rows = []
        for year in range(1990, start + 1):
            idx = str(dims["geo"]["category"]["index"][geo] * 35
                      + dims["time"]["category"]["index"][str(year)])
            tj = data["value"][idx]
            if tj <= 0 or data.get("status", {}).get(idx):
                raise ValueError((geo, year))
            un = countries[iso]["tj"][year - 1990]
            if year == start:
                print(iso, "difference at first UN overlap (%)", round(100 * (tj / un - 1), 2))
            elif un is not None:
                raise ValueError("Never replace a UN balance")
            else:
                rows.append({"year": year, "tj": tj, "residents": people[iso][str(year)]})
        result[iso] = rows
    (ROOT / "src/features/energy/earlyEurope.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(sys.argv[2]))
