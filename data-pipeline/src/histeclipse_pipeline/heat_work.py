"""The hours of heavy work that heat takes, today and in a warmer world (#2060).

From [Parsons et al. 2021](parsons2021), CC BY 4.0: how many of a year's 4,380 hours, twelve on
each day, a person doing heavy work in the shade loses to heat and humidity, every quarter of a
degree. It is given for 2001-2020 and for a world 1, 2 and 3 degrees warmer than that. Those years
were 0.99 °C above 1850-1900 by the IPCC's count, so the maps stand for about 1, 2, 3 and 4 °C.

The archive gives a file for each, 830 MB, with all twenty years of weather. Only their mean is
kept, so that one file at a time needs to be on the disk.

What moving three hours wins back is worked out as the authors do for the world: the hottest hour
three times, less the three coolest. On their own totals this gives the 30% they report for
today, and 22% with 4 °C more.
"""

import hashlib
import io
import json
from typing import TYPE_CHECKING, NamedTuple

import h5py
import numpy as np
from PIL import Image

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header
from histeclipse_pipeline.relief_tiles import LAND_SHA256, LAND_URL, rasterised

if TYPE_CHECKING:
    from collections.abc import Mapping, Sequence
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float64]
    type Bytes = npt.NDArray[np.uint8]
    type Land = npt.NDArray[np.bool_]

RECORD = "https://zenodo.org/api/records/5594470/files"
PERSON = "hours_lost_annual_heavylabor_sWBGT_ERA5_WattsKjellstromLancetERF"
WORLD = "heavylaborlost_global_populationweighted_annual_{}_lost_mean_present_warming_1_2_3_4_C"
#: Each level: how much warmer than 2001-2020, its file's ending and the file's SHA-256.
LEVELS: dict[int, tuple[str, str]] = {
    0: ("2001_2020", "22a9c7b0c7d5f07cf9090f700f213c4b7575530ad4d05d5ccf529b776a7466a0"),
    1: (
        "AddtlGlobalWarming_1_C",
        "e2b2380d8bfae50b35bddb240b7d948b7e43312dc9c8b75a6dceb53a55fd4bc2",
    ),
    2: (
        "AddtlGlobalWarming_2_C",
        "b1076f30c706ddcb4223feca6d0684ca9e4d14f966e7d47756f1f733db24e083",
    ),
    3: (
        "AddtlGlobalWarming_3_C",
        "5898849295c027879fc0d25fc46cb4954cb9df5cb36cdab150402a335c6e4738",
    ),
}
HOURS_SHA256 = "08466fcaecb5290fc3b9f998f26aaec6a7b533aa378c3433c3363417c4c7e1ca"
MONEY_SHA256 = "ba5b6e45c7d9f1c272d0176c0315ca205569fc859b1dfaf8fc1d1c90abb00b06"
ACCESSED = "2026-12-27"
CREDIT = (
    "Parsons, Shindell, Tigchelaar, Zhang and Spector (2021), dataset from Increased labor losses "
    "and decreased adaptation potential in a warmer world (Zenodo, doi:10.5281/zenodo.5594470), "
    "CC BY 4.0"
)
LICENCE = "CC BY 4.0"
#: The day's hours in the archive: the whole twelve, the hottest one and the three coolest.
DAY, HOTTEST = "12hrworkday", "hottest_hour"
COOLEST = ("coolest_hour", "2ndcoolest_hour", "3rdcoolest_hour")
#: How many hours a day are moved to the cool of the morning.
MOVED = 3
YEARS = 20
#: The source's points: a quarter of a degree, from the north pole and from Greenwich east.
SOURCE_ROWS, SOURCE_COLUMNS = 721, 1440
#: The map's cells: half a degree, from 180° W, on the rows with land people work on.
ROWS, COLUMNS, NORTH, SOUTH = 360, 720, 84, -56
#: The most hours a year a picture can say: lost, and won back.
LOST, WON = 1500, 360
#: Steps in a picture's byte: 1 is none, 255 the most, and 0 the sea.
STEPS = 254
#: How finely the coast is drawn before a cell counts as land: this many points a side.
FINER = 8


