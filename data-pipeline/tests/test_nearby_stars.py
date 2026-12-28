from histeclipse_pipeline.nearby_stars import (
    MIN_PARALLAX_OVER_ERROR,
    NearStar,
    manifest,
    parse_near,
)

FIELDS = "hip_number ra_deg dec_deg vmag parallax parallax_error pm_ra pm_dec bv_color"


def table(*rows: str) -> list[str]:
    return [f"line[1] = {FIELDS}", "<DATA>", *rows, "<END>", "ignored|after|the|end"]


def test_keeps_only_stars_whose_distance_is_well_measured_brightest_first() -> None:
    stars = parse_near(
        table(
            # Proxima-like: a large parallax, well measured, faint.
            "70890|217.4|-62.7|11.01|772.33|2.42|-3775.4|765.5|1.81",
            # Sirius-like: bright, near.
            "32349|101.3|-16.7|-1.44|379.21|1.58|-546.0|-1223.1|0.01",
            # A parallax only twice its error: left out.
            "1|10.0|10.0|8.0|2.0|1.0|0|0|0.5",
            # No parallax at all, and a negative one: left out.
            "2|20.0|20.0|7.0||1.0|0|0|0.5",
            "3|30.0|30.0|7.0|-1.0|0.5|0|0|0.5",
            # No colour: kept, its colour unknown.
            "4|40.0|-40.0|6.0|50.0|1.0|0|0|",
            "",
        )
    )
    assert [star.hip for star in stars] == [32349, 4, 70890]
    assert stars[1].bv is None
    assert all(star.parallax >= MIN_PARALLAX_OVER_ERROR for star in stars)
    # Moved to J2000 along its proper motion: Sirius's declination, -1.2 arcseconds a year.
    assert abs(stars[0].dec - (-16.7 - 1223.1 * 8.75 / 3_600_000)) < 1e-9


def test_writes_a_row_per_star_rounded() -> None:
    star = NearStar(32349, 101.28716, -16.71612, 379.214, -1.444, 0.009)
    result = manifest([star, NearStar(4, 40.0, -40.0, 50.0, 6.0, None)])
    assert result["sources"] == ["esaHipparcosCatalogue", "hipparcos"]
    assert result["licence"] == "CC BY-NC 3.0 IGO"
    assert str(result["credit"]).startswith("ESA: ")
    assert result["minParallaxOverError"] == MIN_PARALLAX_OVER_ERROR
    assert result["columns"] == ["ra", "dec", "parallax", "vmag", "bv"]
    assert result["stars"] == [
        (101.287, -16.716, 379.21, -1.44, 0.01),
        (40.0, -40.0, 50.0, 6.0, None),
    ]
