"""``examples/read_data.py`` runs against the repository's files and reads them right (#1369).

The catalogue is written by the site's build; here it is made by the same code under Node, so
the example reads what the site serves. Its map value is checked against the pipeline's own
reader of the same image: two readers of one description must agree.
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import cast

import numpy as np

from histeclipse_pipeline.arrays import as_floats
from histeclipse_pipeline.raster import Json, decode, scale_of

ROOT = Path(__file__).parents[2]
EXAMPLE = ROOT / "examples" / "read_data.py"
PUBLIC = ROOT / "public"


def _catalogue() -> str:
    node = shutil.which("node")
    assert node is not None, (
        "the example's test needs Node, to write the catalogue as the site does"
    )
    made = subprocess.run(  # noqa: S603 - our own script, our own arguments
        [
            node,
            "--experimental-strip-types",
            "--no-warnings",
            "-e",
            (
                "import('./vite.catalog.ts').then((m) => "
                "process.stdout.write(JSON.stringify(m.servedCatalogue(process.cwd()))))"
            ),
        ],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    return made.stdout


def _site(folder: Path) -> Path:
    """A copy of the site as served: public/, with the catalogue the build would add."""
    (folder / "data").mkdir()
    for entry in (PUBLIC / "data").iterdir():
        (folder / "data" / entry.name).symlink_to(entry)
    (folder / "schemas").symlink_to(PUBLIC / "schemas")
    _ = (folder / "data" / "catalog.json").write_text(_catalogue())
    return folder


def _run(site: Path) -> str:
    return subprocess.run(  # noqa: S603 - our own script, our own arguments
        [sys.executable, str(EXAMPLE), "--site", str(site)],
        capture_output=True,
        text=True,
        check=True,
    ).stdout


def test_the_example_reads_a_table_and_a_map(tmp_path: Path) -> None:
    printed = _run(_site(tmp_path))
    datasets = re.search(r"^(\d+) datasets, (\d+) open to reuse$", printed, re.MULTILINE)
    assert datasets is not None, printed
    assert 0 < int(datasets.group(2)) < int(datasets.group(1))
    assert "columns: ka, value, sigma; Carbon dioxide in ppm" in printed
    assert re.search(r"^oldest: [\d.]+ thousand years ago, [\d.]+ ppm$", printed, re.MULTILINE)
    warming = re.search(r"at 52°N -?0°E: (-?[\d.]+) °C", printed)
    assert warming is not None, printed

    index = cast("dict[str, Json]", json.loads((PUBLIC / "data/warming/index.json").read_text()))
    kind = cast(
        "dict[str, Json]", cast("list[Json]", cast("dict[str, Json]", index["raster"])["images"])[0]
    )
    frame = cast("dict[str, Json]", cast("list[Json]", index["frames"])[-1])
    read = decode(
        (PUBLIC / "data/warming" / cast("str", frame["file"])).read_bytes(),
        kind,
        scale_of(frame, index),
    )
    row, column = round(90 - 51.5), round(-0.1 + 180)
    change = read["R"] - read["G"]
    width = cast("int", cast("dict[str, Json]", kind["grid"])["columns"])
    there = as_floats(np.ravel(change))[row * width + column]
    assert abs(there - float(warming.group(1))) < 0.006


def test_the_example_is_clean_python() -> None:
    # Plain rules for a short script a reader copies, not the pipeline's every rule.
    plain = ["--isolated", "--no-cache", "--line-length", "100"]
    for check in (["check", "--select", "E,F,W,B,I,UP,S"], ["format", "--check"]):
        _ = subprocess.run(  # noqa: S603 - our own tools, our own arguments
            [sys.executable, "-m", "ruff", *check, *plain, str(EXAMPLE)],
            check=True,
            capture_output=True,
        )
