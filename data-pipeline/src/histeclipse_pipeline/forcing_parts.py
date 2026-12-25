"""What each gas and aerosol does to the climate, to 2025 and on each path to 2100 (#2062).

``ssp-pathways/index.json`` holds each path's total forcing. This file takes it apart, in three
tables, from four CC BY 4.0 records:

- **Forcing by cause** (W/m² since 1750), yearly. To 2025, the Indicators of Global Climate Change
  2025 (Forster et al. 2026; data doi:10.5281/zenodo.21494229): the IPCC's method carried on, an
  estimate from observed gases and emissions, not a direct measurement. From 2015, each path in
  the IPCC AR6 WG1 Annex III extended data (doi:10.5281/zenodo.5705391), the tables the site
  already takes the total from. To 2014 the two agree within 0.06 W/m² on every cause.
- **Emissions** of methane, nitrous oxide, sulphur dioxide and black carbon: RCMIP protocol v4.0.0
  (doi:10.5281/zenodo.4589727), history to 2014, then 2015, 2020 and every ten years.
- **Warming by cause** in 2081-2100, °C above 1850-1900: IPCC AR6 WGI Figure SPM.4, panel b
  (doi:10.5285/bd65331b1d344ccca44852e495d3a049).

**Ranges are never added.** Each range is the source's own 5-95%. AR6 gives one for each of the two
aerosol effects and none for both together, or for the groups of small and natural causes summed
here, so on the paths those have a best estimate alone. The estimate to 2025 has a range for all.
"""

import csv
import io
import json
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.great_acceleration import significant
from histeclipse_pipeline.sky import Json
from histeclipse_pipeline.ssp_pathways import (
    AR6_CREDIT,
    AR6_SHA256,
    EMISSIONS_ORIGIN,
    HISTORY_END,
    LICENCE,
    PERCENTILES,
    RCMIP_CREDIT,
    RCMIP_EMISSIONS,
    SCENARIOS,
    Download,
    Row,
    Yearly,
    ar6_url,
    rcmip_rows,
)

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

FIRST = 1750
#: The last year the assessed estimate covers.
ASSESSED_TO = 2025
#: The paths leave their shared history here.
PATHS_FROM = HISTORY_END + 1
LAST = 2100
#: The years RCMIP gives the paths' emissions for.
STEPS = (PATHS_FROM, *range(2020, LAST + 1, 10))
#: How far, W/m², a table's causes may be from adding up to its total.
TOLERANCE = 0.001

IGCC = Download(
    "https://zenodo.org/records/21494229/files/ClimateIndicator/data-IGCC-2025a.zip",
    "04658ff91053808aced03f65dc977311668aec1610ec83bec72fff303dcbcbcd",
)
_SPM4_FILES = "https://dap.ceda.ac.uk/badc/ar6_wg1/data/spm/spm_04/v20210809"
SPM4 = Download(
    f"{_SPM4_FILES}/panel_b/ts_warming_ranges_1850-1900_base_panel_b.csv",
    "e33133030f5d41f5e0906f20f399a43dd1e6c74705cd031795cee0757d37dd29",
)
_IGCC_FILE = "data/base/effective_radiative_forcing/ERF_{}_aggregates.csv"
#: The ends of a range as the file here names them, beside the best estimate.
ENDS = ("best", "low", "high")
_IGCC_ENDS = ("best", "p05", "p95")

IGCC_CREDIT = (
    "Indicators of Global Climate Change 2025 (Forster, Walsh, Smith et al. 2026, "
    "doi:10.5194/essd-18-3889-2026; data IGCC-2025a, doi:10.5281/zenodo.21494229), CC BY 4.0"
)
SPM4_CREDIT = (
    "IPCC AR6 WGI Figure SPM.4 data (Rogelj, Smith, Plattner, Meinshausen, Szopa, Milinski & "
    "Marotzke 2021, v20210809, NERC EDS Centre for Environmental Data Analysis, "
    "doi:10.5285/bd65331b1d344ccca44852e495d3a049), CC BY 4.0, from IPCC 2021, Summary for "
    "Policymakers, doi:10.1017/9781009157896.001"
)
CHANGES = (
    "Small and natural causes, and the paths' two aerosol effects, summed here from the sources' "
    "best estimates; no range was added up; forcing to 2025 from one source and the paths from "
    "2015 from another, neither moved to meet the other; nitrous oxide turned from kilotonnes "
    "into megatonnes; rounded to 0.01 (forcing and warming) or four significant figures "
    "(emissions)"
)


