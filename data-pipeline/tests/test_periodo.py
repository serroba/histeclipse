"""Tests for PeriodO's named periods, by country."""

from typing import TYPE_CHECKING

from histeclipse_pipeline.periodo import _get, citation, periods_file, periods_of  # pyright: ignore[reportPrivateUsage]
from tests.contracts import breaches

if TYPE_CHECKING:
    from histeclipse_pipeline.sky import Json

DUMP: Json = {
    "authorities": {
        "a1": {
            "source": {
                "partOf": {
                    "title": "Life in biblical Israel",
                    "yearPublished": 2001,
                    "creators": [{"name": "King, Philip J."}, {"name": "Stager, Lawrence E."}],
                }
            },
            "periods": {
                "p1": {
                    "label": "Early Bronze",
                    "start": {"in": {"year": "-3499"}},
                    "stop": {"in": {"year": "-2249"}},
                    "spatialCoverage": [
                        {"id": "http://www.wikidata.org/entity/Q801"},
                        {"id": "http://www.wikidata.org/entity/Q999"},
                    ],
                },
                "p2": {"label": "Undated", "start": {"in": {}}, "stop": {"in": {"year": "1"}}},
                "p3": {
                    "label": "Elsewhere",
                    "start": {"in": {"earliestYear": "100"}},
                    "stop": {"in": {"latestYear": "200"}},
                    "spatialCoverage": [{"id": "http://www.wikidata.org/entity/Q1"}],
                },
            },
        },
        "a2": {"source": {"title": "An atlas"}, "periods": {}},
    }
}


def test_cites_sources_shortly() -> None:
    assert citation(_get(DUMP, "authorities", "a1")) == "King & Stager 2001"
    assert citation({"source": {"title": "An atlas"}}) == "An atlas"
    assert (
        citation(
            {
                "source": {
                    "creators": [{"name": "A"}, {"name": "B"}, {"name": "C"}],
                    "yearPublished": 1999,
                }
            }
        )
        == "A et al. 1999"
    )
    assert citation(None) == "PeriodO"


def test_links_a_source_to_its_doi_where_one_is_given_or_found() -> None:
    # PeriodO gives the DOI in the source's id, its link or its reference.
    given: Json = {
        "source": {
            "title": "Levant",
            "yearPublished": 1995,
            "id": "http://dx.doi.org/10.2307/501728",
        }
    }
    assert citation(given) == "[Levant 1995](doi:10.2307/501728)"
    part: Json = {"source": {"partOf": {"title": "Atlas", "url": "https://doi.org/10.1017/x(1)2."}}}
    assert citation(part) == "[Atlas](doi:10.1017/x(1)2)"
    found: Json = {
        "source": {
            "creators": [{"name": "Jean-Paul Demoule"}, {"name": "Catherine Perlès"}],
            "yearPublished": 1993,
        }
    }
    assert citation(found) == "[Jean-Paul Demoule & Catherine Perlès 1993](doi:10.1007/bf00997801)"


def test_keeps_dated_periods_that_cover_a_known_country() -> None:
    citations, periods = periods_of(DUMP, {"Q801": 0})
    assert citations == ["King & Stager 2001"]
    assert periods == [["Early Bronze", -3499, -2249, 0, [0]]]


def test_the_site_file() -> None:
    ring = [(34.0, 29.0), (36.0, 29.0), (36.0, 33.0), (34.0, 29.0)]
    data = periods_file([("Q801", "Israel", [ring])], DUMP, "2026-11-03")
    assert breaches("periods", data) == []
    assert data["countries"] == [
        {"name": "Israel", "rings": [[3400, 2900, 3600, 2900, 3600, 3300, 3400, 2900]]}
    ]
    assert data["periods"] == [["Early Bronze", -3499, -2249, 0, [0]]]
    assert data["accessed"] == "2026-11-03"
