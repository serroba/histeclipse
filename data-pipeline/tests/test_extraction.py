"""Tests for fossil CO2 by fuel, each country's, and the mines (#2076)."""

import io
import sqlite3
import struct
import zipfile
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.extraction import (
    build,
    gpkg_point,
    label_points,
    read_fossil,
    read_mines,
    significant,
)
from tests.json_values import JsonValue, read_json

if TYPE_CHECKING:
    from pathlib import Path

HEAD = '"Country","ISO 3166-1 alpha-3","UN M49","Year","Total","Coal","Oil","Gas","Cement","Flaring","Other","Per Capita"\n'  # noqa: E501


def fossil_csv() -> str:
    """Two years of the world, Britain, a territory with no place, shipping and the oil fires."""
    rows = [
        '"Global","WLD",,1750,10,9,0,0,1,0,0,',
        '"Global","WLD",,1751,20,15,2,1,1,0.5,0.5,',
        '"United Kingdom","GBR",826,1750,9,9,NA,NA,0,,,',
        '"United Kingdom","GBR",826,1751,12,10,1,0,0.5,0.25,0.25,',
        '"Afghanistan","AFG",4,1750,,,,,0,,,',
        '"Afghanistan","AFG",4,1751,1,0,1,0,0,0,0,',
        '"Réunion","REU",638,1751,1,0,1,0,0,0,0,',
        '"International Shipping","XIS",,1751,2,0,2,0,0,0,0,',
        '"Kuwaiti Oil Fires","",,1751,4,0,4,0,0,0,0,',
        '"Antarctica","ATA",10,1751,0,0,0,0,0,0,0,',
        '"Kosovo","KSV",,1751,1,1,0,0,0,0,0,',
    ]
    return HEAD + "\n".join(rows) + "\n"


def countries_dbf() -> bytes:
    """Natural Earth's table, cut to the fields read: Britain, Afghanistan and Kosovo."""
    fields = [("ISO_A3", 3), ("ADM0_A3", 3), ("LABEL_Y", 10), ("LABEL_X", 10)]
    rows = [
        ("GBR", "GBR", "54.01", "-2.12"),
        ("AFG", "AFG", "33.9", "66.0"),
        ("-99", "KOS", "42.6", "20.9"),
    ]
    header_length = 32 + 32 * len(fields) + 1
    record_length = 1 + sum(length for _, length in fields)
    header = struct.pack("<BBBBIHH", 3, 126, 1, 1, len(rows), header_length, record_length)
    header += bytes(20)
    for name, length in fields:
        header += name.encode().ljust(11, b"\0") + b"C" + bytes(4) + bytes([length, 0]) + bytes(14)
    body = b"".join(
        b" "
        + b"".join(
            value.encode().ljust(length) for value, (_, length) in zip(row, fields, strict=True)
        )
        for row in rows
    )
    return header + b"\r" + body


def countries_zip() -> bytes:
    """The countries' archive, with the table."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as zipped:
        zipped.writestr("ne_50m_admin_0_countries.shp", b"")
        zipped.writestr("ne_50m_admin_0_countries.dbf", countries_dbf())
    return out.getvalue()


def point(x: float, y: float, order: str = "<") -> bytes:
    """A WKB point."""
    return bytes([1 if order == "<" else 0]) + struct.pack(f"{order}Idd", 1, x, y)


def gpkg(wkb: bytes, envelope: int = 0) -> bytes:
    """A GeoPackage geometry: its header, an envelope of the given kind, then the WKB."""
    size = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[envelope]
    return b"GP" + bytes([0, (envelope << 1) | 1]) + struct.pack("<i", 4326) + bytes(size) + wkb


def facilities() -> bytes:
    """A GeoPackage of mines: one at a point, one at a multipoint, one with no place, one a line."""
    database = sqlite3.connect(":memory:")
    _ = database.execute(
        "create table facilities (facility_id text, geom blob, facility_name text, primary_commodity text, country text)"  # noqa: E501
    )
    multipoint = b"\x01" + struct.pack("<II", 4, 1) + point(-70.0, -23.0)
    line = b"\x01" + struct.pack("<II", 2, 2) + struct.pack("<dddd", 0, 0, 1, 1)
    _ = database.executemany(
        "insert into facilities values (?, ?, ?, ?, ?)",
        [
            ("a", gpkg(point(117.35, -22.42), envelope=1), "Big", "Iron", "Australia"),
            ("b", gpkg(multipoint), "Small", None, None),
            ("c", None, "Nowhere", "Gold", "Peru"),
            ("d", gpkg(line), "Line", "Coal", "India"),
            ("e", gpkg(point(10, 10)), "Never dug", "Gold", "Ghana"),
            ("COM00583.00", gpkg(point(-43.2, -19.6)), "Itabira", "Gold", "Brazil"),
        ],
    )
    database.commit()
    data = database.serialize()
    database.close()
    return bytes(data)


def mines_zip() -> bytes:
    """The mine database's archive: its facilities and its two production tables."""
    minerals = (
        "facility_id,year,type,value_tonnes\n"
        "a,2001,Ore mined,800\n"
        "a,2000,Ore processed,500\n"
        "a,2003,Concentrate,9000\n"
        "b,2005,Ore mined,100\n"
        "c,2005,Ore mined,100\n"
        "d,2005,Ore mined,100\n"
        "e,2005,Ore mined,\n"
        "COM00583.00,2006,Ore mined,40\n"
    )
    coal = "facility_id,year,type,value_tonnes\nb,2004,Saleable coal,50\n"
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as zipped:
        zipped.writestr("data/minerals.csv", minerals)
        zipped.writestr("data/coal.csv", coal)
        zipped.writestr("data/facilities.gpkg", facilities())
    return out.getvalue()


