"""Tests for what DNA says of where a lineage arose and when it reached other lands."""

import json
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.life_spread import (
    SPREADS,
    Seeds,
    place_of,
    spread_file,
    write_life_spread,
)
from tests.contracts import breaches

if TYPE_CHECKING:
    from pathlib import Path

LANDS = ("North America", "South America", "Europe", "Africa", "Asia", "Oceania", "Antarctica")


def seeds() -> Seeds:
    """Three places a land, at every step the moments fall in: told apart by land and step."""
    return {
        step: {
            land: [(float(at), float(step)), (at + 0.5, step + 0.5), (at + 0.25, step + 0.25)]
            for at, land in enumerate(LANDS)
        }
        for step in range(0, 90, 5)
    }


def numbers() -> dict[str, dict[str, int]]:
    names = {moment.clade for spread in SPREADS for view in spread.views for moment in view.moments}
    names |= {spread.clade for spread in SPREADS}
    return {"birds": {name: 100 + at for at, name in enumerate(sorted(names))}}


def test_a_land_is_placed_where_it_lay_at_the_step_nearest_the_moment() -> None:
    assert place_of(seeds(), "Oceania", 47) == (5.0, 45.0)
    assert place_of(seeds(), "Oceania", 44) == (5.0, 45.0)
    # Asia's place is its third: in China, nearer the way from Australia.
    assert place_of(seeds(), "Asia", 27) == (4.25, 25.25)
    with pytest.raises(ValueError, match="no place is kept for Oceania at 300 Ma"):
        _ = place_of(seeds(), "Oceania", 300)


def test_each_lineage_has_its_views_apart_and_each_moment_its_place() -> None:
    built = spread_file(numbers(), seeds(), "2026-11-29")
    assert breaches("life-spread", built) == []
    assert built["sources"] == ["moyle2016", "oliveros2019", "wright2008", "gplates"]
    lineages = built["lineages"]
    assert isinstance(lineages, list)
    songbirds = lineages[0]
    assert isinstance(songbirds, dict)
    assert songbirds["pbdb"] == numbers()["birds"]["Passeriformes"]
    views = songbirds["views"]
    assert isinstance(views, list)
    assert [view["name"] for view in views if isinstance(view, dict)] == [
        "[Oliveros et al. 2019](oliveros2019)",
        "[Moyle et al. 2016](moyle2016)",
    ]
    first = views[0]
    assert isinstance(first, dict)
    moments = first["moments"]
    assert isinstance(moments, list)
    arose, reached = moments[0], moments[4]
    assert isinstance(arose, dict)
    assert isinstance(reached, dict)
    # The stories' Oceania is said as Australia; a moment that led nowhere has no way on.
    assert (arose["ma"], arose["at"], arose["place"], arose["to"]) == (
        47,
        "Australia",
        [5.0, 45.0],
        [],
    )
    assert reached["to"] == [{"land": "Asia", "place": [4.25, 25.25]}]
    # Apostrophes are set as the site's own texts have them.
    assert first["notes"]
    assert "'" not in json.dumps(lineages, ensure_ascii=False)


def test_the_moments_of_a_view_run_from_the_oldest_and_are_of_names_in_the_stories() -> None:
    for spread in SPREADS:
        for view in spread.views:
            ages = [moment.ma for moment in view.moments]
            assert ages == sorted(ages, reverse=True), view.name
    lacking = numbers()
    del lacking["birds"]["Corvides"]
    with pytest.raises(ValueError, match="Corvides is not in its group's stories"):
        _ = spread_file(lacking, seeds(), "2026-11-29")


def test_writes_the_file_from_the_stories_and_the_kept_places(tmp_path: Path) -> None:
    stories = tmp_path / "stories"
    stories.mkdir()
    named = numbers()["birds"]
    # A genus of a lineage's name comes after it: the lineage's number is the one read.
    story = {"names": [*named, "Passeri"], "pbdb": [*named.values(), 7]}
    _ = (stories / "birds.json").write_text(json.dumps(story))
    cache = tmp_path / "seeds.json"
    _ = cache.write_text(json.dumps({str(step): lands for step, lands in seeds().items()}))
    out = tmp_path / "spread.json"

    count = write_life_spread(stories, cache, out)

    assert count == sum(len(view.moments) for spread in SPREADS for view in spread.views)
    text = out.read_text()
    assert text.endswith("}\n")
    assert '"stepMa":5' in text
    assert f'"pbdb":{named["Passeri"]},"title":"The way out of Australia opens' in text
