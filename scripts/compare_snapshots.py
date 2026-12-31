"""Rebuild the small comparison table from the two published Earth releases."""
import calendar
import csv
import hashlib
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/downloads/comparison/snapshots.csv"


def rows(series, checksum):
    path = Path(sys.argv[1]) / (series + "-1.0.0") / (series + ".csv")
    if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(path)
    with path.open(encoding="utf-8") as source:
        return {int(row["year"]): row for row in csv.DictReader(source)}


history = rows("us-history", "0ab275c5c514aac229d00635ecf465d7c4ca6ba46b9fc3fd5fbfae50cb47e4fa")
rates = rows("energy-rates", "d41c15e7cabefb0249177e7052e0dc8cc3e86744518ed8d504c99d09b3937d19")
with OUT.open("w", encoding="utf-8", newline="") as output:
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(["year", "US_wind_PJ", "US_water_PJ", "US_coal_PJ", "US_coal_quad",
                     "US_fuelwood_quad", "US_primary_quad", "US_population", "US_primary_TJ",
                     "SE_population", "SE_supply_TJ", "SE_final_TJ"])
    for year in [*range(1800, 1850, 10), *range(1850, 1946, 5), *range(1949, 2026)]:
        h = history[year]
        r = rates.get(year, {})
        if year >= 1949:
            seconds = (365 + calendar.isleap(year)) * 86400
            if abs(float(h['primary_total']) * 1055055.85262 - float(r['US_primary_TJ'])) > 0.001:
                raise ValueError(('US heat conversion', year))
            stages = ['US_primary']
            if year >= 1970:
                stages.extend(['SE_supply', 'SE_final'])
                expected = 'included' if year < 1990 else 'excluded'
                if r['SE_international_aviation'] != expected:
                    raise ValueError(year)
            for stage in stages:
                watts = float(r[stage + '_TJ']) * 1e12 / seconds / int(r[stage[:2] + '_population'])
                if abs(watts - float(r[stage + '_W_per_person'])) > 0.001:
                    raise ValueError((stage, year))
        writer.writerow([year, *[h[key] if year < 1850 else "" for key in
                                 ("study_wind_PJ", "study_water_PJ", "study_coal_PJ")],
                         *[h[key] if 1850 <= year < 1949 else "" for key in
                           ("coal", "fuelwood", "primary_total")],
                         *[r.get(key, "") for key in ("US_population", "US_primary_TJ",
                                                      "SE_population", "SE_supply_TJ", "SE_final_TJ")]])
