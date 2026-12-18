"""Provenance, licence boundaries and deterministic catalogue indexing."""

import io
from typing import TYPE_CHECKING
from zipfile import ZipFile

import pytest
from PIL import Image

from histeclipse_pipeline.australian_fossils import (
    BASE,
    BY,
    MARK,
    ZERO,
    Row,
    catalogue,
    occurrences,
    photos,
    write_photo,
)

if TYPE_CHECKING:
    from pathlib import Path

DAY = "2026-12-18"
PHOTO: Row = {
    "id": "media/27",
    "type": "image",
    "licence": {"uri": BY + "/"},
    "creators": ["Artist", "Illustrator"],
    "sources": ["Private collection"],
    "credit": "Donated by C.",
    "rightsStatement": "© D.",
    "large": {"uri": BASE + "/content/media/27-large.jpg"},
}
ROW: Row = {
    "id": "specimens/1",
    "displayTitle": "<i>Genus</i> &amp; species",
    "registrationNumber": "P 001a",
    "type": "Specimen",
    "licence": {"uri": ZERO},
    "taxonomy": {"kingdom": "Animalia", "genus": "Genus"},
    "media": [PHOTO],
}


def test_image_rights_are_independent() -> None:
    public = {**PHOTO, "licence": {"uri": MARK}}
    assert photos(
        {
            "media": [
                PHOTO,
                public,
                {**PHOTO, "licence": None},
                {**PHOTO, "licence": {"uri": "NC-ND"}},
                {"type": "image", "licence": {"uri": BY}},
                {**PHOTO, "type": "video"},
            ]
        }
    ) == [PHOTO, public]
    assert catalogue([{**ROW, "licence": None}], DAY)["entries"] == []
    assert catalogue([ROW], DAY)["media"] == {
        "1": [
            {
                "id": 27,
                "alt": "",
                "credit": "Artist · Illustrator · Private collection · Donated by C. · © D.",
                "licence": BY,
                "original": BASE + "/content/media/27-large.jpg",
            }
        ]
    }


def test_unique_numbers_and_shared_descriptions() -> None:
    data = catalogue([ROW, {**ROW, "id": "specimens/2", "media": []}], DAY)
    assert data["descriptions"] == [["Genus & species", "Genus", "", "", "Specimen", ZERO]]
    assert data["entries"] == [[1, "P 001a", 0], [2, "P 001a", 0]]
    pseudo = {**ROW, "taxonomy": {"kingdom": "Pseudofossil", "genus": "Genus"}}
    assert catalogue([pseudo], DAY)["descriptions"] == [
        ["Genus & species", "", "", "", "Pseudofossil", ZERO]
    ]
    with pytest.raises(ValueError, match="duplicate"):
        _ = catalogue([ROW, ROW], DAY)
    with pytest.raises(ValueError, match="Invalid"):
        _ = catalogue([{**ROW, "id": "objects/1"}], DAY)
    with pytest.raises(ValueError, match="Unexpected"):
        _ = catalogue([{**ROW, "media": [{**PHOTO, "large": {"uri": "https://example.org"}}]}], DAY)


def test_cache_and_scale(tmp_path: Path) -> None:
    (tmp_path / "photos").mkdir()
    Image.new("RGB", (1600, 400)).save(tmp_path / "photos/27.jpg")
    write_photo(PHOTO, tmp_path, tmp_path)
    with Image.open(tmp_path / "27.webp") as image:
        assert image.size == (800, 200)


def test_archive_filters_holders_and_terms() -> None:
    out = io.BytesIO()
    columns = [
        "institutionCode",
        "basisOfRecord",
        "license",
        "occurrenceID",
        "catalogNumber",
        "scientificName",
        "genus",
        "stateProvince",
    ]
    with ZipFile(out, "w") as archive:
        archive.writestr(
            "meta.xml",
            "".join(f'<field term="test/{name}"/>' for name in columns)
            + '</core><field term="test/license"/>',
        )
        line = "WAM\tFOSSIL_SPECIMEN\tCC-BY\tid\t4\tname\tgenus\tWA\n"
        archive.writestr(
            "occurrence.tsv", line + line.replace("WAM", "unknown") + line.replace("CC-BY", "")
        )
    assert list(occurrences(out.getvalue(), "dr2289")) == [
        ["dr2289", "id", "WAM", "4", "name", "genus", "WA"]
    ]
