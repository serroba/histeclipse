"""Tests for the world's dams and the room for water behind them (#2081)."""

import csv
import io
import json
import zipfile
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.dams import (
    FIRST,
    LAST,
    NAMED,
    Dam,
    Row,
    build,
    dam_of,
    dams_file,
    known_as,
    named_in,
    read_rows,
    world_file,
)

if TYPE_CHECKING:
    from collections.abc import Sequence
    from pathlib import Path


def _row(**given: str) -> Row:
    return {
        "GDW_ID": "1",
        "DAM_NAME": "Hoover",
        "COUNTRY": "United States",
        "SEC_CNTRY": "",
        "RIVER": "Colorado River",
        "TIMELINE": "",
        "LAKE_CTRL": "",
        "YEAR_DAM": "1935",
        "PRE_YEAR": "-99",
        "REM_YEAR": "-99",
        "DAM_HGT_M": "223",
        "CAP_MCM": "36700.0",
        "MAIN_USE": "Water supply",
        "LAT_RIV": "36.0156",
        "LONG_RIV": "-114.7377",
        **given,
    }


def _dams(rows: Sequence[Row]) -> list[Dam]:
    return [dam for dam in map(dam_of, rows) if dam is not None]


def test_a_dam_stands_from_the_year_it_was_built() -> None:
    """-99 is the database's word for nothing, never a year or a size."""
    dam = dam_of(_row(DAM_HGT_M="-99", CAP_MCM="-99"))
    assert dam is not None
    assert (dam.built, dam.by, dam.gone, dam.water) == (1935, None, None, None)
    assert [dam.stands(year) for year in (1934, 1935, LAST)] == [False, True, True]


def test_a_year_it_stood_by_is_kept_apart_from_one_it_was_built_in() -> None:
    """'Built before 1985' says it was there in 1985 and no more; no year says nothing."""
    by = dam_of(_row(YEAR_DAM="-99", PRE_YEAR="1985"))
    none = dam_of(_row(YEAR_DAM="-99"))
    assert by is not None
    assert none is not None
    assert (by.built, by.by, by.since) == (None, 1985, 1985)
    assert none.since is None
    assert not none.stands(LAST)


def test_dams_never_finished_or_gone_in_an_unknown_year_are_left_out() -> None:
    """Planned, being built, and Vajont, whose lake failed as it filled, in no year given."""
    for timeline in ("Planned", "Under construction", "Destroyed"):
        assert dam_of(_row(TIMELINE=timeline)) is None
    assert dam_of(_row(GDW_ID="6073", DAM_NAME="Rogun")) is None


def test_a_dam_goes_in_the_year_it_was_removed_or_destroyed() -> None:
    """The database's own year, and the two added here: El Guapo's and Kakhovka's."""
    removed = dam_of(_row(REM_YEAR="2002"))
    guapo = dam_of(_row(GDW_ID="5719", TIMELINE="Destroyed", YEAR_DAM="1978"))
    kakhovka = dam_of(_row(GDW_ID="54", YEAR_DAM="1955"))
    assert removed is not None
    assert guapo is not None
    assert kakhovka is not None
    assert [removed.stands(year) for year in (2001, 2002)] == [True, False]
    assert guapo.gone == 1999
    assert [kakhovka.stands(year) for year in (2022, 2023)] == [True, False]


def test_a_barrages_flow_is_not_taken_for_room() -> None:
    """Farakka's figure is the water it turns aside in a year."""
    farakka = dam_of(_row(GDW_ID="7336", DAM_NAME="Farakka", CAP_MCM="35730"))
    assert farakka is not None
    assert farakka.water is None


def test_the_largest_of_any_year_have_names() -> None:
    """A small dam that was among the largest of its day is named; a nameless one never is."""
    early = [_row(YEAR_DAM="1800", CAP_MCM="1")]
    late = [_row(YEAR_DAM="1950", CAP_MCM=str(100 - i)) for i in range(NAMED + 1)]
    nameless = [_row(DAM_NAME="", CAP_MCM="50000")]
    dams = sorted(_dams([*early, *late, *nameless]), key=lambda dam: -(dam.water or 0))
    named = [dams[i] for i in named_in(dams)]
    assert [dam.water for dam in named] == [100 - i for i in range(NAMED)] + [1]


