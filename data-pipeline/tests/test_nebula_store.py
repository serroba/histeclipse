import hashlib
import io
import json
import shutil
import subprocess
import tarfile
from typing import TYPE_CHECKING, override

import pytest

from histeclipse_pipeline import nebula_store
from histeclipse_pipeline.nebula_budget import REPOSITORY
from histeclipse_pipeline.nebula_ngc6611 import SOURCE as NGC6611_SOURCE
from histeclipse_pipeline.nebula_ngc6611 import TABLE as NGC6611_TABLE
from histeclipse_pipeline.nebula_pillars import MODEL
from histeclipse_pipeline.nebula_pillars import SOURCE as PILLARS_SOURCE
from histeclipse_pipeline.nebula_stars import CATALOGUE, FIELDS, IMAGES
from histeclipse_pipeline.nebula_store import (
    Raw,
    Source,
    StoreError,
    Transport,
    digest,
    ensure,
    holds,
    load,
    packer,
    parse,
    sources,
)

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

ROCK = b"pillar rock " * 100
ROCK_URL = "https://assets.science.nasa.gov/rock.bin"
PAGE = b"<html>a release page</html>"


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def manifest(**changes: Json) -> dict[str, Json]:
    made: dict[str, Json] = {
        "source": "test-source",
        "title": "A test source",
        "page": "https://example.org/source/",
        "credit": "Its makers",
        "licence": "CC BY 4.0",
        "pin": "Release 1",
        "files": [
            {
                "name": "rock.bin",
                "url": ROCK_URL,
                "sha256": sha(ROCK),
                "size": len(ROCK),
                "accessed": "2026-12-20",
                "exact": True,
            },
            {
                "name": "page.html",
                "url": "https://example.org/source/",
                "sha256": sha(PAGE),
                "size": len(PAGE),
                "accessed": "2026-12-20",
                "exact": False,
                "credit": "Its makers and their partners",
            },
        ],
    }
    made.update(changes)
    return made


def with_file(**changes: Json) -> dict[str, Json]:
    base = manifest()
    files = base["files"]
    assert isinstance(files, list)
    first = files[0]
    assert isinstance(first, dict)
    first.update(changes)
    return base


class Fake(Transport):
    """A NAS held in a dict, and a web that serves ``web``; records what crossed."""

    def __init__(self, nas: dict[str, bytes], web: dict[str, bytes]) -> None:
        self.nas: dict[str, bytes] = nas
        self.web: dict[str, bytes] = web
        self.pulled: list[str] = []
        self.downloaded: list[str] = []
        self.pushed: list[str] = []

    @override
    def pull(self, source_id: str, folder: Path, names: list[str]) -> None:
        for name in names:
            self.pulled.append(name)
            if name in self.nas:
                _ = (folder / name).write_bytes(self.nas[name])

    @override
    def download(self, url: str, path: Path) -> None:
        self.downloaded.append(url)
        if url in self.web:
            _ = path.write_bytes(self.web[url])

    @override
    def listing(self, source_id: str) -> dict[str, int]:
        return {name: len(data) for name, data in self.nas.items()}

    @override
    def push(self, source_id: str, folder: Path, names: list[str]) -> None:
        for name in names:
            self.pushed.append(name)
            self.nas[name] = (folder / name).read_bytes()


def filed(tmp_path: Path, made: dict[str, Json]) -> tuple[Source, Path]:
    folder = tmp_path / "manifests"
    folder.mkdir(exist_ok=True)
    _ = (folder / "test-source.json").write_text(json.dumps(made))
    return load("test-source", folder), folder


def test_the_manifests_in_git_cover_what_the_filters_read() -> None:
    found = {each.id: each for each in sources()}
    assert set(found) == {
        "2mass-psc",
        "gaia-dr3-ngc6611",
        "hubble-timelapses",
        "nasa-images",
        "stsci-pillars-model",
    }
    assert found[PILLARS_SOURCE].raw(MODEL).exact
    for field in FIELDS:
        assert found[IMAGES].raw(field.image).exact
        assert not found[CATALOGUE].raw(f"{field.id}-2mass.csv").exact
    # A query's answer can change: only the NAS keeps the copy the site was built from.
    assert not found[NGC6611_SOURCE].raw(NGC6611_TABLE).exact
    # Every file the NAS held under raw/ before the store, the Gaia query since, and no other.
    names = sorted(raw.name for each in found.values() for raw in each.files)
    assert len(names) == len(set(names)) == 20