def test_rounds_to_three_figures_whole_numbers_as_ints() -> None:
    assert significant(281_234_567.0) == 281_000_000
    assert isinstance(significant(281_234_567.0), int)
    assert significant(0.012345) == pytest.approx(0.0123)
    assert significant(0.0) == 0
    assert significant(float("nan")) == 0


def test_reads_each_fuel_for_the_world_and_each_country() -> None:
    fossil = read_fossil(fossil_csv())
    assert (fossil.first, fossil.last) == (1750, 1751)
    assert fossil.world["coal"] == [9, 15]
    assert fossil.world["flaring"] == [0, 0.5]
    britain = fossil.countries["GBR"]
    assert britain.name == "United Kingdom"
    assert britain.series["oil"] == [0, 1]
    assert britain.series["rest"] == [0, 1]
    assert "" not in fossil.countries


def test_finds_label_points_by_any_code_natural_earth_gives() -> None:
    points = label_points(countries_dbf())
    assert points["GBR"] == (54.01, -2.12)
    assert points["KOS"] == (42.6, 20.9)
    assert "-99" not in points


def test_reads_points_from_geopackage_geometry() -> None:
    assert gpkg_point(gpkg(point(117.35, -22.42))) == (-22.42, 117.35)
    assert gpkg_point(gpkg(point(1.5, 2.5, ">"), envelope=4)) == (2.5, 1.5)
    assert gpkg_point(b"GP\0\1" + bytes(4) + b"\1\1") is None
    empty = b"\x01" + struct.pack("<II", 4, 0)
    assert gpkg_point(gpkg(empty)) is None


def test_keeps_each_mine_with_a_place_and_its_most_dug_in_a_year() -> None:
    mines = read_mines(mines_zip())
    assert [mine["name"] for mine in mines] == ["Big", "Small", "Itabira"]
    assert mines[0] == {
        "name": "Big",
        "at": [-22.42, 117.35],
        "what": "Iron",
        "country": "Australia",
        "tonnes": 800,
        "from": 2000,
    }
    assert mines[1]["what"] == "Unknown"
    assert mines[1]["country"] is None
    assert mines[1]["from"] == 2004
    # Listed as gold, it digs iron.
    assert mines[2]["what"] == "Iron"


def test_writes_the_file_with_countries_from_their_first_year(tmp_path: Path) -> None:
    path = tmp_path / "extraction" / "fossil-co2.json"
    assert build(fossil_csv().encode(), countries_zip(), mines_zip(), path) == (3, 3)
    made = cast("dict[str, JsonValue]", read_json(path))
    assert made["schemaVersion"] == 1
    assert made["sources"] == ["gcpFossilCo2", "naturalEarth", "jasansky2023"]
    assert made["units"] == "Mt CO2/yr"
    countries = cast("list[dict[str, JsonValue]]", made["countries"])
    assert [country["iso"] for country in countries] == ["GBR", "AFG", "KSV"]
    britain, afghanistan, kosovo = countries
    assert britain["at"] == [54.01, -2.12]
    assert britain["coal"] == [9, 10]
    assert afghanistan["from"] == 1751
    assert afghanistan["oil"] == [1]
    assert kosovo["at"] == [42.6, 20.9]
    # 30 in all: shipping 2, Réunion 1.
    changes = str(made["changes"])
    assert "shipping and aviation (6.67% of all the CO2)" in changes
    assert "own (3.33%)" in changes
    assert cast("dict[str, JsonValue]", made["world"])["other"] == [0, 0.5]
