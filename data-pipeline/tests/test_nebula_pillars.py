import base64
import struct
from typing import TYPE_CHECKING

import numpy as np
import pytest

from histeclipse_pipeline import nebula_pillars
from histeclipse_pipeline.nebula_pillars import (
    CENTRE,
    MODEL,
    POINTS,
    faces,
    pack,
    pillar_points,
    sample,
    write_pillars,
)

if TYPE_CHECKING:
    from pathlib import Path

#: Corners (x, y, z) of each triangle, in the STL's axes.
Triangle = tuple[tuple[float, float, float], ...]

ROOF: Triangle = ((0, 0, 30), (10, 0, 30), (0, 10, 30))
WALL: Triangle = ((0, 0, 30), (0, 0, 40), (0, 10, 30))
BASE: Triangle = ((0, 0, 5), (10, 0, 30), (0, 10, 30))


def stl(*triangles: Triangle) -> bytes:
    """A binary STL: an 80-byte header, the count, then a normal, three corners and two bytes."""
    rows = b"".join(
        struct.pack("<12fH", 0, 0, 0, *(value for corner in each for value in corner), 0)
        for each in triangles
    )
    return bytes(80) + struct.pack("<I", len(triangles)) + rows


def pinned(*_: object) -> bool:
    return True


def test_faces_drop_the_print_base() -> None:
    kept = faces(stl(ROOF, BASE, WALL))
    assert kept.shape == (2, 3, 3)
    assert kept[:, :, 2].min() == 30


def test_points_lie_on_the_surface_and_take_its_light() -> None:
    points, light = sample(faces(stl(ROOF)), count=500, seed=1)
    assert points.shape == (500, 3)
    assert np.allclose(points[:, 2], 30)
    assert np.all(points[:, 0] + points[:, 1] <= 10 + 1e-9)
    assert np.all(points[:, :2] >= 0)
    # The roof faces +Z, the light's last component.
    assert np.allclose(light, 0.8)


def test_the_sample_follows_area_and_seed() -> None:
    small: Triangle = ((0, 0, 30), (1, 0, 30), (0, 1, 30))
    points, _ = sample(faces(stl(ROOF, small)), count=2000, seed=2)
    on_small = np.count_nonzero(points[:, 0] + points[:, 1] <= 1)
    # The roof has 100 times the small one's area: about 1% of points land there, plus the
    # roof's own corner, a further 1%.
    assert 10 < on_small < 80
    again, _ = sample(faces(stl(ROOF, small)), count=2000, seed=2)
    assert np.array_equal(points, again)


def test_a_word_packs_three_nine_bit_coordinates_and_five_bits_of_light() -> None:
    # STL (7, -5, 61) is the packing cube's centre: 255.5 of 511, which rounds to even, 256.
    centre = np.array([[CENTRE[0], -CENTRE[2], CENTRE[1]]])
    far = np.array([[1000.0, 1000.0, -1000.0]])
    words = pack(np.concatenate([centre, far]), np.array([0.8, -2.0]))
    assert words.tolist() == [
        256 | 256 << 9 | 256 << 18 | 28 << 27,
        511 | 0 << 9 | 0 << 18 | 0 << 27,
    ]


def test_the_site_file_is_base64_words_and_a_newline() -> None:
    made = pillar_points(stl(ROOF, WALL))
    assert made.endswith(b"\n")
    words = np.frombuffer(base64.b64decode(made), dtype="<u4")
    assert len(words) == POINTS
    # Same file, byte for byte, the site's 1,024,001 bytes.
    assert len(made) == 1_024_001
    assert made == pillar_points(stl(ROOF, WALL))


def test_only_the_pinned_model_is_filtered(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    _ = (tmp_path / MODEL).write_bytes(stl(ROOF, WALL))
    out = tmp_path / "pillars.b64"
    with pytest.raises(ValueError, match="not the pinned STScI four-pillar model"):
        _ = write_pillars(tmp_path, out)
    assert not out.exists()

    monkeypatch.setattr(nebula_pillars, "holds", pinned)
    assert write_pillars(tmp_path, out) == POINTS
    assert out.read_bytes() == pillar_points(stl(ROOF, WALL))
