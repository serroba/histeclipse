"""Tests for linking the studies the GVP's volcano summaries name to their DOIs (#1645)."""

import json
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.volcano_citations import (
    MAPPING,
    Citation,
    citations_in,
    distinctive_words,
    keep_reviewed,
    link_details,
    link_summary,
    match_of,
    matches,
    plain_summary,
)

if TYPE_CHECKING:
    from histeclipse_pipeline.sky import Json

SIANI = Citation(text="Siani et al., 2004", surnames=("Siani",), et_al=True, year=2004)


def record(**changes: object) -> dict[str, object]:
    """A Crossref record for Siani et al. 2004 on Palinuro, with any field changed."""
    base: dict[str, object] = {
        "DOI": "10.1000/palinuro",
        "type": "journal-article",
        "issued": {"date-parts": [[2004, 5]]},
        "title": ["Tephrostratigraphy of the Palinuro seamount"],
        "author": [{"family": "Siani"}, {"family": "Sulpizio"}, {"family": "Paterne"}],
        "container-title": ["Journal of Volcanology"],
    }
    return base | changes


def test_citations_in_finds_bracketed_and_narrative_forms_once_each() -> None:
    summary = (
        "An ash layer (Siani et al., 2004; Limburg and Varekamp, 1991) and lavas "
        "(Yilmaz, 1990). Uslular et al. (2021) dated it; Uslular et al. (2021) again."
    )
    found = citations_in(summary)
    assert [each.text for each in found] == [
        "Siani et al., 2004",
        "Limburg and Varekamp, 1991",
        "Yilmaz, 1990",
        "Uslular et al. (2021)",
    ]
    assert found[1].surnames == ("Limburg", "Varekamp")
    assert not found[1].et_al
    assert found[0].et_al
    assert found[3].year == 2021


def test_citations_in_ignores_years_that_name_no_study() -> None:
    assert citations_in("It erupted in (1631) and again in 1944 (VEI 3).") == []


def test_distinctive_words_drop_the_generic_ones() -> None:
    assert distinctive_words("Hasandag-Keciboyduran Volcanic Complex") == [
        "hasandag",
        "keciboyduran",
    ]
    assert distinctive_words("Unnamed Volcanic Field") == []


def test_matches_a_record_by_year_authors_and_the_volcano_in_its_title() -> None:
    assert matches(SIANI, record(), "Palinuro")


def test_matches_refuses_another_year() -> None:
    assert not matches(SIANI, record(issued={"date-parts": [[2005]]}), "Palinuro")


def test_matches_refuses_another_first_author() -> None:
    assert not matches(
        SIANI,
        record(author=[{"family": "Paterne"}, {"family": "Siani"}, {"family": "X"}]),
        "Palinuro",
    )


def test_matches_refuses_et_al_with_too_few_authors() -> None:
    assert not matches(SIANI, record(author=[{"family": "Siani"}]), "Palinuro")


def test_matches_wants_exactly_the_two_authors_named() -> None:
    two = Citation(
        text="Limburg and Varekamp, 1991", surnames=("Limburg", "Varekamp"), et_al=False, year=1991
    )
    pair = record(
        issued={"date-parts": [[1991]]},
        title=["Young pumice deposits on Nisyros, Greece"],
        author=[{"family": "Limburg"}, {"family": "Varekamp"}],
    )
    assert matches(two, pair, "Nisyros")
    third = [{"family": "Limburg"}, {"family": "Varekamp"}, {"family": "Other"}]
    assert not matches(two, pair | {"author": third}, "Nisyros")


def test_matches_folds_accents_and_case() -> None:
    cited = Citation(text="Y\u0131lmaz, 1990", surnames=("Yilmaz",), et_al=False, year=1990)
    assert matches(
        cited,
        record(
            issued={"date-parts": [[1990]]},
            title=["Geology of KULA"],
            author=[{"family": "YILMAZ"}],
        ),
        "Kula",
    )


