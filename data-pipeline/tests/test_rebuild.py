"""Hold ``src/data/rebuild.json``, the map of how each served file is made, to the code (#1372).

The map says, for each command, what it writes, which hosts it fetches from and whether that
needs an account; and, for the files no command writes, who keeps them. These tests fail when
the code moves on without it: a command added or dropped, a host its code starts to name, an
account it starts to need, or a file under ``public/data`` that nothing says how to make.
"""

import inspect
import json
import os
import re
import sys
import tomllib
import types
from functools import cache
from pathlib import Path
from typing import TYPE_CHECKING, NotRequired, TypedDict, cast

from histeclipse_pipeline import atmosphere_store
from histeclipse_pipeline.cli import COMMANDS, Arguments

if TYPE_CHECKING:
    from collections.abc import Callable

ROOT = Path(__file__).parents[2]
MAP = ROOT / "src" / "data" / "rebuild.json"
PLATES = ROOT / "data-pipeline" / "plates"
SERVED = "public/data"
PIPELINE = "histeclipse-pipeline"
URL = re.compile(r"https?://([A-Za-z0-9.-]+)")
# Links in the code to a licence or a vocabulary, never fetched.
NOT_FETCHED = frozenset(
    {"creativecommons.org", "schema.org", "www.w3.org", "resource.geosciml.org"}
)
# What a module that needs a Copernicus account reads its key from.
ACCOUNT_KEY = ".cdsapirc"
HOW = "Say so in src/data/rebuild.json"


class Command(TypedDict):
    """One command in the map."""

    what: str
    writes: list[str]
    fetches: list[str]
    account: NotRequired[str]


class RebuildMap(TypedDict):
    """The map: every command, and the files kept without one."""

    about: str
    commands: dict[str, Command]
    kept: dict[str, str]


@cache
def rebuild_map() -> RebuildMap:
    """Read the map."""
    return cast("RebuildMap", json.loads(MAP.read_text()))


def _modules_of(handler: Callable[[Arguments], int]) -> list[types.ModuleType]:
    """The pipeline's modules a command's handler calls into, besides the command line itself."""
    found: dict[str, types.ModuleType] = {}
    names = cast("dict[str, object]", inspect.getclosurevars(handler).globals)
    for value in names.values():
        module = (
            value
            if isinstance(value, types.ModuleType)
            else sys.modules.get(str(getattr(value, "__module__", "")))
        )
        if module is not None and module.__name__.startswith("histeclipse_pipeline."):
            found[module.__name__] = module
    # The Copernicus store's client is named by the modules that ask it for something.
    if any(
        getattr(module, "retrieve", None) is atmosphere_store.retrieve for module in found.values()
    ):
        found[atmosphere_store.__name__] = atmosphere_store
    _ = found.pop("histeclipse_pipeline.cli", None)
    return list(found.values())


def _code(name: str) -> str:
    """The source a command runs: its handler and the modules it calls into, or a plates script."""
    if name.startswith(f"{PIPELINE} "):
        handler = COMMANDS[name.removeprefix(f"{PIPELINE} ")][0]
        return "\n".join(
            [inspect.getsource(handler)] + [inspect.getsource(m) for m in _modules_of(handler)]
        )
    module = _plates_scripts()[name].split(":")[0].split(".")[-1]
    return (PLATES / "src" / "histeclipse_plates" / f"{module}.py").read_text()


@cache
def _plates_scripts() -> dict[str, str]:
    """The plates package's commands, by name, with their entry points."""
    project = cast(
        "dict[str, dict[str, object]]", tomllib.loads((PLATES / "pyproject.toml").read_text())
    )
    return cast("dict[str, str]", project["project"]["scripts"])


def hosts_named(name: str) -> list[str]:
    """The hosts a command's code names, but for links to licences and vocabularies."""
    return sorted(set(URL.findall(_code(name))) - NOT_FETCHED)


def _unique(pairs: list[tuple[str, object]]) -> dict[str, object]:
    keys = [key for key, _ in pairs]
    twice = sorted({key for key in keys if keys.count(key) > 1})
    assert twice == [], f"Keep one entry for each of these in src/data/rebuild.json: {twice}"
    return dict(pairs)


def test_names_each_command_and_file_once() -> None:
    # Two branches that each add the same command merge into a map with it twice; a JSON reader
    # quietly keeps the last.
    assert isinstance(json.loads(MAP.read_text(), object_pairs_hook=_unique), dict)


