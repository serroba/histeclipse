import csv
import io
import zipfile
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.overshoot import (
    FAR,
    LOWER,
    MODELS,
    WARMTH_FILE,
    WARMTH_VARIABLE,
    YEARS,
    read_sea,
    read_warming,
    write_overshoot,
)
from histeclipse_pipeline.ssp_pathways import CONCENTRATION_VARIABLE
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

SPAN = range(1850, 2306)
DATES = [f"{year}-01-01 00:00:00" for year in SPAN]
PATHS = (FAR.id, LOWER.id)


def table(rows: list[list[object]]) -> str:
    out = io.StringIO()
    csv.writer(out).writerows(rows)
    return out.getvalue()


def sea(skip: int = 1, unit: str = "m") -> str:
    """Each model's sea: a metre a century from 2000, more on the far path, a year in ``skip``."""
    rows: list[list[object]] = [
        ["model", "percentile", "region", "scenario", "unit", "variable", *DATES]
    ]
    names = [*MODELS, *(own for own in MODELS.values() if own not in (None, "MAGICC"))]
    for number, model in enumerate(names):
        for path in PATHS:
            for percentile, add in (("17", -0.1), ("50", 0.0), ("83", 0.2)):
                more = 0.01 * (number + 1) if path == FAR.id else 0.0
                values = [
                    (year - 2000) / 100 + add + more if (year - 2000) % skip == 0 else ""
                    for year in SPAN
                ]
                rows.append([model, percentile, "World", path, unit, "total", *values])
        rows.append([model, "50", "World", FAR.id, "m", "glaciers", *([9] * len(SPAN))])
        rows.append([model, "50", "World", "ssp585", "m", "total", *([9] * len(SPAN))])
    short = [1 if year <= 2100 else "" for year in SPAN]
    rows.append(["FACTS_1e", "50", "World", FAR.id, "m", "total", *short])
    return table(rows)


def warming() -> str:
    """Three runs a path, each half a degree above its own past from 1901 on."""
    rows: list[list[object]] = [["", "ensemble_member", "scenario", "variable", *DATES]]
    for path in (*PATHS, "ssp585"):
        for run in range(3):
            values = [run if year <= 1900 else run + 0.5 * (run + 1) for year in SPAN]
            rows.append([run, run, path, WARMTH_VARIABLE, *values])
            rows.append([run, run, path, "Heat Content|Ocean", *([7] * len(SPAN))])
    return table(rows)


def co2() -> str:
    years = [str(year) for year in SPAN]
    rows: list[list[object]] = [["Model", "Scenario", "Region", "Variable", *years]]
    for path, amount in ((FAR.id, 500.4), (LOWER.id, 400.0)):
        rows.append(["M", path, "World", CONCENTRATION_VARIABLE, *([amount] * len(SPAN))])
    return table(rows)


def made(folder: Path, seas: str) -> dict[str, object]:
    rises, archive, target = folder / "sea.csv", folder / "warmth.zip", folder / "out" / "made.json"
    _ = rises.write_text(seas, encoding="utf-8")
    with zipfile.ZipFile(archive, "w") as file:
        file.writestr(WARMTH_FILE, warming())
    size = write_overshoot(rises, archive, co2(), target)
    assert size == target.stat().st_size
    written = read_json(target)
    assert breaches("overshoot", written) == []
    return cast("dict[str, object]", written)


def test_sets_each_run_against_its_own_past() -> None:
    runs = read_warming(io.StringIO(warming()), PATHS)
    assert set(runs) == set(PATHS)
    assert [run[0] for run in runs[FAR.id]] == [0.5, 1.0, 1.5]


def test_leaves_out_a_model_that_stops_early_and_every_other_part_and_path() -> None:
    read = read_sea(io.StringIO(sea()))
    assert not [key for key in read if key[0] == "FACTS_1e" or key[2] not in PATHS]
    assert read["MAGICC", "50", LOWER.id][0] == pytest.approx(0.1)
    with pytest.raises(ValueError, match="BRICK_MAGICC is in cm, not m"):
        _ = read_sea(io.StringIO(sea(unit="cm")))


def test_a_model_with_a_year_in_ten_counts_every_year() -> None:
    every, tenth = (read_sea(io.StringIO(sea(skip))) for skip in (1, 10))
    for key, values in every.items():
        assert tenth[key] == pytest.approx(values)


def test_writes_the_middle_the_range_and_the_gap(tmp_path: Path) -> None:
    written = made(tmp_path, sea())
    assert (written["runs"], written["models"]) == (3, 10)
    paths = cast("dict[str, dict[str, dict[str, list[float]]]]", written["paths"])
    far, lower = paths["far"], paths["lower"]
    assert len(far["sea"]["best"]) == len(YEARS)
    assert (lower["warming"]["low"][0], lower["warming"]["best"][0]) == (0.55, 1.0)
    # The ten are 1 to 10 cm higher on the far path, 5.5 cm on average.
    assert (lower["sea"]["best"][-1], far["sea"]["best"][-1]) == (3.0, 3.055)
    assert (lower["sea"]["low"][-1], far["sea"]["high"][-1]) == (2.9, 3.3)
    gap = cast("dict[str, dict[str, list[float]]]", written["gap"])
    assert (gap["shared"]["low"][-1], gap["shared"]["high"][-1]) == (0.01, 0.1)
    assert (gap["own"]["low"][-1], gap["own"]["high"][-1]) == (0.07, 0.18)
    assert cast("dict[str, list[int]]", far)["co2"][0] == 500
