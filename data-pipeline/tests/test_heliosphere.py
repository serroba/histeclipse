"""The heliosphere's edges: the Voyagers' crossings, their days, and how they are written."""

from __future__ import annotations

import pytest

from histeclipse_pipeline.comets import KM_PER_AU
from histeclipse_pipeline.heliosphere import CROSSINGS, UPWIND, crossing_day, crossing_json


def test_the_four_crossings_are_the_voyagers_each_with_its_paper() -> None:
    assert [(c.craft, c.boundary) for c in CROSSINGS] == [
        ("Voyager 1", "termination-shock"),
        ("Voyager 2", "termination-shock"),
        ("Voyager 1", "heliopause"),
        ("Voyager 2", "heliopause"),
    ]
    assert [c.source for c in CROSSINGS] == ["stone2005", "stone2008", "stone2013", "stone2019"]
    assert {c.command for c in CROSSINGS} == {"-31", "-32"}
    assert UPWIND == (255.7, 5.1)


def test_a_crossing_is_on_its_day_at_noon() -> None:
    # 25 August 2012, noon: JD 2456165.0.
    assert crossing_day(CROSSINGS[2]) == pytest.approx(2456165.0)


def test_a_crossing_is_written_with_its_place_and_distance() -> None:
    written = crossing_json(CROSSINGS[2], (121.6 * KM_PER_AU, 0.0, 0.0))
    assert written["date"] == "2012-08-25"
    assert written["distanceAu"] == 121.6
    assert written["boundary"] == "heliopause"
    assert written["source"] == "stone2013"
