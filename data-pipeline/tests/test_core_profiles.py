"""Tests for the five cores' measured lead-210 and caesium-137 profiles (#1657)."""

import datetime as dt
import hashlib
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline import core_profiles
from histeclipse_pipeline.core_profiles import (
    ALEXANDRIN_TABLE_1,
    BLACK_CORE_14,
    MILZER_MC99_1,
    el_bibane,
    pangaea_rows,
    profiles,
    profiles_file,
    saint_andre,
    write_profiles,
)
from tests.contracts import breaches
from tests.json_values import json_round_trip, read_json

if TYPE_CHECKING:
    from pathlib import Path

SAINT = (
    "/* DATA DESCRIPTION:\nCitation:\tSabatier\n*/\n"
    "Depth sed [m]\t210Pb [Bq/kg]\t210Pb std dev [±]\t226Ra [Bq/kg]\t226Ra std dev [±]\t"
    "137Cs [Bq/kg]\t137Cs std dev [±]\t241Am [Bq/kg]\t241Am std dev [±]\n"
    "0.005\t124.0\t3.0\t8.3\t0.3\t6.0\t0.3\t0.00\t0.10\n"
    "0.580\t18.4\t1.9\t18.7\t0.3\t0.0\t0.0\t0.32\t0.17\n"
)
BIBANE = (
    "/* DATA DESCRIPTION:\n*/\n"
    "Depth sed [m]\t226Ra [dpm/g]\t226Ra std dev [±]\t210Pb [Bq/kg]\t210Pb std dev [±]\t"
    "137Cs [Bq/kg]\t137Cs std dev [±]\n"
    "0.18\t0.582\t0.008\t8.877\t1.103\t2.375\t0.115\n"
    "0.40\t0.659\t0.011\t1.058\t1.476\t\t\n"
)


def test_a_pangaea_text_is_read_by_column_after_its_description() -> None:
    rows = pangaea_rows(BIBANE)
    assert rows[0]["210Pb [Bq/kg]"] == "8.877"
    assert len(rows) == 2


def test_saint_andre_s_excess_is_total_lead_less_radium_errors_in_quadrature() -> None:
    assert saint_andre(SAINT) == (
        (0.5, 115.7, 3.0, 6.0, 0.3),
        # At the bottom the two match: no excess left, and a little below from counting.
        (58.0, -0.3, 1.9, 0.0, 0.0),
    )


def test_el_bibane_s_lead_is_kept_as_its_table_gives_it_without_radium() -> None:
    assert el_bibane(BIBANE) == (
        (18.0, 8.877, 1.103, 2.375, 0.115),
        (40.0, 1.058, 1.476, None, None),
    )


def test_the_typed_tables_climb_down_their_cores_with_activities_that_are_measurements() -> None:
    for table in (MILZER_MC99_1, BLACK_CORE_14, ALEXANDRIN_TABLE_1):
        depths = [row[0] for row in table]
        assert depths == sorted(depths)
        assert all(row[1] is not None and row[1] > 0 for row in table)
    assert len(MILZER_MC99_1) == 17
    assert len(BLACK_CORE_14) == 16
    assert all(row[2] is None and row[4] is None for row in ALEXANDRIN_TABLE_1)


def test_the_file_matches_each_profile_to_its_core_and_keeps_its_contract() -> None:
    data = profiles_file(profiles(SAINT, BIBANE), "2026-12-13")
    assert breaches("core-profiles", data) == []
    assert data["sources"] == [
        "affouriBl1210",
        "alexandrin2018",
        "black2014",
        "milzer2014",
        "sabatierSan11p1",
    ]
    found = data["profiles"]
    assert isinstance(found, list)
    named = {(p["core"], p["excess"]) for p in found if isinstance(p, dict)}
    assert named == {
        ("Trondheimsfjord", "given"),
        ("Lake Saint Andrée", "computed"),
        ("El Bibane Lagoon", "as labelled"),
        ("core 14", "given"),
        ("Lake Donguz-Orun", "given"),
    }


def test_the_file_is_written_from_the_pinned_tables(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        core_profiles, "SAINT_ANDRE_SHA256", hashlib.sha256(SAINT.encode()).hexdigest()
    )
    monkeypatch.setattr(
        core_profiles, "EL_BIBANE_SHA256", hashlib.sha256(BIBANE.encode()).hexdigest()
    )
    bodies = {
        core_profiles.SAINT_ANDRE_URL: SAINT.encode(),
        core_profiles.EL_BIBANE_URL: BIBANE.encode(),
    }
    out = tmp_path / "core-profiles.json"
    assert write_profiles(out, bodies.__getitem__, dt.date(2026, 12, 13)) == 5
    expected = profiles_file(profiles(SAINT, BIBANE), "2026-12-13")
    assert read_json(out) == json_round_trip(expected)


def test_a_changed_table_is_refused(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_profiles(tmp_path / "out.json", lambda _url: b"changed")
