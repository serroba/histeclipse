import re
from typing import TYPE_CHECKING

from histeclipse_pipeline import cli
from histeclipse_pipeline.nebula_budget import BUDGET, NEBULAE, REPOSITORY, Budget, budget

if TYPE_CHECKING:
    from pathlib import Path

    import pytest


def site_file(root: Path, name: str, size: int) -> None:
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_bytes(b"x" * size)


def test_budget_counts_each_nebulas_data_and_not_code(tmp_path: Path) -> None:
    site_file(tmp_path, "public/pictures/nebulae/pillars.webp", 300)
    site_file(tmp_path, "public/pictures/nebulae/hh47-still.webp", 40)
    site_file(tmp_path, "public/data/nebulae/pillars/muse.bin", 200)
    site_file(tmp_path, "src/features/nebulae/pillars.b64", 100)
    site_file(tmp_path, "src/features/nebulae/sources.json", 10)
    site_file(tmp_path, "src/features/nebulae/cloud.ts", 5000)
    site_file(tmp_path, "src/features/nebulae/nebulae.css", 5000)

    found = budget(tmp_path)

    assert found == Budget({"pillars": 600, "hh47": 40, "shared": 10}, 650)
    assert found.within
    assert found.report().splitlines() == [
        "pillars     0.00 MB",
        "hh47        0.00 MB",
        "shared      0.00 MB",
        "total       0.00 MB of 100 MB",
    ]
    assert not Budget({"carina": BUDGET + 1}, BUDGET + 1).within


def test_the_sites_nebula_data_fits_its_budget() -> None:
    found = budget(REPOSITORY)
    assert found.within, found.report()
    assert set(found.per_nebula) <= {*NEBULAE, "shared"}
    catalogue = (REPOSITORY / "src/features/nebulae/catalogue.ts").read_text()
    assert tuple(re.findall(r"^\s*id: '(\w+)',$", catalogue, re.MULTILINE)) == NEBULAE


def test_the_size_command_reports_and_fails_above_the_budget(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    assert cli.main(["nebula-sizes"]) == 0
    assert "of 100 MB" in capsys.readouterr().out

    def over(_: Path) -> Budget:
        return Budget({"pillars": BUDGET * 2}, BUDGET * 2)

    monkeypatch.setattr(cli, "budget", over)
    assert cli.main(["nebula-sizes"]) == 1
    assert "put the largest files in a release" in capsys.readouterr().err