@dataclass(frozen=True)
class Cause:
    """One cause of forcing: its columns in the two sources, and what a reader should know."""

    id: str
    name: str
    #: Its one column in the assessed table.
    assessed: str
    #: Its columns in AR6's tables; more than one are summed, without a range.
    paths: tuple[str, ...]
    note: str
    #: The cause it is counted in already, if any.
    part_of: str | None = None


CAUSES = (
    Cause("co2", "Carbon dioxide", "CO2", ("co2",), "CO₂ alone."),
    Cause("ch4", "Methane", "CH4", ("ch4",), "Methane alone, without the ozone it helps make."),
    Cause("n2o", "Nitrous oxide", "N2O", ("n2o",), "N₂O alone."),
    Cause(
        "halogenated",
        "Halogenated gases",
        "halogen",
        ("other_wmghg",),
        "CFCs, HCFCs, HFCs and the other long-lived gases made by industry.",
    ),
    Cause(
        "ozone",
        "Ozone",
        "O3",
        ("o3",),
        "Ozone near the ground and high up, made and destroyed by other emissions.",
    ),
    Cause(
        "aerosols",
        "Aerosols",
        "aerosol",
        ("aerosol-radiation_interactions", "aerosol-cloud_interactions"),
        (
            "Particles in the air, most of them from burning fuel. They cool, on the whole. On the "
            "paths, both effects' best estimates summed here, without a range: AR6 gives none for "
            "the two together."
        ),
    ),
    Cause(
        "aerosolsRadiation",
        "Aerosols, by scattering sunlight",
        "aerosol-radiation_interactions",
        ("aerosol-radiation_interactions",),
        "The particles themselves, scattering and absorbing light.",
        "aerosols",
    ),
    Cause(
        "aerosolsClouds",
        "Aerosols, by changing clouds",
        "aerosol-cloud_interactions",
        ("aerosol-cloud_interactions",),
        "Clouds made brighter by the particles their drops form on.",
        "aerosols",
    ),
    Cause(
        "minor",
        "Smaller human causes",
        "minor",
        ("h2o_stratospheric", "contrails", "bc_on_snow", "land_use"),
        (
            "Water vapour high up from methane, aircraft trails, soot on snow and changes in land "
            "use, summed. On the paths, without a range."
        ),
    ),
    Cause(
        "natural",
        "Sun and volcanoes",
        "natural",
        ("solar", "volcanic"),
        (
            "The Sun's output and eruptions, summed. On the paths, without a range, and with no "
            "eruption foreseen: the volcanic part fades to nothing by 2024."
        ),
    ),
    Cause(
        "total",
        "All causes",
        "total",
        ("total",),
        "Every cause, natural ones included. The paths' totals are in ssp-pathways, as forcing.",
    ),
)


@dataclass(frozen=True)
class Emission:
    """One substance: its row in RCMIP's file, the unit there and here, and the scale between."""

    id: str
    name: str
    variable: str
    unit: str
    scale: float
    note: str


_STEP_NOTE = (
    "History to 2014, then each path in 2015, 2020 and every ten years. The paths' first year was "
    "projected, not counted"
)
EMISSIONS = (
    Emission("ch4", "Methane", "Emissions|CH4", "Mt CH₄/yr", 1.0, f"{_STEP_NOTE}."),
    Emission("n2o", "Nitrous oxide", "Emissions|N2O", "Mt N₂O/yr", 1000.0, f"{_STEP_NOTE}."),
    Emission(
        "so2",
        "Sulphur dioxide",
        "Emissions|Sulfur",
        "Mt SO₂/yr",
        1.0,
        f"What most of the cooling aerosol forms from. {_STEP_NOTE}, and starts lower than 2014.",
    ),
    Emission(
        "bc",
        "Black carbon",
        "Emissions|BC",
        "Mt/yr",
        1.0,
        f"Soot: a dark aerosol that warms. {_STEP_NOTE}.",
    ),
)

#: The groups of Figure SPM.4, by the name its file gives them.
WARMING = {
    "total": ("total", "All human causes", "The IPCC's assessed warming, not the groups' sum."),
    "co2": ("co2", "Carbon dioxide", "CO₂ alone."),
    "non_CO2_GHGs": (
        "otherGases",
        "Other greenhouse gases",
        "Methane, nitrous oxide, halogenated gases and ozone, with methane's effects on others.",
    ),
    "Aersols_Landuse": (
        "aerosolsLand",
        "Aerosols and land use",
        "Aerosols, changes in land use, aircraft trails and soot on snow and ice. They cool.",
    ),
}

