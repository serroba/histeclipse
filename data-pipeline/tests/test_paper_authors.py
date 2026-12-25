"""Tests for who wrote each paper the site cites."""

from __future__ import annotations

import json
from pathlib import Path
from typing import cast

import pytest

from histeclipse_pipeline.paper_authors import (
    LARGEST,
    RECORDS,
    SERVED,
    Author,
    Work,
    build,
    cited,
    cited_files,
    dois_in,
    from_crossref,
    from_datacite,
    lacking,
    person,
    read_records,
    records_text,
    same_given,
    short_name,
    slim,
)


def work(*authors: Author, year: int | None = 2003) -> Work:
    """Make a paper by ``authors``."""
    return {"title": "A title", "year": year, "journal": "Nature", "authors": list(authors)}


def by(family: str, given: str = "", orcid: str = "") -> Author:
    """Make an author."""
    author: Author = {"family": family, "given": given}
    if orcid:
        author["ORCID"] = f"https://orcid.org/{orcid}"
    return author


def people(*authors: Author) -> list[str]:
    """Name the people of papers by one author each."""
    works = {f"10.1000/{i}": work(author) for i, author in enumerate(authors)}
    return cast("list[str]", build({doi: [] for doi in works}, works)["people"])


def test_dois_are_read_without_the_punctuation_round_them() -> None:
    """Brackets that belong to a DOI stay; the markup's own, and a full stop, go."""
    text = "[White](doi:10.1038/Nature01669). (10.1016/S1251-8050(01)01529-4) 10.1000/a."
    assert dois_in(text) == {"10.1038/nature01669", "10.1016/s1251-8050(01)01529-4", "10.1000/a"}


def test_older_dois_keep_their_brackets_and_semicolon() -> None:
    """Written out or as a link writes them, and whatever quotes the prose puts after."""
    text = "10.1130/0091-7613(2002)030%3C0351:ACEE%3E2.0.CO;2), 10.1126/science.1078237))” "
    text += "10.1657/1523-0430(2006)38[436:AYROHM]2.0.CO;2 10.1594/PANGAEA.683655?format=textfile"
    assert dois_in(text) == {
        "10.1130/0091-7613(2002)030<0351:acee>2.0.co;2",
        "10.1126/science.1078237",
        "10.1657/1523-0430(2006)38[436:ayrohm]2.0.co;2",
        "10.1594/pangaea.683655",
    }


def test_files_are_the_texts_and_data_without_tests_or_what_repeats_them(tmp_path: Path) -> None:
    """Tests, the file itself, pictures and very large files are left out."""
    for name in ("src/a.ts", "src/a.test.ts", "src/b.css", "public/data/papers.json"):
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        _ = path.write_text("x")
    _ = (tmp_path / "public/data/huge.json").write_text("x" * (LARGEST + 1))
    assert cited_files(tmp_path) == [("src/a.ts", "x")]


def test_a_doi_leads_to_the_finds_and_layers_that_cite_it() -> None:
    """A human find's papers lead to the find; one cited nowhere with a view, to nothing."""
    claims = {"claims": [{"id": "herto", "source": {"doi": "10.1038/nature01669"}}]}
    files = [
        ("public/data/humans/claims.json", json.dumps(claims)),
        ("public/data/caves.json", '"10.1038/nature01669"'),
        ("src/elsewhere.ts", "10.1000/a"),
    ]
    assert cited(files) == {
        "10.1000/a": [],
        "10.1038/nature01669": ["human:herto", "why:caves"],
    }


def test_crossref_records_lose_their_markup_and_fall_back_to_editors() -> None:
    """A title's tags go; a book with only editors is theirs; an empty record is empty."""
    item = {
        "title": ["<i>Ardipithecus</i>\n   &amp; others"],
        "issued": {"date-parts": [[2009, 10]]},
        "container-title": ["Science"],
        "editor": [by("White", "Tim D.")],
    }
    assert from_crossref(item) == {
        "title": "Ardipithecus & others",
        "year": 2009,
        "journal": "Science",
        "authors": [by("White", "Tim D.")],
    }
    assert from_crossref({}) == {"title": "", "year": None, "journal": "", "authors": []}


def test_datacite_records_tell_people_from_organisations() -> None:
    """A name with one comma is a person's unless said to be an organisation's."""
    creators = [
        {"familyName": "Reich", "givenName": "David", "name": "Reich, David"},
        {"name": "Mallick, Swapan"},
        {"name": "Survey, Geological", "nameType": "Organizational"},
    ]
    made = from_datacite(
        {
            "creators": creators,
            "titles": [{"title": "AADR"}],
            "publicationYear": 2023,
            "publisher": "Harvard Dataverse",
        }
    )
    assert made["authors"] == [
        by("Reich", "David"),
        by("Mallick", "Swapan"),
        {"name": "Survey, Geological"},
    ]
    assert (made["year"], made["journal"]) == (2023, "Harvard Dataverse")
    assert from_datacite({})["title"] == ""


def test_names_in_capitals_are_written_as_names() -> None:
    """Initials stay in capitals, and an author with no name is nobody."""
    shouted = person(by("WHITE", "T. D."))
    assert shouted is not None
    assert shouted.shown == "White, T. D."
    assert person({"given": "Tim"}) is None