def test_matches_refuses_a_title_without_the_volcano() -> None:
    assert not matches(SIANI, record(title=["Tephra in the Tyrrhenian Sea"]), "Palinuro")


def test_matches_refuses_datasets_and_preprints() -> None:
    assert not matches(SIANI, record(type="dataset"), "Palinuro")
    assert not matches(SIANI, record(type="posted-content"), "Palinuro")


def test_match_of_keeps_one_match_and_refuses_two() -> None:
    kept = match_of(SIANI, [record(), record(title=["Unrelated"])], "Palinuro")
    assert kept is not None
    assert cast("dict[str, Json]", kept)["doi"] == "10.1000/palinuro"
    assert match_of(SIANI, [record(), record(DOI="10.1000/other")], "Palinuro") is None
    assert match_of(SIANI, [record(DOI="10.1000/PALINURO"), record()], "Palinuro") is not None


def test_link_summary_keeps_every_word() -> None:
    summary = "Dated (Siani et al., 2004; Yilmaz, 1990)."
    linked = link_summary(summary, {"Siani et al., 2004": "10.1000/palinuro"})
    assert linked == "Dated ([Siani et al., 2004](doi:10.1000/palinuro); Yilmaz, 1990)."
    assert plain_summary(linked) == summary


def test_link_details_relinks_from_the_plain_words() -> None:
    details: dict[str, Json] = {
        "volcanoes": {
            "1": {"summary": "Dated ([Siani et al., 2004](doi:10.1000/old))."},
            "2": {"summary": "No studies.", "photo": None},
        }
    }
    count = link_details(details, {"1": {"Siani et al., 2004": "10.1000/palinuro"}})
    assert count == 1
    volcanoes = cast("dict[str, dict[str, Json]]", details["volcanoes"])
    assert volcanoes["1"]["summary"] == "Dated ([Siani et al., 2004](doi:10.1000/palinuro))."
    assert volcanoes["2"]["summary"] == "No studies."


def test_matches_refuses_reviews_and_corrections() -> None:
    assert not matches(SIANI, record(title=["Book review: Palinuro and its seamount"]), "Palinuro")
    assert not matches(SIANI, record(title=["Erratum to: Palinuro tephra"]), "Palinuro")


def test_a_common_word_of_a_name_does_not_show_a_title_is_about_it() -> None:
    assert distinctive_words("Heart Peaks") == []


def test_match_of_marks_its_matches_strict() -> None:
    kept = match_of(SIANI, [record()], "Palinuro")
    assert kept is not None
    assert cast("dict[str, Json]", kept)["tier"] == "strict"


def test_a_rebuild_keeps_the_reviewed_matches_unless_a_strict_one_replaces_them() -> None:
    reviewed: dict[str, object] = {
        "citation": "Yilmaz, 1990",
        "doi": "10.1000/y",
        "tier": "reviewed",
    }
    stale: dict[str, object] = {
        "citation": "Siani et al., 2004",
        "doi": "10.1000/s",
        "tier": "strict",
    }
    replaced: dict[str, object] = {
        "citation": "Siani et al., 2004",
        "doi": "10.1000/r",
        "tier": "reviewed",
    }
    fresh: Json = {"citation": "Siani et al., 2004", "doi": "10.1000/palinuro", "tier": "strict"}
    merged = keep_reviewed({"1": [fresh]}, {"1": [reviewed, stale, replaced], "2": [reviewed]})
    assert merged == {"1": [fresh, cast("Json", reviewed)], "2": [cast("Json", reviewed)]}


def test_every_kept_match_has_a_tier_and_each_reviewed_one_says_why() -> None:
    volcanoes = cast(
        "dict[str, list[dict[str, object]]]", json.loads(MAPPING.read_text())["volcanoes"]
    )
    entries = [each for found in volcanoes.values() for each in found]
    assert all(each.get("tier") in {"strict", "reviewed"} for each in entries)
    reviewed = [each for each in entries if each["tier"] == "reviewed"]
    assert reviewed
    assert all(isinstance(each.get("why"), str) and each["why"] for each in reviewed)
