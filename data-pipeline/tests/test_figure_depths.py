from typing import TYPE_CHECKING

from histeclipse_pipeline.figure_depths import (
    depth_rows,
    manifest,
    modern_figure_stars,
    parse_measured,
)

if TYPE_CHECKING:
    from histeclipse_pipeline.sky import Json

FIELDS = "hip_number ra_deg dec_deg vmag parallax parallax_error pm_ra pm_dec"


def table(*rows: str) -> list[str]:
    return [f"line[1] = {FIELDS}", "<DATA>", *rows, "<END>", "ignored|after|the|end"]


#: Two Bright Star Catalogue stars, the first in a modern figure, the second in none.
SKY: Json = {
    "stars": {
        "hr": [2491, 1713, 9999],
        "ra": [101.287, 78.634, 200.0],
        "dec": [-16.716, -8.202, 10.0],
        "vmag": [-1.46, 0.12, 5.0],
    },
    "constellations": [{"id": "CMa", "lines": [[0, 1]]}],
}

MEASURED = parse_measured(
    table(
        # Sirius-like and Rigel-like: bright, matched to their Bright Star numbers.
        "32349|101.287|-16.716|-1.44|379.21|1.58|0|0",
        "24436|78.634|-8.202|0.18|4.22|0.81|0|0",
        # A faint star a culture's figure uses: no Bright Star number; its parallax unmeasured.
        "50000|150.0|20.0|8.5||0|0|0",
        # A star no figure uses: left out.
        "60000|200.0|10.0|5.0|10.0|1.0|0|0",
        "",
    )
)


def test_reads_each_star_with_its_parallax_error() -> None:
    assert MEASURED[32349].error == 1.58
    # An error of 0, or none, is not an error at all.
    assert MEASURED[50000].error is None
    assert MEASURED[50000].star.parallax is None


def test_finds_the_stars_the_modern_figures_use() -> None:
    assert modern_figure_stars(SKY) == {2491, 1713}


def test_gives_every_figure_star_its_depth_by_both_numbers() -> None:
    rows = depth_rows(MEASURED, SKY, {50000, 70000})
    assert rows == [
        (24436, 1713, 78.634, -8.202, 0.18, 4.22, 0.81),
        (32349, 2491, 101.287, -16.716, -1.44, 379.21, 1.58),
        # A culture's star not in the catalogue (70000) is left out.
        (50000, None, 150.0, 20.0, 8.5, None, None),
    ]
    result = manifest(rows)
    assert result["columns"] == ["hip", "hr", "ra", "dec", "vmag", "parallax", "parallaxError"]
    assert result["sources"] == ["esaHipparcosCatalogue", "hipparcos"]
    assert result["licence"] == "CC BY-NC 3.0 IGO"
    assert str(result["credit"]).startswith("ESA: ")
