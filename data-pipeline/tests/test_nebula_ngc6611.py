import json
import math
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest

from histeclipse_pipeline.nebula_ngc6611 import (
    LOG_Q0,
    STARS,
    TABLE,
    degrees,
    log_q0,
    placed,
    separation,
    stars_json,
    total,
)
from histeclipse_pipeline.nebula_stars import webb
from tests.contracts import DATA, breaches

if TYPE_CHECKING:
    from pathlib import Path

SERVED = DATA / "nebulae" / "ngc6611-stars.json"


def table(shift: float = 0.0, *, without: int | None = None) -> str:
    """The Gaia rows as the store holds them, at Evans's positions moved ``shift`` degrees."""
    lines = ["source_id,ra,dec,parallax,parallax_error,ruwe,phot_g_mean_mag"]
    for star in STARS:
        if star.gaia == without:
            continue
        ra = degrees(star.ra, hours=True)
        dec = degrees(star.dec, hours=False) + shift
        lines.append(f"{star.gaia},{ra},{dec},0.58,0.02,1.0,9.5")
    return "\n".join(lines) + "\n"


def test_reads_sexagesimal_positions() -> None:
    assert degrees("18 18 36.00", hours=True) == pytest.approx(274.65)
    assert degrees("-13 48 03.6", hours=False) == pytest.approx(-13.801)
    assert degrees("13 48 03.6", hours=False) == pytest.approx(13.801)


def test_measures_small_separations() -> None:
    assert separation(10.0, 0.0, 10.0, 1 / 3600) == pytest.approx(1.0)
    # An arcsecond of right ascension is less on the sky away from the equator.
    assert separation(10.0, 60.0, 10.0 + 2 / 3600, 60.0) == pytest.approx(1.0, rel=1e-3)


def test_reads_martins_observational_scale() -> None:
    assert log_q0("O4 V") == 49.44
    assert log_q0("O9.5 III") == 48.42
    # Giants give more than dwarfs, and earlier types more than later ones.
    for subtype, dwarf in LOG_Q0["V"].items():
        assert LOG_Q0["III"][subtype] >= dwarf
    assert list(LOG_Q0["V"].values()) == sorted(LOG_Q0["V"].values(), reverse=True)


def test_every_star_reads_a_row_of_the_tables() -> None:
    assert len(STARS) == len({star.gaia for star in STARS}) == 13
    for star in STARS:
        assert log_q0(star.row) > 47


def test_the_cluster_gives_as_mcleod_et_al_found() -> None:
    stars = placed(table())
    # McLeod et al. (2016) give log Q0 = 49.87 from the same stars and tables; the rows read
    # for the uncertain types move it by a few hundredths.
    assert total(stars) == pytest.approx(49.95, abs=0.01)
    assert abs(total(stars) - 49.87) < 0.1


def test_places_the_stars_beyond_the_pillars_to_the_north_west() -> None:
    stars = {each.star.name: each for each in placed(table())}
    # W205, the brightest, beyond the picture's right (west) edge, a little above its middle.
    assert stars["W205"].u > 1
    assert 0.5 < stars["W205"].v < 1
    # W401 and W367 stand in front of the Pillars on the picture.
    for name in ("W401", "W367"):
        assert 0 < stars[name].u < 1
        assert 0 < stars[name].v < 1
    # HD 168504 is a third of a degree to the east, far beyond the left edge.
    assert stars["HD 168504"].u < -4


def test_a_star_missing_from_the_table_is_an_error() -> None:
    with pytest.raises(ValueError, match="W197: Gaia DR3 4146599166888812032 is not"):
        _ = placed(table(without=4146599166888812032))


def test_a_source_far_from_the_published_position_is_an_error() -> None:
    with pytest.raises(ValueError, match=r"W205: .* lies 1\.8 arcsec"):
        _ = placed(table(0.5 / 1000))


def test_writes_the_served_file(tmp_path: Path) -> None:
    _ = (tmp_path / TABLE).write_text(table())
    text, stars = stars_json(tmp_path)
    made = cast("dict[str, list[dict[str, object]]]", json.loads(text))
    assert breaches("nebula-ngc6611-stars", made) == []
    assert [each["name"] for each in made["stars"]] == [star.name for star in STARS]
    assert len(stars) == 13
    assert made["stars"][0]["gaia"] == "4146599132529067520"


def test_the_served_file_follows_the_code() -> None:
    served = cast("dict[str, list[dict[str, object]]]", json.loads(SERVED.read_text()))
    assert breaches("nebula-ngc6611-stars", served) == []
    rows = served["stars"]
    assert [(row["name"], row["type"], row["row"]) for row in rows] == [
        (star.name, star.type, star.row) for star in STARS
    ]
    for row, star in zip(rows, STARS, strict=True):
        assert row["gaia"] == str(star.gaia)
        assert row["logQ"] == log_q0(star.row)
        ra, dec = cast("float", row["ra"]), cast("float", row["dec"])
        assert separation(ra, dec, degrees(star.ra, hours=True), degrees(star.dec, hours=False)) < 1
        u, v = webb(np.array([ra]), np.array([dec]))
        across: list[float] = u.tolist()  # pyright: ignore[reportAny]
        up: list[float] = v.tolist()  # pyright: ignore[reportAny]
        assert math.isclose(across[0], cast("float", row["u"]), abs_tol=1e-4)
        assert math.isclose(up[0], cast("float", row["v"]), abs_tol=1e-4)
