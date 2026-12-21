"""Build the IPCC AR6 reference-region index. Run python3 scripts/atlas_regions.py."""

import csv
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data-pipeline/.cache/atlas2052"
OUTPUT = ROOT / "public/data/climate-regions"
COMMIT = "ed29da33d38ae767d19caafd4cde06042cbe00f4"
RAW = f"https://raw.githubusercontent.com/IPCC-WG1/Atlas/{COMMIT}/"
BOUNDARIES = "reference-regions/IPCC-WGI-reference-regions-v4_coordinates.csv"
DIGEST = "2f664c6d2aae07ea354641bc616bc138f4595cdae0445c5acd0aad59ec42b0b3"

HEADER = {
    "schemaVersion": 1,
    "sources": ["ar6Atlas"],
    "credit": (
        "Iturbide, M., Fernández, J., Gutiérrez, J. M. et al. (2021). IPCC-WGI Atlas. "
        "doi:10.5281/zenodo.3691645. Reference regions v4, doi:10.5194/essd-12-2959-2020. "
        "Atlas repository, doi:10.1038/s41597-022-01739-y. IPCC (2023), Atlas, "
        "Climate Change 2021: The Physical Science Basis, doi:10.1017/9781009157896.021."
    ),
    "licence": "CC BY 4.0",
    "accessed": "2026-12-22",
    "source": f"https://github.com/IPCC-WG1/Atlas/tree/{COMMIT}",
}


def write(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(
        payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")
    )
    path.write_text(text + "\n", encoding="utf-8")


def full_name(short: str) -> str:
    """Expand abbreviations while retaining the Atlas region codes."""
    directions = {
        "N": "Northern",
        "S": "Southern",
        "W": "Western",
        "E": "Eastern",
        "C": "Central",
        "N.W": "Northwestern",
        "N.E": "Northeastern",
        "S.E": "Southeastern",
        "S.W": "Southwestern",
        "W.C": "West Central",
        "E.C": "East Central",
    }
    start, _, rest = short.rpartition(".")
    if rest.endswith("-Africa") and start:
        return (
            {"N": "North", "S": "South", "E": "East", "W": "West"}[start]
            + " "
            + rest.replace("-", " ")
        )
    return (
        (directions.get(start, start) + " " + rest)
        .strip()
        .replace("-", " ")
        .replace("&", " & ")
    )


def regions() -> list[dict]:
    path = CACHE / "regions.csv"
    if path.exists():
        raw = path.read_bytes()
    else:
        with urllib.request.urlopen(RAW + BOUNDARIES, timeout=60) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != DIGEST:
        raise ValueError("Atlas v4 coordinates changed")
    CACHE.mkdir(exist_ok=True, parents=True)
    path.write_bytes(raw)
    rows = csv.reader(raw.decode().splitlines())
    next(rows)
    by_id = {}
    for _, _, name, code, *vertices in rows:
        key = code.removesuffix("*")
        region = by_id.setdefault(
            key, {"id": key, "name": full_name(name), "rings": []}
        )
        region["rings"].append([list(map(float, v.split("|"))) for v in vertices if v])
    if len(by_id) != 58:
        raise ValueError("Incomplete IPCC Atlas region list")
    return list(by_id.values())


if __name__ == "__main__":
    write(
        OUTPUT / "index.json",
        {
            **HEADER,
            "changes": "Expanded names and grouped split polygons by acronym. Coordinates are longitude, latitude in degrees.",
            "regions": regions(),
        },
    )
