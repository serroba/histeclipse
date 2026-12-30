"""Stage optional national energy balances from the private UNdata archive (#2570).

The reviewed XML responses have message:Test=true. Keep them in private staging
until the release is verified. The service rewrites message IDs and timestamps
even for unchanged values. Rebuild from the exact archived bytes.

The carrier and sector columns are separate views of final energy. Households
belong to the other sector. The plant columns are signed transformation entries,
not gross generation. CHP entries are a subset, not additional production.
"""

import json
from hashlib import sha256
from math import fsum
from typing import TYPE_CHECKING

from histeclipse_pipeline.energy_balances import FIRST, SERIES, URL, read_balances
from histeclipse_pipeline.energy_denmark import AREA, check_denmark
from histeclipse_pipeline.energy_generation import PINS as GENERATION_PINS
from histeclipse_pipeline.energy_generation import generation
from histeclipse_pipeline.energy_overview import PINS as OVERVIEW_PINS
from histeclipse_pipeline.energy_overview import check_csv
from histeclipse_pipeline.energy_supply import PINS as SUPPLY_PINS
from histeclipse_pipeline.energy_supply import SIGNED as SUPPLY_SIGNED
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.energy_balances import Balances, FinalEnergy
    from histeclipse_pipeline.sky import Json

# The common final.xml lives one level above the optional inputs.
PINS = {
    "final": (SERIES, OVERVIEW_PINS["final.xml"], OVERVIEW_PINS["final.csv"]),
    "electricity": (
        ".B07_EL.B25_FEC.HSO",
        "1d1d7824aa29e2fd726e050e47173e17aa9c89bf47745c7f2e5e34c538c37039",
        "bdb464b4793504f2474fdba283505e6d9a0348788c1cbda19ccc2c63982497fa",
    ),
    "heat": (
        ".B08_HT.B25_FEC.HSO",
        "cc1c219fd1ef2ea5f64902846f6e9038529cf05c1be09b3f85ea7afe0ecee08a",
        "edff3b269d8275cf878cb9de584c35322457bc28a6ecb39f206f0174f103fa22",
    ),
    "gas": (
        ".B04_NG.B25_FEC.HSO",
        "b5464d1eae26757fde235c70f83c0aa6ee3f9ea22e7ee67fcee3ba73c2649a2f",
        "139280cea68981cd121740a12537bd8d720f88d7716c8c3b48cb95fab0097851",
    ),
    "oilProducts": (
        ".B03_OP.B25_FEC.HSO",
        "bf7b66d6425f65ef8823f15ede4087399a0a17578fd44529accb0a491814c549",
        "195d2d45308bb0d317497112aa0aef5e8c222fe86f4162890ca3e1114bc2f7e1",
    ),
    "biofuelsWaste": (
        ".B05_BW.B25_FEC.HSO",
        "aeaf2c6fdfabfa516b7b6e86e23fd71c06a67e15ac33e46ee0479f350a5cb365",
        "e93ed6f3b8de68b8b33bd593e8e3adc1db2f43a83857bb866999d5a61cecc475",
    ),
    "primaryCoalPeat": (
        ".B00_CL.B25_FEC.HSO",
        "8913bfbd556997573889e2d8e1655d65de847af89f66fbec742287c7de2388c8",
        "bd79d1fcca8bc7ae5f42f9fa5465b9dd8a2009cfc9f0756929ea22e095c58fe1",
    ),
    "coalPeatProducts": (
        ".B01_CP.B25_FEC.HSO",
        "098fde540a9ae1e22f54bd406ac0524f32e50c6933b4761932984f8f1145e87e",
        "1b1567d0afe6683548ab6f4c37f9171618e080c47be455b3eabcbd4f6765a793",
    ),
    "primaryOil": (
        ".B02_PO.B25_FEC.HSO",
        "61dea4bbeea2260d4b9df3251c659bbfb55513388f6b922dfd4269eb2f3696f9",
        "d0119bf187d0ec4cfa7d23f33935aa347b6b3a51683225fc2a4a45966ebefc0c",
    ),
    "households": (
        ".B09_TE.B50_1231.HSO",
        "0633c84f1e8b1364f70b6b77267aaf95741dc9c8aed44ff079f983e9598e19bc",
        "90fee726861190c2269ee1be9575209a98ecd15989f4af89a9d36aade826fc94",
    ),
    "transport": (
        ".B09_TE.B40_122.HSO",
        "eaf1b87df9d24cc144693a5e661259cb8bf338faaead59b861c1d4bd8183a736",
        "1b77f911aefa88dcb44a632d3c8ea5ad0fae620bd6cf24dffd464b879473aed9",
    ),
    "industry": (
        ".B09_TE.B26_121.HSO",
        "9e4d6154a527e119050f6cf38b7613cf4080ff4dcf39e6fa5c9d3c36769156ab",
        "21e05e2430487b5a66110ff0cfcdaaef22666a1b2d9a334ed4325ae4dc9951d4",
    ),
    "other": (
        ".B09_TE.B47_123.HSO",
        "0febf3a19c27baeb048aba3bc2218d546bbf0338267bb6cf28cd5542f4b3421b",
        "0f6f82dc6f1aba86d0d246834df406331490a07d0403a7514ba1456b5ff3417d",
    ),
    "electricityImports": (
        ".B07_EL.B02_03.HSO",
        "1a4191138f6ee8faeecb69d009d856026bed134c012206e636e90d566579e2ca",
        "c10faa37abf344985278c180bd5f54979b0c295459f26d53045e9cfc3bd8842b",
    ),
    "electricityExports": (
        ".B07_EL.B03_04.HSO",
        "77738e555dd2f9af287f0ac3da5dad3b41094cffcdc4ab67c4ccfc113c23e217",
        "a41757cbe0789c51001e457217b66b561377a7464ec251f89e33ac305f3de927",
    ),
    "electricityLosses": (
        ".B07_EL.B23_101.HSO",
        "e136d068712c028801af73c2ecb8ee871becb147f11c6e4c09ad7c144b64cdd5",
        "870c141419e6765d1280615530ae0fbe632b880f3248cccdaff4a510f172554b",
    ),
    "electricityOwnUse": (
        ".B07_EL.B22_09.HSO",
        "975ba90f130eec39ae51a0d8e0475fe2aa3dfd0771e1bff33d14a53a90aef306",
        "eaf69c5c23fd1e52104c09a73b7231b521c754c2cbc8ab0b6e98fe0036e34846",
    ),
    "plantElectricity": (
        ".B07_EL.B11_088.HSO",
        "3c2e82d48548a4001421f76175abba59033e97af313571a8ce8b8dcf50ba5db1",
        "9654c37c6fca8a191eb03d980414e37a49037c783607a2683e7b799588284fe0",
    ),
    "plantHeat": (
        ".B08_HT.B11_088.HSO",
        "5b13a34afd975f9ec4598c24aaf5ddcdfdcd44bc867d1b19e16020e1eb319d18",
        "4a026ec49d2405461333e9f2badc894cd2b117d69a1f16fdcfca49bbe921f743",
    ),
    "chpElectricity": (
        ".B07_EL.B12_08821.HSO",
        "41238a2c2b2a7d9114c6ff9604db5160550b1bc39a4409dc12e67cab6d733960",
        "d9eca8a8e5ac177dbfeacf10f5c3a0b4237d08928954127a83155cb655a61ae9",
    ),
    "chpHeat": (
        ".B08_HT.B12_08821.HSO",
        "a88422d0c9d965b07c7a344b04169aa4ac0737edde577edb8f1b36acbb90687c",
        "c148baa1218ee2cdab835999ad96e6f16d31a51fb0b9af63885466fd85800d2c",
    ),
    **SUPPLY_PINS,
}
RESIDUAL_TJ = 1e-6
CARRIERS = (
    "electricity",
    "heat",
    "gas",
    "oilProducts",
    "biofuelsWaste",
    "primaryCoalPeat",
    "coalPeatProducts",
    "primaryOil",
)
SECTORS = ("transport", "industry", "other")
SIGNED = {
    *SUPPLY_SIGNED,
    "electricityExports",
    "electricityLosses",
    "electricityOwnUse",
    "plantElectricity",
    "plantHeat",
    "chpElectricity",
    "chpHeat",
}


