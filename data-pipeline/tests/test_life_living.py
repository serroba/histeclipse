"""Tests for where an animal's living kinds are recorded today: GBIF's records, in cells."""

import base64
import io
import json
import zipfile

import pytest

from histeclipse_pipeline.life_living import (
    BASIS,
    COLUMNS,
    ENOUGH,
    LICENCES,
    ROWS,
    Download,
    Match,
    authorisation,
    cells_of,
    citation,
    counted,
    genus_key,
    key_of,
    living_file,
    match_url,
    query,
    ready,
    request_body,
    runs,
)

DOWNLOAD: Download = {
    "key": "0001234-261129000000000",
    "doi": "10.15468/dl.abc123",
    "records": 5_000_000,
    "created": "2026-11-29",
}


def table(*rows: str) -> bytes:
    """A download's table as GBIF sends it: a zip of one TSV with its heading."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        archive.writestr("0001234-261129000000000.csv", "genuskey\tr\tc\tn\n" + "".join(rows))
    return out.getvalue()


def test_only_a_name_gbif_holds_exactly_as_a_genus_of_the_class_is_asked_for() -> None:
    held: Match = {"usageKey": 7, "rank": "GENUS", "matchType": "EXACT", "class_": "Aves"}
    assert key_of(held, "Aves") == 7
    # A synonym is asked for by the name GBIF accepts.
    synonym: Match = {**held, "acceptedUsageKey": 9}
    assert key_of(synonym, "Aves") == 9
    assert key_of({**held, "matchType": "FUZZY"}, "Aves") is None
    assert key_of({**held, "rank": "FAMILY"}, "Aves") is None
    # A genus of the name in another class, a crab's Gallus, is not taken.
    assert key_of({**held, "class_": "Malacostraca"}, "Aves") is None
    assert key_of({"matchType": "NONE"}, "Aves") is None


def test_asks_for_a_genus_by_name_in_its_class_and_not_strictly() -> None:
    assert match_url("Menura", "Aves") == (
        "https://api.gbif.org/v1/species/match?name=Menura&rank=GENUS&class=Aves"
    )

    def fetch(url: str) -> bytes:
        known = "Menura" in url
        answer = {
            "usageKey": 5,
            "rank": "GENUS",
            "class": "Aves",
            "matchType": "EXACT" if known else "NONE",
        }
        return json.dumps(answer).encode()

    assert genus_key("Menura", "Aves", fetch) == 5
    assert genus_key("Nosuchbird", "Aves", fetch) is None


def test_the_query_counts_a_classs_genera_by_cell_from_open_records_only() -> None:
    sql = query(212, [9, 3, 9])
    assert sql.startswith("SELECT occurrence.gbif_classification.genuskey, ")
    assert "FLOOR((90 - decimallatitude) / 1.40625) AS r" in sql
    assert "occurrence.gbif_classification.classkey = '212'" in sql
    # Each genus once, in order; quoted, as the backbone's keys are strings.
    assert "occurrence.gbif_classification.genuskey IN ('3', '9')" in sql
    assert "hascoordinate = TRUE AND hasgeospatialissues = FALSE" in sql
    assert f"license IN ('{LICENCES[0]}', '{LICENCES[1]}')" in sql
    assert "CC_BY_NC" not in sql
    assert sql.count("'HUMAN_OBSERVATION'") == 1
    assert all(f"'{basis}'" in sql for basis in BASIS)
    assert "FOSSIL_SPECIMEN" not in sql
    assert "LIVING_SPECIMEN" not in sql
    grouped = "GROUP BY occurrence.gbif_classification.genuskey, FLOOR((90 - decimallatitude)"
    assert grouped in sql
    assert sql.endswith("FLOOR((decimallongitude + 180) / 1.40625)")


def test_asks_for_the_download_as_gbif_documents_it_without_an_email() -> None:
    assert json.loads(request_body("SELECT 1")) == {
        "sendNotification": False,
        "format": "SQL_TSV_ZIP",
        "sql": "SELECT 1",
    }
    signed = authorisation("serroba", "secret")
    assert signed.startswith("Basic ")
    assert base64.b64decode(signed.removeprefix("Basic ")) == b"serroba:secret"


def test_a_download_is_ready_once_it_has_succeeded_and_an_error_if_it_failed() -> None:
    assert ready({"key": "k", "status": "PREPARING"}) is None
    assert ready({"key": "k", "status": "RUNNING"}) is None
    status: dict[str, object] = {
        "key": DOWNLOAD["key"],
        "status": "SUCCEEDED",
        "doi": DOWNLOAD["doi"],
        "totalRecords": DOWNLOAD["records"],
        "created": "2026-11-29T03:04:05.000+00:00",
    }
    assert ready(status) == DOWNLOAD
    with pytest.raises(RuntimeError, match="GBIF download k ended KILLED"):
        _ = ready({"key": "k", "status": "KILLED"})


def test_reads_the_counts_by_genus_and_cell_and_wraps_the_columns_round() -> None:
    found = counted(
        table(
            "3\t0\t0\t5\n",
            "3\t0\t1\t1\n",
            "3\t1.0\t255\t2\n",
            # Longitude 180° exactly falls in column 256: the same cell as 180° W.
            "3\t0\t256\t4\n",
            "9\t127\t10\t8\n",
            # Latitude -90° exactly falls in row 128, off the grid; a record of no genus is passed.
            "9\t128\t0\t50\n",
            "\t5\t5\t99\n",
        )
    )
    assert found == {3: {0: 9, 1: 1, COLUMNS + 255: 2}, 9: {127 * COLUMNS + 10: 8}}
    assert (COLUMNS, ROWS) == (256, 128)


def test_a_genus_keeps_the_cells_with_records_enough() -> None:
    assert cells_of({0: ENOUGH, 1: ENOUGH - 1, 7: 100}) == [0, 7]
    assert cells_of({}) == []


def test_rising_cells_are_written_as_runs_to_pass_over_and_to_take() -> None:
    assert runs([3, 4, 5, 9]) == [3, 3, 3, 1]
    assert runs([0, 1, 300]) == [0, 2, 298, 1]
    assert runs([7]) == [7, 1]
    assert runs([]) == []


def test_a_download_is_cited_as_gbif_asks() -> None:
    assert citation(DOWNLOAD) == (
        "GBIF.org (2026-11-29) GBIF Occurrence Download https://doi.org/10.15468/dl.abc123"
    )


def test_a_groups_file_has_each_recorded_genus_its_cells_its_download_and_an_open_licence() -> None:
    built = living_file("birds", {40: [5, 6, 9], 12: [1], 99: []}, DOWNLOAD, "2026-11-29")
    assert built["schemaVersion"] == 1
    assert built["sources"] == ["gbif"]
    assert isinstance(built["credit"], str)
    assert built["credit"].startswith(citation(DOWNLOAD))
    assert built["licence"] == "CC BY 4.0: counts of records under CC0 1.0 and CC BY 4.0 only"
    assert isinstance(built["changes"], str)
    assert "CC BY-NC" in built["changes"]
    assert built["download"] == dict(DOWNLOAD)
    # By number, rising; a genus with no cell is left out.
    assert built["pbdb"] == [12, 40]
    assert built["runs"] == [[1, 1], [5, 2, 2, 1]]
    assert (built["columns"], built["rows"], built["enough"]) == (COLUMNS, ROWS, ENOUGH)
