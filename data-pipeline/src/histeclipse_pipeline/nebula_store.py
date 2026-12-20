"""The nebulae's raw sources (#1933): pinned in git, kept whole on the NAS, cached here.

Each source has a manifest, ``nebula_manifests/<source>.json``. For every file it records where
the file came from, its SHA-256 and size, the day it was fetched, and whether its URL gives the
same bytes again: a release file does, a web page or a catalogue query does not. The NAS holds
the only full copy, in ``~/histeclipse-cache/nebulae/<source>/`` with the manifest beside the
files as ``MANIFEST.json``. This machine keeps a cache it may delete, ``.cache/nebulae/<source>/``.

A file missing from the cache comes back from the NAS first, then from its URL, and nothing reads
it before its checksum matches. Only what the filters write (``nebula_pillars``, ``nebula_stars``)
reaches the site, and ``nebula_budget`` keeps that under the feature's size budget.
"""

import hashlib
import json
import os
import re
import shlex
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING, Protocol, cast, override

if TYPE_CHECKING:
    from collections.abc import Callable

#: The manifests, one per source, named by its id.
MANIFESTS = Path(__file__).parent / "nebula_manifests"
#: Where a file the store downloads may come from. A source on another host adds it here, and
#: to the fetching commands in src/data/rebuild.json; pages and queries are never downloaded.
HOSTS = ("https://assets.science.nasa.gov/",)
#: The NAS's ssh login, unless ``HISTECLIPSE_NAS`` names another, and the store's folder there.
NAS_LOGIN = "serroba@muse"
NAS_FOLDER = "histeclipse-cache/nebulae"

_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
_SHA256 = re.compile(r"[0-9a-f]{64}")
_DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


class StoreError(Exception):
    """A source cannot be had whole: a file is missing everywhere, or its bytes are wrong."""


@dataclass(frozen=True)
class Raw:
    """One file of a source as fetched: where from, what it holds, and whether it comes again."""

    name: str
    url: str
    sha256: str
    size: int
    accessed: str
    #: Whether the URL gives these bytes again. A page or a query does not; only the NAS has it.
    exact: bool
    #: The credit this file's release names, where it differs from the source's.
    credit: str | None = None


@dataclass(frozen=True)
class Source:
    """A source's manifest: what it is, on what terms, and its files."""

    id: str
    title: str
    page: str
    credit: str
    licence: str
    #: The release, version or DOI these files belong to.
    pin: str
    files: tuple[Raw, ...]

    def raw(self, name: str) -> Raw:
        """Find the file of this name."""
        for each in self.files:
            if each.name == name:
                return each
        message = f"{self.id} has no file {name}"
        raise KeyError(message)


def _text(record: dict[str, object], key: str, where: str) -> str:
    value = record.get(key)
    if not isinstance(value, str) or not value.strip():
        message = f"{where}: {key} must be a non-empty string"
        raise ValueError(message)
    return value


def _url(record: dict[str, object], key: str, where: str) -> str:
    value = _text(record, key, where)
    if not value.startswith("https://"):
        message = f"{where}: {key} must be an https URL"
        raise ValueError(message)
    return value


def _record(value: object, where: str) -> dict[str, object]:
    if not isinstance(value, dict):
        message = f"{where} must be an object"
        raise TypeError(message)
    return cast("dict[str, object]", value)


def _raw(value: object, where: str) -> Raw:
    record = _record(value, where)
    name = _text(record, "name", where)
    where = f"{where} ({name})"
    if "/" in name or name.startswith(".") or name == "MANIFEST.json":
        message = f"{where}: a file name has no folder, no leading dot and is not MANIFEST.json"
        raise ValueError(message)
    sha256 = _text(record, "sha256", where)
    accessed = _text(record, "accessed", where)
    size = record.get("size")
    exact = record.get("exact")
    credit = record.get("credit")
    if _SHA256.fullmatch(sha256) is None:
        message = f"{where}: sha256 must be 64 lowercase hex digits"
        raise ValueError(message)
    if _DATE.fullmatch(accessed) is None:
        message = f"{where}: accessed must be a date, YYYY-MM-DD"
        raise ValueError(message)
    if not isinstance(size, int) or isinstance(size, bool) or size <= 0:
        message = f"{where}: size must be a positive whole number of bytes"
        raise ValueError(message)
    if not isinstance(exact, bool):
        message = f"{where}: exact must be true or false"
        raise TypeError(message)
    if credit is not None and not isinstance(credit, str):
        message = f"{where}: credit must be a string"
        raise TypeError(message)
    url = _url(record, "url", where)
    if exact and not url.startswith(HOSTS):
        message = f"{where}: the store downloads only from {', '.join(HOSTS)}"
        raise ValueError(message)
    return Raw(name, url, sha256, size, accessed, exact, credit)