def test_a_manifest_reads_whole(tmp_path: Path) -> None:
    source, _ = filed(tmp_path, manifest())
    assert source.title == "A test source"
    assert source.raw("rock.bin") == Raw(
        "rock.bin", ROCK_URL, sha(ROCK), len(ROCK), "2026-12-20", exact=True
    )
    assert source.raw("page.html").credit == "Its makers and their partners"
    with pytest.raises(KeyError, match=r"no file nothing\.bin"):
        _ = source.raw("nothing.bin")


@pytest.mark.parametrize(
    ("made", "error"),
    [
        (manifest(source="other"), "its file's name"),
        (manifest(files=[]), "at least one file"),
        (manifest(title=" "), "title must be a non-empty string"),
        (manifest(page="http://example.org/"), "page must be an https URL"),
        (with_file(sha256="ABC"), "64 lowercase hex"),
        (with_file(accessed="20 December 2026"), "YYYY-MM-DD"),
        (with_file(size=0), "positive whole number"),
        (with_file(size=True), "positive whole number"),
        (with_file(name="raw/rock.bin"), "no folder"),
        (with_file(name="MANIFEST.json"), "no folder"),
        (with_file(name="page.html"), "share a name"),
        (with_file(url="https://example.org/rock.bin"), "downloads only from"),
    ],
)
def test_a_manifest_with_a_bad_field_is_refused(made: dict[str, Json], error: str) -> None:
    with pytest.raises(ValueError, match=error):
        _ = parse(json.dumps(made), "test-source")


@pytest.mark.parametrize(
    ("text", "error"),
    [
        ("[]", "must be an object"),
        (json.dumps(manifest(files=["rock.bin"])), "must be an object"),
        (json.dumps(with_file(exact="yes")), "exact must be true or false"),
        (json.dumps(with_file(credit=1)), "credit must be a string"),
    ],
)
def test_a_manifest_of_the_wrong_shape_is_refused(text: str, error: str) -> None:
    with pytest.raises(TypeError, match=error):
        _ = parse(text, "test-source")


def test_holds_checks_size_then_checksum(tmp_path: Path) -> None:
    raw = Raw("rock.bin", ROCK_URL, sha(ROCK), len(ROCK), "2026-12-20", exact=True)
    path = tmp_path / "rock.bin"
    assert not holds(path, raw)
    _ = path.write_bytes(ROCK[:-1] + b"!")
    assert not holds(path, raw)
    _ = path.write_bytes(ROCK)
    assert holds(path, raw)
    assert digest(path) == sha(ROCK)


def test_a_whole_cache_needs_no_network(tmp_path: Path) -> None:
    source, manifests = filed(tmp_path, manifest())
    folder = tmp_path / "cache" / "test-source"
    folder.mkdir(parents=True)
    _ = (folder / "rock.bin").write_bytes(ROCK)
    _ = (folder / "page.html").write_bytes(PAGE)
    remote = Fake({}, {})
    said: list[str] = []

    assert ensure(source, tmp_path / "cache", remote, said.append, manifests=manifests) == folder

    assert (remote.pulled, remote.downloaded, remote.pushed, said) == ([], [], [], [])
    assert (folder / "MANIFEST.json").read_bytes() == (manifests / "test-source.json").read_bytes()


def test_missing_files_come_back_from_the_nas_first(tmp_path: Path) -> None:
    source, manifests = filed(tmp_path, manifest())
    folder = tmp_path / "cache" / "test-source"
    folder.mkdir(parents=True)
    _ = (folder / "rock.bin").write_bytes(b"corrupt")
    remote = Fake({"rock.bin": ROCK, "page.html": PAGE}, {})

    _ = ensure(source, tmp_path / "cache", remote, lambda _: None, manifests=manifests)

    assert remote.pulled == ["rock.bin", "page.html"]
    assert (remote.downloaded, remote.pushed) == ([], [])
    assert (folder / "rock.bin").read_bytes() == ROCK


