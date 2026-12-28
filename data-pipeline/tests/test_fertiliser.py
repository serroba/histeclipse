"""Fertiliser (#2081): the source's grids read and packed, its broken cells left out."""

import hashlib
import io
import json
import zipfile
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.fertiliser import (
    HEAD,
    build,
    packed,
    picture_of,
    read_grid,
    world_file,
)

if TYPE_CHECKING:
    from pathlib import Path


def asc(cells: dict[tuple[int, int], str]) -> str:
    """Write a grid as the source does: the sea everywhere but the cells given."""
    rows = [["-9999"] * 720 for _ in range(354)]
    for (row, column), value in cells.items():
        rows[row][column] = value
    return "\n".join([*HEAD, "NODATA_value  -9999", *(" ".join(row) for row in rows)])


def fao(rows: list[tuple[str, int, float]]) -> bytes:
    """Write FAO's archive with the world's rows given: nutrient, year, tonnes."""
    out = io.BytesIO()
    head = "Area Code,Area,Item,Element,Year,Value\n"
    with zipfile.ZipFile(out, "w") as archive:
        body = "".join(
            f"5000,World,Nutrient {item},Agricultural Use,{year},{value}\n"
            for item, year, value in rows
        )
        archive.writestr("Inputs_FertilizersNutrient_E_All_Data_(Normalized).csv", head + body)
    return out.getvalue()


N, P = "nitrogen N (total)", "phosphate P2O5 (total)"


def test_given_a_grid_then_each_cell_keeps_its_place_and_its_step() -> None:
    """The rows start at 84 north; none is 1, the most 255, the sea and a broken cell 0."""
    grid = read_grid(asc({(9, 0): "0", (9, 1): "75", (9, 2): "18.75", (10, 719): "444.69"}))
    cells = packed(grid, 75)
    assert cells.shape == (280, 720)
    # A quarter of the most is half way, as the byte follows the square root.
    assert cells[0, :4].tolist() == [1, 255, 129, 0]
    assert cells[1, 719] == 0


def test_given_another_grid_then_it_is_refused() -> None:
    """A file with another size or place is not read as if it were this one."""
    with pytest.raises(ValueError, match="unexpected grid"):
        _ = read_grid(asc({}).replace("ncols 720", "ncols 360"))


def test_given_the_archive_then_a_picture_gives_its_bytes_back(tmp_path: Path) -> None:
    """The picture is of the nutrient and the year asked for, and loses nothing."""
    path = tmp_path / "a.zip"
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("Lu-Tian_2016/Pfer_ASCII/pfery1961.asc", asc({(9, 5): "18"}))
    with Image.open(io.BytesIO(picture_of(path, ("phosphorus", 1961)))) as image:
        assert image.format == "WEBP"
        assert np.asarray(image)[0, 4:7, 0].tolist() == [0, 255, 0]


def test_given_pictures_then_the_list_pins_each(tmp_path: Path) -> None:
    """Each nutrient has its years, each with its picture's size and SHA-256."""
    made = {"nitrogen": {1961: b"one", 1962: b"three"}, "phosphorus": {1961: b"p"}}
    assert build(made, tmp_path) == 9
    index = cast("dict[str, object]", json.loads((tmp_path / "fertiliser.json").read_text()))
    assert index["nutrients"] == {
        "nitrogen": {
            "most": 750,
            "years": [
                [1961, 3, hashlib.sha256(b"one").hexdigest()],
                [1962, 5, hashlib.sha256(b"three").hexdigest()],
            ],
        },
        "phosphorus": {"most": 180, "years": [[1961, 1, hashlib.sha256(b"p").hexdigest()]]},
    }
    assert (index["columns"], index["rows"], index["north"], index["south"]) == (720, 280, 84, -56)
    assert (tmp_path / "nitrogen" / "1962.webp").read_bytes() == b"three"


def test_given_faos_totals_then_phosphate_is_given_as_phosphorus() -> None:
    """The world's file holds million tonnes, by the year, of each nutrient itself."""
    made = world_file(
        fao([(N, 1962, 13_000_000), (N, 1961, 11_485_565), (P, 1961, 1e7), (P, 1962, 2e7)])
    )
    assert (made["first"], made["last"]) == (1961, 1962)
    assert made["nitrogen"] == [11.5, 13.0]
    assert made["phosphorus"] == [4.4, 8.7]


def test_given_a_year_missing_then_the_totals_are_refused() -> None:
    """The values are read by their place, so a gap would shift them."""
    with pytest.raises(ValueError, match="gaps"):
        _ = world_file(fao([(N, 1961, 1), (N, 1963, 1), (P, 1961, 1), (P, 1963, 1)]))
