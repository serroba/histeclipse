"""Tests for where an animal's living kinds are recorded today: GBIF's records, in cells."""

import json

import pytest

from histeclipse_pipeline.life_living import (
    BASIS,
    COLUMNS,
    ENOUGH,
    EXTENT,
    ROWS,
    SQUARE,
    Match,
    cells,
    key_of,
    living_file,
    match_url,
    recorded,
    runs,
    squares,
    tile_url,
)


def varint(value: int) -> bytes:
    out = bytearray()
    while True:
        byte = value & 0x7F
        value >>= 7
        out.append(byte | (0x80 if value else 0))
        if not value:
            return bytes(out)


def field(number: int, body: bytes | int) -> bytes:
    """Write one field of a protocol-buffers message: a whole number, or bytes with their length."""
    if isinstance(body, int):
        return varint(number << 3) + varint(body)
    return varint(number << 3 | 2) + varint(len(body)) + body


def zigzag(value: int) -> int:
    return (value << 1) ^ (value >> 63)


def square(x: int, y: int, tag: tuple[int, int] = (0, 0)) -> bytes:
    """A feature as the maps service draws a cell: its tags, and a ring from its top left."""
    geometry = [
        9,
        zigzag(x),
        zigzag(y),
        26,
        zigzag(SQUARE),
        0,
        0,
        zigzag(SQUARE),
        zigzag(-SQUARE),
        0,
        15,
    ]
    return (
        field(2, b"".join(varint(each) for each in tag))
        + field(3, 3)
        + field(4, b"".join(varint(each) for each in geometry))
    )


def tile(*found: tuple[int, int, int]) -> bytes:
    """A vector tile of one layer, `occurrence`: a square for each (x, y, count)."""
    layer = field(1, b"occurrence") + field(3, b"total")
    for at, (x, y, total) in enumerate(found):
        layer += field(4, field(4, total)) + field(2, square(x, y, (0, at)))
    return field(3, layer + field(5, EXTENT) + field(15, 2))


def test_reads_a_tiles_squares_each_with_its_corner_and_its_count() -> None:
    assert squares(tile((3008, 2624, 7), (0, 0, 1))) == [(3008, 2624, 7), (0, 0, 1)]
    assert squares(b"") == []


def test_reads_a_count_written_as_any_whole_number_and_passes_over_what_is_not_a_count() -> None:
    # A count as an unsigned and as a signed whole number; a name; a value of no kind read.
    named = field(1, b"occurrence") + field(3, b"total") + field(3, b"name")
    named += field(4, field(5, 4)) + field(4, field(6, zigzag(9))) + field(4, field(1, b"Menura"))
    named += field(4, field(7, 1) + b"") + field(4, b"")
    # A value written as a decimal number is no count either.
    named += field(4, varint(2 << 3 | 5) + b"\x00" * 4)
    named += field(2, square(32, 64, (0, 0))) + field(2, square(64, 64, (0, 1)))
    # A square whose only tag is a name, and one with no geometry, are not cells.
    named += field(2, square(96, 64, (1, 2))) + field(2, field(2, varint(0) + varint(0)))
    assert squares(field(3, named) + field(1, b"not a layer")) == [(32, 64, 4), (64, 64, 9)]


def test_reads_fields_of_fixed_width_and_refuses_a_kind_it_does_not_know() -> None:
    fixed = varint(9 << 3 | 5) + b"\x00" * 4 + varint(9 << 3 | 1) + b"\x00" * 8
    assert squares(fixed + tile((32, 32, 5))) == [(32, 32, 5)]
    with pytest.raises(ValueError, match="a field of wire type 3 is not read"):
        _ = squares(varint(1 << 3 | 3))


