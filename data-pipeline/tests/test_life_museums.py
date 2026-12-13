"""Tests for the photos of the stories' fossils from the museums that hold them (GBIF)."""

import hashlib
import json
from typing import TYPE_CHECKING

from histeclipse_pipeline.life_museums import (
    _kept,  # pyright: ignore[reportPrivateUsage]
    genus_key,
    licence_of,
    museums_file,
    specimen,
    specimens,
    write_life_museums,
)
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

PHOTO = "https://images.collections.yale.edu/iiif/2/ypm:e355/full/full/0/default.jpg"
CC0 = "http://creativecommons.org/publicdomain/zero/1.0/"
HOLDERS = {"yale": "Yale University Peabody Museum", "nhm": "Natural History Museum (London)"}


def holder(key: str) -> str | None:
    return HOLDERS.get(key)


def record(key: int, org: str, licence: object = CC0, **over: object) -> dict[str, object]:
    return {
        "key": key,
        "publishingOrgKey": org,
        "catalogNumber": f"VP {key}",
        "species": "Smilodon fatalis",
        "media": [
            {"type": "Sound", "identifier": "https://example.org/roar.mp3", "license": CC0},
            {
                "type": "StillImage",
                "identifier": PHOTO,
                "license": licence,
                "creator": "Marilyn Fox",
            },
        ],
        **over,
    }


def test_reads_open_licences_however_written_and_refuses_the_rest() -> None:
    assert licence_of(CC0) == ("CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/")
    assert licence_of("https://creativecommons.org/licenses/by-nc/4.0/legalcode") == (
        "CC BY-NC 4.0",
        "https://creativecommons.org/licenses/by-nc/4.0/",
    )
    assert licence_of("Usage Conditions Apply") is None
    assert licence_of("http://creativecommons.org/licenses/by-nc-nd/4.0/") is None
    assert licence_of(None) is None


def test_matches_only_an_animal_genus_of_the_very_name() -> None:
    answers: dict[str, object] = {
        "Smilodon": {
            "usageKey": 7,
            "rank": "GENUS",
            "canonicalName": "Smilodon",
            "kingdom": "Animalia",
        },
        "Paladin": {"usageKey": 8, "rank": "FAMILY", "canonicalName": "Paladin"},
        "Lynx": {"usageKey": 9, "rank": "GENUS", "canonicalName": "Lynxa", "kingdom": "Animalia"},
    }

    def fetch(url: str) -> object:
        return answers[url.split("name=")[1].split("&", maxsplit=1)[0]]

    assert genus_key("Smilodon", fetch) == 7
    assert genus_key("Paladin", fetch) is None
    assert genus_key("Lynx", fetch) is None


def test_a_specimen_with_its_photo_holder_and_credit() -> None:
    shown = specimen(record(787017863, "yale"), "Smilodon", holder)
    md5 = hashlib.md5(PHOTO.encode(), usedforsecurity=False).hexdigest()
    assert shown == {
        "photo": f"https://api.gbif.org/v1/image/cache/480x/occurrence/787017863/media/{md5}",
        "of": "Smilodon fatalis",
        "holder": "Yale University Peabody Museum",
        "catalogue": "VP 787017863",
        "by": "Marilyn Fox",
        "licence": "CC0 1.0",
        "licenceUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
        "record": "https://www.gbif.org/occurrence/787017863",
    }


def test_a_specimen_is_left_out_without_an_open_photo_a_holder_or_a_key() -> None:
    assert specimen(record(1, "yale", licence="Usage Conditions Apply"), "Smilodon", holder) is None
    assert specimen(record(1, "unknown"), "Smilodon", holder) is None
    assert specimen({**record(1, "yale"), "key": "1"}, "Smilodon", holder) is None


def test_a_specimen_filed_under_another_genus_is_said_as_the_genus_and_credited_to_its_holder() -> (
    None
):
    plain = record(2, "nhm", species="Panthera leo", catalogNumber="")
    media = plain["media"]
    assert isinstance(media, list)
    del media[1]["creator"]
    shown = specimen(plain, "Smilodon", holder)
    assert shown is not None
    assert shown["of"] == "Smilodon"
    assert shown["catalogue"] is None
    assert shown["by"] == "Natural History Museum (London)"


def test_keeps_up_to_three_one_from_each_holder_first() -> None:
    def fetch(url: str) -> object:
        if "species/match" in url:
            return {
                "usageKey": 7,
                "rank": "GENUS",
                "canonicalName": "Smilodon",
                "kingdom": "Animalia",
            }
        assert "taxonKey=7" in url
        assert "basisOfRecord=FOSSIL_SPECIMEN" in url
        return {
            "results": [
                record(1, "yale"),
                record(2, "yale"),
                record(3, "yale", licence="Usage Conditions Apply"),
                record(4, "nhm"),
            ]
        }

    kept = specimens("Smilodon", fetch, holder)
    assert [each["record"] for each in kept] == [
        "https://www.gbif.org/occurrence/1",
        "https://www.gbif.org/occurrence/4",
        "https://www.gbif.org/occurrence/2",
    ]


def test_a_name_gbif_does_not_know_has_none() -> None:
    assert specimens("Nothing", lambda _url: {}, holder) == []


def test_writes_the_file_from_the_cache_keeping_the_contract(tmp_path: Path) -> None:
    found = specimen(record(1, "yale"), "Smilodon", holder)
    rows: list[dict[str, Json]] = [
        {"name": "Smilodon", "found": [found]},
        {"name": "Nothing", "found": []},
    ]
    _ = (tmp_path / "specimens.jsonl").write_text(
        "\n".join(json.dumps(row) for row in rows) + "\n\n"
    )
    out = tmp_path / "museums.json"
    assert write_life_museums(tmp_path, out) == 1
    written = read_json(out)
    assert isinstance(written, dict)
    names = written["names"]
    assert isinstance(names, dict)
    assert list(names) == ["Smilodon"]
    assert written["sources"] == ["gbif"]
    assert breaches("life-museums", written) == []
    assert _kept(tmp_path / "absent.jsonl") == {}


def test_the_file_names_two_photographers_with_and() -> None:
    found = specimen(record(1, "yale"), "Smilodon", holder)
    assert found is not None
    made = museums_file(
        {"Smilodon": [{**found, "by": "J. Falconnet & P. Massicard"}]}, "2026-12-13"
    )
    names = made["names"]
    assert isinstance(names, dict)
    smilodon = names["Smilodon"]
    assert isinstance(smilodon, list)
    first = smilodon[0]
    assert isinstance(first, dict)
    assert first["by"] == "J. Falconnet and P. Massicard"


def test_the_file_keeps_only_names_with_a_photo() -> None:
    made = museums_file({"Smilodon": [], "Lynx": []}, "2026-12-13")
    assert made["names"] == {}
    assert made["accessed"] == "2026-12-13"
