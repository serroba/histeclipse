"""Command-line entry point: ``uv run histeclipse-pipeline --help``."""

import argparse
import sys
import tempfile
from pathlib import Path
from typing import TYPE_CHECKING

from histeclipse_pipeline.aadr import fetch_genomes
from histeclipse_pipeline.amoc import fetch_amoc
from histeclipse_pipeline.apes import fetch_apes
from histeclipse_pipeline.ar6_sealevel import fetch_ar6_sealevel
from histeclipse_pipeline.archaeoglobe import fetch_ways
from histeclipse_pipeline.asteroids import fetch_asteroids
from histeclipse_pipeline.atmosphere import fetch_atmosphere
from histeclipse_pipeline.australian_fossils import write_australian_fossils
from histeclipse_pipeline.built_up import write_built_up
from histeclipse_pipeline.carbon_budget import fetch_carbon_budget
from histeclipse_pipeline.catalog import write_lunar_catalog, write_solar_catalog
from histeclipse_pipeline.cenogrid import fetch_cenogrid
from histeclipse_pipeline.cesm import fetch_cesm
from histeclipse_pipeline.cmb_sky import fetch_cmb_sky
from histeclipse_pipeline.comets import fetch_comets
from histeclipse_pipeline.core_profiles import write_profiles
from histeclipse_pipeline.crater_skin import fetch_crater_skin
from histeclipse_pipeline.cryosphere import (
    fetch_glaciers,
    fetch_imbie,
    fetch_seaice_trend,
    fetch_snow_cover,
)
from histeclipse_pipeline.curve_paths import fetch_curve_paths
from histeclipse_pipeline.dams import write_dams
from histeclipse_pipeline.deep_air import fetch_deep_air
from histeclipse_pipeline.delta_t import delta_t_table, write_delta_t_table
from histeclipse_pipeline.dinosaurs import fetch_dinosaurs
from histeclipse_pipeline.dipole import fetch_dipole
from histeclipse_pipeline.dispersal import fetch_dispersal
from histeclipse_pipeline.drought import fetch_drought
from histeclipse_pipeline.earth_tiles import fetch_earth_tiles
from histeclipse_pipeline.emission_pathways import write_emission_pathways
from histeclipse_pipeline.empires import (
    fetch_cliopatria,
    merge_unchanged,
    parse_polities,
    write_empires,
)
from histeclipse_pipeline.energy_detail import stage_energy_detail
from histeclipse_pipeline.energy_history import stage_world_history
from histeclipse_pipeline.energy_imbalance import fetch_imbalance
from histeclipse_pipeline.energy_overview import write_overview
from histeclipse_pipeline.enso import fetch_enso
from histeclipse_pipeline.enso_composites import fetch_enso_composites
from histeclipse_pipeline.enso_early import fetch_enso_early
from histeclipse_pipeline.enso_sst import fetch_enso_sst
from histeclipse_pipeline.ephemeris import Ephemeris, fetch_de441
from histeclipse_pipeline.eruptions import fetch_eruptions
from histeclipse_pipeline.extinctions import fetch_extinctions
from histeclipse_pipeline.extraction import fetch_extraction
from histeclipse_pipeline.extremes import fetch_extremes
from histeclipse_pipeline.farmland import write_farmland
from histeclipse_pipeline.feathers import fetch_feathers
from histeclipse_pipeline.fertiliser import write_fertiliser
from histeclipse_pipeline.figure_depths import fetch_figure_depths
from histeclipse_pipeline.find_figures import write_find_figures
from histeclipse_pipeline.first_animals import fetch_first_animals
from histeclipse_pipeline.first_life import write_first_life
from histeclipse_pipeline.fishing import write_fishing
from histeclipse_pipeline.flight import fetch_flight
from histeclipse_pipeline.flowers import fetch_flowers
from histeclipse_pipeline.forcing_parts import fetch_forcing_parts
from histeclipse_pipeline.forest_loss import write_forest_loss
from histeclipse_pipeline.fossils import fetch_fossils
from histeclipse_pipeline.fuel_dug import fetch_fuel_dug
from histeclipse_pipeline.fuel_fields import write_fuel_fields
from histeclipse_pipeline.galactic_centre_pictures import (
    fetch_pictures as fetch_galactic_centre_pictures,
)
from histeclipse_pipeline.gas_flares import fetch_flares
from histeclipse_pipeline.grasslands import fetch_grasslands
from histeclipse_pipeline.great_acceleration import fetch_great_acceleration
from histeclipse_pipeline.groundwater import write_groundwater
from histeclipse_pipeline.gw150914 import fetch_gw150914
from histeclipse_pipeline.gw170817 import fetch_gw170817
from histeclipse_pipeline.haze import write_haze
from histeclipse_pipeline.heat_work import write_heat_work
from histeclipse_pipeline.heliosphere import fetch_heliosphere
from histeclipse_pipeline.holocene_stacks import fetch_holocene_stacks
from histeclipse_pipeline.holocene_temperature import fetch_holocene_temperature
from histeclipse_pipeline.horses import fetch_horses
from histeclipse_pipeline.ice_lead import write_ice_lead
from histeclipse_pipeline.ice_skin import fetch_ice_skin
from histeclipse_pipeline.iceoutlines import fetch_outlines
from histeclipse_pipeline.icesheets import fetch_icesheets
from histeclipse_pipeline.ics import fetch_chart
from histeclipse_pipeline.impact_pictures import fetch_impact_pictures
from histeclipse_pipeline.impacts import fetch_impacts
from histeclipse_pipeline.julian_day import Calendar, CalendarDate, julian_day
from histeclipse_pipeline.krapp import fetch_krapp
from histeclipse_pipeline.land_water import write_land_water
from histeclipse_pipeline.lava_skin import fetch_lava_skin
from histeclipse_pipeline.life_dated import write_life_dated
from histeclipse_pipeline.life_door_readings import write_life_door_readings
from histeclipse_pipeline.life_doors import write_life_doors
from histeclipse_pipeline.life_living import aggregate, write_life_living
from histeclipse_pipeline.life_museum_links import link_life_museums
from histeclipse_pipeline.life_museums import _fetch as gbif_fetch  # pyright: ignore[reportPrivateUsage]
from histeclipse_pipeline.life_museums import fetch_life_museums, write_life_museums
from histeclipse_pipeline.life_pictures import fetch_life_pictures, write_life_pictures
from histeclipse_pipeline.life_spread import write_life_spread
from histeclipse_pipeline.life_stories import write_life_stories
from histeclipse_pipeline.living_pins import check_living_pins, drifted, report
from histeclipse_pipeline.lunar import find_lunar_eclipses
from histeclipse_pipeline.lunisolar import babylonian_table, chinese_year_table, write_table
from histeclipse_pipeline.m87_pictures import fetch_pictures as fetch_m87_pictures
from histeclipse_pipeline.macrostrat import fetch_rocks
from histeclipse_pipeline.marine_diversity import write_rates
from histeclipse_pipeline.material_stocks import fetch_material_stocks
from histeclipse_pipeline.materials_taken import write_materials_taken
from histeclipse_pipeline.measured_warming import fetch_measured_warming
from histeclipse_pipeline.mine_outlines import build_outlines
from histeclipse_pipeline.mined_land import fetch_archive, fetch_mined_land
from histeclipse_pipeline.minerals import fetch_minerals
from histeclipse_pipeline.moon_orbits import fetch_dwarf_planets, fetch_moon_orbits
from histeclipse_pipeline.moon_relief_tiles import fetch_moon_relief_tiles
from histeclipse_pipeline.natural_forcing import fetch_natural_forcing
from histeclipse_pipeline.near_earth import fetch_near_earth
from histeclipse_pipeline.nearby_stars import fetch_nearby_stars
from histeclipse_pipeline.nebula_budget import REPOSITORY, budget
from histeclipse_pipeline.nebula_ngc6611 import SOURCE as NGC6611_SOURCE
from histeclipse_pipeline.nebula_ngc6611 import stars_json as ngc6611_json
from histeclipse_pipeline.nebula_ngc6611 import total as ngc6611_total
from histeclipse_pipeline.nebula_pillars import SOURCE as PILLARS_SOURCE
from histeclipse_pipeline.nebula_pillars import write_pillars
from histeclipse_pipeline.nebula_stars import CATALOGUE as STARS_CATALOGUE
from histeclipse_pipeline.nebula_stars import IMAGES as STARS_IMAGES
from histeclipse_pipeline.nebula_stars import stars_json
from histeclipse_pipeline.nebula_store import Remote, ensure, fetch
from histeclipse_pipeline.nebula_store import sources as nebula_sources
from histeclipse_pipeline.night_lights import write_night_lights
from histeclipse_pipeline.ocean_acidity import write_ocean_acidity
from histeclipse_pipeline.ocean_currents import fetch_ocean_currents
from histeclipse_pipeline.ocean_deep import fetch_ocean_deep
from histeclipse_pipeline.ocean_heat import fetch_ocean_heat
from histeclipse_pipeline.ocean_heat_map import fetch_ocean_heat_map
from histeclipse_pipeline.ocean_oxygen import fetch_ocean_oxygen
from histeclipse_pipeline.ocean_temperature import fetch_ocean_temperature
from histeclipse_pipeline.ohm import fetch_ohm
from histeclipse_pipeline.oil_gas_wells import fetch_wells
from histeclipse_pipeline.overshoot import fetch_overshoot
from histeclipse_pipeline.ozone import fetch_ozone_history
from histeclipse_pipeline.ozone_msr import fetch_ozone_msr
from histeclipse_pipeline.ozone_shell import fetch_ozone_shell
from histeclipse_pipeline.p3k14c import fetch_p3k14c
from histeclipse_pipeline.paleo_co2 import fetch_co2_archive
from histeclipse_pipeline.paleodem import fetch_paleodem
from histeclipse_pipeline.paleotemp import fetch_paleotemp
from histeclipse_pipeline.paper_authors import refresh as refresh_papers
from histeclipse_pipeline.passage_vectors import (
    fetch_model,
    read_lock,
    write_test_vectors,
)
from histeclipse_pipeline.periodo import fetch_periods
from histeclipse_pipeline.permafrost import fetch_permafrost
from histeclipse_pipeline.phanda import fetch_phanda
from histeclipse_pipeline.pictures import fetch_pictures, wikimedia_fetch
from histeclipse_pipeline.planet_keys import fetch_planet_keys
from histeclipse_pipeline.planet_maps import fetch_planet_maps
from histeclipse_pipeline.planet_names import fetch_planet_names
from histeclipse_pipeline.planets import (
    APPARENT,
    FAR_PLANETS,
    PLANET_APPARENT_DESCRIPTION,
    PLANET_APPARENT_SEED,
    PLANET_VECTOR_SEED,
    fetch_planet_vectors,
    write_planet_vectors,
)
from histeclipse_pipeline.polarity import fetch_polarity
from histeclipse_pipeline.precipitation import fetch_precipitation
from histeclipse_pipeline.radiocarbon import fetch_radiocarbon
from histeclipse_pipeline.rebuild_proof import PROVED, Outcome, outcome
from histeclipse_pipeline.rebuild_proof import report as proof_report
from histeclipse_pipeline.reefs import fetch_reefs
from histeclipse_pipeline.relief_tiles import fetch_relief_tiles
from histeclipse_pipeline.roman_mines import write_roman_mines
from histeclipse_pipeline.s_stars import fetch_s_stars
from histeclipse_pipeline.saturn_rings import fetch_saturn_rings
from histeclipse_pipeline.sea_returns import fetch_sea_returns
from histeclipse_pipeline.seaice import fetch_seaice
from histeclipse_pipeline.sealevel import fetch_sealevel
from histeclipse_pipeline.sealevel_common_era import fetch_common_era
from histeclipse_pipeline.sealevel_modern import fetch_budget, fetch_modern
from histeclipse_pipeline.sediment_cores import write_cores
from histeclipse_pipeline.shelf import fetch_shelf
from histeclipse_pipeline.sisal import fetch_archive as fetch_sisal
from histeclipse_pipeline.sisal_dates import write_caves_and_dates
from histeclipse_pipeline.sky import (
    constellations,
    fetch_sources,
    parse_bright_star_catalogue,
    sky_file,
    write_sky_file,
)
from histeclipse_pipeline.skycultures import fetch_skycultures
from histeclipse_pipeline.solar import find_solar_eclipses
from histeclipse_pipeline.solar_images import fetch_images
from histeclipse_pipeline.spacecraft import fetch_spacecraft
from histeclipse_pipeline.spacecraft_paths import fetch_spacecraft_paths
from histeclipse_pipeline.ssp_pathways import fetch_pathways
from histeclipse_pipeline.star_names import fetch_star_names
from histeclipse_pipeline.synapsids import fetch_synapsids
from histeclipse_pipeline.telescope_pictures import fetch_pictures as fetch_telescope_pictures
from histeclipse_pipeline.temperature_records import fetch_temperature_records
from histeclipse_pipeline.tetrapods import fetch_tetrapods
from histeclipse_pipeline.thames_areas import fetch_areas
from histeclipse_pipeline.time_tree import fetch_time_trees
from histeclipse_pipeline.timezones import fetch_timezones
from histeclipse_pipeline.tree_of_life import fetch_tree_of_life
from histeclipse_pipeline.trees import fetch_trees
from histeclipse_pipeline.vectors import moon_vectors, sample_times, sun_vectors, write_vectors
from histeclipse_pipeline.volcanic_aod import fetch_volcanic_aod
from histeclipse_pipeline.volcano_citations import resolve_volcano_citations
from histeclipse_pipeline.volcanoes import fetch_volcanoes
from histeclipse_pipeline.warm_past import fetch_warm_past
from histeclipse_pipeline.warming_levels import fetch_warming_levels
from histeclipse_pipeline.wood_fuel import write_wood_fuel
from histeclipse_pipeline.world_electricity import write_world_electricity
from histeclipse_pipeline.world_energy import write_world_energy
from histeclipse_pipeline.world_energy_population import write_world_population

