import re

from histeclipse_pipeline.galactic_centre_pictures import (
    PICTURES,
    file_url,
    large_path,
    manifest,
    page_url,
    thumb_path,
)


def test_every_picture_is_pinned_credited_and_described() -> None:
    keys = [picture.key for picture in PICTURES]
    assert len(keys) == len(set(keys))
    for picture in PICTURES:
        assert re.fullmatch(r"eso[0-9a-z-]+", picture.key)
        assert re.fullmatch(r"[0-9a-f]{64}", picture.sha256)
        assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", picture.released)
        assert picture.credit
        assert len(" ".join(picture.about)) > 80
        assert len(" ".join(picture.alt)) > 30


def test_a_picture_comes_from_esos_archive_and_is_served_by_the_site() -> None:
    first = PICTURES[0]
    assert page_url(first) == "https://www.eso.org/public/images/eso2208-eht-mwa/"
    assert file_url(first) == "https://cdn.eso.org/images/screen/eso2208-eht-mwa.jpg"
    assert thumb_path(first) == "pictures/eso/eso2208-eht-mwa-thumb.webp"
    assert large_path(first) == "pictures/eso/eso2208-eht-mwa.webp"


def test_the_manifest_lists_each_picture_with_its_credit_and_size() -> None:
    sizes = {picture.key: (1280, 1280) for picture in PICTURES}
    result = manifest(sizes)
    assert result["licence"] == "CC BY 4.0"
    assert result["sources"] == ["esoPictures"]
    assert [entry["key"] for entry in result["pictures"]] == [p.key for p in PICTURES]
    first = result["pictures"][0]
    assert first["credit"] == "EHT Collaboration"
    assert first["about"].startswith("The first image of the black hole")
    assert (first["width"], first["height"]) == (1280, 1280)