def test_what_the_nas_lacks_is_downloaded_checked_and_sent_to_it(tmp_path: Path) -> None:
    source, manifests = filed(tmp_path, manifest())
    remote = Fake({"page.html": PAGE}, {ROCK_URL: ROCK})
    said: list[str] = []

    folder = ensure(source, tmp_path / "cache", remote, said.append, manifests=manifests)

    assert remote.downloaded == [ROCK_URL]
    assert remote.pushed == ["rock.bin", "MANIFEST.json"]
    assert remote.nas["rock.bin"] == ROCK
    assert not (folder / "rock.bin.part").exists()
    assert said[-1] == "test-source: sending 1 files and the manifest to the NAS"


def test_sync_sends_the_manifest_even_when_nothing_was_downloaded(tmp_path: Path) -> None:
    source, manifests = filed(tmp_path, manifest())
    remote = Fake({"rock.bin": ROCK, "page.html": PAGE}, {})

    _ = ensure(source, tmp_path / "cache", remote, lambda _: None, sync=True, manifests=manifests)

    assert remote.pushed == ["MANIFEST.json"]


def test_a_page_only_the_nas_had_cannot_be_downloaded_again(tmp_path: Path) -> None:
    source, manifests = filed(tmp_path, manifest())
    remote = Fake({"rock.bin": ROCK}, {"https://example.org/source/": PAGE})

    with pytest.raises(StoreError, match=r"page\.html not on the NAS"):
        _ = ensure(source, tmp_path / "cache", remote, lambda _: None, manifests=manifests)
    assert (remote.downloaded, remote.pushed) == ([], [])


def test_with_the_nas_lost_the_exact_files_come_back_before_the_error(tmp_path: Path) -> None:
    source, manifests = filed(tmp_path, manifest())
    remote = Fake({}, {ROCK_URL: ROCK})

    with pytest.raises(StoreError, match=r"page\.html not on the NAS"):
        _ = ensure(source, tmp_path / "cache", remote, lambda _: None, manifests=manifests)
    assert remote.pushed == ["rock.bin", "MANIFEST.json"]
    assert remote.nas["rock.bin"] == ROCK


@pytest.mark.parametrize(
    ("web", "got"),
    [({ROCK_URL: b"changed"}, sha(b"changed")), ({}, "nothing")],
)
def test_a_download_that_misses_its_pin_is_refused(
    tmp_path: Path, web: dict[str, bytes], got: str
) -> None:
    source, manifests = filed(tmp_path, manifest())
    remote = Fake({"page.html": PAGE}, web)

    with pytest.raises(StoreError, match=f"got {got}"):
        _ = ensure(source, tmp_path / "cache", remote, lambda _: None, manifests=manifests)
    assert not (tmp_path / "cache" / "test-source" / "rock.bin.part").exists()
    assert remote.pushed == []


def test_the_store_lives_outside_git() -> None:
    assert nebula_store.NAS_FOLDER == "histeclipse-cache/nebulae"
    ignored = (REPOSITORY / ".gitignore").read_text()
    assert ".cache" in ignored.splitlines()


def test_packer_sends_only_the_named_files(tmp_path: Path) -> None:
    """A file with extended attributes crosses alone: no ``._`` file from macOS's tar beside it."""
    manifest_file = tmp_path / "MANIFEST.json"
    _ = manifest_file.write_text("{}")
    xattr = shutil.which("xattr")
    if xattr is not None:  # macOS, where the ``._`` files came from
        _ = subprocess.run(  # noqa: S603 - fixed program, a file of the test
            [xattr, "-w", "org.histeclipse.test", "1", str(manifest_file)], check=True
        )
    command, environment = packer(tmp_path, ["MANIFEST.json"])
    packed = subprocess.run(  # noqa: S603 - the store's own tar command
        command, env=environment, capture_output=True, check=True
    ).stdout
    with tarfile.open(fileobj=io.BytesIO(packed)) as archive:
        assert archive.getnames() == ["MANIFEST.json"]
