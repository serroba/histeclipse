"""Extract Fig. 9.10 (upper right), AR6 WGI. Run python3 amoc_projections.py.

Standard library only. Keeps checksum-verified inputs in data-pipeline/.cache/ar6-amoc/.
The .mat file contains the authors' numeric series. Never execute the archived
plotting script or deserialize the repository's Python pickle.
"""

import hashlib
import json
import math
import statistics
import struct
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = (
    "https://raw.githubusercontent.com/IPCC-WG1/Chapter-9/"
    "79abd70a0c9db81573e6892967958c23ac2a311b/"
    "Plotting_code_and_data/Fig9_10_AMOC/Plot_Figure/"
)
PINS = {
    "all.mat": "7417f5b10a0253ffe338bbba5efbcde1b302aa3b4ddaaf21903d72f09a69f05c",
    "Plot_Upper_Right_Panel.py": "e07515d6e6c74e4ddcf1bb8d317291aadbc69157c2d74a060c34f6251b10088c",
}
SCENARIOS = ("SSP1-1.9", "SSP1-2.6", "SSP2-4.5", "SSP3-7.0", "SSP5-8.5")
RECORD = "https://catalogue.ceda.ac.uk/uuid/260df0db210143dcbecf3182e24817a3/"
ACCESSED = "2026-12-21"
CREDIT = (
    "(2023). Chapter 9 of the Working Group I Contribution to the IPCC Sixth Assessment "
    "Report - data for Figure 9.10 (v20220712). NERC EDS Centre for Environmental Data "
    f"Analysis, cited {ACCESSED}. {RECORD} CC BY 4.0. "
    "Upper right panel based on Menary et al. (2020b), doi:10.1029/2020GL088166, prepared by Matt Menary and Baylor "
    "Fox-Kemper. Fox-Kemper, B., H.T. Hewitt, C. Xiao, G. Aðalgeirsdóttir, S.S. Drijfhout, "
    "T.L. Edwards, N.R. Golledge, M. Hemer, R.E. Kopp, G. Krinner, A. Mix, D. Notz, "
    "S. Nowicki, I.S. Nurhati, L. Ruiz, J.-B. Sallée, A.B.A. Slangen, and Y. Yu (2021). "
    "Ocean, Cryosphere and Sea Level Change. In Climate Change 2021: The Physical Science "
    "Basis, IPCC AR6 WGI, Cambridge University Press, pp. 1211–1362. "
    "https://doi.org/10.1017/9781009157896.011"
)


def verified(name: str) -> bytes:
    """Read a pinned file, fetching it only on a cache miss."""
    path = ROOT / "data-pipeline" / ".cache" / "ar6-amoc" / name
    if path.exists():
        data = path.read_bytes()
    else:
        with urllib.request.urlopen(BASE + name, timeout=60) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != PINS[name]:
        raise ValueError(f"Checksum mismatch for {name}")
    if not path.exists():
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(data)
    return data


def doubles(data: bytes, name: str, count: int) -> tuple[float, ...]:
    """Read a named real double array from this pinned little-endian MATLAB v5 file.

    The array name (miINT8) is padded to 8 bytes and followed by an uncompressed
    miDOUBLE element. The two aggregate arrays have dimensions [SSP, year] and
    the individual model anomalies have [model, SSP, year], in column-major order.
    """
    tag = struct.pack("<II", 1, len(name)) + name.encode("ascii")
    tag += bytes(-len(tag) % 8) + struct.pack("<II", 9, 8 * count)
    return struct.unpack_from(f"<{count}d", data, data.index(tag) + len(tag))


def projections(data: bytes) -> list[dict[str, object]]:
    """Verify the authors' ensemble means and population SDs against the individual models."""
    year_tag = struct.pack("<HH4sII", 1, 4, b"year", 12, 251 * 8)
    years = struct.unpack_from("<251q", data, data.index(year_tag) + len(year_tag))
    if years != tuple(range(1850, 2101)):
        raise ValueError("Unexpected years in all.mat")
    size = len(years) * len(SCENARIOS)
    key = "amoc_c6_ts_lat_ensmn_timeanom"
    means = doubles(data, key + "_c6mn", size)
    spreads = doubles(data, key + "_c6sd", size)
    members = doubles(data, key, 32 * size)
    result = []
    for index, name in enumerate(SCENARIOS):
        # The plot uses [t0:t1] with t0 at 1860 and t1 at 1880, excluding 1880.
        series = means[index::len(SCENARIOS)]
        if abs(statistics.mean(series[10:30])) > 1e-10:
            raise ValueError("Inconsistent reference period")
        points = []
        counts = []
        for year in range(2015, 2101):
            i = (year - 1850) * len(SCENARIOS) + index
            mean, sd = means[i], spreads[i]
            values = [v for v in members[32*i:32*(i+1)] if v != 1e20]
            if not math.isclose(statistics.mean(values), mean, abs_tol=1e-10) or not math.isclose(
                statistics.pstdev(values), sd, abs_tol=1e-10
            ):
                raise ValueError(f"Invalid model statistics at {name}, {year}")
            counts.append(len(values))
            points.append([year, round(mean, 3), round(mean - sd, 3), round(mean + sd, 3)])
        if len(set(counts[:-1])) != 1 or counts[-1] != counts[0] - 1:
            raise ValueError(f"Unexpected model coverage for {name}")
        result.append({
            "id": name.lower().replace("-", "").replace(".", ""),
            "name": name,
            "models": counts[0],
            "models2100": counts[-1],
            "points": points,
        })
    return result


def main() -> None:
    """Keep annual projections only, no historical simulations or observations."""
    verified("Plot_Upper_Right_Panel.py")
    payload = {
        "schemaVersion": 1,
        "sources": ["ar6Amoc"],
        "source": RECORD,
        "licence": "CC BY 4.0",
        "accessed": ACCESSED,
        "credit": CREDIT,
        "changes": (
            "CMIP6 projections only, 2015–2100. Annual [year, mean, lower, upper] in Sv, "
            "rounded to 0.001 Sv. Used the archived standard deviations to calculate bounds "
            "for all years and scenarios. Counted contributing models for 2015–2099 and 2100."
        ),
        "baseline": "1860–1879",
        "units": "Sv",
        "statistic": (
            "Annual AMOC strength anomaly at 35°N and 1,000 m depth. For each model the "
            "authors averaged runs and subtracted its 1860–1879 mean, then averaged the "
            "available models equally. Negative values indicate weaker overturning."
        ),
        "spread": (
            "Mean minus and plus one population standard deviation across model means. "
            "The spread describes model differences and does not measure collapse probability."
        ),
        "scenarios": projections(verified("all.mat")),
    }
    output = json.dumps(payload, separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    (ROOT / "public/data/amoc-projections.json").write_text(output + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