def _header() -> dict[str, Json]:
    return {
        **header(
            version=1,
            sources=["unEnergyBalances"],
            credit=(
                "UNdata, United Nations Statistics Division, "
                "Energy Balances and Energy Statistics Database"
            ),
            licence="UNdata permits redistribution with attribution to UNdata and UNSD.",
            accessed="2026-12-30",
            changes=(
                "Balance CSV matched the test XML. Signed plant flows differ from gross "
                "and net production. Electricity generation converted from GWh at 3.6 TJ "
                "per GWh. Matched by reporting area and year, rounded to 0.001 TJ."
            ),
            units="TJ",
        ),
        "sdmxTest": True,
    }


def _column(rows: list[FinalEnergy | None]) -> dict[str, Json]:
    """Skip an absent series at the caller. Keep any internal gaps as null."""
    return {
        "tj": [round(obs.tj, 3) if obs else None for obs in rows],
        "estimates": [FIRST + i for i, obs in enumerate(rows) if obs and obs.estimated],
        "notes": {
            str(FIRST + i): obs.footnote for i, obs in enumerate(rows) if obs and obs.footnote
        },
    }


def _reconcile(series: dict[str, Balances], parts: tuple[str, ...]) -> dict[str, Json]:
    """Check complete splits only. Keep the original figures even for a discrepancy."""
    residuals: dict[str, Json] = {}
    count = 0
    for year, totals in series["final"].items():
        for area, obs in totals.items():
            values = [item.tj for key in parts if (item := series[key].get(year, {}).get(area))]
            if len(values) == len(parts):
                count += 1
                residual = obs.tj - fsum(values)
                # At up to 100 million TJ, allow only floating point noise below one MJ.
                if abs(residual) > RESIDUAL_TJ:
                    residuals[f"{area}/{year}"] = residual
    return {"parts": list(parts), "complete": count, "residualsTJ": residuals}