if TYPE_CHECKING:
    from collections.abc import Callable, Sequence

DEFAULT_KERNELS = Path(".cache/de441")
DEFAULT_START_YEAR = -3999
DEFAULT_END_YEAR = 3000

SUN_VECTOR_COUNT = 200
SUN_VECTOR_SEED = 2026
SUN_VECTOR_DESCRIPTION = (
    "Apparent geocentric Sun from JPL DE441 via Skyfield (histeclipse-pipeline sun-vectors): "
    "subsolar point in degrees and sidereal time in hours at UT1 Julian Days, with TT from "
    "Skyfield's Delta T model. Reference values for the web app's analytic formulas."
)

MOON_VECTOR_SEED = 2027
MOON_VECTOR_DESCRIPTION = (
    "Geometric geocentric Moon from JPL DE441 (histeclipse-pipeline moon-vectors): ICRF "
    "(J2000 equator) position in km at TT Julian Days. Reference values for the web app's "
    "lunar ephemeris."
)

# Extra ephemeris coverage on both sides, so searches near the range ends have data.
EPHEMERIS_PADDING_DAYS = 30.0


class Arguments(argparse.Namespace):
    """Parsed arguments, typed for the checkers. Runtime defaults live on each argument."""

    command: str = ""
    kernels: Path = DEFAULT_KERNELS
    start_year: int = DEFAULT_START_YEAR
    end_year: int = DEFAULT_END_YEAR
    # argparse requires --out for every command that reads it.
    out: Path = Path()
    count: int = SUN_VECTOR_COUNT
    seed: int | None = None
    # The data file whose "wikipedia" titles the pictures command looks up (or whose genera the
    # tree-of-life command places), and a word their pages' descriptions must have, if any.
    source: Path = Path()
    must_mention: str | None = None
    # The one map the planet-maps command makes, by its stem, if not all.
    only: str | None = None
    # A copy of a source's archive fetched by hand, where its host refuses scripts.
    archive: Path | None = None


def year_start_jd(year: int) -> float:
    """Julian Day of January 1, 0h, in the calendar in use at that time (Julian before 1582)."""
    calendar = Calendar.JULIAN if year < 1583 else Calendar.GREGORIAN  # noqa: PLR2004
    return julian_day(CalendarDate(year, 1, 1.0, calendar))


def lunar_catalog(args: Arguments) -> int:
    """Compute lunar eclipses for the year range and write the JSON catalog."""
    paths = sorted(args.kernels.glob("*.bsp"))
    if not paths:
        return _fail(f"No kernels in {args.kernels}; run fetch-ephemeris first")
    start_jd, end_jd = year_start_jd(args.start_year), year_start_jd(args.end_year + 1)
    with Ephemeris(paths) as ephemeris:
        try:
            eclipses = find_lunar_eclipses(ephemeris, start_jd, end_jd)
        except ValueError as error:
            return _fail(f"Kernels in {args.kernels} do not cover the range: {error}")
    index = write_lunar_catalog(eclipses, args.out, args.start_year, args.end_year)
    total = sum(chunk["count"] for chunk in index["chunks"])
    return _say(f"wrote {total} lunar eclipses in {len(index['chunks'])} files to {args.out}")


def solar_catalog(args: Arguments) -> int:
    """Compute solar eclipses and their Besselian elements, and write the JSON catalog."""
    paths = sorted(args.kernels.glob("*.bsp"))
    if not paths:
        return _fail(f"No kernels in {args.kernels}; run fetch-ephemeris first")
    start_jd, end_jd = year_start_jd(args.start_year), year_start_jd(args.end_year + 1)
    with Ephemeris(paths) as ephemeris:
        try:
            eclipses = find_solar_eclipses(ephemeris, paths, start_jd, end_jd)
        except ValueError as error:
            return _fail(f"Kernels in {args.kernels} do not cover the range: {error}")
    index = write_solar_catalog(eclipses, args.out, args.start_year, args.end_year)
    total = sum(chunk["count"] for chunk in index["chunks"])
    return _say(f"wrote {total} solar eclipses in {len(index['chunks'])} files to {args.out}")


def delta_t(args: Arguments) -> int:
    """Write the ΔT table, one year wider than the range on each side.

    Samples sit at Julian epoch years, which do not line up exactly with the calendar
    years the catalogs cover.
    """
    first, last = args.start_year - 1, args.end_year + 1
    write_delta_t_table(delta_t_table(first, last), args.out)
    return _say(f"wrote ΔT for {first}..{last} to {args.out}")


def sun(args: Arguments) -> int:
    """Write Sun reference vectors for the web app's tests."""
    times = sample_times(args.start_year, args.end_year, args.count, SUN_VECTOR_SEED)
    try:
        vectors = sun_vectors(sorted(args.kernels.glob("*.bsp")), times)
    except ValueError as error:
        return _fail(f"Kernels in {args.kernels} do not cover the range: {error}")
    write_vectors(vectors, args.out, SUN_VECTOR_DESCRIPTION)
    return _say(f"wrote {len(vectors)} Sun vectors to {args.out}")


def moon(args: Arguments) -> int:
    """Write Moon reference vectors for the web app's tests."""
    paths = sorted(args.kernels.glob("*.bsp"))
    if not paths:
        return _fail(f"No kernels in {args.kernels}; run fetch-ephemeris first")
    seed = MOON_VECTOR_SEED if args.seed is None else args.seed
    times = sample_times(args.start_year, args.end_year, args.count, seed)
    with Ephemeris(paths) as ephemeris:
        try:
            vectors = moon_vectors(ephemeris, times)
        except ValueError as error:
            return _fail(f"Kernels in {args.kernels} do not cover the range: {error}")
    write_vectors(vectors, args.out, MOON_VECTOR_DESCRIPTION)
    return _say(f"wrote {len(vectors)} Moon vectors to {args.out}")


