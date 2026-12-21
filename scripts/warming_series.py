"""Build global 20-year means from IPCC AR6 Figure SPM.8a. Standard library only."""

import csv
import hashlib
import json
import math
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://dap.ceda.ac.uk/badc/ar6_wg1/data/spm/spm_08/v20210809/panel_a/"
DIGESTS = {
    "SSP1-1.9": "276d73dc20fc0320e7574f370dd5f092460f514508c4bf3540da304ef0d2cb06",
    "SSP1-2.6": "1bf46a21fe4e171f7b4e1022ee55fb321691e0a4a05f161277b19b55c01872ae",
    "SSP2-4.5": "8efd09db55091c629d019d9bfb722986f7ff42ec7957df8a02cc0f6ec5be7d9c",
    "SSP3-7.0": "737ce1263b713a8273ea39c59c3c56405658993e0bae965e4f55d95f3abbd988",
    "SSP5-8.5": "8e97e9b7bc77a5b5bd4c05e426ff79ada56cecebc4349eabea73b8d0753553c7",
}


def points(scenario: str) -> list[list[float]]:
    code = scenario.replace("-", "_").replace(".", "_")
    name = f"tas_global_{code}.csv"
    path = ROOT / "data-pipeline/.cache/ar6-spm8" / name
    if path.exists():
        raw = path.read_bytes()
    else:
        with urllib.request.urlopen(BASE + name, timeout=45) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != DIGESTS[scenario]:
        raise ValueError(f"Unexpected source for {name}")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    rows = csv.reader(raw.decode("utf-8").splitlines())
    if next(rows) != ["Year", "5%", "Mean", "95%"]:
        raise ValueError(f"Unexpected columns in {name}")
    series = []
    for year, row in enumerate(rows, 2015):
        stamp, low, mean, high = map(float, row)
        if (
            stamp != year
            or not low <= mean <= high
            or not all(map(math.isfinite, (low, high)))
        ):
            raise ValueError(f"Invalid {scenario} row at {year}")
        series.append([year, round(mean, 2), round(low, 2), round(high, 2)])
    if len(series) != 85:
        raise ValueError(f"Expected 2015–2099 for {scenario}")
    return series


def main() -> None:
    data = {
        "schemaVersion": 1,
        "sources": ["ar6Spm8"],
        "source": "https://doi.org/10.5285/98af2184e13e4b91893ab72f301790db",
        "credit": (
            "Fyfe, J., Fox-Kemper, B., Kopp, R. & Garner, G. (2021). Summary for Policymakers "
            "of the Working Group I Contribution to the IPCC Sixth Assessment Report – data "
            "for Figure SPM.8 (v20210809). NERC EDS Centre for Environmental Data Analysis, "
            "accessed 22 December 2026. doi:10.5285/98af2184e13e4b91893ab72f301790db. "
            "IPCC (2021). Summary for Policymakers. Climate Change 2021: The Physical Science "
            "Basis. Cambridge University Press, pp. 3–32. doi:10.1017/9781009157896.001."
        ),
        "licence": "CC BY 4.0",
        "accessed": "2026-12-22",
        "changes": (
            "Panel a, five projections only. Rows give year, mean, 5th and 95th percentiles "
            "rounded to 0.01°C. Preserved source year labels and 20-year averaging. "
            "No further smoothing or extension beyond 2099."
        ),
        "baseline": "1850–1900",
        "units": "°C",
        "averagingYears": 20,
        "scenarios": [{"name": name, "points": points(name)} for name in DIGESTS],
    }
    output = json.dumps(
        data, ensure_ascii=False, allow_nan=False, separators=(",", ":")
    )
    (ROOT / "public/data/warming-series.json").write_text(
        output + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
