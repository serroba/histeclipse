"""How much of the site the nebulae take (#1933), against the ~100 MB a feature may have.

Raw sources stay in the nebula store (``nebula_store``); what the filters write and the site's
pictures and films count here, per nebula. Anything that would pass the budget, such as tile
pyramids, belongs in the independent releases (#1901) instead.
"""

import re
from dataclasses import dataclass
from pathlib import Path

#: The repository's root, whose site files ``budget`` measures.
REPOSITORY = Path(__file__).parents[3]
#: The nebulae's ids, as ``src/features/nebulae/catalogue.ts`` names them.
NEBULAE = ("carina", "pillars", "lagoon", "hh47", "sn1987a")
#: What the site may carry for the nebulae, in bytes.
BUDGET = 100_000_000
#: Where the site keeps the nebulae's data, from the repository's root.
SITE_FOLDERS = ("public/pictures/nebulae", "public/data/nebulae", "src/features/nebulae")
#: The site's own code in those folders, which is not data.
CODE = frozenset({".ts", ".tsx", ".css"})


@dataclass(frozen=True)
class Budget:
    """What the site carries for the nebulae: bytes per nebula, and in all."""

    per_nebula: dict[str, int]
    total: int

    @property
    def within(self) -> bool:
        """Whether the total fits the budget."""
        return self.total <= BUDGET

    def report(self) -> str:
        """One line per nebula, largest first, then the total against the budget."""
        rows = sorted(self.per_nebula.items(), key=lambda row: (-row[1], row[0]))
        lines = [f"{name:<8} {size / 1e6:7.2f} MB" for name, size in rows]
        lines.append(f"{'total':<8} {self.total / 1e6:7.2f} MB of {BUDGET / 1e6:.0f} MB")
        return "\n".join(lines)


def _nebula_of(path: Path, folder: Path) -> str:
    """Name the nebula a site file belongs to: its first folder, or its name's first word."""
    parts = path.relative_to(folder).parts
    first = parts[0]
    word = first if len(parts) > 1 else re.split(r"[.\-_]", first)[0]
    return word if word in NEBULAE else "shared"


def budget(root: Path) -> Budget:
    """Measure the nebulae's data in the site under ``root``, the repository's root."""
    per_nebula: dict[str, int] = {}
    for name in SITE_FOLDERS:
        folder = root / name
        for path in sorted(folder.rglob("*")) if folder.is_dir() else []:
            if path.is_file() and path.suffix not in CODE:
                nebula = _nebula_of(path, folder)
                per_nebula[nebula] = per_nebula.get(nebula, 0) + path.stat().st_size
    return Budget(per_nebula, sum(per_nebula.values()))