#: One cause by year: its best estimate, and the ends of its range where the source has them.
type Ranged = tuple[Yearly, Yearly, Yearly] | tuple[Yearly]
#: A table's columns, by name, then by year.
type Table = dict[str, Yearly]


@dataclass(frozen=True)
class Inputs:
    """What the files hold, read."""

    #: The assessed tables: best estimate, low and high ends.
    assessed: tuple[Table, Table, Table]
    #: AR6's tables for each scenario, in the same order.
    paths: dict[str, tuple[Table, Table, Table]]
    #: RCMIP's rows for each substance, by scenario.
    emissions: dict[str, dict[str, Row]]
    #: Figure SPM.4: each group's best estimate, low and high, by scenario.
    warming: dict[tuple[str, str], tuple[float, float, float]]


def read_table(text: str, year: str) -> Table:
    """Read every column of a table by year; ``year`` names its column of years."""
    rows = list(csv.DictReader(io.StringIO(text)))
    names = [name for name in rows[0] if name != year and not name.startswith("timebound")]
    return {name: {int(float(row[year])): float(row[name]) for row in rows} for name in names}


def read_assessed(data: bytes) -> tuple[Table, Table, Table]:
    """Read the assessed forcing's three tables from the release's zip."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:

        def read(end: str) -> Table:
            suffix = _IGCC_FILE.format(end)
            (name,) = [each for each in archive.namelist() if each.endswith(suffix)]
            return read_table(archive.read(name).decode("utf-8-sig"), "time")

        best, low, high = (read(end) for end in _IGCC_ENDS)
    return best, low, high


def read_warming(text: str) -> dict[tuple[str, str], tuple[float, float, float]]:
    """Read Figure SPM.4's warming by scenario and group; its row of observations is left out."""
    return {
        (row["scenario"], row["forcing"]): (float(row["p50"]), float(row["p05"]), float(row["p95"]))
        for row in csv.DictReader(io.StringIO(text))
        if row["forcing"]
    }


def check_sum(causes: Mapping[str, Ranged], years: range, what: str) -> None:
    """Raise unless the causes' best estimates add up to the total, each counted once."""
    parts = [each.id for each in CAUSES if each.part_of is None and each.id != "total"]
    for year in years:
        gap = sum(causes[part][0][year] for part in parts) - causes["total"][0][year]
        if abs(gap) > TOLERANCE:
            msg = f"{what} {year}: the causes are {gap:+.3f} W/m² from the total"
            raise ValueError(msg)


def assessed_causes(tables: tuple[Table, Table, Table]) -> dict[str, Ranged]:
    """Each cause to 2025, with its range."""
    best, low, high = tables
    made: dict[str, Ranged] = {
        each.id: (best[each.assessed], low[each.assessed], high[each.assessed]) for each in CAUSES
    }
    check_sum(made, range(FIRST, ASSESSED_TO + 1), "assessed forcing")
    return made


def path_causes(tables: tuple[Table, Table, Table], name: str) -> dict[str, Ranged]:
    """Each cause on one path; one summed from several columns has no range."""
    best, low, high = tables
    years = range(PATHS_FROM, LAST + 1)
    made: dict[str, Ranged] = {}
    for each in CAUSES:
        if len(each.paths) == 1:
            (column,) = each.paths
            made[each.id] = (best[column], low[column], high[column])
        else:
            made[each.id] = (
                {year: sum(best[column][year] for column in each.paths) for year in years},
            )
    check_sum(made, years, name)
    # The site already serves each path's total, with its range, in ``ssp-pathways``.
    del made["total"]
    return made


def hundredth(value: float) -> float:
    """Round to 0.01, never to minus zero."""
    return round(value, 2) + 0.0


def _causes(causes: Mapping[str, Ranged], years: range) -> dict[str, Json]:
    """Each cause's values as the file holds them, one a year."""
    return {
        cause: {
            end: [hundredth(series[year]) for year in years]
            for end, series in zip(ENDS, ranged, strict=False)
        }
        for cause, ranged in causes.items()
    }


