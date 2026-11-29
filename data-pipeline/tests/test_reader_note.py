"""The examples in ``docs/data.md`` run, against the files in the repository (#1319).

Each Python block is run with ``urlopen`` answered from ``public/``, so the note cannot drift
from the files it describes.
"""

import io
import re
from pathlib import Path
from urllib.parse import urlparse

import pytest

ROOT = Path(__file__).parents[2]
NOTE = ROOT / "docs" / "data.md"
PUBLIC = ROOT / "public"
BUILT = {"data/catalog.json", "schemas/changes.json"}


def _blocks() -> list[str]:
    found: list[str] = re.findall(r"```python\n(.*?)```", NOTE.read_text("utf-8"), re.DOTALL)
    return found


def _served(url: str) -> io.BytesIO:
    """Answer a fetch from ``public/``; a BytesIO is its own context manager, as a response is."""
    return io.BytesIO((PUBLIC / urlparse(url).path.lstrip("/")).read_bytes())


def test_the_note_has_examples() -> None:
    assert len(_blocks()) >= 2


@pytest.mark.parametrize("block", _blocks(), ids=["table", "image"])
def test_each_example_runs_against_the_served_files(
    block: str, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr("urllib.request.urlopen", _served)
    exec(compile(block, str(NOTE), "exec"), {"__name__": "example"})  # noqa: S102
    printed = capsys.readouterr().out
    assert printed.strip()
    assert "nan" not in printed


def test_the_examples_name_only_files_the_site_serves() -> None:
    named: list[str] = re.findall(r'"((?:data|schemas)/[^"]+)"', NOTE.read_text("utf-8"))
    for path in named:
        if path.endswith("/"):
            continue
        assert path in BUILT or (PUBLIC / path).exists(), path
