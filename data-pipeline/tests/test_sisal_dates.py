"""Tests for the uranium-thorium measurements behind the caves' dates (SISALv3, #1656)."""

import datetime as dt
import hashlib
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline import sisal
from histeclipse_pipeline.sisal import caves, caves_file, read_tables
from histeclipse_pipeline.sisal_dates import (
    age_of,
    cave_dates_file,
    date_row,
    ingrown,
    uth_dates,
    write_caves_and_dates,
)
from tests.contracts import breaches
from tests.json_values import json_round_trip, read_json
from tests.test_sisal import TABLES, _archive  # pyright: ignore[reportPrivateUsage]

if TYPE_CHECKING:
    from pathlib import Path


def _row(**fields: str) -> dict[str, str]:
    """A dating row with every field the dates read, unknown unless given."""
    row = {
        "entity_id": "11",
        "date_type": "MC-ICP-MS U/Th",
        "date_used": "yes",
        "corr_age": "NA",
        "corr_age_uncert_pos": "NA",
        "corr_age_uncert_neg": "NA",
        "uncorr_age": "NA",
        "230Th_238U_activity": "NA",
        "230Th_238U_activity_uncertainty": "NA",
        "234U_238U_activity": "NA",
        "234U_238U_activity_uncertainty": "NA",
    }
    return {**row, **fields}


def test_thorium_230_grows_in_towards_equilibrium_and_gives_back_its_age() -> None:
    assert ingrown(0, 1) == 0
    assert ingrown(75_584, 1) == pytest.approx(0.5)
    assert ingrown(2_000_000, 1) == pytest.approx(1, abs=1e-6)
    # Uranium-234 to spare makes more thorium-230, sooner.
    assert ingrown(10_000, 1.5) > ingrown(10_000, 1)
    found = age_of(ingrown(12_345, 1.2), 1.2)
    assert found == pytest.approx(12_345, abs=0.5)
    assert age_of(5, 1) is None
    assert age_of(-0.1, 1) is None


def test_a_date_keeps_its_ratios_only_where_they_give_its_uncorrected_age() -> None:
    th230 = ingrown(15_000, 1.1)
    good = _row(
        corr_age="14800",
        corr_age_uncert_pos="60",
        corr_age_uncert_neg="80",
        uncorr_age="15000",
        **{
            "230Th_238U_activity": str(th230),
            "230Th_238U_activity_uncertainty": "0.0012",
            "234U_238U_activity": "1.1",
            "234U_238U_activity_uncertainty": "0.002",
        },
    )
    assert date_row(good) == [14800, 80, 15000, round(th230, 6), 0.0012, 1.1, 0.002]
    # 234U entered as a per-mil delta: the ratios give another age, so they are left out.
    delta = {**good, "234U_238U_activity": "100"}
    assert date_row(delta) == [14800, 80, 15000, None, None, None, None]
    assert date_row(_row(corr_age="900")) == [900, None, None, None, None, None, None]
    assert date_row(_row()) is None


def test_each_speleothem_keeps_its_uth_dates_used_else_those_not_ruled_out() -> None:
    dating = [
        _row(corr_age="5000"),
        _row(corr_age="1000"),
        _row(corr_age="3000", date_used="no"),
        _row(corr_age="2000", date_type="C14"),
        _row(entity_id="12", corr_age="64000", date_used="unknown"),
        _row(entity_id="99", corr_age="10"),
    ]
    dates = uth_dates(dating, {"11", "12"})
    assert [row[0] for row in dates["11"]] == [1000, 5000]
    assert [row[0] for row in dates["12"]] == [64000]
    assert "99" not in dates


def test_the_file_keeps_its_contract() -> None:
    tables = read_tables(_archive())
    data = cave_dates_file(caves(tables), tables["dating"], "2026-12-13")
    assert breaches("cave-dates", data) == []
    assert data["sources"] == ["sisal"]
    assert data["speleothems"] == {
        "11": [
            [1000, None, None, None, None, None, None],
            [5000, None, None, None, None, None, None],
        ],
        "12": [[64000, None, None, None, None, None, None]],
    }


def test_both_files_are_written_from_the_pinned_archive_or_a_copy_of_it(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    archive = _archive()
    monkeypatch.setattr(sisal, "ZIP_SHA256", hashlib.sha256(archive).hexdigest())
    out = tmp_path / "caves.json"
    assert write_caves_and_dates(out, lambda _url: archive, today=dt.date(2026, 12, 13)) == (1, 2)
    tables = read_tables(archive)
    assert read_json(out) == json_round_trip(caves_file(caves(tables), "2026-12-13"))
    expected = cave_dates_file(caves(tables), tables["dating"], "2026-12-13")
    assert read_json(tmp_path / "cave-dates.json") == json_round_trip(expected)
    copy = tmp_path / "sisal.zip"
    _ = copy.write_bytes(archive)
    assert write_caves_and_dates(tmp_path / "again.json", source=copy) == (1, 2)


def test_a_changed_archive_is_refused(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_caves_and_dates(tmp_path / "caves.json", lambda _url: b"changed")


def test_the_fixture_still_has_the_tables_the_dates_need() -> None:
    assert {"dating", "entity"} <= TABLES.keys()