@pytest.mark.parametrize(
    ("one", "other", "same"),
    [
        (("tim",), ("tim", "d"), True),
        (("t", "d"), ("tim", "d"), True),
        (("t", "d"), ("tim", "douglas"), True),
        (("t",), ("tim", "d"), False),
        (("t",), ("tim",), False),
        (("tim", "r"), ("tim", "d"), False),
        (("tom",), ("tim", "d"), False),
        ((), ("tim",), False),
    ],
)
def test_forms_of_a_name(one: tuple[str, ...], other: tuple[str, ...], *, same: bool) -> None:
    """Two forms are one name's only where neither says otherwise and both say enough."""
    assert same_given(one, other) is same


def test_forms_of_one_name_are_joined_under_the_fullest() -> None:
    """Accents aside, too."""
    assert people(by("White", "Tim"), by("White", "T. D."), by("White", "Tim D.")) == [
        "White, Tim D."
    ]
    assert len(people(by("Muñoz", "Ana"), by("Munoz", "Ana"))) == 1


def test_a_form_that_could_be_either_of_two_people_stays_its_own() -> None:
    """Tim White may be Tim D. or Tim R."""
    names = people(by("White", "Tim"), by("White", "Tim D."), by("White", "Tim R."))
    assert names == ["White, Tim", "White, Tim D.", "White, Tim R."]


def test_an_orcid_joins_what_a_name_cannot_and_parts_what_it_would() -> None:
    """One ORCID is one person; two are two."""
    assert people(by("White", "T.", "1"), by("White", "Tim", "1")) == ["White, Tim"]
    assert len(people(by("White", "Tim", "1"), by("White", "Tim D.", "2"))) == 2


def test_the_file_names_papers_as_the_site_does_and_skips_what_was_not_found() -> None:
    """Each paper lists its people by their place in the list, first author first."""
    works: dict[str, Work] = {
        "10.1000/a": work(by("White", "Tim D."), by("Asfaw", "Berhane"), {"given": "Nobody"}),
        "10.1000/b": work({"name": "LIGO Scientific Collaboration†"}, year=None),
        "10.1000/d": {"title": "", "year": 2003, "journal": "", "authors": []},
    }
    made = build(
        {"10.1000/a": ["human:herto"], "10.1000/b": [], "10.1000/c": [], "10.1000/d": []}, works
    )
    assert made["people"] == ["Asfaw, Berhane", "LIGO Scientific Collaboration", "White, Tim D."]
    assert made["papers"] == [
        {
            "doi": "10.1000/a",
            "name": "White & Asfaw 2003",
            "title": "A title",
            "journal": "Nature",
            "year": 2003,
            "authors": [2, 0],
            "shown": ["human:herto"],
        },
        {
            "doi": "10.1000/b",
            "name": "LIGO Scientific Collaboration",
            "title": "A title",
            "journal": "Nature",
            "year": None,
            "authors": [1],
            "shown": [],
        },
    ]


def test_a_paper_is_named_for_its_first_author_past_two() -> None:
    """One with nobody named says so."""
    three = [p for p in (person(by(name)) for name in ("White", "Asfaw", "Suwa")) if p is not None]
    assert short_name(three, "A title", 2009).split() == ["White", "et", "al.", "2009"]
    assert short_name([], "A title", 2009) == "A title 2009"


def test_records_are_a_line_each_in_order_and_read_back() -> None:
    """Two branches' new papers land on lines of their own, without affiliations."""
    records = {"10.1000/b": None, "10.1000/a": slim(work(by("White", "Tim", "1")))}
    text = records_text(records)
    assert [line[:12] for line in text.splitlines()] == ['["10.1000/a"', '["10.1000/b"']
    assert read_records(text) == records
    full = cast("Author", cast("object", {**by("White"), "affiliation": [{"name": "Berkeley"}]}))
    assert slim(work(full))["authors"] == [{"family": "White"}]


def test_a_cited_paper_is_lacking_unless_held_or_known_to_nobody() -> None:
    """A DOI neither service has, or has only as a number, cannot be added."""
    nothing: Work = {"title": "", "year": None, "journal": "", "authors": []}
    records = {"10.1000/none": None, "10.1000/bare": nothing, "10.1000/new": work(by("White"))}
    dois = ["10.1000/held", "10.1000/none", "10.1000/bare", "10.1000/new", "10.1000/unasked"]
    served = '{"papers":[{"doi":"10.1000/held"}]}'
    assert lacking(dois, records, served) == ["10.1000/new", "10.1000/unasked"]


def test_search_has_the_authors_of_every_paper_the_site_cites() -> None:
    """Every paper cited is one search finds by its authors."""
    root = Path(__file__).parents[2]
    gone = lacking(
        cited(cited_files(root)),
        read_records((root / RECORDS).read_text(encoding="utf-8")),
        (root / SERVED).read_text(encoding="utf-8"),
    )
    assert gone == [], f"Run `pnpm papers`, then commit {SERVED} and {RECORDS}"
