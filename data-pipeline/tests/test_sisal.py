"""Tests for the caves' dated speleothems (SISALv3)."""

import csv
import datetime as dt
import hashlib
import io
import zipfile
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline import sisal
from histeclipse_pipeline.sisal import caves, caves_file, clock_counts, read_tables, write_caves
from tests.contracts import breaches
from tests.json_values import json_round_trip, read_json

if TYPE_CHECKING:
    from pathlib import Path

TABLES: dict[str, list[dict[str, str]]] = {
    "site": [
        {
            "site_id": "1",
            "site_name": " Bittoo cave ",
            "latitude": "30.7903",
            "longitude": "77.7764",
        },
        {"site_id": "2", "site_name": "Only unpublished", "latitude": "1", "longitude": "2"},
        {"site_id": "3", "site_name": "Nothing kept", "latitude": "3", "longitude": "4"},
    ],
    "entity": [
        # Current, published, with an age model: kept.
        {
            "site_id": "1",
            "entity_id": "11",
            "entity_name": "BT-1",
            "entity_status": "current",
            "speleothem_type": "stalagmite",
        },
        # Partly modified, published, no age model: its span from its dates.
        {
            "site_id": "1",
            "entity_id": "12",
            "entity_name": "BT-2",
            "entity_status": "current partially modified",
            "speleothem_type": "flowstone",
        },
        # Superseded: left out.
        {
            "site_id": "1",
            "entity_id": "13",
            "entity_name": "BT-old",
            "entity_status": "superseded",
            "speleothem_type": "stalagmite",
        },
        # Unpublished only: left out.
        {
            "site_id": "2",
            "entity_id": "21",
            "entity_name": "U-1",
            "entity_status": "current",
            "speleothem_type": "stalagmite",
        },
        # Published but with neither age model nor dates: left out.
        {
            "site_id": "3",
            "entity_id": "31",
            "entity_name": "N-1",
            "entity_status": "current",
            "speleothem_type": "stalagmite",
        },
    ],
    "dating": [
        {"entity_id": "11", "date_type": "MC-ICP-MS U/Th", "date_used": "yes", "corr_age": "1000"},
        {"entity_id": "11", "date_type": "TIMS", "date_used": "yes", "corr_age": "5000"},
        {"entity_id": "11", "date_type": "C14", "date_used": "no", "corr_age": "NA"},
        {"entity_id": "11", "date_type": "Event; hiatus", "date_used": "yes", "corr_age": "NA"},
        {
            "entity_id": "12",
            "date_type": "U/Th unspecified",
            "date_used": "unknown",
            "corr_age": "64000",
        },
        {"entity_id": "12", "date_type": "C14", "date_used": "unknown", "corr_age": "20000"},
        {"entity_id": "12", "date_type": "Alpha U/Th", "date_used": "no", "corr_age": "900000"},
        {"entity_id": "21", "date_type": "TIMS", "date_used": "yes", "corr_age": "100"},
    ],
    "sample": [
        {"entity_id": "11", "sample_id": "1"},
        {"entity_id": "11", "sample_id": "2"},
        {"entity_id": "11", "sample_id": "3"},
    ],
    "original_chronology": [
        {"sample_id": "1", "interp_age": "-50.4"},
        {"sample_id": "2", "interp_age": "5200.6"},
        {"sample_id": "3", "interp_age": "NA"},
    ],
    "entity_link_reference": [
        {"entity_id": "11", "ref_id": "1"},
        {"entity_id": "12", "ref_id": "1"},
        {"entity_id": "12", "ref_id": "2"},
        {"entity_id": "13", "ref_id": "1"},
        {"entity_id": "21", "ref_id": "3"},
        {"entity_id": "31", "ref_id": "2"},
    ],
    "reference": [
        {
            "ref_id": "1",
            "citation": " Kathayat, G. et al.: Sci. Rep., 2016. ",
            "publication_DOI": "10.1038/srep24374",
        },
        {"ref_id": "2", "citation": "A thesis, 2010.", "publication_DOI": "NA"},
        {"ref_id": "3", "citation": "D. Genty, unpublished", "publication_DOI": "unpublished"},
    ],
}


def _archive() -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as files:
        for name, rows in TABLES.items():
            text = io.StringIO()
            writer = csv.DictWriter(text, fieldnames=list(rows[0].keys()))
            writer.writeheader()
            writer.writerows(rows)
            files.writestr(f"{sisal.FOLDER}{name}.csv", text.getvalue())
    return buffer.getvalue()


def test_a_speleothem_is_dated_by_the_clocks_used_else_by_those_not_ruled_out() -> None:
    counts = clock_counts(TABLES["dating"])
    assert counts["11"] == {"u-th": 2}
    assert counts["12"] == {"u-th": 1, "radiocarbon": 1}
    assert counts["21"] == {"u-th": 1}


def test_caves_keep_current_published_speleothems_with_their_spans_and_references() -> None:
    found = caves(read_tables(_archive()))
    assert [cave.name for cave in found] == ["Bittoo cave"]
    [bittoo] = found
    assert [(s.name, s.kind, s.youngest, s.oldest, s.dates) for s in bittoo.speleothems] == [
        # The oldest first; BT-2's span from its dates, its rejected one aside.
        ("BT-2", "flowstone", 20000, 64000, {"radiocarbon": 1, "u-th": 1}),
        ("BT-1", "stalagmite", -50, 5201, {"u-th": 2}),
    ]
    assert bittoo.references == [
        ("Kathayat, G. et al.: Sci. Rep., 2016.", "10.1038/srep24374"),
        ("A thesis, 2010.", None),
    ]


def test_the_file_keeps_its_contract() -> None:
    data = caves_file(caves(read_tables(_archive())), "2026-12-12")
    assert breaches("caves", data) == []
    assert data["sources"] == ["sisal"]
    assert data["licence"] == "CC BY 4.0"


def test_the_file_is_written_from_the_pinned_archive(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    archive = _archive()
    monkeypatch.setattr(sisal, "ZIP_SHA256", hashlib.sha256(archive).hexdigest())
    out = tmp_path / "caves.json"
    assert write_caves(out, lambda _url: archive, dt.date(2026, 12, 12)) == 1
    expected = caves_file(caves(read_tables(archive)), "2026-12-12")
    assert read_json(out) == json_round_trip(expected)


def test_a_changed_archive_is_refused(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_caves(tmp_path / "caves.json", lambda _url: b"changed")
