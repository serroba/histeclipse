"""Pack the six AR6 Figure 9.32 tables with their original gauge identities."""

import csv
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

CACHE = Path("data-pipeline/.cache/water2056")
REV = "79abd70a0c9db81573e6892967958c23ac2a311b"
URL = f"https://raw.githubusercontent.com/IPCC-WG1/Chapter-9/{REV}/Plotting_code_and_data/Fig9_32_ESL_proj/Plot_Figure/data/"
CHECKSUMS = [
    "a319b6fea786c9a09e61d910a1eda1ef89410c91ea84c443cde332dd2eb1a21f",
    "a34968bbae767799c80f00d7201d2ebd248c4158496377c1ea4fccec8b10a803",
    "6272a488ba2d1fe9fd3f75a5dfe89e918df8170d280449c1c61419448efaecf9",
    "de6f77ae1c79185fbcf8c0f56e19881a2d997b950931160388f2e35bb41df7c5",
    "93b8874a163889e432d8334a11c872da6e3a6a65088da721a14816d53ab1c044",
    "3cd96353400336612d9de035cd2f54a6a426a60eff86e0e9f7c2c6ebc6ccaef1"
]


def read(name, checksum):
    path = CACHE / name
    if not path.exists():
        with urlopen(URL + name, timeout=90) as response:
            path.write_bytes(response.read())
    if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(name)
    with path.open(encoding="utf8") as stream:
        rows = csv.reader(stream, delimiter="\t")
        next(rows)
        for row in rows:
            key = (row[0].strip(), float(row[2]), float(row[1]))
            # Plot_fig9_32_ESL.m uses column 11 after the name. AF is a ratio.
            low, median, high = map(float, row[10:13])
            if not 0 < low <= median <= high <= 18262.5:
                raise ValueError(key)
            yield key, [round(float(row[3]) * 1000), low, median, high]


def main():
    CACHE.mkdir(exist_ok=True, parents=True)
    tables = []
    for i, checksum in enumerate(CHECKSUMS):
        name = f"facts_esl_af_allow_ssp{[126,245,585][i//2]}_{[2050,2100][i%2]}.txt"
        table = dict(read(name, checksum))
        if len(table) != 635 or (tables and table.keys() != tables[0].keys()):
            raise ValueError(f"Gauge set changed in {name}")
        tables.append(table)
    data = {
        "schemaVersion": 1,
        "sources": ["hermans2023"],
        "credit": "IPCC AR6 WGI Figure 9.32 by Hermans, Garner, Kopp and Slangen. CEDA v20220721 (2023), https://doi.org/10.5285/6b33327d0d0d4bcca872b431279086db, CC BY 4.0. https://creativecommons.org/licenses/by/4.0/",
        "source": "https://doi.org/10.5285/6b33327d0d0d4bcca872b431279086db",
        "licence": "CC BY 4.0",
        "accessed": "2026-12-22",
        "changes": "Join by gauge name and coordinates, retaining coincident records. Rows give name, latitude, longitude and six projections in scenario then year order. Each projection gives median relative sea-level change in mm and the 17th, 50th and 83rd percentiles of the frequency multiplier for the historical 100-year still water level.",
        "baseline": "1995–2014",
        "scenarios": ["SSP1-2.6", "SSP2-4.5", "SSP5-8.5"],
        "years": [2050, 2100],
        "gauges": [[*key, [t[key] for t in tables]] for key in tables[0]],
    }
    out = Path("public/data/coast-gauges")
    out.mkdir(exist_ok=True)
    (out / "index.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n",
        encoding="utf8",
    )


if __name__ == "__main__":
    main()