class Level(NamedTuple):
    """The hours a year heat takes from a person at each cell, and those three moved win back."""

    lost: Grid
    won: Grid


def read_level(path: Path) -> Level:
    """Read a level's file and average its years."""
    with h5py.File(str(path), "r") as opened:

        def mean(hour: str) -> Grid:
            years = np.asarray(opened[f"hours_lost_{hour}"][()], dtype=np.float32)
            if years.shape != (YEARS, SOURCE_ROWS, SOURCE_COLUMNS):
                message = f"heat and work: unexpected grid {years.shape}"
                raise ValueError(message)
            return np.asarray(years.mean(axis=0, dtype=np.float64))

        return level_of(mean(DAY), mean(HOTTEST), [mean(hour) for hour in COOLEST])


def level_of(day: Grid, hottest: Grid, coolest: Sequence[Grid]) -> Level:
    """Put the hours on the map's cells, and work out what moving three of them wins back."""
    return Level(halved(day), halved(MOVED * hottest - np.sum(coolest, axis=0)))


def halved(points: Grid) -> Grid:
    """Average the source's points over the map's cells, each half a degree a side.

    A cell has one point in its middle, four on its sides and four at its corners, which it shares.
    """
    east = np.concatenate([points, points[:, :1]], axis=1)
    rows = (east[:-2:2] + 2 * east[1:-1:2] + east[2::2]) / 4
    cells = (rows[:, :-2:2] + 2 * rows[:, 1:-1:2] + rows[:, 2::2]) / 4
    centred: Grid = np.roll(cells, COLUMNS // 2, axis=1)
    return centred


def coarse_land(fine: Land) -> Land:
    """Count a cell as land if any of its finer points is, so small islands stay."""
    rows, columns = map(int, fine.shape)
    blocks = fine.reshape(rows // FINER, FINER, columns // FINER, FINER)
    return np.asarray(blocks.any(axis=(1, 3)), dtype=np.bool_)


def packed(level: Level, land: Land) -> Bytes:
    """Pack a level as a picture: red the hours lost, green those won back, on rows with land.

    The bytes follow the square root of the hours, so mild places keep steps of their own.
    """

    def steps(hours: Grid, most: int) -> Bytes:
        if float(hours[land].max()) > most:
            message = f"heat and work: more than {most} hours"
            raise ValueError(message)
        part = np.sqrt(np.clip(hours / most, 0, 1))
        return np.where(land, np.round(part * STEPS) + 1, 0).astype(np.uint8)

    lost, won = steps(level.lost, LOST), steps(level.won, WON)
    cells = np.stack([lost, won, np.zeros_like(lost)], axis=-1)
    per = ROWS // 180
    return cells[(90 - NORTH) * per : (90 - SOUTH) * per]


def picture(cells: Bytes) -> bytes:
    """Pack a map as a lossless WebP."""
    out = io.BytesIO()
    Image.fromarray(cells).save(out, "WEBP", lossless=True, quality=100, method=6)
    return out.getvalue()


def world_of(hours: Mapping[str, float], money: float) -> dict[str, Json]:
    """Add up the world at a level, from its totals for each of the day's hours.

    The hours lost, in billions a year; the share of them won back by moving three; and what the
    lost hours would have made, in billions of 2017's dollars, prices made alike.
    """
    won = MOVED * hours[HOTTEST] - sum(hours[hour] for hour in COOLEST)
    return {
        "lost": round(hours[DAY] / 1e9),
        "wonBack": round(100 * won / hours[DAY]),
        "money": 10 * round(money / 1e10),
    }


def read_world(hours: Path, money: Path) -> dict[int, dict[str, Json]]:
    """Read the world's totals at each level from the archive's two weighted grids."""

    def total(opened: h5py.File, name: str) -> float:
        return float(np.nansum(np.asarray(opened[name][()], dtype=np.float64)))

    def ending(warmer: int) -> str:
        return "2001_2020_mean" if warmer == 0 else f"globalwarming_{warmer}C"

    with h5py.File(str(hours), "r") as lost, h5py.File(str(money), "r") as made:
        return {
            warmer: world_of(
                {
                    hour: total(lost, f"annual_hours_lost_{hour}_{ending(warmer)}")
                    for hour in (DAY, HOTTEST, *COOLEST)
                },
                total(made, f"annual_productivity_lost_{DAY}_{ending(warmer)}"),
            )
            for warmer in LEVELS
        }


def index_file(
    pictures: Mapping[int, bytes], world: Mapping[int, dict[str, Json]]
) -> dict[str, Json]:
    """Build the list of the levels: each one's picture, by size and SHA-256, and the world's."""
    levels: list[Json] = [
        {
            "warmer": warmer,
            "picture": [warmer, len(one), hashlib.sha256(one).hexdigest()],
            **world[warmer],
        }
        for warmer, one in pictures.items()
    ]
    return {
        **header(
            version=1,
            sources=["parsons2021Data", "parsons2021", "naturalEarth"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "The mean of the archive's 20 years, averaged from 0.25 to 0.5 degrees and cut to "
                "Natural Earth's coast; what moving the 3 hottest hours to the 3 coolest wins "
                "back worked out here as the study does for the world, 3 times the hottest hour "
                "less the 3 coolest; packed as pictures, a byte following the square root of the "
                "hours; the world's totals added up from the archive's weighted grids and rounded"
            ),
            units={
                "warmer": "degrees Celsius above 2001-2020",
                "red": "hours a year lost by one person, as ((byte - 1) / 254) squared times most",
                "green": "of those, hours won back, as ((byte - 1) / 254) squared times mostWon",
                "lost": "billion hours a year, the world",
                "wonBack": "percent of the hours lost, the world",
                "money": "billion 2017 international dollars a year, the world",
            },
        ),
        "north": NORTH,
        "south": SOUTH,
        "columns": COLUMNS,
        "rows": (NORTH - SOUTH) * ROWS // 180,
        "hours": 12 * 365,
        "most": LOST,
        "mostWon": WON,
        "levels": levels,
    }


def build(
    levels: Mapping[int, Level],
    land: Land,
    world: Mapping[int, dict[str, Json]],
    folder: Path,
) -> int:
    """Write the pictures and their list into ``folder``; count the pictures' bytes."""
    pictures = {warmer: picture(packed(level, land)) for warmer, level in levels.items()}
    folder.mkdir(parents=True, exist_ok=True)
    for warmer, one in pictures.items():
        _ = (folder / f"{warmer}.webp").write_bytes(one)
    body = json.dumps(index_file(pictures, world), separators=(",", ":"), ensure_ascii=False)
    _ = (folder / "heat-work.json").write_text(body + "\n", encoding="utf-8")
    return sum(len(one) for one in pictures.values())


def write_heat_work(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Bring the archive's files in, checked against their SHA-256, and write the maps.

    A level's cells are kept beside its file, which can then be deleted: it is not read again.
    """

    def level(warmer: int) -> Level:
        name, sha = LEVELS[warmer]
        kept = cache / f"level-{warmer}.npz"
        if not kept.exists():
            file = f"{PERSON}_{name}.nc"
            read = read_level(cached(f"{RECORD}/{file}/content", sha, cache / file))
            np.savez_compressed(kept, lost=read.lost, won=read.won)
        with np.load(kept) as held:  # pyright: ignore[reportAny]
            return Level(np.asarray(held["lost"]), np.asarray(held["won"]))  # pyright: ignore[reportAny]

    def weighted(what: str, sha: str) -> Path:
        file = f"{WORLD.format(what)}_grid_05x05.nc"
        return cached(f"{RECORD}/{file}/content", sha, cache / file)

    shapes = cached(LAND_URL, LAND_SHA256, cache / "ne_10m_land.zip")
    fine = rasterised(shapes.read_bytes(), COLUMNS * FINER, ROWS * FINER)
    world = read_world(
        weighted("hours", HOURS_SHA256), weighted("productivity2017PPP", MONEY_SHA256)
    )
    return build({warmer: level(warmer) for warmer in LEVELS}, coarse_land(fine), world, out)