def parse(text: str, source_id: str) -> Source:
    """Read a manifest, checking every field, and that it names the source it is filed as."""
    where = f"nebula manifest {source_id}"
    record = _record(cast("object", json.loads(text)), where)
    if record.get("source") != source_id or _ID.fullmatch(source_id) is None:
        message = f"{where}: source must be its file's name, lowercase words joined by hyphens"
        raise ValueError(message)
    files = record.get("files")
    if not isinstance(files, list) or not files:
        message = f"{where}: files must list at least one file"
        raise ValueError(message)
    raws = tuple(
        _raw(each, f"{where}, file {i}") for i, each in enumerate(cast("list[object]", files))
    )
    if len({each.name for each in raws}) != len(raws):
        message = f"{where}: two files share a name"
        raise ValueError(message)
    return Source(
        source_id,
        _text(record, "title", where),
        _url(record, "page", where),
        _text(record, "credit", where),
        _text(record, "licence", where),
        _text(record, "pin", where),
        raws,
    )


def load(source_id: str, folder: Path = MANIFESTS) -> Source:
    """Read the source's manifest from git."""
    return parse((folder / f"{source_id}.json").read_text(), source_id)


def sources(folder: Path = MANIFESTS) -> list[Source]:
    """Every source with a manifest, by id."""
    return [load(path.stem, folder) for path in sorted(folder.glob("*.json"))]


def digest(path: Path) -> str:
    """Hash the file with SHA-256, a megabyte at a time."""
    hashed = hashlib.sha256()
    with path.open("rb") as stream:
        while block := stream.read(1 << 20):
            hashed.update(block)
    return hashed.hexdigest()


def holds(path: Path, raw: Raw) -> bool:
    """Whether ``path`` is the file the manifest pins: its size, then its checksum."""
    return path.is_file() and path.stat().st_size == raw.size and digest(path) == raw.sha256


class Transport(Protocol):
    """How files reach the cache and the NAS. ``Remote`` uses tar over ssh, and curl."""

    def pull(self, source_id: str, folder: Path, names: list[str]) -> None:
        """Copy these files of the source from the NAS into ``folder``, those the NAS has."""
        ...

    def download(self, url: str, path: Path) -> None:
        """Fetch ``url`` into ``path``, printing progress."""
        ...

    def listing(self, source_id: str) -> dict[str, int]:
        """List the NAS's files for this source by size; none if it has no folder."""
        ...

    def push(self, source_id: str, folder: Path, names: list[str]) -> None:
        """Copy these files from ``folder`` to the NAS's folder for this source."""
        ...


def ensure(  # noqa: PLR0913 - the source, where, how, and three ways to run it
    source: Source,
    cache: Path,
    transport: Transport,
    say: Callable[[str], None] = print,
    *,
    sync: bool = False,
    manifests: Path = MANIFESTS,
) -> Path:
    """Make the cache hold every file of ``source``, checked; return its folder.

    Missing files come from the NAS, else from their URLs. When anything was downloaded, or
    with ``sync``, the NAS gets the files it lacks and the manifest, so it stays the full copy.
    A page or a query neither has cannot come back: the rest are restored, then it is an error.
    """
    folder = cache / source.id
    folder.mkdir(parents=True, exist_ok=True)
    missing = [raw for raw in source.files if not holds(folder / raw.name, raw)]
    if missing:
        say(f"{source.id}: restoring {len(missing)} of {len(source.files)} files from the NAS")
        transport.pull(source.id, folder, [raw.name for raw in missing])
        missing = [raw for raw in missing if not holds(folder / raw.name, raw)]
    lost = [raw.name for raw in missing if not raw.exact]
    downloaded = [raw for raw in missing if raw.exact]
    for raw in downloaded:
        say(f"{source.id}/{raw.name}: downloading {raw.size / 1e6:.1f} MB from {raw.url}")
        part = folder / f"{raw.name}.part"
        transport.download(raw.url, part)
        if not holds(part, raw):
            got = digest(part) if part.is_file() else "nothing"
            part.unlink(missing_ok=True)
            message = f"{source.id}/{raw.name}: expected SHA-256 {raw.sha256}, got {got}"
            raise StoreError(message)
        _ = part.replace(folder / raw.name)
    _ = shutil.copyfile(manifests / f"{source.id}.json", folder / "MANIFEST.json")
    if downloaded or sync:
        there = transport.listing(source.id)
        lacking = [raw.name for raw in source.files if raw.name not in lost]
        lacking = [name for name in lacking if there.get(name) != source.raw(name).size]
        say(f"{source.id}: sending {len(lacking)} files and the manifest to the NAS")
        transport.push(source.id, folder, [*lacking, "MANIFEST.json"])
    if lost:
        message = (
            f"{source.id}: {', '.join(lost)} not on the NAS, and their URLs give other bytes "
            "each time (pages or queries): fetch them by hand and pin them again"
        )
        raise StoreError(message)
    return folder


