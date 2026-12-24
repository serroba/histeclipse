"""Tests for naming the AADR's papers from their Crossref records."""

from histeclipse_pipeline.aadr_papers import cite_of

DOI = "https://doi.org/10.1126/science.aab3884"
ISSUED = {"date-parts": [[2015, 7, 21]]}


def test_a_paper_is_named_by_first_author_year_and_journal() -> None:
    authors = [{"family": "Raghavan"}, {"family": "Willerslev"}]
    record = {"author": authors, "issued": ISSUED, "container-title": ["Science"]}
    named = {"doi": DOI, "cite": cite_of(record)}
    assert named == {"doi": DOI, "cite": "Raghavan et al. 2015, Science"}
    alone = {"doi": DOI, "cite": cite_of({**record, "author": authors[:1]})}
    assert alone == {"doi": DOI, "cite": "Raghavan 2015, Science"}
    journal = ["Nature Ecology &amp; Evolution"]
    cite = cite_of({**record, "container-title": journal})
    assert cite is not None
    assert cite.endswith("2015, Nature Ecology & Evolution")


def test_a_preprint_is_named_by_where_it_is_posted_if_said() -> None:
    record = {"author": [{"family": "Wang"}], "issued": ISSUED, "container-title": []}
    assert cite_of(record) == "Wang 2015"
    assert cite_of({**record, "institution": [{"name": "bioRxiv"}]}) == "Wang 2015, bioRxiv"


def test_a_record_without_author_or_year_names_nothing() -> None:
    assert cite_of(None) is None
    assert cite_of({"issued": ISSUED}) is None
    assert cite_of({"author": [{"family": "Wang"}], "issued": {"date-parts": [[None]]}}) is None
