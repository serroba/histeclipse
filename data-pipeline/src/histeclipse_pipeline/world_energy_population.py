"""Match the WDI world row to commercial primary supply years (#2587).

Restore the same dated population.zip as for the final energy overview.
From data-pipeline, rebuild the viewer file without a network request.

    uv run python - <<'PYTHON'
    from pathlib import Path
    from histeclipse_pipeline.world_energy_population import write_world_population
    out = Path("../public/data/world-energy-population.json")
    write_world_population(out, Path(".cache/energy"))
    PYTHON
"""

import json
from typing import TYPE_CHECKING

from histeclipse_pipeline.energy_overview import PINS
from histeclipse_pipeline.great_acceleration import read_wdi
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified
from histeclipse_pipeline.world_energy import YEARS

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json


def world_population(data: bytes) -> dict[str, Json]:
    """Require a published whole-person WLD estimate for each annual supply figure."""
    world = read_wdi(data, expected_indicator="SP.POP.TOTL").world
    counts: list[Json] = []
    for year in YEARS:
        people = world.get(year)
        if people is None or not people.is_integer() or people <= 0:
            msg = f"Missing or invalid WDI world population for {year}"
            raise ValueError(msg)
        counts.append(int(people))
    return {
        **header(
            version=1,
            sources=["worldBankWdi"],
            credit=(
                "World Bank, World Development Indicators, SP.POP.TOTL (16 December 2026), "
                "from the UN Population Division, national statistical offices, Eurostat and UNSD. "
                "https://creativecommons.org/licenses/by/4.0/"
            ),
            licence="CC BY 4.0",
            accessed="2026-12-30",
            changes=(
                "Selected the World (WLD) midyear population estimates for the years covered "
                "by the annual commercial energy supply series."
            ),
            units="people",
        ),
        "first": YEARS[0],
        "last": YEARS[-1],
        "worldPopulation": counts,
    }


def write_world_population(out: Path, archive: Path) -> int:
    """Check the shared WDI snapshot before replacing the viewer's population series."""
    name = "population.zip"
    data = verified((archive / name).read_bytes(), PINS[name], name)
    result = world_population(data)
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(result, separators=(",", ":"), ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    return len(YEARS)
