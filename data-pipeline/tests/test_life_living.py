"""Tests for where an animal's living kinds are recorded today: GBIF's records, in cells."""

import json

import pytest

from histeclipse_pipeline.life_living import (
    BASIS,
    COLUMNS,
    ENOUGH,
    GROUPS,
    ROWS,
    Snapshot,
    accepted_name,
    cells_of,
    citation,
    counts_by_genus,
    genus_cells,
    latest_snapshot,
    listing_url,
    living_file,
    living_genera,
    query,
    runs,
    snapshot_of,
)

SNAPSHOT: Snapshot = {
    "key": "occurrence/2026-11-01",
    "doi": "10.15468/dl.jeesns",
    "records": 2_500_000_000,
    "created": "2026-11-01",
}
CITATION = (
    "GBIF.org (1 November 2026) GBIF Occurrence Download https://doi.org/10.15468/dl.jeesns\n"
)


def test_the_query_counts_a_groups_classes_by_genus_and_cell_without_fossils_or_captives() -> None:
    sql = query("s3://bucket/occurrence/2026-11-01/occurrence.parquet/*", GROUPS["fishes"])
    assert sql.startswith("SELECT class, genus, CAST(FLOOR((90 - decimallatitude) / 1.40625)")
    assert "FROM read_parquet('s3://bucket/occurrence/2026-11-01/occurrence.parquet/*')" in sql
    # Only the classes asked for: one group a pass.
    assert "WHERE class IN ('Teleostei', 'Chondrostei', 'Holostei', 'Cladistii')" in sql
    assert "'Aves'" not in sql
    assert all(f"'{basis}'" in sql for basis in BASIS)
    assert "FOSSIL_SPECIMEN" not in sql
    assert "LIVING_SPECIMEN" not in sql
    # Every licence counts: the files say they are for non-commercial use.
    assert "license" not in sql
    assert sql.endswith("GROUP BY ALL")


def test_finds_the_newest_snapshot_in_the_buckets_listing() -> None:
    listing = (
        "<ListBucketResult><CommonPrefixes><Prefix>occurrence/2026-10-01/</Prefix>"
        "</CommonPrefixes><CommonPrefixes><Prefix>occurrence/2026-11-01/</Prefix>"
        "</CommonPrefixes><CommonPrefixes><Prefix>occurrence/2025-12-01/</Prefix>"
        "</CommonPrefixes></ListBucketResult>"
    )
    assert latest_snapshot(listing) == "2026-11-01"
    assert listing_url().endswith("?list-type=2&prefix=occurrence/&delimiter=/")
    with pytest.raises(ValueError, match="the bucket lists no snapshot"):
        _ = latest_snapshot("<ListBucketResult/>")


def test_reads_the_snapshots_citation_for_its_doi_and_date() -> None:
    assert snapshot_of(CITATION, "occurrence/2026-11-01", 2_500_000_000) == SNAPSHOT
    with pytest.raises(ValueError, match="not a GBIF citation"):
        _ = snapshot_of("Please cite us.", "occurrence/2026-11-01", 0)


def test_a_snapshot_is_cited_as_gbif_asks() -> None:
    assert citation(SNAPSHOT) == (
        "GBIF.org (2026-11-01) GBIF Occurrence Download https://doi.org/10.15468/dl.jeesns"
    )


def test_asks_gbif_the_name_it_accepts_for_an_older_one_of_the_class() -> None:
    def fetch(url: str) -> bytes:
        name = url.split("name=")[1].split("&", maxsplit=1)[0]
        answers = {
            "Bubulcus": {"matchType": "EXACT", "rank": "GENUS", "class": "Aves", "genus": "Ardea"},
            "Ardea": {"matchType": "EXACT", "rank": "GENUS", "class": "Aves", "genus": "Ardea"},
            "Gallus": {
                "matchType": "EXACT",
                "rank": "GENUS",
                "class": "Malacostraca",
                "genus": "X",
            },
            "Avis": {"matchType": "FUZZY", "rank": "GENUS", "class": "Aves", "genus": "Avus"},
            "Familia": {"matchType": "EXACT", "rank": "FAMILY", "class": "Aves", "genus": "F"},
        }
        return json.dumps(answers.get(name, {"matchType": "NONE"})).encode()

    assert accepted_name("Bubulcus", "Aves", fetch) == "Ardea"
    # A name GBIF accepts as it is has no other name to ask by.
    assert accepted_name("Ardea", "Aves", fetch) is None
    assert accepted_name("Gallus", "Aves", fetch) is None
    assert accepted_name("Avis", "Aves", fetch) is None
    assert accepted_name("Familia", "Aves", fetch) is None
    assert accepted_name("Nosuchbird", "Aves", fetch) is None


