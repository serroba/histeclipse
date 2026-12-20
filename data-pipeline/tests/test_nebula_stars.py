import base64
import json
import math
import struct
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest

from histeclipse_pipeline import nebula_stars
from histeclipse_pipeline.nebula_stars import (
    FIELDS,
    LAGOON_SHIFT,
    PILLARS_CENTRE,
    PILLARS_FIT,
    PILLARS_SIZE,
    Field,
    Star,
    avm,
    packed,
    project,
    stars,
    stars_json,
    tangent_plane,
)

if TYPE_CHECKING:
    from pathlib import Path

#: An image 1000 by 500 pixels, a pixel a thousandth of a degree, its centre at RA 10°, Dec 20°.
RA0, DEC0, SCALE = 10.0, 20.0, 0.001
CARINA = Field("carina", "carina.jpg", ("REF",))


def tag(name: str, *values: float) -> bytes:
    items = "".join(f"<rdf:li>{value}</rdf:li>" for value in values)
    return f"<avm:Spatial.{name}>\n <rdf:Seq>{items}</rdf:Seq>\n</avm:Spatial.{name}>".encode()


IMAGE = b"".join(
    [
        b"\xff\xd8 the picture's bytes ",
        tag("ReferenceValue", RA0, DEC0),
        tag("ReferencePixel", 500.5, 250.5),
        tag("ReferenceDimension", 1000, 500),
        tag("CDMatrix", -SCALE, 0, 0, SCALE),
        b" more bytes",
    ]
)


def table(*rows: Star) -> str:
    lines = [f"{row.ra},{row.dec},{row.designation},9.9,9.9,{row.k}" for row in rows]
    return "\n".join(["ra,dec,designation,j_m,h_m,k_m", *lines]) + "\n"


def test_catalogue_rows_read_as_stars() -> None:
    text = (
        "ra,dec,designation,j_m,h_m,k_m\n274.685165,-13.876330,18184443-1352347,8.469,6.432,5.512\n"
    )
    assert stars(text) == [Star(274.685165, -13.87633, "18184443-1352347", 5.512)]


def test_avm_tags_read_as_numbers() -> None:
    assert avm(IMAGE, "CDMatrix").tolist() == [-SCALE, 0, 0, SCALE]
    with pytest.raises(ValueError, match=r"no avm:Spatial\.Rotation"):
        _ = avm(IMAGE, "Rotation")


def test_the_reference_direction_falls_on_the_reference_pixel() -> None:
    u, v = tangent_plane(IMAGE, np.array([RA0]), np.array([DEC0]))
    assert (u.tolist(), v.tolist()) == ([0.5], [0.5])


def test_a_pixel_east_is_a_pixel_left() -> None:
    east = RA0 + SCALE / math.cos(math.radians(DEC0))
    u, v = tangent_plane(IMAGE, np.array([east]), np.array([DEC0]))
    assert u[0] == pytest.approx(0.5 - 1 / 1000, abs=1e-9)
    # A parallel curves away from the tangent plane's straight line, by millionths of a pixel.
    assert v[0] == pytest.approx(0.5, abs=1e-7)


def test_the_lagoon_crop_is_shifted_and_the_pillars_use_their_fit() -> None:
    lagoon = Field("lagoon", "lagoon.png")
    _, v = project(lagoon, IMAGE, np.array([RA0]), np.array([DEC0]))
    assert v[0] == pytest.approx(0.5 + LAGOON_SHIFT)

    pillars = Field("pillars", "pillars.png")
    u, v = project(pillars, b"", np.array([PILLARS_CENTRE[0]]), np.array([PILLARS_CENTRE[1]]))
    assert u[0] == pytest.approx((PILLARS_FIT[1].real + 0.5) / PILLARS_SIZE[0])
    assert v[0] == pytest.approx(1 - (PILLARS_FIT[1].imag + 0.5) / PILLARS_SIZE[1])


def test_stars_in_the_image_pack_with_the_references_first() -> None:
    rows = [
        Star(RA0, DEC0, "CENTRE", 7.25),
        Star(RA0 + 30, DEC0, "OUTSIDE", 5.0),
        Star(RA0, DEC0 + 100 * SCALE, "REF", 9.0),
    ]
    data = packed(CARINA, IMAGE, rows)
    assert len(data) == 10
    ref, centre = struct.unpack(">HHB", data[:5]), struct.unpack(">HHB", data[5:])
    assert ref[2] == 90
    # A hundred pixels down the image's 500, give or take the tangent plane's stretch.
    assert abs(ref[1] - 0.7 * 65535) < 1
    assert centre == (round(0.5 * 65535), round(0.5 * 65535), 72)


def test_a_reference_outside_the_image_is_an_error() -> None:
    with pytest.raises(ValueError, match="outside the image: REF"):
        _ = packed(CARINA, IMAGE, [Star(RA0 + 30, DEC0, "REF", 9.0)])


def pinned(*_: object) -> bool:
    return True


def sources_on_disk(tmp_path: Path) -> tuple[Path, Path]:
    images, catalogue = tmp_path / "nasa-images", tmp_path / "2mass-psc"
    images.mkdir()
    catalogue.mkdir()
    for field in FIELDS:
        _ = (images / field.image).write_bytes(IMAGE)
        if field.id == "pillars":
            rows = [Star(PILLARS_CENTRE[0], PILLARS_CENTRE[1], "PILLAR", 8.0)]
        else:
            # The references sit inside this image; the lagoon's shift moves it 0.13 down.
            rows = [Star(RA0, DEC0 - 50 * SCALE, name, 6.0) for name in field.references]
        _ = (catalogue / f"{field.id}-2mass.csv").write_text(table(*rows))
    return images, catalogue


def test_the_site_file_holds_each_fields_stars(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    images, catalogue = sources_on_disk(tmp_path)
    monkeypatch.setattr(nebula_stars, "holds", pinned)

    text, counts = stars_json(images, catalogue)

    found = cast("dict[str, str]", json.loads(text))
    assert list(found) == ["carina", "lagoon", "pillars"]
    assert counts == {"carina": 2, "lagoon": 2, "pillars": 1}
    assert len(base64.b64decode(found["carina"])) == 10
    assert text.endswith("\n")


def test_only_pinned_sources_are_filtered(tmp_path: Path) -> None:
    images, catalogue = sources_on_disk(tmp_path)
    with pytest.raises(ValueError, match=r"carina\.jpg is not the pinned nasa-images file"):
        _ = stars_json(images, catalogue)
