"""Tests for each museum photo's page at its museum, and each museum's place (GBIF)."""

from typing import TYPE_CHECKING

from histeclipse_pipeline.life_museum_links import (
    NHM_SPECIMENS,
    linked,
    place_of,
    source_of,
    web_address,
    with_location,
)

if TYPE_CHECKING:
    from histeclipse_pipeline.sky import Json

GBIF = "https://api.gbif.org/v1"


def test_says_web_addresses_as_https_and_leaves_out_the_rest() -> None:
    assert web_address("http://mczbase.mcz.harvard.edu/guid/MCZ:VP:1") == (
        "https://mczbase.mcz.harvard.edu/guid/MCZ:VP:1"
    )
    assert web_address(" https://geocollections.info/specimen/1 ") == (
        "https://geocollections.info/specimen/1"
    )
    assert web_address("http://localhost/caadmin/media/1") is None
    assert web_address("http://collections.local/1") is None
    assert web_address("urn:uuid:1f4c0c61") is None
    assert web_address("NRM:PAL:P00002058") is None
    assert web_address(None) is None


def test_finds_the_museum_page_in_references_then_the_record_identifier() -> None:
    both: dict[str, object] = {
        "references": "http://peabody.yale.edu/r/1",
        "occurrenceID": "https://x.org/2",
    }
    assert source_of(both) == "https://peabody.yale.edu/r/1"
    paris = "https://coldb.mnhn.fr/catalognumber/mnhn/f/a24321"
    arctos = "https://arctos.database.museum/guid/NMMNH:Paleo:71296"
    assert source_of({"occurrenceID": paris}) == paris
    assert source_of({"references": arctos, "occurrenceID": paris}) == paris
    assert source_of({"occurrenceID": arctos}) is None
    assert source_of({"occurrenceID": "4096b931-0c6c"}) is None


def test_says_the_london_museum_page_from_its_bare_identifier() -> None:
    uuid = "4096b931-0c6c-49f1-a763-e1332d908538"
    assert source_of({"datasetKey": NHM_SPECIMENS, "occurrenceID": uuid}) == (
        f"https://data.nhm.ac.uk/object/{uuid}"
    )
    assert source_of({"datasetKey": NHM_SPECIMENS, "occurrenceID": "PV P 64077"}) is None
    assert source_of({"datasetKey": NHM_SPECIMENS}) is None
    assert source_of({"datasetKey": "other", "occurrenceID": uuid}) is None


def test_reads_a_museum_place_as_far_as_gbif_knows_it() -> None:
    assert place_of(
        {"city": " New Haven ", "country": "US", "homepage": ["http://www.peabody.yale.edu"]}
    ) == {"city": "New Haven", "country": "US", "homepage": "https://www.peabody.yale.edu"}
    assert place_of({"city": "", "country": "USA", "homepage": []}) == {
        "city": None,
        "country": None,
        "homepage": None,
    }


def test_writes_sources_and_places_into_the_file() -> None:
    def photo(key: int, holder: str) -> dict[str, Json]:
        return {"holder": holder, "record": f"https://www.gbif.org/occurrence/{key}"}

    answers: dict[str, object] = {
        f"{GBIF}/occurrence/1": {"publishingOrgKey": "yale", "references": "http://y.edu/1"},
        f"{GBIF}/occurrence/2": {"publishingOrgKey": "nhm", "occurrenceID": "4096b931"},
        f"{GBIF}/occurrence/3": {},
        f"{GBIF}/organization/yale": {"city": "New Haven", "country": "US"},
        f"{GBIF}/organization/nhm": {"city": "London", "country": "GB"},
    }
    file: dict[str, Json] = {
        "schemaVersion": 1,
        "names": {"Smilodon": [photo(1, "Yale"), photo(2, "NHM")], "Lynx": [photo(3, "Gone")]},
    }
    done = linked(file, answers.__getitem__)
    assert done["schemaVersion"] == 1
    assert done["museums"] == {
        "NHM": {"city": "London", "country": "GB", "homepage": None},
        "Yale": {"city": "New Haven", "country": "US", "homepage": None},
    }
    assert done["names"] == {
        "Smilodon": [{**photo(1, "Yale"), "source": "https://y.edu/1"}, photo(2, "NHM")],
        "Lynx": [photo(3, "Gone")],
    }


def test_find_place_is_independent_of_holder_and_can_be_missing_on_refresh() -> None:
    photo: dict[str, Json] = {
        "holder": "Paris",
        "source": "https://arctos.database.museum/guid/A:1",
    }
    located = with_location(photo, {"continent": "SOUTH_AMERICA", "countryCode": "BR"})
    assert located == {"holder": "Paris", "foundRegion": "South America", "foundCountry": "BR"}
    assert with_location(located, {"countryCode": "ZZ"}) == {"holder": "Paris"}
    assert with_location(located, {"continent": "UNKNOWN", "countryCode": "??"}) == {
        "holder": "Paris"
    }