def _forcing(inputs: Inputs) -> dict[str, Json]:
    causes: list[Json] = []
    for each in CAUSES:
        cause: dict[str, Json] = {"id": each.id, "name": each.name, "note": each.note}
        causes.append(cause if each.part_of is None else cause | {"partOf": each.part_of})
    return {
        "unit": "W/m²",
        "baseline": "1750",
        "range": "5\u201395%",
        "causes": causes,
        "assessed": {
            "first": FIRST,
            "last": ASSESSED_TO,
            "source": "igcc2025",
            "causes": _causes(assessed_causes(inputs.assessed), range(FIRST, ASSESSED_TO + 1)),
        },
        "paths": {
            "first": PATHS_FROM,
            "last": LAST,
            "source": "ar6AnnexIII",
            "causes": {
                each.name: _causes(
                    path_causes(inputs.paths[each.id], each.name), range(PATHS_FROM, LAST + 1)
                )
                for each in SCENARIOS
            },
        },
    }


def _emissions(inputs: Inputs) -> dict[str, Json]:
    substances: list[Json] = []
    for each in EMISSIONS:
        rows = inputs.emissions[each.id]
        history = rows["historical"].values
        substances.append(
            {
                "id": each.id,
                "name": each.name,
                "unit": each.unit,
                "note": each.note,
                "history": [
                    significant(history[year] / each.scale)
                    for year in range(FIRST, HISTORY_END + 1)
                ],
                "paths": {
                    path.name: [
                        significant(rows[path.id].values[year] / each.scale) for year in STEPS
                    ]
                    for path in SCENARIOS
                },
            }
        )
    return {
        "source": "rcmip",
        "first": FIRST,
        "historyEnd": HISTORY_END,
        "steps": list[Json](STEPS),
        "substances": substances,
    }


def _warming(inputs: Inputs) -> dict[str, Json]:
    return {
        "source": "ar6Spm4",
        "unit": "°C",
        "baseline": "1850\u20131900",
        "range": "5\u201395%",
        "first": 2081,
        "last": 2100,
        "causes": [{"id": id_, "name": name, "note": note} for id_, name, note in WARMING.values()],
        "paths": {
            path.name: {
                id_: dict(zip(ENDS, map(hundredth, inputs.warming[path.id, theirs]), strict=True))
                for theirs, (id_, _, _) in WARMING.items()
            }
            for path in SCENARIOS
        },
    }


def forcing_parts(inputs: Inputs) -> dict[str, Json]:
    """Return the file the web app reads."""
    return {
        "schemaVersion": 1,
        "sources": ["igcc2025", "ar6AnnexIII", "rcmip", "gidden2019", "ar6Spm4"],
        "credit": f"{IGCC_CREDIT}; {AR6_CREDIT}; {RCMIP_CREDIT}; {EMISSIONS_ORIGIN}; {SPM4_CREDIT}",
        "licence": LICENCE,
        "accessed": "2026-12-25",
        "changes": CHANGES,
        "forcing": _forcing(inputs),
        "emissions": _emissions(inputs),
        "warming": _warming(inputs),
    }


def write_forcing_parts(inputs: Inputs, path: Path) -> int:
    """Write the file; return its size in bytes."""
    text = json.dumps(forcing_parts(inputs), ensure_ascii=False, separators=(",", ":")) + "\n"
    path.parent.mkdir(parents=True, exist_ok=True)
    return path.write_bytes(text.encode())


def fetch_forcing_parts(path: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Bring each pinned file into ``cache`` and write the file from them."""

    def text(source: Download) -> str:
        return cached(source.url, source.sha256, cache).read_text(encoding="utf-8-sig")

    def tables(scenario: str) -> tuple[Table, Table, Table]:
        (found,) = [each for each in SCENARIOS if each.id == scenario]
        best, low, high = (
            read_table(
                text(Download(ar6_url(found, end), AR6_SHA256[scenario, end])),
                "year",
            )
            for end in PERCENTILES
        )
        return best, low, high

    emissions = text(RCMIP_EMISSIONS)
    inputs = Inputs(
        assessed=read_assessed(cached(IGCC.url, IGCC.sha256, cache).read_bytes()),
        paths={each.id: tables(each.id) for each in SCENARIOS},
        emissions={each.id: rcmip_rows(emissions, each.variable) for each in EMISSIONS},
        warming=read_warming(text(SPM4)),
    )
    return write_forcing_parts(inputs, path)
