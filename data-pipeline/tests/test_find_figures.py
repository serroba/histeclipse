"""Tests for the pictures on the find stories' cards: the Commons files the finds name."""

from histeclipse_pipeline.find_figures import (
    as_prettier,
    commons_figure,
    figures_file,
    named_files,
)


def info(licence: str | None) -> object:
    metadata: dict[str, object] = {"Artist": {"value": "<a href='x'>A. Photographer</a>"}}
    if licence is not None:
        metadata["LicenseShortName"] = {"value": licence}
        metadata["LicenseUrl"] = {"value": "https://creativecommons.org/licenses/by-sa/4.0"}
    return {
        "query": {
            "pages": {
                "1": {
                    "imageinfo": [
                        {
                            "thumburl": "https://upload.wikimedia.org/x/640px-S.jpg?utm_source=x",
                            "thumbwidth": 640,
                            "thumbheight": 480,
                            "descriptionurl": "https://commons.wikimedia.org/wiki/File:S.jpg",
                            "extmetadata": metadata,
                        }
                    ]
                }
            }
        }
    }


def test_names_each_commons_file_once_in_order() -> None:
    texts = [
        "figure: { commons: 'Sinosauropteryx GMV 2124.jpg' },\nfigure: {commons:'B.png'}",
        "figure: { commons: 'Sinosauropteryx GMV 2124.jpg' } // again",
    ]
    assert named_files(texts) == ["Sinosauropteryx GMV 2124.jpg", "B.png"]


def test_keeps_a_free_file_with_its_credit() -> None:
    asked: list[str] = []

    def fetch(url: str) -> object:
        asked.append(url)
        return info("CC BY-SA 4.0")

    assert commons_figure("S G.jpg", fetch) == {
        "src": "https://upload.wikimedia.org/x/640px-S.jpg",
        "width": 640,
        "height": 480,
        "artist": "A. Photographer",
        "licence": "CC BY-SA 4.0",
        "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0",
        "filePage": "https://commons.wikimedia.org/wiki/File:S.jpg",
    }
    assert "iiurlwidth=640" in asked[0]
    assert "File%3AS%20G.jpg" in asked[0]


def test_leaves_out_a_file_without_a_free_licence_or_missing() -> None:
    assert commons_figure("S.jpg", lambda _url: info(None)) is None
    assert commons_figure("S.jpg", lambda _url: info("Fair use")) is None
    assert commons_figure("S.jpg", lambda _url: {"query": {"pages": {"-1": {}}}}) is None
    assert commons_figure("S.jpg", lambda _url: {}) is None


def test_the_file_lists_the_files_by_name() -> None:
    made = figures_file({"B.png": {"src": "b"}, "A.png": {"src": "a"}}, "2026-12-13")
    assert made["sources"] == ["wikimediaCommons"]
    assert made["accessed"] == "2026-12-13"
    files = made["files"]
    assert isinstance(files, dict)
    assert list(files) == ["A.png", "B.png"]


def test_writes_json_as_prettier_does() -> None:
    written = as_prettier({"sources": ["wikimediaCommons"], "files": {"A": {"w": 1}}})
    assert written.splitlines() == [
        "{",
        '  "sources": ["wikimediaCommons"],',
        '  "files": {',
        '    "A": {',
        '      "w": 1',
        "    }",
        "  }",
        "}",
    ]
    assert written.endswith("}\n")
