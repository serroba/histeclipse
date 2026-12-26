import io
import json
import math
import zipfile
from typing import TYPE_CHECKING, cast

import pytest
from openpyxl import Workbook

from histeclipse_pipeline.emission_pathways import (
    AUTHORS,
    CATEGORY,
    CO2,
    CREDIT,
    GROUPS,
    GROUPS_FILE,
    GROUPS_SHEET,
    LAST,
    NET_ZERO,
    RUNS_FILE,
    WARMING,
    Run,
    Sorted,
    read_groups,
    read_runs,
    write_from,
    yearly,
)
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

    from openpyxl.worksheet.worksheet import Worksheet

HEAD = "Model,Scenario,Region,Variable,Unit,2010,2020,2100"
#: Three runs a group: each emits one, two or three gigatonnes a year throughout.
RUNS = [(group.id, size) for group in GROUPS for size in (1, 2, 3)]


def sheet(rows: list[list[object]]) -> bytes:
    book = Workbook()
    made = cast("Worksheet", book.create_sheet(GROUPS_SHEET))
    for row in rows:
        made.append(row)
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def groups() -> bytes:
    rows: list[list[object]] = [["Model", "Scenario", CATEGORY, NET_ZERO]]
    for group, size in RUNS:
        never = group == "C6" or (group == "C3" and size == 3)
        rows.append([group, str(size), group, None if never else 2050 + size])
    return sheet([*rows, ["C5", "1", "C5", 2090]])


def lines() -> list[str]:
    made = [HEAD, f"C5,1,World,{CO2},Mt CO2/yr,,9,9"]
    for group, size in RUNS:
        made.append(f"{group},{size},World,{CO2},Mt CO2/yr,5,{size}000,{size}000")
        made.append(f"{group},{size},World,{WARMING},K,,1.{size},1.{size}")
        made.append(f"{group},{size},World,Population,million,,1,1")
    return made


def archive(path: Path, runs: list[str]) -> Path:
    with zipfile.ZipFile(path, "w") as made:
        made.writestr(GROUPS_FILE, groups())
        made.writestr(RUNS_FILE, "\n".join(runs))
    return path


def test_reads_each_runs_group_and_a_run_that_never_gets_to_net_zero() -> None:
    read = read_groups(groups())
    assert read["C1", "2"] == Sorted("C1", 2052.0)
    assert read["C6", "1"].net_zero == math.inf


def test_fills_in_between_a_runs_years_and_refuses_one_cut_short() -> None:
    values = yearly([2010, 2020, 2030, LAST], ["7", "0", "10", "10"])
    assert values is not None
    assert (len(values), values[5], values[10], values[-1]) == (81, 5.0, 10.0, 10.0)
    assert yearly([2020, 2050, LAST], ["1", "1", ""]) is None
    assert yearly([2020, 2050, LAST], ["", "1", "1"]) is None
    assert yearly([2020, LAST], ["", ""]) is None


def test_reads_only_the_runs_asked_for_and_stops_at_another_unit() -> None:
    wanted: set[Run] = {("C1", "1")}
    read = read_runs(lines(), wanted)
    assert set(read[CO2]) == set(read[WARMING]) == wanted
    with pytest.raises(ValueError, match="is in Gt CO2/yr, not Mt CO2/yr"):
        _ = read_runs([HEAD, f"C1,1,World,{CO2},Gt CO2/yr,,1,1"], wanted)


def test_writes_statistics_of_each_group_and_never_a_run(tmp_path: Path) -> None:
    target = tmp_path / "made" / "pathways.json"
    size = write_from(archive(tmp_path / "db.zip", lines()), target)
    assert size == target.stat().st_size
    written = read_json(target)
    assert breaches("emission-pathways", written) == []
    made = cast("dict[str, list[dict[str, object]]]", written)["groups"]
    assert [each["id"] for each in made] == ["C1", "C2", "C3", "C6"]
    assert [each["runs"] for each in made] == [3, 3, 3, 3]
    # Two gigatonnes a year in the middle run, 81 years of them; the ends lie between the runs.
    added = cast("dict[str, list[int]]", made[0]["added"])
    assert (added["best"][0], added["best"][-1]) == (2, 162)
    assert (added["low"][-1], added["high"][-1]) == (89, 235)
    assert cast("list[float]", made[0]["warming"])[0] == 1.2
    assert [each["netZero"] for each in made] == [
        {"year": 2052, "runs": 3},
        {"year": 2052, "runs": 3},
        {"year": 2052, "runs": 2},
        {"year": None, "runs": 0},
    ]
    assert "Population" not in json.dumps(written)


def test_stops_when_a_run_of_a_group_is_missing(tmp_path: Path) -> None:
    source = archive(tmp_path / "db.zip", lines()[:-3])
    with pytest.raises(ValueError, match="C6: 1 of 3 runs lack their CO₂ or warming"):
        _ = write_from(source, tmp_path / "pathways.json")


def test_credits_every_author_as_the_licence_asks() -> None:
    assert len(AUTHORS.split(", ")) == 41
    assert "et al" not in AUTHORS
    for words in ("doi:10.5281/zenodo.5886911", "ar6", "version 1.1", "© IIASA 2022"):
        assert words in CREDIT
