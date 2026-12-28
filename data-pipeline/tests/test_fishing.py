"""The fish landed from each sea area (#2081): adding up, measuring and simplifying."""

import json
import zipfile
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.fishing import (
    FIRST,
    LAST,
    areas,
    codes_of,
    fishing_file,
    plain,
    read_tonnes,
    sea_area,
    unstamped,
)

if TYPE_CHECKING:
    from pathlib import Path

SPECIES = (
    "\ufeff3A_Code,Name_En,Major_Group,ISSCAAP_Group_En\n"
    'COD,Cod,PISCES,"Cods, hakes, haddocks"\nWEE,Kelp,PLANTAE AQUATICAE,Brown seaweeds\n'
    'WHA,Whale,MAMMALIA,Sperm-whales\nPRL,Pearls,MOLLUSCA,"Pearls, mother-of-pearl, shells"\n'
)
CATCH = (
    "COUNTRY.UN_CODE,SPECIES.ALPHA_3_CODE,AREA.CODE,MEASURE,PERIOD,VALUE,STATUS\n"
    "004,COD,21,Q_tlw,1950,1500000,A\n"
    "008,COD,21,Q_tlw,1950,500000,A\n"
    "008,COD,21,Q_tlw,2024,58000,A\n"
    "008,COD,04,Q_tlw,1950,7000,A\n"
    "008,COD,04,Q_tlw,1951,,A\n"
    "008,WEE,21,Q_tlw,1950,900000,A\n"
    "008,WHA,21,Q_no_1,1950,300,A\n"
    "008,PRL,21,Q_tlw,1950,8000,A\n"
)
RAISED = (
    "COUNTRY.UN_CODE,SPECIES.ALPHA_3_CODE,AREA.CODE,ENVIRONMENT.ALPHA_2_CODE,MEASURE,PERIOD,VALUE\n"
    "004,COD,04,IN,Q_tlw,1950,2000\n"
    "004,COD,21,MA,Q_tlw,1950,1000\n"
    "004,WEE,21,MA,Q_tlw,1950,5000\n"
    "004,COD,04,IN,Q_tlw,2024,9000\n"
)


def square(size: float, at: float = 0.0) -> list[list[float]]:
    """Draw a closed square with a corner at ``at`` degrees north and east."""
    far = at + size
    return [[at, at], [far, at], [far, far], [at, far], [at, at]]


def service(stamp: str = "then") -> bytes:
    """Answer as FAO's service does: one area with a hole, a speck of an island and an islet."""
    outline = {"type": "MultiPolygon", "coordinates": [[square(10), square(2, 4), square(0.1, 8)]]}
    return json.dumps(
        {
            "features": [
                {
                    "geometry": outline,
                    "properties": {"F_CODE": "21", "NAME_EN": "Atlantic, Northwest"},
                }
            ],
            "timeStamp": stamp,
        },
        separators=(",", ":"),
    ).encode()


@pytest.fixture
def archive(tmp_path: Path) -> Path:
    """Pack a small copy of FAO's archive."""
    path = tmp_path / "catch.zip"
    with zipfile.ZipFile(path, "w") as files:
        files.writestr("CL_FI_SPECIES_GROUPS.csv", SPECIES)
        files.writestr("Capture_Quantity.csv", CATCH)
        files.writestr("Aquaculture_Quantity.csv", RAISED)
    return path


def test_given_the_archive_then_animals_add_up_and_whales_and_weed_do_not(archive: Path) -> None:
    """Countries' catches add up by area and year; heads, seaweed and pearls are left out."""
    assert read_tonnes(archive, "Capture_Quantity.csv") == {
        ("21", 1950): 2_000_000,
        ("21", 2024): 58_000,
        ("04", 1950): 7_000,
        ("04", 1951): 0,
    }


def test_given_an_outline_then_its_sea_is_measured_without_its_islands() -> None:
    """One degree at the equator is about 12,364 square kilometres."""
    ring = [(point[0], point[1]) for point in square(1)]
    assert sea_area([ring]) == pytest.approx(12_364, rel=1e-3)
    assert sea_area([ring, ring]) == 0


def test_given_a_name_then_it_is_put_as_it_is_said() -> None:
    """FAO writes the ocean first."""
    assert plain("Pacific, Northwest") == "Northwest Pacific"
    assert plain("Mediterranean and Black Sea") == "Mediterranean and Black Sea"


def test_given_the_areas_then_the_file_holds_each_with_its_years_and_outline(
    archive: Path,
) -> None:
    """Islets go; the rest is packed as steps, and inland waters are kept apart."""
    catch, raw = read_tonnes(archive, "Capture_Quantity.csv"), service()
    made = areas(raw, catch)
    assert len(made) == 1
    name, sea, tonnes, rings = made[0] if isinstance(made[0], list) else []
    assert name == "Northwest Atlantic"
    assert isinstance(sea, int)
    # By hand: the radius squared, by the ten degrees, by the sine of ten, less the two islands.
    assert sea == pytest.approx(1_181, abs=1)
    assert isinstance(tonnes, list)
    assert (tonnes[0], tonnes[1], tonnes[-1], len(tonnes)) == (2000, 0, 58, LAST - FIRST + 1)
    assert rings == [[0, 0, 0, 1000, 1000, 0, 0, -1000], [400, 400, 0, 200, 200, 0, 0, -200]]
    farmed = read_tonnes(archive, "Aquaculture_Quantity.csv")
    file = fishing_file(made, catch, farmed, codes_of(raw))
    assert (file["first"], file["last"], file["sources"]) == (
        FIRST,
        LAST,
        ["fishstat", "faoFishingAreas"],
    )
    inland = file["inland"]
    assert isinstance(inland, list)
    assert inland[:2] == [7, 0]
    # What is farmed is the whole world's, inland and at sea.
    raised = file["farmed"]
    assert isinstance(raised, list)
    assert (raised[0], raised[1], raised[-1]) == (3, 0, 9)


def test_given_the_same_areas_at_another_time_then_the_pin_holds() -> None:
    """The service stamps each answer; the pin is of the rest."""
    assert unstamped(service("then")) == unstamped(service("now"))
    assert unstamped(service()) != unstamped(service() + b" ")