def test_the_worlds_two_tiles_make_one_grid_and_a_cell_needs_records_enough() -> None:
    west = tile((0, 0, ENOUGH), (SQUARE, 0, ENOUGH - 1))
    east = tile((0, SQUARE, 50), (EXTENT - SQUARE, EXTENT - SQUARE, 3))
    # The east tile's cells follow the west's in each row; the last cell is the grid's last.
    assert cells([west, east]) == [0, COLUMNS + COLUMNS // 2, ROWS * COLUMNS - 1]
    assert (COLUMNS, ROWS) == (256, 128)


def test_a_cells_records_in_two_squares_are_summed_and_one_off_the_grid_is_left_out() -> None:
    assert cells([tile((0, 0, 1), (5, 5, 2))]) == [0]
    assert cells([tile((0, EXTENT, 99))]) == []


def test_only_a_name_gbif_holds_exactly_as_a_genus_is_asked_for() -> None:
    assert (
        key_of({"usageKey": 7, "rank": "GENUS", "matchType": "EXACT", "class_": "Aves"}, "Aves")
        == 7
    )
    # A synonym is asked for by the name GBIF accepts.
    synonym: Match = {
        "usageKey": 7,
        "acceptedUsageKey": 9,
        "rank": "GENUS",
        "matchType": "EXACT",
        "class_": "Aves",
    }
    assert key_of(synonym, "Aves") == 9
    assert (
        key_of({"usageKey": 7, "rank": "GENUS", "matchType": "FUZZY", "class_": "Aves"}, "Aves")
        is None
    )
    assert (
        key_of({"usageKey": 7, "rank": "FAMILY", "matchType": "EXACT", "class_": "Aves"}, "Aves")
        is None
    )
    # A genus of the name in another class, a crab's Gallus, is not taken.
    crab: Match = {"usageKey": 7, "rank": "GENUS", "matchType": "EXACT", "class_": "Malacostraca"}
    assert key_of(crab, "Aves") is None
    assert key_of({"matchType": "NONE"}, "Aves") is None


def test_asks_by_name_in_its_class_and_for_each_tile_without_fossils_or_captives() -> None:
    assert match_url("Menura", "Aves") == (
        "https://api.gbif.org/v1/species/match?name=Menura&rank=GENUS&class=Aves"
    )
    url = tile_url(2488978, 1)
    assert url.startswith(
        "https://api.gbif.org/v2/map/occurrence/density/0/1/0.mvt?srs=EPSG%3A4326"
    )
    assert "taxonKey=2488978&bin=square&squareSize=32" in url
    assert url.count("basisOfRecord=") == len(BASIS)
    assert "FOSSIL_SPECIMEN" not in url
    assert "LIVING_SPECIMEN" not in url


def test_asks_where_a_genus_is_recorded_and_gives_none_for_a_name_gbif_lacks() -> None:
    asked: list[str] = []

    def fetch(url: str) -> bytes:
        asked.append(url)
        if "species/match" in url:
            known = "Menura" in url
            return json.dumps(
                {
                    "usageKey": 5,
                    "rank": "GENUS",
                    "class": "Aves",
                    "matchType": "EXACT" if known else "NONE",
                }
            ).encode()
        return tile((SQUARE, 0, 4)) if "/0/1/0.mvt" in url else tile()

    assert recorded("Menura", "Aves", fetch) == [COLUMNS // 2 + 1]
    assert len(asked) == 3
    assert recorded("Nosuchbird", "Aves", fetch) is None
    assert len(asked) == 4


def test_rising_cells_are_written_as_runs_to_pass_over_and_to_take() -> None:
    assert runs([3, 4, 5, 9]) == [3, 3, 3, 1]
    assert runs([0, 1, 300]) == [0, 2, 298, 1]
    assert runs([7]) == [7, 1]
    assert runs([]) == []


def test_a_groups_file_has_each_recorded_genus_its_cells_and_says_its_licences() -> None:
    built = living_file("birds", {40: [5, 6, 9], 12: [1], 99: []}, "2026-11-29")
    assert built["sources"] == ["gbif"]
    assert built["accessed"] == "2026-11-29"
    assert isinstance(built["licence"], str)
    assert "CC BY-NC 4.0" in built["licence"]
    assert "not for commercial use" in built["licence"]
    # By number, rising; a genus with no cell is left out.
    assert built["pbdb"] == [12, 40]
    assert built["runs"] == [[1, 1], [5, 2, 2, 1]]
    assert (built["columns"], built["rows"], built["enough"]) == (COLUMNS, ROWS, ENOUGH)