def fetch_ephemeris(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Download the DE441 excerpts the other commands read."""
    padding = EPHEMERIS_PADDING_DAYS
    start_jd, end_jd = year_start_jd(args.start_year), year_start_jd(args.end_year + 1)
    for kernel in fetch_de441(args.kernels, start_jd - padding, end_jd + padding):
        _ = _say(f"wrote {kernel.path}")
    return 0


def sky(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Download the star catalogue and constellation figures and write ``sky.json``."""
    lines, names, figures = fetch_sources()
    stars = parse_bright_star_catalogue(lines)
    write_sky_file(sky_file(stars, constellations(names, figures, stars)), args.out)
    return _say(f"wrote {len(stars)} stars to {args.out}")


def empires(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Download Cliopatria and write simplified borders, one file per century."""
    polities = merge_unchanged(parse_polities(fetch_cliopatria()))
    count = write_empires(polities, args.out)
    return _say(f"wrote {len(polities)} polity rows in {count} century files to {args.out}")


def planet_vectors(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Horizons (DE441) positions of the planets for the web app's tests."""
    seed = PLANET_VECTOR_SEED if args.seed is None else args.seed
    times = sample_times(args.start_year, args.end_year, args.count, seed)
    vectors = fetch_planet_vectors(times)
    write_planet_vectors(vectors, args.out)
    return _say(f"wrote {len(times)} positions of {len(vectors)} planets to {args.out}")


def far_planet_vectors(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Horizons (DE441) positions of Uranus and Neptune for the web app's tests."""
    seed = PLANET_VECTOR_SEED if args.seed is None else args.seed
    times = sample_times(args.start_year, args.end_year, args.count, seed)
    vectors = fetch_planet_vectors(times, planets=FAR_PLANETS)
    write_planet_vectors(vectors, args.out)
    return _say(f"wrote {len(times)} positions of {len(vectors)} planets to {args.out}")


def planet_apparent_vectors(args: Arguments) -> int:  # pragma: no cover - needs network
    """Write DE441 planet directions with light time and aberration, for web tests."""
    seed = PLANET_APPARENT_SEED if args.seed is None else args.seed
    times = sample_times(args.start_year, args.end_year, args.count, seed)
    vectors = fetch_planet_vectors(times, corrections=APPARENT)
    write_planet_vectors(vectors, args.out, PLANET_APPARENT_DESCRIPTION)
    return _say(f"wrote {len(times)} apparent positions of {len(vectors)} planets")


def skycultures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Copy Stellarium's sky cultures unchanged, and write the Hipparcos stars they use."""
    cultures, stars = fetch_skycultures(args.out)
    return _say(f"copied {cultures} sky cultures and wrote {stars} stars under {args.out}")


def ohm_borders(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Read OpenHistoricalMap's country borders and labels, one file per century."""
    borders, labels, files = fetch_ohm(args.out)
    return _say(f"wrote {borders} borders and {labels} labels in {files} century files")


def paleodem(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Earth's elevation every 5 million years since 540 Ma as small images."""
    count = fetch_paleodem(args.out)
    return _say(f"wrote {count} elevation images to {args.out}")


def cesm(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write a second model's surface temperature every 10 Myr since 250 Ma (CESM)."""
    count = fetch_cesm(args.out)
    return _say(f"wrote {count} CESM temperature images to {args.out}")


def ics(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the International Chronostratigraphic Chart's units (ICS, CC BY 4.0)."""
    count = fetch_chart(args.out)
    return _say(f"wrote {count} chart units to {args.out}")


def periods(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write named periods by country (PeriodO, CC0; Natural Earth)."""
    count = fetch_periods(args.out)
    return _say(f"wrote {count} named periods to {args.out}")


def rocks(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the rocks at the surface and their ages (Macrostrat, CC BY 4.0)."""
    count = fetch_rocks(args.out)
    return _say(f"wrote {count} map units to {args.out}")


def fossils(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write fossil occurrences of animals and plants at their age's places (PBDB, CC BY 4.0)."""
    count = fetch_fossils(args.out)
    return _say(f"wrote {count} fossil occurrences to {args.out}")


def marine_extinctions(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write each stage's share of marine genera lost (PBDB, three-timer and gap-filler rates)."""
    count = write_rates(args.out, Path(".cache/marine-diversity"))
    return _say(f"wrote {count} stages' extinction rates to {args.out}")


def impacts(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write impact craters and deposits, and their places when they struck (Impact Earth)."""
    count = fetch_impacts(args.out)
    return _say(f"wrote {count} impact craters and deposits to {args.out}")


def cores(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write cores dated by lead-210 and caesium-137 (the Foucher 2021 compilation, CC BY 4.0)."""
    count = write_cores(args.out, source=args.archive)
    return _say(f"wrote {count} sediment cores to {args.out}")


def core_profiles(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write five cores' measured lead-210 and caesium-137 profiles (CC BY 3.0 and 4.0)."""
    count = write_profiles(args.out)
    return _say(f"wrote {count} measured core profiles to {args.out}")


def caves(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write caves' dated speleothems and their U-Th measurements (SISALv3, CC BY 4.0)."""
    count, dated = write_caves_and_dates(args.out, fetch_sisal, source=args.archive)
    return _say(f"wrote {count} caves to {args.out}, {dated} speleothems' dates beside it")


def extinctions(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the great extinctions' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_extinctions(args.out)
    return _say(f"wrote {count} extinction places to {args.out}")


def feathers(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the feathered finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_feathers(args.out)
    return _say(f"wrote {count} feathered finds' places to {args.out}")


def flowers(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the flowering plants' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_flowers(args.out)
    return _say(f"wrote {count} flowering plants' finds' places to {args.out}")


def first_animals(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the first animals' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_first_animals(args.out)
    return _say(f"wrote {count} first animals' finds' places to {args.out}")


def first_life(args: Arguments) -> int:  # pragma: no cover - writes the site's file
    """Write First life's finds' places, each where it lies today (no plate model reaches)."""
    count = write_first_life(args.out)
    return _say(f"wrote {count} first life finds' places to {args.out}")


def dinosaurs(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the dinosaurs' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_dinosaurs(args.out)
    return _say(f"wrote {count} dinosaur finds' places to {args.out}")


def reefs(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Reef builders' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_reefs(args.out)
    return _say(f"wrote {count} reef finds' places to {args.out}")


def horses(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Horses, not a straight line's finds' places, and where each lay at its time."""
    count = fetch_horses(args.out)
    return _say(f"wrote {count} horse finds' places to {args.out}")


def grasslands(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Grasses and grasslands' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_grasslands(args.out)
    return _say(f"wrote {count} grassland finds' places to {args.out}")


def apes(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Our ape ancestors before Homo's finds' places, and where each lay then (PALEOMAP)."""
    count = fetch_apes(args.out)
    return _say(f"wrote {count} ape finds' places to {args.out}")


def flight(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Flight, four times' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_flight(args.out)
    return _say(f"wrote {count} flight finds' places to {args.out}")


def synapsids(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the road to mammals' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_synapsids(args.out)
    return _say(f"wrote {count} road to mammals' finds' places to {args.out}")


def sea_returns(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the finds of the animals that went back to the sea, and where each lay then."""
    count = fetch_sea_returns(args.out)
    return _say(f"wrote {count} sea returns' finds' places to {args.out}")


def tetrapods(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the four-limbed animals' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_tetrapods(args.out)
    return _say(f"wrote {count} four-limbed animals' finds' places to {args.out}")


def trees(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the trees' finds' places, and where each lay at its time (PALEOMAP)."""
    count = fetch_trees(args.out)
    return _say(f"wrote {count} trees' finds' places to {args.out}")


def volcanoes(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Holocene volcanoes and their eruptions (Smithsonian GVP), and their summaries."""
    count = fetch_volcanoes(args.out)
    return _say(f"wrote {count} eruptions to {args.out}")


def volcano_citations(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Link the studies the volcano summaries name to their DOIs, where Crossref is certain."""
    details = args.out / "volcano-details.json"
    matched, looked = resolve_volcano_citations(
        details, args.out / "volcanoes.json", Path(".cache/volcano-citations")
    )
    return _say(f"linked {matched} of {looked} studies named in {details}")


def timezones(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write each time zone's place (the tz database), for the globe's first view."""
    count = fetch_timezones(args.out)
    return _say(f"wrote {count} time zones to {args.out}")


def planet_maps(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the bodies' maps from their missions, for the close-up view (public/textures)."""
    count = fetch_planet_maps(args.out, Path(".cache/planet-maps"), args.only)
    return _say(f"wrote {count} maps to {args.out}")


def earth_tiles(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Cut Earth's Blue Marble, full size and at 500 m, into tiles for the closest views."""
    written = fetch_earth_tiles(args.out, Path(".cache/planet-maps"))
    return _say(f"wrote {written / 1e6:.1f} MB of tiles to {args.out}")


def moon_relief_tiles(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Cut the Moon's heights round its east limb (LOLA, 118 m) into tiles for Earthrise."""
    written = fetch_moon_relief_tiles(args.out, Path(".cache/moon-relief"))
    return _say(f"wrote {written / 1e6:.1f} MB of the Moon's relief tiles to {args.out}")


def relief_tiles(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Cut today's heights (ETOPO 2022, 2' and 4') into tiles for the ice-age globe close up."""
    written = fetch_relief_tiles(args.out, Path(".cache/relief"))
    return _say(f"wrote {written / 1e6:.1f} MB of relief tiles to {args.out}")


def moon_orbits(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Fit the moons' orbits to JPL Horizons (public/data), with reference positions."""
    only = None if args.only is None else frozenset(args.only.split(","))
    report = fetch_moon_orbits(
        args.out, Path("../test-vectors/moons.json"), Path(".cache/moon-orbits"), only
    )
    # The dwarf planets drawn as bodies, beside it (#1329): Charon's Pluto.
    report += fetch_dwarf_planets(
        args.out.parent / "dwarf-planets.json",
        Path("../test-vectors/dwarf-planets.json"),
        Path(".cache/moon-orbits"),
    )
    return _say("\n".join([*report, f"wrote {len(report)} orbits to {args.out}"]))


def comets(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Take each comet's orbit at each return from JPL Horizons (public/data), and check it."""
    report = fetch_comets(args.out, Path("../test-vectors/comets.json"), Path(".cache/comets"))
    return _say("\n".join([*report, f"wrote {len(report)} comets to {args.out}"]))


def heliosphere(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Take where the Voyagers crossed the heliosphere's edges from JPL Horizons (public/data)."""
    report = fetch_heliosphere(args.out, Path(".cache/heliosphere"))
    return _say("\n".join([*report, f"wrote {len(report)} crossings to {args.out}"]))


def near_earth(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Fit Apophis, Bennu and Ryugu piece by piece to JPL Horizons (public/data), and check them."""
    report = fetch_near_earth(
        args.out, Path("../test-vectors/near-earth.json"), Path(".cache/near-earth")
    )
    return _say("\n".join([*report, f"wrote {len(report)} bodies to {args.out}"]))


def asteroids(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Fit the large asteroids' orbits to JPL Horizons (public/data), with reference positions."""
    report = fetch_asteroids(
        args.out, Path("../test-vectors/asteroids.json"), Path(".cache/asteroids")
    )
    return _say("\n".join([*report, f"wrote {len(report)} orbits to {args.out}"]))


def paper_authors(_args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write who wrote each paper the site cites, for search, asking only for new ones."""
    return _say("\n".join(refresh_papers(Path(__file__).parents[3])))


def embedding_vectors(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the check vectors for search by meaning; then run Prettier on them."""
    lock = read_lock(Path("../models.lock.json"))
    folder = fetch_model(lock, Path(".cache/models") / lock["name"])
    write_test_vectors(folder, lock, args.out)
    return _say(f"wrote the check vectors to {args.out}")


def spacecraft(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write every craft sent beyond Earth orbit, and those that never left (public/data)."""
    left, never = fetch_spacecraft(args.out, Path(".cache/spacecraft"))
    return _say(f"wrote {left} craft beyond Earth orbit and {never} that never left to {args.out}")


def spacecraft_paths(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the paths JPL Horizons has for the craft beyond Earth orbit (public/data)."""
    count = fetch_spacecraft_paths(
        Path("../public/data/spacecraft.json"), args.out, Path(".cache/spacecraft-paths")
    )
    return _say(f"wrote the paths of {count} craft to {args.out}")


def gw150914(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write GW150914 as LIGO measured it, from GWOSC's Figure 1 files (public/data)."""
    count = fetch_gw150914(args.out)
    return _say(f"wrote GW150914's strain, {count} samples a series, to {args.out}")


def gw170817(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write GW170817 as LIGO and Virgo recorded it, as time-frequency maps (public/data)."""
    count = fetch_gw170817(args.out, Path(".cache/gw170817"))
    return _say(f"wrote GW170817's maps, {count} tiles a detector, to {args.out}")


def saturn_rings(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Saturn's rings' texture: Voyager's opacity, Cassini's colour (public/textures)."""
    width = fetch_saturn_rings(args.out, Path(".cache/saturn-rings"))
    return _say(f"wrote the rings, {width} pixels across, to {args.out}")


def ice_skin(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the snowball ice's skin close up: CC0 snow and ice, packed (public/textures)."""
    side = fetch_ice_skin(args.out, Path(".cache/ice-skin"))
    return _say(f"wrote the ice skin, {side} pixels a side, to {args.out}")


def cmb_sky(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the sphere of the oldest light: Planck's microwave background map, as a texture."""
    width = fetch_cmb_sky(args.out, Path(".cache/planck"))
    return _say(f"wrote the microwave background, {width} pixels wide, to {args.out}")


def crater_skin(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Chicxulub's crater close up: CC0 rock and ground textures, packed (public/textures)."""
    side = fetch_crater_skin(args.out, Path(".cache/crater-skin"))
    return _say(f"wrote the crater skin, {side} pixels a side, to {args.out}")


def lava_skin(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the flood lavas' skin close up: CC0 lava textures, packed (public/textures)."""
    side = fetch_lava_skin(args.out, Path(".cache/lava-skin"))
    return _say(f"wrote the lava skin, {side} pixels a side, to {args.out}")


def planet_keys(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the height views' colour keys, measured against altimetry (public/data)."""
    count = fetch_planet_keys(args.out, Path("../public/textures"), Path(".cache/planet-keys"))
    return _say(f"wrote {count} colour keys to {args.out}")


def planet_names(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the IAU's names for the largest features of the rocky bodies (public/data)."""
    count = fetch_planet_names(args.out, Path(".cache/planet-names"))
    return _say(f"wrote {count} place names to {args.out}")


def polarity(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write every reversal of the last 83 Ma (GTS 2020, as PmagPy carries it)."""
    count = fetch_polarity(args.out)
    return _say(f"wrote {count} polarity chrons to {args.out}")


def radiocarbon(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the radiocarbon calibration curves (IntCal20, SHCal20)."""
    count = fetch_radiocarbon(args.out)
    return _say(f"wrote {count} curve rows to {args.out}")


def p3k14c(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write archaeological radiocarbon dates, calibrated and counted by cell (p3k14c)."""
    count = fetch_p3k14c(args.source, args.out)
    return _say(f"calibrated {count} dates into {args.out}")


def natural_forcing(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Sun's irradiance (CMIP6, Steinhilber 2012) and volcanic sulfur (eVolv2k)."""
    counts = fetch_natural_forcing(args.out)
    written = ", ".join(f"{count} {name}" for name, count in counts.items())
    return _say(f"wrote {written} to {args.out}")


def volcanic_aod(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write volcanic stratospheric aerosol optical depth at 550 nm (HolVol)."""
    counts = fetch_volcanic_aod(args.out)
    written = ", ".join(f"{count} {name} years" for name, count in counts.items())
    return _say(f"wrote {written} to {args.out}")


def eruptions(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Holocene's eruptions as the ice cores record them (HolVol)."""
    count = fetch_eruptions(args.out)
    return _say(f"wrote {count} eruptions to {args.out}")


def dipole(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the dipole moment of the last 55,000 years (GGF100k)."""
    count = fetch_dipole(args.out)
    return _say(f"wrote {count} dipole moments to {args.out}")


def tree_of_life(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the tree of life trimmed to what the site shows (Open Tree of Life, CC0)."""
    count = fetch_tree_of_life(args.source, args.out, Path(".cache/tree-of-life"))
    return _say(f"wrote {count} nodes of the tree of life to {args.out}")


def time_tree(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write each fossil group's genera through time and place (PBDB, CC BY 4.0)."""
    count = fetch_time_trees(args.out)
    return _say(f"wrote {count} genera's tracks to {args.out}")


def life_stories(args: Arguments) -> int:  # pragma: no cover - needs the cached downloads
    """Write each group's story: its genera's sites with their region and temperature."""
    maps = Path("../public/data/paleotemp")
    count = write_life_stories(Path(".cache/pbdb/life"), maps, args.out)
    return _say(f"wrote {count} genera's stories to {args.out}")


def find_figures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the pictures the find stories' cards show: each Commons file a find names (#1685)."""
    from histeclipse_pipeline.pictures import wikimedia_fetch  # noqa: PLC0415

    count = write_find_figures(Path("../src/features"), args.out, wikimedia_fetch)
    return _say(f"wrote {count} find pictures to {args.out}")


def life_pictures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the stories' silhouettes (PhyloPic) and their Wikipedia pages and pictures."""
    stories = Path("../public/data/life-stories")
    names_ts = Path("../src/features/life/everyday.ts")
    cache = Path(".cache/life-pictures")
    for which in ("phylopic", "wikipedia"):
        _ = fetch_life_pictures(stories, names_ts, cache, which)
    count = write_life_pictures(cache, args.out)
    return _say(f"wrote {count} silhouettes to {args.out}")


def australian_fossils(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Publish fossil collection records and licensed photographs."""
    count = write_australian_fossils(Path(".cache/au-museums"), args.out)
    return _say(f"Wrote Australian collections with {count} distinct photos")


def life_museums(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write photos of the stories' fossils from the museums that hold them (GBIF)."""
    cache = Path(".cache/life-museums")
    _ = fetch_life_museums(Path("../public/data/life-stories"), cache)
    count = write_life_museums(cache, args.out)
    return _say(f"wrote photographed fossils of {count} genera to {args.out}")


def life_museum_links(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write each museum photo's page at its museum, and each museum's place, into the file."""
    count = link_life_museums(args.out, gbif_fetch)
    return _say(f"linked {count} photos to their museums' pages in {args.out}")


def gbif_aggregate(args: Arguments) -> int:  # pragma: no cover - reads GBIF's snapshot
    """Count GBIF's snapshot by class, genus and cell (run on a runner near the data).

    GBIF_SNAPSHOT names a month's folder (the newest if unset); GBIF_FILES narrows the files.
    """
    import os  # noqa: PLC0415

    count = aggregate(
        args.out, os.environ.get("GBIF_SNAPSHOT", ""), os.environ.get("GBIF_FILES", "*")
    )
    return _say(f"wrote {count} counts of GBIF's snapshot to {args.out}")


def life_living(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write where each group's living genera are recorded today, from GBIF's snapshot counts.

    The counts are `gbif-aggregate`'s, downloaded into .cache/gbif-snapshot from the
    gbif-aggregates workflow's run (`gh run download <run> -D .cache/gbif-snapshot`).
    """
    stories = Path("../public/data/life-stories")
    count = write_life_living(
        Path(".cache/gbif-snapshot"), stories, Path(".cache/life-living"), args.out
    )
    return _say(f"wrote where {count} living genera are recorded to {args.out}")


def life_dated(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write when DNA dates each mammal lineage's split and the start of its living kinds."""
    stories = Path("../public/data/life-stories")
    count = write_life_dated(stories, Path(".cache/life-dated"), args.out)
    return _say(f"wrote the DNA dates of {count} mammal lineages to {args.out}")


def life_door_readings(args: Arguments) -> int:  # pragma: no cover - writes a served file
    """Write the doors between continents as published studies date them, kept by hand."""
    doors = Path("../public/data/life-stories/doors.json")
    count = write_life_door_readings(doors, args.out)
    return _say(f"wrote {count} readings of the doors to {args.out}")


def life_spread(args: Arguments) -> int:  # pragma: no cover - needs the cached places
    """Write what DNA says of where lineages arose and when they reached other lands."""
    stories = Path("../public/data/life-stories")
    count = write_life_spread(stories, Path(".cache/life-doors/seeds.json"), args.out)
    return _say(f"wrote {count} moments of the lineages' spread to {args.out}")


def life_doors(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write when land joined each pair of continents, read from the elevation maps."""
    maps = Path("../public/data/paleodem")
    count = write_life_doors(maps, Path(".cache/life-doors/seeds.json"), args.out)
    return _say(f"wrote {count} doors between the continents to {args.out}")


def pictures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the lead picture, author and licence of each Wikipedia page a data file names."""
    count = fetch_pictures(args.source, args.out, args.must_mention)
    return _say(f"wrote {count} pictures to {args.out}")


def impact_pictures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write each impact crater's Wikipedia page and photo, where Commons has a free one."""
    count = fetch_impact_pictures(args.source, args.out, wikimedia_fetch)
    return _say(f"wrote {count} crater photos to {args.out}")


def deep_air(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write CO2 and O2 over the last 540 million years (Foster 2017; Mills 2023)."""
    count = fetch_deep_air(args.out)
    return _say(f"wrote {count} CO2 estimates, the CO2 fit and the O2 estimate to {args.out}")


def carbon_budget(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Global Carbon Budget and each country's emissions and warming (CC BY 4.0)."""
    years, countries = fetch_carbon_budget(args.out)
    return _say(f"wrote {years} years of the budget and {countries} countries to {args.out}")


def extraction(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write fossil CO2 by fuel, the world's and each country's, and the mines (CC BY 4.0)."""
    countries, mines = fetch_extraction(args.out)
    return _say(f"wrote {countries} countries and {mines} mines to {args.out}")


def fuel_dug(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the coal, oil and gas each country dug, before 1980 and since (#2074)."""
    recent, older = fetch_fuel_dug(args.out, Path(".cache"))
    return _say(f"wrote {recent} countries since 1980 and {older} before to {args.out}")


def fuel_fields(args: Arguments) -> int:  # pragma: no cover - needs files behind a form
    """Write today's oil and gas fields and coal mines, each with the year it opened (#2077)."""
    count, dated = write_fuel_fields(args.out, Path(".cache/fuel-fields"))
    return _say(f"wrote {count} fields and mines, {dated} with a year, to {args.out}")


def ice_lead(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the lead in Greenland's ice since 1100 BCE, from two ice cores (#2079)."""
    steps = write_ice_lead(args.out, Path(".cache/ancient-mining"))
    return _say(f"wrote {steps} steps of 25 years to {args.out}")


def roman_mines(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the mines of the Roman Empire, from Oxford's database (#2079)."""
    mines = write_roman_mines(args.out, Path(".cache/ancient-mining/roman-mines"))
    return _say(f"wrote {mines} mines to {args.out}")


def dams(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the world's dams by the year they were built, and the room behind them (#2081)."""
    world = Path("../public/data/dams-world.json")
    count = write_dams(args.out, Path(".cache/great-acceleration"), world)
    return _say(f"wrote {count} dams to {args.out} and the world's room to {world}")


def night_lights(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write a map of the lights at night for each year since 1992, and the bright land (#2081)."""
    world = Path("../public/data/night-lights-world.json")
    size = write_night_lights(args.out, Path(".cache/night-lights"), world)
    return _say(f"wrote {size} bytes of maps to {args.out} and the world's bright land to {world}")


def built_up(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write a map of the land built over by each fifth year since 1985, and the world's (#2349)."""
    world = Path("../public/data/built-up-world.json")
    size = write_built_up(args.out, Path(".cache/built-up"), world)
    return _say(f"wrote {size} bytes of maps to {args.out} and the world's totals to {world}")


def fertiliser(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write a map of the nitrogen and the phosphorus on fields for each year since 1961 (#2081)."""
    world = Path("../public/data/fertiliser-world.json")
    size = write_fertiliser(args.out, Path(".cache"), world)
    return _say(f"wrote {size} bytes of maps to {args.out} and the world's totals to {world}")


def heat_work(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the hours of heavy work heat takes, today and in a warmer world (#2060)."""
    size = write_heat_work(args.out, Path(".cache/heat-work"))
    return _say(f"wrote {size} bytes of maps to {args.out}")


def fishing(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the wild fish landed from each of FAO's sea areas, and the farmed (#2081, #2349)."""
    size = write_fishing(args.out, Path(".cache"))
    return _say(f"wrote {size} bytes of catches and sea areas to {args.out}")


def groundwater(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write where the world's groundwater is dropping, and how deep it was since 1950 (#2081)."""
    size = write_groundwater(args.out, Path(".cache"))
    return _say(f"wrote {size} bytes of aquifers and wells to {args.out}")


def ocean_acidity(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write a map of how acid the sea's surface is for each year since 1983 (#504)."""
    site = Path("../public/data/ocean-acidity")
    size = write_ocean_acidity(args.out, Path(".cache"), site)
    return _say(f"wrote {size} bytes of maps to {args.out}, and the curve and last map to {site}")


def forest_loss(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write where forest was lost each year since 2001, since then, and its main cause (#503)."""
    site = Path("../public/data/forest-loss")
    size = write_forest_loss(args.out, Path(".cache"), site)
    return _say(f"wrote {size} bytes of maps to {args.out}, and two maps to {site}")


def farmland(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how much land was cropped and grazed, 10,000 BCE to 2023 (#503)."""
    site = Path("../public/data/farmland")
    size = write_farmland(args.out, Path(".cache"), site)
    return _say(f"wrote {size} bytes of maps to {args.out}, and the totals to {site}")


def haze(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how hazy the air is, a map for each year since 2003, and two curves (#507)."""
    site = Path("../public/data/haze")
    size = write_haze(args.out, Path(".cache"), site)
    return _say(f"wrote {size} bytes of maps to {args.out}, and the curves to {site}")


def land_water(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how much water the land holds, a map for each year since 2003, and its trend (#506)."""
    site = Path("../public/data/land-water")
    size = write_land_water(args.out, Path(".cache"), site)
    return _say(f"wrote {size} bytes of maps to {args.out}, and the total and trend to {site}")


def gas_flares(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write where oil fields and gas plants burn off gas, each year since 2012 (#2077)."""
    count = fetch_flares(
        args.out,
        Path(".cache/fuel-places/flares"),
        Path("../public/data/extraction/fossil-co2.json"),
    )
    return _say(f"wrote {count} gas flares to {args.out}")


def oil_gas_wells(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how many oil and gas wells were drilled where, by the decade (#2077)."""
    count = fetch_wells(
        args.out, Path(".cache/extraction/ogim-v3.1"), Path("../public/data/extraction")
    )
    return _say(f"wrote {count} cells of wells to {args.out}")


def mined_land(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how much land was cleared for mines where, in steps of five years (#2078)."""
    count = fetch_mined_land(
        args.out, Path(".cache/extraction/xu-v3"), Path("../public/data/extraction")
    )
    return _say(f"wrote {count} cells of mined land to {args.out}")


def mine_outlines(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the outlines of the largest mines, to draw close up (#2078)."""
    mines, squares = build_outlines(fetch_archive(Path(".cache/extraction/xu-v3")), args.out)
    return _say(f"wrote {mines} mines in {squares} squares to {args.out}")


def material_stocks(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write what the world has built and still uses, by weight, and all living things (#2080)."""
    countries, year = fetch_material_stocks(args.out, Path(".cache/material-stocks"))
    return _say(f"wrote {countries} countries, and lines that cross in {year}, to {args.out}")


def materials_taken(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how much people take from the land and the ground each year since 1900 (#2080)."""
    years = write_materials_taken(args.out, Path(".cache/material-stocks/krausmann-2018"))
    return _say(f"wrote {years} years to {args.out}")


def minerals(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the metals and minerals the world digs, and who dug them of late (#2075)."""
    materials, countries = fetch_minerals(args.out, Path(".cache/minerals"))
    return _say(f"wrote {materials} materials and {countries} countries to {args.out}")


def energy_detail(args: Arguments) -> int:  # pragma: no cover - needs the archived edition
    """Stage the optional country balances separately from the overview (#2570)."""
    stage_energy_detail(Path(".cache/energy"), args.out)
    return _say(f"staged national energy balances in {args.out}")


def energy_history(args: Arguments) -> int:  # pragma: no cover - needs the archived edition
    """Stage source-dated world primary energy for private review (#2581)."""
    count = stage_world_history(Path(".cache/energy-history"), args.out)
    return _say(f"staged {count} world energy dates in {args.out}")


def energy_metabolism(args: Arguments) -> int:  # pragma: no cover - needs the archived edition
    """Write annual final energy and matching midyear populations (#2567)."""
    count = write_overview(args.out, Path(".cache/energy"))
    return _say(f"wrote {count} reporting areas to {args.out}")


def wood_fuel(args: Arguments) -> int:  # pragma: no cover - needs the archived edition
    """Keep wood fuel removals and charcoal production in native units."""
    count = write_wood_fuel(args.out, Path(".cache/energy-history/biomass/fao"))
    return _say(f"wrote {count} years of world wood fuels to {args.out}")


def world_electricity(args: Arguments) -> int:  # pragma: no cover - needs the archived edition
    """Keep reconstructed and modern electricity output apart."""
    count = write_world_electricity(args.out, Path(".cache/energy-history/electricity"))
    return _say(f"wrote {count} years of world electricity production to {args.out}")


def world_energy(args: Arguments) -> int:  # pragma: no cover - needs the archived edition
    """Write world commercial supply with an independent 1800 benchmark."""
    count = write_world_energy(args.out, Path(".cache/energy-history"))
    return _say(f"wrote {count} years of world energy supply to {args.out}")


def world_energy_population(
    args: Arguments,
) -> int:  # pragma: no cover - needs the archived edition
    """Write annual population matching world commercial energy."""
    count = write_world_population(args.out, Path(".cache/energy"))
    return _say(f"wrote {count} years of world population to {args.out}")


def great_acceleration(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Great Acceleration's curves, each rebuilt from open sources (#2073)."""
    count = fetch_great_acceleration(args.out, Path(".cache/great-acceleration"))
    return _say(f"wrote {count} curves to {args.out}")


def curve_paths(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write six of the Great Acceleration's curves on each path to 2100 (#2184)."""
    count = fetch_curve_paths(
        args.out,
        Path(".cache/curve-paths"),
        Path("../public/data/great-acceleration.json"),
        Path("../src/features/climateFutures/oceanSeries.json"),
    )
    return _say(f"wrote {count} curves to {args.out}")


def forcing_parts(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write what each gas and aerosol does to the climate, on each path to 2100 (#2062)."""
    size = fetch_forcing_parts(args.out, Path(".cache/forcing-parts"))
    return _say(f"wrote {size} bytes to {args.out}")


def emission_pathways(args: Arguments) -> int:  # pragma: no cover - needs a file sent on request
    """Write how much CO₂ four groups of the IPCC's pathways add by 2100 (#2062)."""
    size = write_emission_pathways(args.out, Path(".cache/ar6-scenarios"))
    return _say(f"wrote {size} bytes to {args.out}")


def overshoot(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write warming and the sea to 2300 on a path that goes too far and one that does not."""
    size = fetch_overshoot(args.out, Path(".cache/overshoot"))
    return _say(f"wrote {size} bytes to {args.out}")


def thames_areas(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write London's plan for a rising sea, area by area (Open Government Licence)."""
    size = fetch_areas(args.out, Path(".cache/thames-areas"))
    return _say(f"wrote {size} bytes to {args.out}")


def co2_archive(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write CO2 estimates by method from the Paleo-CO2 Data Archive (CC BY 4.0)."""
    count, empty = fetch_co2_archive(args.out)
    skipped = f"; no estimates in {', '.join(empty)}" if empty else ""
    return _say(f"wrote {count} CO2 estimates to {args.out}{skipped}")


def cenogrid(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Cenozoic benthic δ18O and δ13C record (CENOGRID, CC BY 4.0), thinned."""
    count = fetch_cenogrid(args.out)
    return _say(f"wrote {count} CENOGRID points to {args.out}")


def phanda(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Phanerozoic GMST by stage with its percentiles (PhanDA, Judd et al. 2024)."""
    count = fetch_phanda(args.out)
    return _say(f"wrote {count} PhanDA stages to {args.out}")


def icesheets(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write ice-sheet thickness every 2,500 years over the last 80,000 (PaleoMIST 1.0)."""
    count = fetch_icesheets(args.out)
    return _say(f"wrote {count} ice-sheet images to {args.out}")


def atmosphere(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write CO2 and methane from Antarctic ice cores, and CO2 measured at Mauna Loa (NOAA)."""
    count = fetch_atmosphere(args.out)
    return _say(f"wrote {count} gas measurements to {args.out}")


def ways(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how people lived by region over 10,000 years (ArchaeoGLOBE, CC0)."""
    count = fetch_ways(args.out)
    return _say(f"wrote the ways of life of {count} regions to {args.out}")


def genomes(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write dated ancient genomes by 2° cell (Allen Ancient DNA Resource)."""
    count = fetch_genomes(args.out)
    return _say(f"wrote {count} ancient genomes to {args.out}")


def dispersal(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write a dispersal model's arrival times (Timmermann & Friedrich 2016, CC BY-NC)."""
    count = fetch_dispersal(args.out)
    return _say(f"wrote {count} arrival-time maps to {args.out}")


def iceoutlines(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write ice-sheet outlines for 18 Quaternary time slices (Batchelor et al. 2019)."""
    count = fetch_outlines(args.out)
    return _say(f"wrote outlines from {count} shapefiles to {args.out}")


def shelf(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write today's coasts and shelves, for coastlines at past sea levels."""
    size = fetch_shelf(args.out)
    return _say(f"wrote a {size}-byte shelf image to {args.out}")


def seaice(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write sea ice today (NSIDC) and at the Last Glacial Maximum (three PMIP4 models)."""
    count = fetch_seaice(args.out)
    return _say(f"wrote sea ice from {count} sources to {args.out}")


def sealevel(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write four reconstructions of global sea level, side by side."""
    points = fetch_sealevel(args.out)
    return _say(f"wrote {points} sea-level points to {args.out}")


def sealevel_modern(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write measured sea level since 1900 and the altimetry trend map (AR6, NOAA)."""
    points = fetch_modern(args.out)
    return _say(f"wrote {points} measured sea-level points and the trend map to {args.out}")


def sealevel_2000y(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Kopp et al. 2016's global sea level, 1000 BCE to 2010 CE, with its 1-sigma range."""
    points = fetch_common_era(args.out)
    return _say(f"wrote {points} points of Common Era sea level to {args.out}")


def sealevel_budget(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Frederikse et al.'s sea-level budget, for checking only: not for public/."""
    years = fetch_budget(args.out)
    return _say(f"wrote {years} years of the sea-level budget to {args.out}")


def holocene_temperature(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write temperature from 800,000 years ago to today, from four records side by side."""
    points = fetch_holocene_temperature(args.out)
    return _say(f"wrote {points} temperature points to {args.out}")


def holocene_stacks(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Holocene's proxy stacks, reanalysis and seasonal correction, side by side."""
    points = fetch_holocene_stacks(args.out)
    return _say(f"wrote {points} Holocene temperature points to {args.out}")


def paleotemp(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write surface temperature maps for 100 steps since 540 Ma as small images."""
    count = fetch_paleotemp(args.out)
    return _say(f"wrote {count} temperature images to {args.out}")


def krapp(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write land temperature maps for the last 800,000 years as small images."""
    count = fetch_krapp(args.out)
    return _say(f"wrote {count} ice-age temperature images to {args.out}")


def temperature_records(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write global mean temperature since 1850 from six records side by side."""
    points = fetch_temperature_records(args.out)
    return _say(f"wrote {points} temperature-record points to {args.out}")


def check_pins(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Report which living files' pins have drifted; fail if any has (#560)."""
    checks = check_living_pins()
    text = report(checks)
    _ = args.out.write_text(text, encoding="utf-8")
    print(text)  # noqa: T201
    return 1 if drifted(checks) else 0


def rebuild_proof(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Rebuild a few datasets from their public sources and compare them with the served (#1372)."""
    outcomes: list[Outcome] = []
    with tempfile.TemporaryDirectory() as folder:
        for command, file in PROVED.items():
            built = Path(folder) / file
            try:
                _ = main([command, "--out", str(built)])
            except Exception as error:  # noqa: BLE001 - any failure is reported, and the rest still run
                outcomes.append(Outcome(command, file, f"failed: {error!r}"))
                continue
            outcomes.append(outcome(command, file, built, Path("../public/data") / file))
    text = proof_report(outcomes)
    _ = args.out.write_text(text, encoding="utf-8")
    print(text)  # noqa: T201
    return 1 if any(each.problem is not None for each in outcomes) else 0


def amoc(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the AMOC as measured (RAPID) and as reconstructed, each source apart."""
    points = fetch_amoc(args.out)
    return _say(f"wrote {points} AMOC points to {args.out}")


def enso(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write NOAA's two ENSO indices (RONI and ONI) side by side, with their episodes."""
    count = fetch_enso(args.out)
    return _say(f"wrote NOAA's ENSO indices, {count} episodes between them, to {args.out}")


def enso_composites(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write what El Niño and La Niña usually do to rain and temperature, by each index."""
    count = fetch_enso_composites(
        args.out, Path(".cache/enso-composites"), args.out.parent / "enso" / "index.json"
    )
    return _say(f"wrote {count} El Niño and La Niña composite maps to {args.out}")


def enso_early(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write El Niño and La Niña before 1950 from ERSST and HadISST, and the sea from 1854."""
    episodes, maps = fetch_enso_early(
        args.out / "enso", args.out / "enso-ersst", Path(".cache/enso-ersst")
    )
    return _say(f"wrote {episodes} early episodes and {maps} sea maps under {args.out}")


def enso_sst(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the sea's surface temperature anomaly each month since 1981 (NOAA OISST v2.1)."""
    count = fetch_enso_sst(args.out, Path(".cache/enso-sst/sst.mon.mean.nc"))
    return _say(f"wrote {count} monthly sea surface temperature maps to {args.out}")


def ocean_temperature(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the ocean's temperature at three depths each month since 1940, and the equator."""
    count = fetch_ocean_temperature(args.out, Path(".cache/iap-temperature"))
    return _say(f"wrote {count} months of ocean temperature maps and sections to {args.out}")


def ocean_currents(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the ocean's currents near the surface and at 1,500 m each month since 1940."""
    count = fetch_ocean_currents(args.out, Path(".cache/ocean-currents"))
    return _say(f"wrote {count} months of ocean currents to {args.out}")


def ocean_deep(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the deep ocean's temperature at 2,000 to 5,000 m each year since 1940."""
    count = fetch_ocean_deep(args.out, Path(".cache/iap-temperature"))
    return _say(f"wrote {count} years of deep ocean temperature maps to {args.out}")


def measured_warming(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write measured warming on land and sea since 1850 (Berkeley Earth) as small images."""
    count = fetch_measured_warming(args.out)
    return _say(f"wrote {count} measured-warming images to {args.out}")


def ssp_pathways(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the SSP pathways to 2100: CO2 emissions, concentration and forcing."""
    points = fetch_pathways(args.out)
    return _say(f"wrote {points} SSP pathway points to {args.out}")


def precipitation(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write precipitation trends and land means from GPCC and GPCP."""
    count = fetch_precipitation(args.out)
    return _say(f"wrote {count} precipitation trend maps to {args.out}")


def extremes(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write trends in the hottest and wettest day of the year (HadEX3)."""
    count = fetch_extremes(args.out)
    return _say(f"wrote {count} extremes trend maps to {args.out}")


def drought(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the drought index's trend and land means (SPEIbase)."""
    count = fetch_drought(args.out)
    return _say(f"wrote {count} drought trend map to {args.out}")


def ar6_sealevel(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write sea level projected to 2150 by IPCC AR6, global curves and 1° maps."""
    count = fetch_ar6_sealevel(args.out)
    return _say(f"wrote AR6 sea-level curves and {count} maps to {args.out}")


def warm_past(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write temperature change maps of the Last Interglacial and mid-Pliocene."""
    count = fetch_warm_past(args.out)
    return _say(f"wrote {count} warm-past temperature-change images to {args.out}")


def warming_levels(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write projected temperature and rain change at 1.5-4 °C of warming (IPCC AR6)."""
    count = fetch_warming_levels(args.out)
    return _say(f"wrote {count} warming-level images to {args.out}")


def ocean_heat(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write ocean heat content (IAP, NOAA NCEI) and the Earth's heat inventory (IGCC)."""
    count = fetch_ocean_heat(args.out)
    return _say(f"wrote {count} ocean-heat points to {args.out}")


def imbie(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the ice sheets' mass balance since the 1970s (IMBIE)."""
    count = fetch_imbie(args.out)
    return _say(f"wrote {count} region-years of ice-sheet mass balance to {args.out}")


def glaciers(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write glacier mass change by region, 2000-2023 (GlaMBIE, Hugonnet et al.)."""
    count = fetch_glaciers(args.out)
    return _say(f"wrote {count} glacier regions to {args.out}")


def seaice_trend(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write sea-ice extent by year for each pole's months of most and least ice (NSIDC)."""
    count = fetch_seaice_trend(args.out)
    return _say(f"wrote {count} sea-ice extents to {args.out}")


def snow_cover(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write Northern Hemisphere snow-cover extent by month since 1966 (Rutgers)."""
    count = fetch_snow_cover(args.out)
    return _say(f"wrote {count} years of snow cover to {args.out}")


def permafrost(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write GTN-P borehole temperatures and the ESA CCI northern permafrost extent."""
    count = fetch_permafrost(args.out)
    return _say(f"wrote {count} permafrost borehole-years and extent-years to {args.out}")


def ozone_history(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Antarctic ozone hole since 1979 and the ozone-depleting gases (NASA, NOAA)."""
    years = fetch_ozone_history(args.out)
    return _say(f"wrote {years} years of the ozone hole and the depleting gases to {args.out}")


def ozone_msr(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write each October's ozone over the whole Earth since 1970 (MSR-2, Copernicus)."""
    years = fetch_ozone_msr(args.out, args.kernels.parent / "ozone-msr")
    return _say(f"wrote {years} Octobers of ozone to {args.out}")


def ozone_shell(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the ozone layer as a surface, each day from July to December (CAMS, Copernicus)."""
    site = Path("../public/data/ozone")
    seasons = fetch_ozone_shell(args.out, args.kernels.parent / "ozone-shell", site)
    return _say(f"wrote {seasons} seasons' pictures to {args.out}, and their index to {site}")


def ocean_oxygen(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the ocean's oxygen inventory since 2004 and its trend map (GOBAI-O2)."""
    points = fetch_ocean_oxygen(args.out)
    return _say(f"wrote {points} ocean-oxygen points to {args.out}")


def energy_imbalance(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Earth's energy imbalance measured from space (CERES EBAF)."""
    count = fetch_imbalance(args.out)
    return _say(f"wrote {count} months of energy imbalance to {args.out}")


def ocean_heat_map(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write maps of where the ocean has gained heat since 1960 (IAP v4.2, gridded)."""
    count = fetch_ocean_heat_map(args.out)
    return _say(f"wrote {count} ocean-heat trend maps to {args.out}")


#: Babylonian months from Nabonassar (747 BCE) to 100 CE; Chinese years from 720 BCE to 2100 CE,
#: with a margin each side for the months that straddle the ends.
BABYLON_YEARS = (-749, 101)
CHINESE_YEARS = (-720, 2100)


def calendars(args: Arguments) -> int:  # pragma: no cover - needs the full DE441 excerpts
    """Write the Babylonian and Chinese month tables computed from DE441."""
    paths = sorted(args.kernels.glob("*.bsp"))
    if not paths:
        return _fail(f"No kernels in {args.kernels}; run fetch-ephemeris first")
    with Ephemeris(paths) as ephemeris:
        babylon = babylonian_table(
            ephemeris, year_start_jd(BABYLON_YEARS[0]), year_start_jd(BABYLON_YEARS[1])
        )
        first, last = CHINESE_YEARS
        # From the November before the first year to the March after the last.
        chinese = chinese_year_table(
            ephemeris, year_start_jd(first) - 61, year_start_jd(last + 1) + 59, first
        )
    write_table(babylon, args.out / "babylon.json")
    write_table(chinese, args.out / "chinese.json")
    months, years = len(babylon["lengths"]) + 1, len(chinese["years"])
    return _say(f"wrote {months} Babylonian months and {years} Chinese years to {args.out}")


def sun_images(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Render the SDO layers into ``public/textures/sun`` and write their manifest."""
    result = fetch_images(args.out, args.kernels.parent / "sdo")
    return _say(f"wrote {len(result['layers'])} layers of the Sun to {args.out}")


def nearby_stars(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the Hipparcos stars with well-measured distances, to place them in 3D."""
    result = fetch_nearby_stars(args.out, args.kernels.parent / "hipparcos")
    return _say(f"wrote {len(result['stars'])} nearby stars to {args.out}")


def figure_depths(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write how far away each constellation's stars are, to draw the figures in 3D."""
    result = fetch_figure_depths(args.out, args.kernels.parent / "hipparcos")
    return _say(f"wrote the distances of {len(result['stars'])} figure stars to {args.out}")


def s_stars(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the orbits of the stars round the Galaxy's black hole, to move them in 3D."""
    result = fetch_s_stars(args.out, args.kernels.parent / "s-stars")
    return _say(f"wrote the orbits of {len(result['stars'])} stars round Sgr A* to {args.out}")


def star_names(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Write the IAU's names of the stars round the Sun, to name the bright ones in 3D."""
    result = fetch_star_names(args.out, args.kernels.parent)
    return _say(f"wrote the names of {len(result['stars'])} stars to {args.out}")


def galactic_centre_pictures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Fetch the pictures of Sagittarius A* into ``public/pictures`` and write their manifest."""
    result = fetch_galactic_centre_pictures(args.out, args.kernels.parent / "galactic-centre")
    return _say(f"wrote {len(result['pictures'])} pictures of the Galaxy's centre to {args.out}")


def m87_pictures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Cut ESO's pictures between M87 and its black hole, and say where each lies on the sky."""
    made = fetch_m87_pictures(args.out, args.kernels.parent / "m87-pictures")
    return _say("\n".join(str(each) for each in made))


def telescope_pictures(args: Arguments) -> int:  # pragma: no cover - needs network access
    """Fetch the telescopes' pictures into ``public/pictures`` and write their manifest."""
    result = fetch_telescope_pictures(args.out, args.kernels.parent / "telescope-pictures")
    count = sum(len(each["pictures"]) for each in result["telescopes"].values())
    return _say(f"wrote {count} telescope pictures to {args.out}")


def nebula_fetch(args: Arguments) -> int:  # pragma: no cover - needs the NAS and the network
    """Bring each nebula source (or the ``--only`` one) into the cache, checked, and to the NAS."""
    cache = args.kernels.parent / "nebulae"
    chosen = [each for each in nebula_sources() if args.only in {None, each.id}]
    if not chosen:
        return _fail(f"no nebula source is called {args.only}")
    remote = Remote()
    for source in chosen:
        _ = ensure(source, cache, remote, sync=True)
    return _say(f"{len(chosen)} nebula sources whole in {cache} and on the NAS")


def nebula_pillars(args: Arguments) -> int:  # pragma: no cover - needs the NAS or the network
    """Sample the Pillars' points from STScI's print model, fetched through the nebula store."""
    count = write_pillars(fetch(PILLARS_SOURCE, args.kernels.parent / "nebulae"), args.out)
    return _say(f"wrote {count} Pillars points to {args.out}")


def nebula_stars(args: Arguments) -> int:  # pragma: no cover - needs the NAS or the network
    """Place the 2MASS stars on the nebulae's images, fetched through the nebula store."""
    cache = args.kernels.parent / "nebulae"
    text, counts = stars_json(fetch(STARS_IMAGES, cache), fetch(STARS_CATALOGUE, cache))
    _ = args.out.write_text(text)
    placed = ", ".join(f"{field} {count}" for field, count in counts.items())
    return _say(f"wrote the stars of the nebula fields ({placed}) to {args.out}")


def nebula_ngc6611(args: Arguments) -> int:  # pragma: no cover - needs the NAS or the network
    """List NGC 6611's O stars, their ionising light and their places on Webb's Pillars."""
    text, stars = ngc6611_json(fetch(NGC6611_SOURCE, args.kernels.parent / "nebulae"))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    _ = args.out.write_text(text)
    output = ngc6611_total(stars)
    return _say(f"wrote {len(stars)} O stars of NGC 6611, log Q0 {output:.2f}, to {args.out}")


def nebula_sizes(_: Arguments) -> int:
    """Report the nebulae's data in the site per nebula; fail above the feature's budget."""
    found = budget(REPOSITORY)
    if not found.within:
        return _fail(
            found.report() + "\nover the budget: put the largest files in a release (#1901)"
        )
    return _say(found.report())


COMMANDS: dict[str, tuple[Callable[[Arguments], int], str, str | None]] = {
    # name: (handler, help, --out help or None when the command takes no --out)
    "fetch-ephemeris": (fetch_ephemeris, "download DE441 excerpts from JPL", None),
    "lunar-catalog": (lunar_catalog, "compute lunar eclipses and write JSON", "output directory"),
    "solar-catalog": (
        solar_catalog,
        "compute solar eclipses with Besselian elements and write JSON",
        "output directory",
    ),
    "delta-t": (delta_t, "write the ΔT table the web app uses", "output JSON file"),
    "sun-vectors": (sun, "write Sun reference values for web tests", "output JSON file"),
    "moon-vectors": (moon, "write Moon reference values for web tests", "output JSON file"),
    "sky": (sky, "write stars and constellation figures for the sky view", "output JSON file"),
    "empires": (
        empires,
        "write simplified borders of past states, one file per century",
        "output directory",
    ),
    "planet-vectors": (
        planet_vectors,
        "write DE441 planet positions from JPL Horizons for web tests",
        "output JSON file",
    ),
    "far-planet-vectors": (
        far_planet_vectors,
        "write DE441 positions of Uranus and Neptune from JPL Horizons for web tests",
        "output JSON file (test-vectors/far-planets.json)",
    ),
    "planet-apparent-vectors": (
        planet_apparent_vectors,
        "write DE441 planet directions with light time and aberration for web tests",
        "output JSON file",
    ),
    "skycultures": (
        skycultures,
        "copy other cultures' constellations and the stars they use",
        "the web app's public directory",
    ),
    "ohm-borders": (
        ohm_borders,
        "write OpenHistoricalMap's country borders, one file per century",
        "output directory",
    ),
    "paleodem": (
        paleodem,
        "write Earth's elevation for each 5 Myr step since 540 Ma (PALEOMAP PaleoDEMs)",
        "output directory",
    ),
    "cesm": (
        cesm,
        "write a second model's surface temperature every 10 Myr since 250 Ma (CESM)",
        "output directory",
    ),
    "ics": (
        ics,
        "write the International Chronostratigraphic Chart's units (ICS, CC BY 4.0)",
        "output JSON file",
    ),
    "periods": (
        periods,
        "write named periods by country (PeriodO, CC0; Natural Earth)",
        "output JSON file",
    ),
    "rocks": (
        rocks,
        "write the rocks at the surface and their ages (Macrostrat, CC BY 4.0)",
        "output JSON file",
    ),
    "fossils": (
        fossils,
        "write fossil occurrences of animals and plants at their age's places (PBDB, CC BY 4.0)",
        "output JSON file",
    ),
    "marine-extinctions": (
        marine_extinctions,
        "write each stage's share of marine genera lost (PBDB; Alroy's three-timer, gap-filler)",
        "output JSON file",
    ),
    "impacts": (
        impacts,
        "write impact craters and deposits, and their places when they struck (Impact Earth)",
        "output JSON file",
    ),
    "cores": (
        cores,
        "write cores dated by lead-210 and caesium-137 (the Foucher 2021 compilation, CC BY 4.0)",
        "output JSON file",
    ),
    "core-profiles": (
        core_profiles,
        "write five cores' measured lead-210 and caesium-137 profiles (CC BY 3.0 and 4.0)",
        "output JSON file",
    ),
    "caves": (
        caves,
        "write caves' dated speleothems and their U-Th measurements (SISALv3, CC BY 4.0)",
        "output JSON file",
    ),
    "extinctions": (
        extinctions,
        "write the great extinctions' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "feathers": (
        feathers,
        "write the feathered finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "flowers": (
        flowers,
        "write the flowering plants' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "timezones": (
        timezones,
        "write each time zone's place, to open the globe over the reader's region",
        "output file",
    ),
    "trees": (
        trees,
        "write the trees' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "tetrapods": (
        tetrapods,
        "write the four-limbed animals' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "first-animals": (
        first_animals,
        "write the first animals' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "first-life": (
        first_life,
        "write First life's finds' places, each where it lies today (no plate model reaches)",
        "output JSON file",
    ),
    "synapsids": (
        synapsids,
        "write the road to mammals' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "dinosaurs": (
        dinosaurs,
        "write the dinosaurs' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "reefs": (
        reefs,
        "write Reef builders' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "horses": (
        horses,
        "write Horses, not a straight line's finds' places, and where each lay then (PALEOMAP)",
        "output JSON file",
    ),
    "grasslands": (
        grasslands,
        "write Grasses and grasslands' finds' places, and where each lay then (PALEOMAP)",
        "output JSON file",
    ),
    "apes": (
        apes,
        "write Our ape ancestors before Homo's finds' places, and where each lay then (PALEOMAP)",
        "output JSON file",
    ),
    "flight": (
        flight,
        "write Flight, four times' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "sea-returns": (
        sea_returns,
        "write the sea returns' finds' places, and where each lay at its time (PALEOMAP)",
        "output JSON file",
    ),
    "volcanoes": (
        volcanoes,
        "write Holocene volcanoes and their eruptions (Smithsonian GVP), and their summaries",
        "output JSON file",
    ),
    "volcano-citations": (
        volcano_citations,
        "link the studies the volcano summaries name to their DOIs, where Crossref is certain",
        "data folder (public/data), holding volcanoes.json and volcano-details.json",
    ),
    "planet-maps": (
        planet_maps,
        "write the bodies' maps from their missions (MESSENGER, Viking, Cassini, BMNG, LRO)",
        "output folder (public/textures)",
    ),
    "earth-tiles": (
        earth_tiles,
        "cut Earth's Blue Marble (full size and 500 m) into tiles fetched only for the view",
        "output folder (stage it: level 5 goes to histeclipse-earth, the rest to public/textures)",
    ),
    "moon-relief-tiles": (
        moon_relief_tiles,
        "cut the Moon's heights round its east limb (LOLA, 118 m) into tiles for Earthrise",
        "output folder (public/textures/moon-relief-tiles)",
    ),
    "relief-tiles": (
        relief_tiles,
        "cut today's heights (ETOPO 2022, 2' and 4') into tiles for the ice-age globe close up",
        "output folder (public/textures/relief-tiles)",
    ),
    "moon-orbits": (
        moon_orbits,
        "fit the orbits of the moons of Mars, Jupiter and Saturn to JPL Horizons",
        "output JSON file (public/data/moon-orbits.json)",
    ),
    "comets": (
        comets,
        "take each comet's orbit at each return (Halley's back to 240 BCE) from JPL Horizons",
        "output JSON file (public/data/comets.json)",
    ),
    "heliosphere": (
        heliosphere,
        "take where the Voyagers crossed the termination shock and heliopause, from JPL Horizons",
        "output JSON file (public/data/heliosphere.json)",
    ),
    "near-earth": (
        near_earth,
        "fit Apophis, Bennu and Ryugu piece by piece, as their close passes turn their orbits",
        "output JSON file (public/data/near-earth.json)",
    ),
    "asteroids": (
        asteroids,
        "fit the orbits of the main belt's asteroids 100 km across or more to JPL Horizons",
        "output JSON file (public/data/asteroids.json)",
    ),
    "paper-authors": (
        paper_authors,
        "write the authors of every paper the site cites, for search (Crossref, DataCite)",
        "output JSON file (public/data/papers.json)",
    ),
    "embedding-vectors": (
        embedding_vectors,
        "write the check vectors for search by meaning (bge-small-en-v1.5)",
        "output JSON file (test-vectors/embedding.json)",
    ),
    "spacecraft": (
        spacecraft,
        "write every craft sent beyond Earth orbit (GCAT, NSSDCA's chronology)",
        "output JSON file (public/data/spacecraft.json)",
    ),
    "spacecraft-paths": (
        spacecraft_paths,
        "write the paths JPL Horizons has for the craft beyond Earth orbit",
        "output JSON file (public/data/spacecraft-paths.json)",
    ),
    "gw150914": (
        gw150914,
        "write GW150914 as LIGO measured it, and its best-fit waveform (GWOSC, Figure 1)",
        "output JSON file (public/data/gw150914.json)",
    ),
    "gw170817": (
        gw170817,
        "write GW170817 as LIGO and Virgo recorded it: each detector's time-frequency map",
        "output JSON file (public/data/gw170817.json)",
    ),
    "saturn-rings": (
        saturn_rings,
        "write Saturn's rings' texture: Voyager's optical depth, Cassini's colour",
        "output PNG file (public/textures/planets/saturn-rings.png)",
    ),
    "ice-skin": (
        ice_skin,
        "write the snowball ice's skin close up: CC0 snow and ice textures, packed",
        "output folder (public/textures)",
    ),
    "cmb-sky": (
        cmb_sky,
        "write the sphere of the oldest light: Planck's microwave background map, as a texture",
        "output file (public/textures/cmb-planck.webp)",
    ),
    "crater-skin": (
        crater_skin,
        "write Chicxulub's crater close up: CC0 rock and ground textures, packed",
        "output folder (public/textures)",
    ),
    "lava-skin": (
        lava_skin,
        "write the flood lavas' skin close up: CC0 lava textures, packed",
        "output folder (public/textures)",
    ),
    "planet-keys": (
        planet_keys,
        "write the height views' colour keys, measured against MOLA and LOLA heights",
        "output JSON file (public/data/planet-keys.json)",
    ),
    "planet-names": (
        planet_names,
        "write the IAU's names for the largest features of Mercury, Venus, the Moon and Mars",
        "output JSON file (public/data/planet-names.json)",
    ),
    "polarity": (
        polarity,
        "write the geomagnetic polarity time scale (GTS 2020, via PmagPy)",
        "output JSON file",
    ),
    "radiocarbon": (
        radiocarbon,
        "write the radiocarbon calibration curves (IntCal20, SHCal20)",
        "output JSON file",
    ),
    "p3k14c": (
        p3k14c,
        "write archaeological radiocarbon dates, calibrated and counted by cell (p3k14c)",
        "output folder (public/data/radiocarbon-dates)",
    ),
    "natural-forcing": (
        natural_forcing,
        "write solar irradiance (CMIP6, Steinhilber 2012) and volcanic sulfur (eVolv2k v4)",
        "output folder (public/data/natural-forcing)",
    ),
    "volcanic-aod": (
        volcanic_aod,
        "write volcanic stratospheric aerosol optical depth at 550 nm, annual (HolVol)",
        "output folder (public/data/natural-forcing)",
    ),
    "eruptions": (
        eruptions,
        "write the Holocene's eruptions as the ice cores record them (HolVol)",
        "output JSON file",
    ),
    "dipole": (
        dipole,
        "write the dipole moment of the last 55,000 years (GGF100k)",
        "output JSON file",
    ),
    "tree-of-life": (
        tree_of_life,
        "write the tree of life trimmed to what the site shows (Open Tree of Life)",
        "output JSON file",
    ),
    "time-tree": (
        time_tree,
        "write each fossil group's genera through time and place (PBDB, CC BY 4.0)",
        "output directory",
    ),
    "life-stories": (
        life_stories,
        "write each fossil group's story: its genera's sites with region and temperature (PBDB)",
        "output directory",
    ),
    "find-figures": (
        find_figures,
        "write the pictures the find stories' cards show: each Commons file a find names",
        "output JSON file",
    ),
    "life-pictures": (
        life_pictures,
        "write the stories' silhouettes (PhyloPic) and Wikipedia pages and pictures",
        "output JSON file",
    ),
    "australian-fossils": (
        australian_fossils,
        "index Australian fossil collections and resize openly licensed photographs",
        "public directory",
    ),
    "life-museums": (
        life_museums,
        "write photos of the stories' fossils from the museums that hold them (GBIF)",
        "output JSON file",
    ),
    "life-museum-links": (
        life_museum_links,
        "write each museum photo's page at its museum, and each museum's place (GBIF)",
        "the museums JSON file, written in place",
    ),
    "gbif-aggregate": (
        gbif_aggregate,
        "count GBIF's occurrence snapshot by class, genus and cell (on a runner near the data)",
        "output directory",
    ),
    "life-living": (
        life_living,
        "write where each group's living genera are recorded today, from GBIF's snapshot counts",
        "output directory",
    ),
    "life-dated": (
        life_dated,
        "write when DNA dates each mammal lineage's split and its kinds' first branching",
        "output JSON file",
    ),
    "life-door-readings": (
        life_door_readings,
        "write the doors between continents as published studies date them, kept by hand",
        "output JSON file",
    ),
    "life-spread": (
        life_spread,
        "write what DNA says of where lineages arose and when they reached other lands",
        "output JSON file",
    ),
    "life-doors": (
        life_doors,
        "write when land joined each pair of continents, read from the PaleoDEM maps",
        "output JSON file",
    ),
    "pictures": (
        pictures,
        "write the lead picture, author and licence of each Wikipedia page a data file names",
        "output JSON file",
    ),
    "impact-pictures": (
        impact_pictures,
        "write each impact crater's Wikipedia page and photo, where Commons has a free one",
        "output JSON file",
    ),
    "deep-air": (
        deep_air,
        "write CO2 and O2 over the last 540 million years (Foster 2017; Mills 2023)",
        "output JSON file",
    ),
    "carbon-budget": (
        carbon_budget,
        "write the Global Carbon Budget and each country's emissions and warming (CC BY 4.0)",
        "output directory",
    ),
    "extraction": (
        extraction,
        "write fossil CO2 by fuel, the world's and each country's, and the mines (CC BY 4.0)",
        "output file",
    ),
    "fuel-fields": (
        fuel_fields,
        "write today's oil and gas fields and coal mines, each with the year it opened",
        "output file; its two inputs are behind a form, and read from .cache/fuel-fields",
    ),
    "ice-lead": (
        ice_lead,
        "write the lead in Greenland's ice since 1100 BCE, from two ice cores",
        "output file",
    ),
    "roman-mines": (
        roman_mines,
        "write the mines of the Roman Empire, from the Oxford Roman Economy Project",
        "output file",
    ),
    "dams": (
        dams,
        "write the world's dams by the year they were built (Global Dam Watch v1.0, CC BY 4.0)",
        "output directory for the dams (a staging folder: Histeclipse Earth serves the file)",
    ),
    "night-lights": (
        night_lights,
        "write a map of the lights at night for each year since 1992 (Li et al. 2020, CC BY 4.0)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "built-up": (
        built_up,
        "write a map of the land built over by every fifth year since 1985 (GISD30, CC BY 4.0)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "fertiliser": (
        fertiliser,
        "write a map of nitrogen and phosphorus on fields by the year since 1961 (Lu & Tian 2016)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "heat-work": (
        heat_work,
        "write maps of the working hours lost to heat, now and in a warmer world (Parsons 2021)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "fishing": (
        fishing,
        "write the wild fish landed from each sea area, and the fish farmed, since 1950 (FAO)",
        "output file, public/data/fishing.json",
    ),
    "groundwater": (
        groundwater,
        "write where groundwater drops or rises, and its depth since 1950 (Jasechko et al. 2024)",
        "output directory (a staging folder: Histeclipse Earth serves the file)",
    ),
    "forest-loss": (
        forest_loss,
        "write where forest was lost, each year since 2001 (Global Forest Change, CC BY 4.0)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "farmland": (
        farmland,
        "write how much land was cropped and grazed, 10,000 BCE to 2023 (HYDE 3.3, CC BY 3.0)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "haze": (
        haze,
        "write how hazy the air is, each year since 2003 (CAMS EAC4, CC BY 4.0; needs an account)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "land-water": (
        land_water,
        "write how much water the land holds, each year since 2003 (COST-G GravIS RL02, CC BY 4.0)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "ocean-acidity": (
        ocean_acidity,
        "write a map of the sea's acidity for each year since 1983 (OceanSODA-ETHZ, CC0)",
        "output directory for the maps (a staging folder: Histeclipse Earth serves them)",
    ),
    "gas-flares": (
        gas_flares,
        "write where oil and gas fields burn off gas each year since 2012 (Zhizhin et al. 2026)",
        "output directory (a staging folder: Histeclipse Earth serves the file)",
    ),
    "oil-gas-wells": (
        oil_gas_wells,
        "write where oil and gas wells were drilled, by the decade (OGIM v3.1, CC BY 4.0)",
        "output directory (a staging folder: Histeclipse Earth serves the file)",
    ),
    "mined-land": (
        mined_land,
        "write how much land was cleared for mines, every five years since 1985 (CC BY-SA 4.0)",
        "output directory (a staging folder: Histeclipse Earth serves the file)",
    ),
    "mine-outlines": (
        mine_outlines,
        "write the outlines of the world's largest mines, to draw close up (CC BY-SA 4.0)",
        "output directory (a staging folder: Histeclipse Earth serves the files)",
    ),
    "material-stocks": (
        material_stocks,
        "write the weight of all that is built and in use since 1900, and of all living things",
        "output directory (public/data/extraction)",
    ),
    "materials-taken": (
        materials_taken,
        "write how much people take from the land and the ground each year, 1900 to 2015",
        "output file",
    ),
    "minerals": (
        minerals,
        "write the metals and minerals the world digs since 1900, and who dug them of late",
        "output directory (public/data/extraction)",
    ),
    "fuel-dug": (
        fuel_dug,
        "write the coal, oil and gas each country dug, 1900 to 1979 and since 1980",
        "output directory",
    ),
    "energy-detail": (
        energy_detail,
        "stage final energy by carrier and sector, electricity trade and plant balances",
        "staging directory outside public",
    ),
    "energy-history": (
        energy_history,
        "stage world primary energy from 1800 for private review",
        "output file inside .cache/energy-history/staged",
    ),
    "energy-metabolism": (
        energy_metabolism,
        "write final energy consumption and population by reporting area from 1990",
        "output file",
    ),
    "wood-fuel": (
        wood_fuel,
        "write separate FAO world wood fuel and charcoal estimates",
        "output file",
    ),
    "world-electricity": (
        world_electricity,
        "write two separate periods of world electricity production",
        "output file",
    ),
    "world-energy": (
        world_energy,
        "write commercial world energy supply from 1965 and a separate 1800 estimate",
        "output file",
    ),
    "world-energy-population": (
        world_energy_population,
        "write world population matching commercial supply from 1965 to 2025",
        "output file",
    ),
    "great-acceleration": (
        great_acceleration,
        "write the Great Acceleration's curves, rebuilt from open sources to 2025",
        "output file",
    ),
    "curve-paths": (
        curve_paths,
        "write the Great Acceleration's curves on each path to 2100",
        "output file",
    ),
    "forcing-parts": (
        forcing_parts,
        "write the forcing of each gas and aerosol to 2025 and on each path to 2100",
        "output file",
    ),
    "emission-pathways": (
        emission_pathways,
        "write how much CO2 four groups of the IPCC's mitigation pathways add by 2100",
        "output file; the database is sent on request, and read from .cache/ar6-scenarios",
    ),
    "overshoot": (
        overshoot,
        "write warming and the sea to 2300 on a path that goes too far and back (#2061)",
        "output JSON file (public/data/overshoot.json)",
    ),
    "thames-areas": (
        thames_areas,
        "write the 23 areas of London's plan for a rising sea, Thames Estuary 2100 (#2060)",
        "output JSON file (public/data/thames-areas.json)",
    ),
    "co2-archive": (
        co2_archive,
        "write CO2 estimates by method from the Paleo-CO2 Data Archive (CC BY 4.0)",
        "output JSON file",
    ),
    "cenogrid": (
        cenogrid,
        "write the Cenozoic benthic isotope record, thinned (CENOGRID, CC BY 4.0)",
        "output JSON file (public/data/cenogrid/index.json)",
    ),
    "phanda": (
        phanda,
        "write Phanerozoic GMST by stage with its percentiles (PhanDA, Judd et al. 2024)",
        "output JSON file (public/data/phanda/index.json)",
    ),
    "icesheets": (
        icesheets,
        "write ice-sheet thickness every 2,500 years since 80 ka (PaleoMIST 1.0)",
        "output directory",
    ),
    "atmosphere": (
        atmosphere,
        "write CO2 and methane from Antarctic ice cores, and CO2 measured at Mauna Loa (NOAA)",
        "output JSON file",
    ),
    "ways": (
        ways,
        "write how people lived by region over 10,000 years (ArchaeoGLOBE, CC0)",
        "output JSON file",
    ),
    "genomes": (
        genomes,
        "write dated ancient genomes by 2° cell (Allen Ancient DNA Resource)",
        "output JSON file",
    ),
    "dispersal": (
        dispersal,
        "write a dispersal model's arrival times (Timmermann & Friedrich 2016, CC BY-NC)",
        "output directory",
    ),
    "iceoutlines": (
        iceoutlines,
        "write ice-sheet outlines for 18 Quaternary time slices (Batchelor et al. 2019)",
        "output JSON file",
    ),
    "shelf": (
        shelf,
        "write today's coasts and shelves (ETOPO1) for coastlines at past sea levels",
        "output directory",
    ),
    "seaice": (
        seaice,
        "write sea ice today (NSIDC) and at the Last Glacial Maximum (PMIP4 models)",
        "output directory",
    ),
    "sealevel": (
        sealevel,
        "write global sea level through time from four reconstructions",
        "output directory",
    ),
    "sealevel-modern": (
        sealevel_modern,
        "write measured sea level since 1900 and its trend map (IPCC AR6, NOAA LSA)",
        "output directory",
    ),
    "sealevel-2000y": (
        sealevel_2000y,
        "write global sea level over the last 3,000 years (Kopp et al. 2016)",
        "output directory",
    ),
    "sealevel-budget": (
        sealevel_budget,
        "write Frederikse et al. 2020's budget (all rights reserved: keep it out of public/)",
        "output JSON file",
    ),
    "holocene-temperature": (
        holocene_temperature,
        "write temperature from 800 ka to today (EPICA, LGMR, PAGES 2k, HadCRUT5)",
        "output JSON file",
    ),
    "holocene-stacks": (
        holocene_stacks,
        "write the Holocene temperature conundrum (Temp12k, LGMR, Bova et al. 2021)",
        "output JSON file (public/data/holocene-stacks/index.json)",
    ),
    "paleotemp": (
        paleotemp,
        "write surface temperature maps for 100 steps since 540 Ma (Scotese 2022)",
        "output directory",
    ),
    "krapp": (
        krapp,
        "write land temperature maps for the last 800,000 years (Krapp et al. 2021)",
        "output directory",
    ),
    "temperature-records": (
        temperature_records,
        "write global temperature since 1850 (GISTEMP, NOAA, ERA5, JRA-3Q, HadCRUT5, Berkeley)",
        "output directory",
    ),
    "check-pins": (
        check_pins,
        "report which living files (updated in place upstream) no longer match their pins",
        "file to write the Markdown report to",
    ),
    "rebuild-proof": (
        rebuild_proof,
        "rebuild a few datasets from their public sources and compare them with the served",
        "file to write the Markdown report to",
    ),
    "amoc": (
        amoc,
        "write the AMOC measured at 26.5°N (RAPID) beside reconstructions that disagree",
        "output directory",
    ),
    "enso": (
        enso,
        "write NOAA's El Niño indices (RONI and ONI) side by side, with each one's episodes",
        "output directory",
    ),
    "enso-composites": (
        enso_composites,
        "write what El Niño and La Niña usually do to rain (GPCP) and temperature (Berkeley Earth)",
        "output directory",
    ),
    "enso-early": (
        enso_early,
        "write El Niño and La Niña before 1950 (ours, from ERSST and HadISST), sea maps from 1854",
        "data directory (writes enso/early.json and enso-ersst/)",
    ),
    "enso-sst": (
        enso_sst,
        "write each month's sea surface temperature anomaly since 1981 (NOAA OISST v2.1)",
        "output directory",
    ),
    "measured-warming": (
        measured_warming,
        "write measured warming on land and sea since 1850 against 1850-1900 (Berkeley Earth)",
        "output directory",
    ),
    "ssp-pathways": (
        ssp_pathways,
        "write the SSP pathways to 2100: CO2 emissions, CO2 and forcing (RCMIP; IPCC AR6)",
        "output directory",
    ),
    "precipitation": (
        precipitation,
        "write precipitation trends since 1951 and 1980 and land means (GPCC, GPCP)",
        "output directory",
    ),
    "extremes": (
        extremes,
        "write trends in the hottest and wettest day of the year since 1951 (HadEX3)",
        "output directory",
    ),
    "drought": (
        drought,
        "write the 12-month drought index's trend since 1951 and land means (SPEIbase)",
        "output directory",
    ),
    "ar6-sealevel": (
        ar6_sealevel,
        "write sea level projected to 2150 by SSP (IPCC AR6, Garner et al. 2021)",
        "output directory",
    ),
    "warm-past": (
        warm_past,
        "write temperature change at the Last Interglacial and mid-Pliocene (PMIP4, PlioMIP2)",
        "output directory (public/data/warmpast)",
    ),
    "warming-levels": (
        warming_levels,
        "write projected temperature and rain change at 1.5-4 °C of warming (IPCC AR6)",
        "output directory",
    ),
    "ocean-heat": (
        ocean_heat,
        "write ocean heat content since 1955 (IAP, NCEI) and the heat inventory (IGCC 2025)",
        "output directory",
    ),
    "imbie": (
        imbie,
        "write Greenland's and Antarctica's mass balance since the 1970s (IMBIE)",
        "output directory",
    ),
    "glaciers": (
        glaciers,
        "write glacier mass change by region 2000-2023 (GlaMBIE, Hugonnet et al. 2021)",
        "output directory",
    ),
    "seaice-trend": (
        seaice_trend,
        "write sea-ice extent by year in each pole's months of most and least ice (NSIDC)",
        "output directory",
    ),
    "snow-cover": (
        snow_cover,
        "write Northern Hemisphere snow-cover extent by month since 1966 (Rutgers)",
        "output directory",
    ),
    "permafrost": (
        permafrost,
        "write permafrost borehole temperatures (GTN-P) and northern extent (ESA CCI)",
        "output directory",
    ),
    "ozone-history": (
        ozone_history,
        "write the Antarctic ozone hole since 1979 and the ozone-depleting gases (NASA, NOAA)",
        "output directory",
    ),
    "ozone-msr": (
        ozone_msr,
        "write each October's ozone over the whole Earth since 1970 (MSR-2; needs ~/.cdsapirc)",
        "output directory (public/data/ozone)",
    ),
    "ozone-shell": (
        ozone_shell,
        "write the ozone layer as a surface, July to December 2003-2025 (CAMS; needs ~/.cdsapirc)",
        "output directory for the pictures (a staging folder: Histeclipse Earth serves them)",
    ),
    "ocean-oxygen": (
        ocean_oxygen,
        "write the ocean's oxygen inventory since 2004 and its trend map (GOBAI-O2 v2.3)",
        "output directory",
    ),
    "energy-imbalance": (
        energy_imbalance,
        "write the Earth's energy imbalance since 2000, measured from space (CERES EBAF)",
        "output directory (public/data/ocean-heat)",
    ),
    "ocean-temperature": (
        ocean_temperature,
        "write the ocean's temperature at 1, 100 and 700 m each month since 1940 (IAP v4.2)",
        "output directory",
    ),
    "ocean-currents": (
        ocean_currents,
        "write the ocean's currents near the surface and at 1,500 m each month since 1940 (IAP)",
        "output directory",
    ),
    "ocean-deep": (
        ocean_deep,
        "write the deep ocean's temperature at 2,000-5,000 m each year since 1940 (IAP v4.2)",
        "output directory (the ocean temperature maps' folder)",
    ),
    "ocean-heat-map": (
        ocean_heat_map,
        "write trend maps of ocean heat content, 0-700 m and 0-2000 m, in W/m² (IAP v4.2)",
        "output directory",
    ),
    "calendars": (
        calendars,
        "write Babylonian first-crescent months and Chinese months computed from DE441",
        "output directory",
    ),
    "sun-images": (
        sun_images,
        "download SDO images of the Sun for the space view",
        "the web app's public directory",
    ),
    "nearby-stars": (
        nearby_stars,
        "write the Hipparcos stars with well-measured distances, to draw them in 3D round the Sun",
        "the web app's public directory",
    ),
    "figure-depths": (
        figure_depths,
        "write the Hipparcos distance of every star the constellation figures use, for 3D",
        "the web app's public directory",
    ),
    "s-stars": (
        s_stars,
        "write the measured orbits of the 40 stars seen going round Sagittarius A*",
        "the web app's public directory",
    ),
    "star-names": (
        star_names,
        "write the IAU's names of the stars round the Sun that nearby-stars.json holds",
        "the web app's public directory",
    ),
    "galactic-centre-pictures": (
        galactic_centre_pictures,
        "download ESO's pictures of the Milky Way's black hole (CC BY 4.0) for its card",
        "the web app's public directory",
    ),
    "m87-pictures": (
        m87_pictures,
        "cut ESO's pictures between M87 and its black hole (CC BY 4.0) to lay in space",
        "the web app's public directory",
    ),
    "nebula-fetch": (
        nebula_fetch,
        "bring the nebulae's raw sources into .cache/nebulae, checked, and to the NAS",
        None,
    ),
    "nebula-pillars": (
        nebula_pillars,
        "sample the Pillars of Creation's points from STScI's model",
        "output file (src/features/nebulae/pillars.b64)",
    ),
    "nebula-stars": (
        nebula_stars,
        "place 2MASS stars on the nebulae's release images",
        "output JSON file (src/features/nebulae/sources.json)",
    ),
    "nebula-ngc6611": (
        nebula_ngc6611,
        "list NGC 6611's O stars with their ionising light, placed on Webb's Pillars",
        "output JSON file (public/data/nebulae/ngc6611-stars.json)",
    ),
    "nebula-sizes": (
        nebula_sizes,
        "report the nebulae's data in the site, and fail above its budget",
        None,
    ),
    "telescope-pictures": (
        telescope_pictures,
        "download the space telescopes' famous pictures (ESA, CC BY 4.0) for their cards",
        "the web app's public directory",
    ),
}


#: The commands that read a data file of the site's, and what each reads.
SOURCE_HELP: dict[str, str] = {
    "p3k14c": "the site's radiocarbon curves file",
    "tree-of-life": "the fossils file naming genera",
    "impact-pictures": "the site's impact craters file",
    "pictures": "data file naming Wikipedia titles",
}
#: The commands whose source's host may refuse scripts, and the zip each reads instead.
ARCHIVE_HELP: dict[str, str] = {
    "cores": "the database's zip fetched by hand, if PANGAEA refuses the download",
    "caves": "SISALv3's zip fetched by hand, if the Oxford archive refuses the download",
}


def main(argv: Sequence[str] | None = None) -> int:
    """Parse arguments and run the chosen command."""
    parser = argparse.ArgumentParser(prog="histeclipse-pipeline", description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name, (_, help_text, out_help) in COMMANDS.items():
        command = commands.add_parser(name, help=help_text)
        if out_help is not None:
            _ = command.add_argument("--out", type=Path, required=True, help=out_help)
        # Explicit defaults matter: sub-parsers copy every attribute, None included, onto the
        # namespace, so the class-level defaults on `Arguments` alone would be overwritten.
        _ = command.add_argument("--kernels", type=Path, default=DEFAULT_KERNELS)
        _ = command.add_argument("--start-year", type=int, default=DEFAULT_START_YEAR)
        _ = command.add_argument("--end-year", type=int, default=DEFAULT_END_YEAR)
        if name == "planet-maps":
            _ = command.add_argument(
                "--only",
                default=None,
                help="make only the map with this stem (planets/mars-height)",
            )
        if name == "nebula-fetch":
            _ = command.add_argument(
                "--only", default=None, help="fetch only this source (nasa-images)"
            )
        if name == "moon-orbits":
            _ = command.add_argument(
                "--only",
                default=None,
                help="fit only these planets' moons (uranus,neptune), keeping the rest as filed",
            )
        if name in ARCHIVE_HELP:
            _ = command.add_argument("--archive", type=Path, default=None, help=ARCHIVE_HELP[name])
        if name in SOURCE_HELP:
            _ = command.add_argument("--source", type=Path, required=True, help=SOURCE_HELP[name])
        if name == "pictures":
            _ = command.add_argument(
                "--must-mention",
                default=None,
                help="a word each page's description must have; pages without it are skipped",
            )
        if name in {
            "sun-vectors",
            "moon-vectors",
            "planet-vectors",
            "far-planet-vectors",
            "planet-apparent-vectors",
        }:
            _ = command.add_argument("--count", type=int, default=SUN_VECTOR_COUNT)
            _ = command.add_argument(
                "--seed", type=int, default=None, help="sampling seed (an independent check set)"
            )

    args = parser.parse_args(argv, namespace=Arguments())
    handler = COMMANDS[args.command][0]
    return handler(args)


def _say(message: str) -> int:
    print(message)  # noqa: T201
    return 0


def _fail(message: str) -> int:
    print(message, file=sys.stderr)  # noqa: T201
    return 1