def packer(folder: Path, names: list[str]) -> tuple[list[str], dict[str, str]]:
    """Give the command and environment that tar ``names`` in ``folder``, and nothing else.

    macOS's tar adds a ``._`` file for each file with extended attributes (such as the
    provenance macOS gives new files), which the NAS's tar unpacks as files beside them.
    ``COPYFILE_DISABLE`` stops that; other tars ignore it.
    """
    command = ["tar", "-cf", "-", "-C", str(folder), "--", *names]
    return command, {**os.environ, "COPYFILE_DISABLE": "1"}


def _ssh(login: str, command: str) -> list[str]:
    # Batch mode fails at once where a password prompt would wait for no one.
    return ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", login, command]


class Remote(Transport):  # pragma: no cover - needs the NAS and the network
    """The NAS over ssh, and the web over IPv4 (curl), whose IPv6 routes hang here.

    Files cross to the NAS as tar streams: its rsync is DSM's, which refuses users without
    DSM's rsync permission, while plain ssh needs nothing more than the key.
    """

    def __init__(self, login: str | None = None) -> None:
        """Use ``login`` for the NAS, else ``HISTECLIPSE_NAS``, else ``NAS_LOGIN``."""
        self.login: str = login or os.environ.get("HISTECLIPSE_NAS") or NAS_LOGIN

    @staticmethod
    def _folder(source_id: str) -> str:
        return shlex.quote(f"{NAS_FOLDER}/{source_id}")

    @override
    def pull(self, source_id: str, folder: Path, names: list[str]) -> None:
        # tar sends the files the NAS has and fails on the rest; the checksums decide after.
        listed = " ".join(shlex.quote(name) for name in names)
        command = f"cd {self._folder(source_id)} && tar -cf - -- {listed}"
        sender = subprocess.Popen(_ssh(self.login, command), stdout=subprocess.PIPE)  # noqa: S603
        _ = subprocess.run(  # noqa: S603 - fixed program, a folder of the cache
            ["tar", "-xf", "-", "-C", str(folder)],  # noqa: S607
            stdin=sender.stdout,
            check=False,
        )
        if sender.stdout is not None:
            sender.stdout.close()
        _ = sender.wait()

    @override
    def download(self, url: str, path: Path) -> None:
        _ = subprocess.run(  # noqa: S603 - fixed program; the URL is a pinned https one
            [  # noqa: S607
                "curl",
                "-4",
                "--fail",
                "--location",
                "--retry",
                "3",
                "--progress-bar",
                "--user-agent",
                "histeclipse-pipeline",
                "--output",
                str(path),
                url,
            ],
            check=True,
        )

    @override
    def listing(self, source_id: str) -> dict[str, int]:
        command = f"cd {self._folder(source_id)} 2>/dev/null && stat -c '%s %n' -- * || true"
        done = subprocess.run(  # noqa: S603 - fixed program, a folder of the store
            _ssh(self.login, command), capture_output=True, text=True, check=True
        )
        sizes: dict[str, int] = {}
        for line in done.stdout.splitlines():
            size, _, name = line.partition(" ")
            if size.isdigit():
                sizes[name] = int(size)
        return sizes

    @override
    def push(self, source_id: str, folder: Path, names: list[str]) -> None:
        there = self._folder(source_id)
        receiver = subprocess.Popen(  # noqa: S603 - fixed program, a folder of the store
            _ssh(self.login, f"mkdir -p {there} && tar -xf - -C {there}"),
            stdin=subprocess.PIPE,
        )
        command, environment = packer(folder, names)
        _ = subprocess.run(  # noqa: S603 - fixed program, files of the cache
            command, stdout=receiver.stdin, env=environment, check=True
        )
        if receiver.stdin is not None:
            receiver.stdin.close()
        if receiver.wait() != 0:
            message = f"the NAS refused {source_id}'s files"
            raise StoreError(message)


def fetch(
    source_id: str,
    cache: Path,
    transport: Transport | None = None,
    *,
    sync: bool = False,
) -> Path:  # pragma: no cover - needs the NAS and the network
    """Return the cache folder holding every file of ``source_id``, restoring what it lacks."""
    return ensure(load(source_id), cache, transport or Remote(), sync=sync)