def test_names_are_written_alike() -> None:
    """The database ends some with 'Dam' and not others, and writes a few in capitals."""
    assert known_as("Hoover") == "Hoover"
    assert known_as("Fort Peck Dam") == "Fort Peck"
    assert known_as("Akosombo Main Dam") == "Akosombo"
    assert known_as("High Aswan Dam") == "Aswan High Dam"
    assert known_as("Upper Dam") == "Upper Dam"
    assert known_as("Songo Lock Dam") == "Songo Lock Dam"
    assert known_as("WEST BRANCH ST. CROIX RIVER") == "West Branch St. Croix River"


def test_the_file_keeps_dated_by_and_undated_apart() -> None:
    """The largest first, room to a tenth where it is small, and who is gone by place."""
    rows = [
        _row(CAP_MCM="3.14"),
        _row(CAP_MCM="0.01", REM_YEAR="2002"),
        _row(DAM_NAME="SYSLADOBSIS LAKE", SEC_CNTRY="Canada; Mexico", RIVER="OS", DAM_HGT_M="-99"),
        _row(YEAR_DAM="-99", PRE_YEAR="1985"),
        _row(YEAR_DAM="-99", CAP_MCM="-99"),
    ]
    made = dams_file(_dams(rows), left_out=2)
    assert made["dated"] == [
        [36.02, -114.74, 1935, 36700],
        [36.02, -114.74, 1935, 3.1],
        [36.02, -114.74, 1935, 0.1],
    ]
    assert made["standingBy"] == [[36.02, -114.74, 1985, 36700]]
    assert made["undated"] == [[36.02, -114.74, None]]
    assert made["gone"] == [[2, 2002]]
    named = cast("list[dict[str, object]]", made["named"])
    assert named[0] == {
        "dam": 0,
        "name": "Sysladobsis Lake",
        "countries": ["United States", "Canada", "Mexico"],
        "river": None,
        "height": None,
        "use": "Water supply",
        "lake": False,
    }
    assert "2 dams never finished" in cast("str", made["changes"])


def test_the_world_adds_up_what_stands_each_year() -> None:
    """The undated are counted beside the years, never in them."""
    rows = [
        _row(),
        _row(YEAR_DAM="1960", REM_YEAR="2000", CAP_MCM="10000"),
        _row(YEAR_DAM="-99", CAP_MCM="2000"),
    ]
    made = world_file(_dams(rows))
    room = cast("list[int]", made["room"])
    dams = cast("list[int]", made["dams"])
    assert len(room) == len(dams) == LAST - FIRST + 1
    assert [room[year - FIRST] for year in (1934, 1935, 1960, 2000)] == [0, 37, 47, 37]
    assert [dams[year - FIRST] for year in (1934, 1935, 1960, 2000)] == [0, 1, 2, 1]
    assert made["undated"] == {"dams": 1, "room": 2}


def _archive(name: str, rows: Sequence[Row]) -> bytes:
    table = io.StringIO()
    writer = csv.DictWriter(table, fieldnames=list(_row()))
    writer.writeheader()
    writer.writerows(rows)
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        archive.writestr(name, table.getvalue())
    return out.getvalue()


def test_both_files_are_written_from_the_archive(tmp_path: Path) -> None:
    """Dams left out are counted neither in the file nor in what the command says."""
    data = _archive("GDW/GDW_barriers_v1_0.txt", [_row(), _row(TIMELINE="Planned")])
    world = tmp_path / "site" / "dams-world.json"
    assert build(data, tmp_path / "stage", world) == 1
    made = cast("dict[str, object]", json.loads((tmp_path / "stage" / "dams.json").read_text()))
    assert made["dated"] == [[36.02, -114.74, 1935, 36700]]
    assert cast("dict[str, object]", json.loads(world.read_text()))["last"] == LAST


def test_an_archive_without_the_table_is_refused() -> None:
    """A changed archive is an error, never an empty map."""
    with pytest.raises(ValueError, match="no table of barriers"):
        _ = read_rows(_archive("GDW/readme.txt", []))