def _encode(data: dict[str, Json]) -> bytes:
    return json.dumps(data, separators=(",", ":"), allow_nan=False).encode()


def _balances(archive: Path) -> tuple[dict[str, Balances], dict[str, Json]]:
    """Require both pinned formats to agree, including estimates and reporting-area keys."""
    series: dict[str, Balances] = {}
    inputs: dict[str, Json] = {}
    for name, (key, digest, csv_digest) in PINS.items():
        folder = archive
        if name != "final":
            folder /= "supply" if name in SUPPLY_PINS else "detail"
        data = verified((folder / f"{name}.xml").read_bytes(), digest, f"{name}.xml")
        csv = verified((folder / f"{name}.csv").read_bytes(), csv_digest, f"{name}.csv")
        series[name] = read_balances(data, series_key=key, signed=name in SIGNED)
        check_csv(csv, series[name], series_key=key)
        inputs[name] = {
            "url": URL.replace(SERIES, key),
            "xmlSha256": digest,
            "csvSha256": csv_digest,
            "observations": sum(map(len, series[name].values())),
        }
    final = series["final"]
    for name, table in series.items():
        if any(rows.keys() - final.get(year, {}).keys() for year, rows in table.items()):
            msg = f"Unmatched area or year in energy balance {name}"
            raise ValueError(msg)
    if any(AREA in rows for rows in final.values()):
        check_denmark(archive / "review", series, {name: key for name, (key, _, _) in PINS.items()})
    return series, inputs


def stage_energy_detail(archive: Path, out: Path) -> None:
    """Read hash-pinned XML and stage a manifest plus one JSON file per UN reporting area."""
    if any(part.casefold() == "public" for part in out.resolve().parts):
        msg = "Keep energy detail outside public until the release has been verified"
        raise ValueError(msg)
    series, inputs = _balances(archive)
    production = generation(archive / "generation", series["final"])
    series.update(production)
    out.mkdir(parents=True, exist_ok=True)
    years = range(FIRST, max(series["final"]) + 1)
    areas = {area for rows in series["final"].values() for area in rows}
    files: dict[str, Json] = {}
    for area in sorted(areas):
        columns: dict[str, Json] = {}
        for name, table in series.items():
            rows = [table.get(year, {}).get(area) for year in years]
            if any(rows):
                columns[name] = _column(rows)
        payload = _encode({**_header(), "area": area, "first": FIRST, "series": columns})
        files[area] = {"sha256": sha256(payload).hexdigest(), "bytes": len(payload)}
        _ = (out / f"{area}.json").write_bytes(payload)
    manifest: dict[str, Json] = {
        **_header(),
        "first": FIRST,
        "last": years[-1],
        "inputs": inputs,
        "generation": {
            "flow": "UNSD:DF_UNDATA_ENERGY(1.2)",
            "sha256": dict(GENERATION_PINS),
            "observations": {k: sum(map(len, v.values())) for k, v in production.items()},
        },
        "files": files,
        "carriers": _reconcile(series, CARRIERS),
        "sectors": _reconcile(series, SECTORS),
    }
    _ = (out / "manifest.json").write_bytes(_encode(manifest))