def test_lists_every_command_and_no_other() -> None:
    commands = {f"{PIPELINE} {name}" for name in COMMANDS} | set(_plates_scripts())
    listed = set(rebuild_map()["commands"])
    assert sorted(commands - listed) == [], f"{HOW} what each new command writes and fetches"
    assert sorted(listed - commands) == [], "Remove the commands that no longer exist"


def test_names_every_host_each_command_fetches_from() -> None:
    wrong = {
        name: {"code": hosts_named(name), "map": command["fetches"]}
        for name, command in rebuild_map()["commands"].items()
        if hosts_named(name) != command["fetches"]
    }
    assert wrong == {}, f"{HOW} the hosts each command's code now names, under fetches"


def test_says_which_commands_need_an_account() -> None:
    commands = rebuild_map()["commands"]
    needs = {name for name in commands if ACCOUNT_KEY in _code(name)}
    says = {name for name, command in commands.items() if "account" in command}
    assert sorted(needs ^ says) == [], f"{HOW} which account a command needs, and how to set it up"


def _made() -> list[str]:
    """Every path the map says is made: written by a command, or kept by hand or by the site."""
    written = [path for command in rebuild_map()["commands"].values() for path in command["writes"]]
    return written + list(rebuild_map()["kept"])


def test_says_how_every_served_file_is_made() -> None:
    made = _made()
    unmade = [
        f"{SERVED}/{entry.name}"
        for entry in sorted((ROOT / SERVED).iterdir())
        if not any(
            path == f"{SERVED}/{entry.name}" or path.startswith(f"{SERVED}/{entry.name}/")
            for path in made
        )
    ]
    assert unmade == [], f"{HOW} which command writes these, or who keeps them"


TABLE = ROOT / "docs" / "rebuild.md"
INTRO = """# Rebuilding the data

How each file the site serves is made: the command that writes it, the hosts it fetches from,
and whether that needs an account. The `histeclipse-pipeline` commands run from
`data-pipeline/`, and the plates ones from `data-pipeline/plates/`, as `uv run <command>`, most
with `--out <path>`; `--help` lists each one's options. Every download is checked against its
pinned SHA-256, and raw downloads stay in a `.cache/` folder outside the repository.

The download sizes and run times are not measured yet.

Each week the Rebuild proof workflow runs `histeclipse-pipeline rebuild-proof`, which rebuilds
five small datasets from nothing and checks they match the files served, but for the day
they were accessed. It keeps one issue open while any of them does not.

This page is written from [`src/data/rebuild.json`](../src/data/rebuild.json), and
`data-pipeline/tests/test_rebuild.py` fails when that map and the code disagree. To rewrite this
page after changing the map, run `UPDATE_REBUILD=1 uv run pytest tests/test_rebuild.py` in
`data-pipeline/`.
"""


def _cell(items: list[str]) -> str:
    return "<br>".join(f"`{item}`" for item in items) if items else "nothing"


def _links(text: str) -> str:
    """The map's citations, ``[Kopp et al. 2016](doi:10.…)`` (#1642), as links Markdown follows."""
    return text.replace("](doi:", "](https://doi.org/")


def render_table(rebuild: RebuildMap) -> str:
    """The docs page, from the map."""
    rows = [
        "| Command | What it does | Writes | Fetches from | Account |",
        "| --- | --- | --- | --- | --- |",
    ]
    for name, command in sorted(rebuild["commands"].items()):
        account = command.get("account", "none")
        cells = [
            f"`{name}`",
            _links(command["what"]),
            _cell(command["writes"]),
            _cell(command["fetches"]),
        ]
        rows.append("| " + " | ".join([*cells, account]) + " |")
    kept = [f"- `{path}`: {who}" for path, who in sorted(rebuild["kept"].items())]
    return "\n".join(
        [
            INTRO,
            "## Written by a command",
            "",
            *rows,
            "",
            "## Kept without a command",
            "",
            *kept,
            "",
        ]
    )


def test_the_docs_table_follows_the_map() -> None:
    table = render_table(rebuild_map())
    if os.environ.get("UPDATE_REBUILD") == "1":
        _ = TABLE.write_text(table)
    assert TABLE.read_text() == table, "Run UPDATE_REBUILD=1 uv run pytest tests/test_rebuild.py"


def test_names_only_files_in_the_repository() -> None:
    # The pipeline's caches are not in the repository; everything the site or its tests read is.
    # So are the files the site's build makes (#2308): a checkout has them once it is built.
    in_repo = ("public/", "test-vectors/", "src/")
    built = {path for path, who in rebuild_map()["kept"].items() if "not in the repository" in who}
    missing = [
        path
        for path in _made()
        if path.startswith(in_repo) and path not in built and not (ROOT / path).exists()
    ]
    assert missing == []