def test_gathers_the_counts_by_class_genus_and_cell_and_wraps_the_columns_round() -> None:
    found = counts_by_genus(
        [
            ("Aves", "Corvus", 0, 0, 5),
            ("Aves", "Corvus", 0, 1, 1),
            # Longitude 180° exactly falls in column 256: the same cell as 180° W.
            ("Aves", "Corvus", 0, 256, 4),
            ("Aves", "Ardea", 127, 10, 8),
            # Latitude -90° exactly falls in row 128, off the grid.
            ("Aves", "Ardea", 128, 0, 50),
            ("Holocephali", "Chimaera", 3, 3, 9),
        ]
    )
    assert found == {
        "Aves": {"Corvus": {0: 9, 1: 1}, "Ardea": {127 * COLUMNS + 10: 8}},
        "Holocephali": {"Chimaera": {3 * COLUMNS + 3: 9}},
    }
    assert (COLUMNS, ROWS) == (256, 128)


def test_a_genus_keeps_the_cells_with_records_enough() -> None:
    assert cells_of({0: ENOUGH, 1: ENOUGH - 1, 7: 100}) == [0, 7]
    assert cells_of({}) == []


def test_a_story_genus_is_found_by_its_name_in_its_classes_else_by_gbifs() -> None:
    counted = {
        "Elasmobranchii": {"Raja": {5: 3, 6: 1}},
        "Holocephali": {"Raja": {6: 2}, "Chimaera": {9: 3}},
        "Teleostei": {"Ardea": {1: 99}},
    }
    asked: list[str] = []

    def accepted(name: str) -> str | None:
        asked.append(name)
        return {"Oldchimaera": "Chimaera"}.get(name)

    cells = genus_cells(
        ["Raja", "Oldchimaera", "Nowhere"], ("Elasmobranchii", "Holocephali"), counted, accepted
    )
    # Raja's records in both classes are summed; an old name is found by GBIF's; one GBIF does
    # not count has none. A name of another class is not taken.
    assert cells == {"Raja": [5, 6], "Oldchimaera": [9], "Nowhere": []}
    assert asked == ["Oldchimaera", "Nowhere"]


def test_rising_cells_are_written_as_runs_to_pass_over_and_to_take() -> None:
    assert runs([3, 4, 5, 9]) == [3, 3, 3, 1]
    assert runs([0, 1, 300]) == [0, 2, 298, 1]
    assert runs([7]) == [7, 1]
    assert runs([]) == []


def test_reads_a_story_files_living_genera_with_finds() -> None:
    story: dict[str, list[object]] = {
        "names": ["Aves", "Corvus", "Dodo", "Pica"],
        "pbdb": [1, 2, 3, 4],
        "living": [1, 1, 0, 1],
        "sites": [[], [0, 1.0, 2.0, 3, 0, None], [0, 1.0, 2.0, 3, 0, None], []],
    }
    assert living_genera(story) == [("Corvus", 2)]


def test_a_groups_file_has_its_genera_cells_the_snapshot_and_a_non_commercial_licence() -> None:
    built = living_file("birds", {40: [5, 6, 9], 12: [1], 99: []}, SNAPSHOT, "2026-11-29")
    assert built["schemaVersion"] == 1
    assert built["sources"] == ["gbif"]
    assert isinstance(built["credit"], str)
    assert built["credit"].startswith(citation(SNAPSHOT))
    assert isinstance(built["licence"], str)
    assert built["licence"].startswith("CC BY-NC 4.0")
    assert "not for commercial use" in built["licence"]
    assert built["download"] == dict(SNAPSHOT)
    # By number, rising; a genus with no cell is left out.
    assert built["pbdb"] == [12, 40]
    assert built["runs"] == [[1, 1], [5, 2, 2, 1]]
    assert (built["columns"], built["rows"], built["enough"]) == (COLUMNS, ROWS, ENOUGH)
