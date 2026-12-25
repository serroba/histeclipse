import io
import zipfile
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.forcing_parts import (
    ASSESSED_TO,
    CAUSES,
    EMISSIONS,
    FIRST,
    LAST,
    PATHS_FROM,
    STEPS,
    WARMING,
    Inputs,
    Table,
    assessed_causes,
    forcing_parts,
    hundredth,
    path_causes,
    read_assessed,
    read_table,
    read_warming,
    write_forcing_parts,
)
from histeclipse_pipeline.ssp_pathways import HISTORY_END, SCENARIOS, Row
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

ASSESSED_YEARS = range(FIRST, ASSESSED_TO + 1)
PATH_YEARS = range(PATHS_FROM, LAST + 1)


def flat(years: range, value: float) -> dict[int, float]:
    return dict.fromkeys(years, value)


def assessed(move: float = 0.0) -> Table:
    """Eight causes of 1 W/m² each, the two aerosol effects inside one of them."""
    values = {each.assessed: 1.0 for each in CAUSES} | {
        "aerosol-radiation_interactions": 0.25,
        "aerosol-cloud_interactions": 0.75,
        "total": 8.0,
    }
    return {name: flat(ASSESSED_YEARS, value + move) for name, value in values.items()}


def path(move: float = 0.0) -> Table:
    """Every column of AR6's tables at 0.5 W/m², and their total."""
    columns = {column for each in CAUSES for column in each.paths} - {"total"}
    return {name: flat(PATH_YEARS, 0.5 + move) for name in columns} | {
        "total": flat(PATH_YEARS, 0.5 * len(columns) + move)
    }


def inputs() -> Inputs:
    history = Row("history", flat(range(FIRST, HISTORY_END + 1), 2000.0))
    ahead = Row("model", dict.fromkeys(STEPS, 1000.0))
    return Inputs(
        assessed=(assessed(), assessed(-0.1), assessed(0.1)),
        paths={each.id: (path(), path(-0.1), path(0.1)) for each in SCENARIOS},
        emissions={
            each.id: {"historical": history} | {path.id: ahead for path in SCENARIOS}
            for each in EMISSIONS
        },
        warming={(each.id, group): (1.004, 0.5, 1.5) for each in SCENARIOS for group in WARMING},
    )


def test_reads_every_column_by_year_and_no_bounds() -> None:
    text = "time,timebound_lower,timebound_upper,CO2\n1750.5,1750,1751,0.5\n1751.5,1751,1752,1\n"
    assert read_table(text, "time") == {"CO2": {1750: 0.5, 1751: 1.0}}


def test_reads_the_three_assessed_tables_from_the_zip() -> None:
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        for at, end in enumerate(("best", "p05", "p95")):
            name = f"release/data/base/effective_radiative_forcing/ERF_{end}_aggregates.csv"
            archive.writestr(name, f"\ufefftime,CO2\n2025.5,{at}\n")
            archive.writestr(name.replace("_aggregates", ""), "time,CO2\n2025.5,9\n")
    assert read_assessed(out.getvalue()) == tuple({"CO2": {2025: float(at)}} for at in range(3))


def test_reads_the_figures_warming_without_its_observations() -> None:
    text = "scenario,forcing,p50,p05,p95,,\nssp119,co2,1.08,0.77,1.6,,\nobservations,,1.06,,,,\n"
    assert read_warming(text) == {("ssp119", "co2"): (1.08, 0.77, 1.6)}


def test_a_cause_summed_from_several_has_no_range() -> None:
    made = path_causes((path(), path(-0.1), path(0.1)), "SSP1-1.9")
    assert [name for name, ranged in made.items() if len(ranged) == 1] == [
        "aerosols",
        "minor",
        "natural",
    ]
    assert made["aerosols"][0][2100] == pytest.approx(1.0)
    assert made["minor"][0][2100] == pytest.approx(2.0)
    assert len(made["co2"]) == 3
    assert "total" not in made


def test_every_assessed_cause_has_the_sources_own_range() -> None:
    made = assessed_causes((assessed(), assessed(-0.1), assessed(0.1)))
    assert {len(ranged) for ranged in made.values()} == {3}


def test_refuses_causes_that_do_not_add_up() -> None:
    wrong = assessed() | {"CO2": flat(ASSESSED_YEARS, 1.5)}
    with pytest.raises(ValueError, match=r"assessed forcing 1750: the causes are \+0\.500 W/m²"):
        _ = assessed_causes((wrong, wrong, wrong))


def test_never_writes_minus_zero() -> None:
    assert str(hundredth(-0.001)) == "0.0"


def test_turns_kilotonnes_of_nitrous_oxide_into_megatonnes(tmp_path: Path) -> None:
    target = tmp_path / "made" / "parts.json"
    size = write_forcing_parts(inputs(), target)
    assert size == target.stat().st_size
    written = read_json(target)
    assert breaches("forcing-parts", written) == []
    assert written == forcing_parts(inputs())
    text = target.read_text(encoding="utf-8")
    assert '"unit":"Mt N₂O/yr"' in text
    assert '"SSP1-1.9":[1.0,1.0' in text
    assert '"SSP1-1.9":[1000.0,1000.0' in text
