"""The weekly rebuild proof's comparison and report (#1372)."""

import json
from pathlib import Path

from histeclipse_pipeline.rebuild_proof import PROVED, Outcome, differences, outcome, report

SERVED = Path(__file__).parents[2] / "public" / "data"


def write(path: Path, value: object) -> Path:
    _ = path.write_text(json.dumps(value))
    return path


def test_proves_only_files_the_site_serves() -> None:
    assert all((SERVED / file).is_file() for file in PROVED.values())


def test_a_rebuild_differing_only_in_its_day_of_access_matches(tmp_path: Path) -> None:
    served = write(tmp_path / "served.json", {"accessed": "2026-11-07", "rows": [1, 2]})
    built = write(tmp_path / "built.json", {"accessed": "2026-11-29", "rows": [1, 2]})
    assert differences(built, served) == []
    assert outcome("atmosphere", "a.json", built, served) == Outcome("atmosphere", "a.json", None)


def test_names_each_field_that_differs(tmp_path: Path) -> None:
    served = write(tmp_path / "served.json", {"rows": [1, 2], "units": "ppm", "gone": 1})
    built = write(tmp_path / "built.json", {"rows": [1, 3], "units": "ppm", "new": 1})
    assert differences(built, served) == ["gone", "new", "rows"]
    assert outcome("ics", "i.json", built, served).problem == "differs in gone, new, rows"


def test_a_file_not_written_differs(tmp_path: Path) -> None:
    served = write(tmp_path / "served.json", {})
    assert differences(tmp_path / "missing.json", served) == ["the file was not written"]


def test_compares_other_files_byte_for_byte(tmp_path: Path) -> None:
    served = tmp_path / "served.bin"
    _ = served.write_bytes(b"\x00\x01")
    same = tmp_path / "same.bin"
    _ = same.write_bytes(b"\x00\x01")
    other = tmp_path / "other.bin"
    _ = other.write_bytes(b"\x00\x02")
    assert differences(same, served) == []
    assert differences(other, served) == ["its bytes"]


def test_reports_the_failures_first() -> None:
    outcomes = [
        Outcome("atmosphere", "atmosphere.json", None),
        Outcome("polarity", "polarity.json", "failed: HTTPError()"),
    ]
    assert report(outcomes).splitlines() == [
        "1 of 2 datasets did not rebuild as served.",
        "",
        "- `polarity` → `public/data/polarity.json`: failed: HTTPError()",
        "- `atmosphere` → `public/data/atmosphere.json`: matches",
    ]
    assert report(outcomes[:1]).startswith("All 1 datasets rebuilt as served.")
