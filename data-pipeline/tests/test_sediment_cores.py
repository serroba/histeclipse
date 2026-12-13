"""Tests for the sediment cores dated by lead-210 and caesium-137 ([Foucher et al.](doi:10.5194/essd-13-4951-2021) 2021)."""

import datetime as dt
import hashlib
import io
import zipfile
from typing import TYPE_CHECKING

import openpyxl
import pytest

from histeclipse_pipeline import sediment_cores
from histeclipse_pipeline.sediment_cores import (
    cored_year,
    cores_file,
    models_of,
    number,
    read_cores,
    write_cores,
)
from tests.contracts import breaches
from tests.json_values import json_round_trip, read_json

if TYPE_CHECKING:
    from pathlib import Path

WIDTH = 88


def row(**cells: object) -> list[object]:
    """One database row, its cells set by column number (`c8=39.7`)."""
    values: list[object] = [None] * WIDTH
    for key, value in cells.items():
        values[int(key[1:])] = value
    return values


def sheet() -> bytes:
    """A small database sheet: three header rows, then a core of each kind."""
    book = openpyxl.Workbook()
    database = book.active
    assert database is not None
    database.title = "database"
    names: list[object] = [None] * WIDTH
    names[59] = "Sellafield (UK)"
    names[60] = "Oak Ridge National Laboratory (USA)"
    for header in ([None] * WIDTH, [None] * WIDTH, names):
        database.append(header)
    # Given coordinates, a year, peaks, events, a release, models and a rate in cm a year.
    database.append(
        row(
            c0=" Lake  Butrint ",
            c1="Morellon et al 2016",
            c2="10.1016/j.quascirev.2015.10.043",
            c3="Quaternary Science Reviews",
            c4=2016,
            c8=39.784928,
            c9="20.035053",
            c10=1,
            c11=2012,
            c14="Lacustrine",
            c39="1.5",
            c41=10.5,
            c43="15.5",
            c44="5 to 10",
            c46="0.22",
            c47="cm/yr",
            c49="CRS, CIC, crs",
            c55=1,
            c56=1,
            c57=1,
            c59=1,
        )
    )
    # Estimated coordinates, a span of years, a rate in g/cm2/yr, an unknown setting.
    database.append(
        row(
            c0="Ise Bay, core M1.5",
            c1="Lu and Matsumoto 2005",
            c4=2005,
            c8=34.7566667,
            c9=136.745833,
            c10=0,
            c11="1993-95",
            c14="Somewhere else",
            c46=0.1,
            c47="g/cm²/yr",
            c56="No peak, but influence mentioned",
        )
    )
    # No place, no name, and a place off the Earth: left out.
    database.append(row(c0="Upper Rhone", c8="n/a", c9="n/a"))
    database.append(row(c8=24.5, c9=102.9))
    database.append(row(c0="Nowhere", c8=95, c9=10))
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def archive() -> bytes:
    """The database as PANGAEA serves it: the sheet in a zip."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as zipped:
        zipped.writestr(sediment_cores.SHEET, sheet())
    return out.getvalue()


def test_a_cell_reads_as_one_number_or_none() -> None:
    assert number(2) == 2.0
    assert number(" 0.22 ") == 0.22
    assert number("8.5-12.5") is None
    assert number(value=True) is None
    assert number(None) is None


def test_a_core_was_taken_in_a_year_or_the_last_of_a_span() -> None:
    assert cored_year(2012) == 2012
    assert cored_year("1993-95") == 1995
    assert cored_year("2010-2014") == 2014
    assert cored_year("?") is None
    assert cored_year(1900) is None
    assert cored_year(None) is None


def test_age_models_are_their_abbreviations_each_once() -> None:
    assert models_of("CRS, CIC, crs") == ["CRS", "CIC"]
    assert models_of("CFCS,  CF") == ["CFCS", "CF"]
    assert models_of(None) == []
    assert models_of("constant rate") == []


def test_cores_keep_their_place_markers_and_study() -> None:
    butrint, ise = read_cores(sheet())
    assert butrint.name == "Lake Butrint"
    assert (butrint.latitude, butrint.longitude, butrint.estimated) == (39.784928, 20.035053, False)
    assert (butrint.cored, butrint.setting) == (2012, "lake")
    assert butrint.peaks == {"2011": 1.5, "1986": 10.5, "1963": 15.5}
    assert butrint.events == [1963, 1986, 2011]
    assert butrint.releases == ["Sellafield (UK)"]
    assert butrint.models == ["CRS", "CIC"]
    assert butrint.rate == 0.22
    assert butrint.paper.doi == "10.1016/j.quascirev.2015.10.043"
    assert (ise.estimated, ise.cored, ise.setting, ise.rate, ise.events) == (
        True,
        1995,
        None,
        None,
        [],
    )
    assert ise.paper.doi is None


def test_the_file_keeps_its_contract_and_cites_both_dois() -> None:
    data = cores_file(read_cores(sheet()), "2026-12-12")
    assert breaches("cores", data) == []
    assert "doi:10.5194/essd-13-4951-2021" in str(data["credit"])
    assert "doi:10.1594/PANGAEA.931493" in str(data["credit"])
    assert data["papers"] == [
        {"authors": "Lu and Matsumoto 2005", "doi": None, "journal": None, "year": 2005},
        {
            "authors": "Morellon et al 2016",
            "doi": "10.1016/j.quascirev.2015.10.043",
            "journal": "Quaternary Science Reviews",
            "year": 2016,
        },
    ]


def test_the_file_is_written_from_the_pinned_archive_or_a_copy_fetched_by_hand(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    body = archive()
    monkeypatch.setattr(sediment_cores, "ZIP_SHA256", hashlib.sha256(body).hexdigest())
    out = tmp_path / "cores.json"
    today = dt.date(2026, 12, 12)
    assert write_cores(out, download=lambda _: body, today=today) == 2
    expected = cores_file(read_cores(sheet()), "2026-12-12")
    assert read_json(out) == json_round_trip(expected)
    copy = tmp_path / "copy.zip"
    _ = copy.write_bytes(body)
    again = tmp_path / "again.json"
    assert write_cores(again, source=copy, today=today) == 2
    assert read_json(again) == read_json(out)


def test_a_changed_archive_is_refused(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_cores(tmp_path / "cores.json", download=lambda _: b"not the archive")
