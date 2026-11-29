"""The moons' orbits: mean elements fitted to Horizons, and where they put each moon."""

from __future__ import annotations

import math
import random

import pytest

from histeclipse_pipeline.moon_orbits import (
    DWARFS,
    GMS,
    J2000,
    MOONS,
    START,
    STARTS,
    STOP,
    Orbit,
    State,
    angle_off,
    carried_orbit,
    eccentric_anomaly,
    fit_orbit,
    fit_polynomial,
    lap_days,
    laplace_frame,
    orbit_json,
    orbit_of,
    parse_states,
    position,
    sample_times,
    swing,
    swings,
    unwrapped,
    wrap,
)

#: A made-up moon: Io's size of orbit, a little eccentric and inclined, everything turning.
GM = 126_686_534.0
AXIS = 421_800.0
RATE = math.degrees(math.sqrt(GM / AXIS**3)) * 86400
MADE_UP = Orbit(
    planet="jupiter",
    axis=AXIS,
    eccentricity=0.01,
    inclination=2.0,
    longitude=(40.0, RATE, 0.0),
    swings=(),
    pericentre=(100.0, 0.1),
    node=(200.0, -0.05),
    pole=(268.0, 64.5),
)


def state(orbit: Orbit, jd: float) -> State:
    """Where the made-up moon is, and its velocity, by differencing its positions."""
    step = 1e-4
    before, after = position(orbit, jd - step), position(orbit, jd + step)
    velocity = tuple((a - b) / (2 * step * 86400) for a, b in zip(after, before, strict=True))
    return State(jd, position(orbit, jd), (velocity[0], velocity[1], velocity[2]))


def test_each_moon_is_asked_of_horizons_about_its_own_planet() -> None:
    assert MOONS["phobos"] == ("401", "500@499", "mars", (317.7, 52.9))
    assert MOONS["titan"] == ("606", "500@699", "saturn", (36.4, 84.0))
    assert len(MOONS) == 23


def test_uranus_s_moons_and_triton_go_about_the_pole_they_turn_anticlockwise_round() -> None:
    # Opposite the IAU's north poles: Uranus's (257.311, -15.175), Neptune's steady (299.36, 43.46).
    for moon in ("miranda", "ariel", "umbriel", "titania", "oberon"):
        assert MOONS[moon][2:] == ("uranus", (77.311, 15.175))
    assert MOONS["triton"] == ("801", "500@899", "neptune", (119.36, -43.46))
    assert MOONS["proteus"] == ("808", "500@899", "neptune", (299.36, 43.46))
    assert STARTS == {
        "proteus": 2378498.5,
        "triton": 2378498.5,
        "nereid": 2378498.5,
        "charon": 2378498.5,
    }


def test_charon_goes_round_pluto_s_own_centre_and_pluto_s_orbit_is_carried_to_its_own_file() -> (
    None
):
    # About Pluto's IAU pole, the one it turns anticlockwise about; Horizons has it from 1800.
    assert MOONS["charon"] == ("901", "500@999", "pluto", (132.993, -6.163))
    # Pluto, a dwarf planet, is not fitted here: its orbit is the asteroids' file's.
    assert "pluto" not in MOONS
    assert DWARFS == {"pluto": ("134340", "9", "500@0")}
    entry: dict[str, object] = {
        "name": "Pluto",
        "group": "kuiper-belt",
        "diameterKm": 2376.6,
        "fittedJdTT": [2305448.5, 2634166.5],
        "axisKm": 5907303077,
        "eccentricity": 0.249044,
        "inclination": 17.14041,
        "longitude": [238.930789, 0.0039752096, -9.723032e-12],
        "swings": [],
        "pericentre": [224.09659, -2.55e-07],
        "node": [110.30594, -2.49e-07],
        "pole": [270.0, 66.56071],
    }
    carried = carried_orbit("134340", entry)
    assert carried["number"] == "134340"
    assert carried["fittedJdTT"] == [2305448.5, 2634166.5]
    assert "planet" not in carried
    assert "diameterKm" not in carried
    assert carried["axisKm"] == 5907303077
    orbit = orbit_of(carried)
    assert orbit.planet == "sun"
    assert orbit.longitude == (238.930789, 0.0039752096, -9.723032e-12)
    # Some 30 to 49 AU from the Sun, as Pluto is.
    distance = math.sqrt(sum(part**2 for part in position(orbit, J2000))) / 149_597_870.7
    assert 29.5 < distance < 49.5


def test_nereid_is_referred_to_the_ecliptic_and_timed_by_neptune_s_gm() -> None:
    # JPL gives Nereid's mean elements on the ecliptic, whose pole is at 270, 66.56.
    assert MOONS["nereid"] == ("802", "500@899", "neptune", (270.0, 66.560709))
    assert GMS == {"nereid": 6836528.5}
    # At its mean distance, going as fast as a circle there would: a lap in its 360 days.
    axis = 5513800.0
    speed = math.sqrt(GMS["nereid"] / axis)
    state = State(J2000, (axis, 0.0, 0.0), (0.0, speed, 0.0))
    assert lap_days(state, GMS["nereid"]) == pytest.approx(360.1, abs=0.1)
    # With no GM given, the lap is a circle's at that speed: the same here.
    assert lap_days(state, None) == pytest.approx(360.1, abs=0.1)


def test_horizons_states_are_read_from_its_data_block() -> None:
    text = (
        "header\n$$SOE\n"
        "2451545.000000000, A.D. 2000-Jan-01 12:00:00.0000, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0,\n"
        "$$EOE\nfooter"
    )
    assert parse_states(text) == [State(2451545.0, (1.0, 2.0, 3.0), (4.0, 5.0, 6.0))]
    with pytest.raises(ValueError, match="no data block"):
        _ = parse_states("nothing here")


def test_horizons_states_are_read_from_its_plain_layout_too() -> None:
    # Given Ceres at J2000, as Horizons writes a small body's state when not asked for CSV.
    text = (
        "header\n$$SOE\n"
        "2451545.000000000 = A.D. 2000-Jan-01 12:00:00.0000 TT\n"
        " X =-3.559423585020455E+08 Y = 8.163123943042323E+07 Z = 1.108857536227779E+08\n"
        " VX=-7.090431839632006E+00 VY=-1.708963893735919E+01 VZ=-6.508011339062025E+00\n"
        "$$EOE\nfooter"
    )
    [ceres] = parse_states(text)
    assert ceres.jd == J2000
    assert ceres.r == pytest.approx(
        (-3.559423585020455e8, 8.163123943042323e7, 1.108857536227779e8)
    )
    assert ceres.v[2] == pytest.approx(-6.508011339062025)


def test_angles_wrap_within_half_a_turn() -> None:
    assert wrap(190) == -170
    assert wrap(-190) == 170


def test_the_laplace_frame_starts_at_its_node_on_the_equator() -> None:
    # Given a pole tipped towards +y.
    x, y, z = laplace_frame((0.0, math.sin(0.1), math.cos(0.1)))
    # Then x is its ascending node on the equator, where it climbs north: at -x, as an orbit
    # whose pole tips to +y crosses the equator northwards there.
    assert x == pytest.approx((-1.0, 0.0, 0.0))
    assert sum(a * b for a, b in zip(y, z, strict=True)) == pytest.approx(0.0)


def test_a_polynomial_is_fitted_by_least_squares() -> None:
    ts = [-36525.0, 0.0, 36525.0, 73050.0]
    coefficients = fit_polynomial(ts, [3 + 2 * t + 1e-9 * t * t for t in ts], 2)
    assert coefficients == pytest.approx([3, 2, 1e-9])


def test_angles_are_unwrapped_outwards_from_j2000() -> None:
    # Given an angle turning 50 degrees a day, sampled ever further from J2000.
    ts = [0.0, 1.0, -1.0, 2.0, -3.0, 5.0, 8.0, -13.0, 21.0]
    wrapped = [wrap(50 * t) for t in ts]
    # When it is unwrapped from a rough rate.
    # Then each sample is its whole turning.
    assert unwrapped(ts, wrapped, 45, 1) == pytest.approx([50 * t for t in ts])


def test_samples_crowd_about_j2000_then_spread_across_the_span() -> None:
    times = sample_times(1.77, seed=1)
    assert times[0] == J2000
    assert min(abs(t - J2000) for t in times[1:]) == pytest.approx(1.77 / 20)
    assert all(START <= t <= STOP for t in times)
    assert len(times) > 1000


def test_samples_can_span_other_years_and_fewer_moments() -> None:
    times = sample_times(1680.0, seed=1, span=(J2000 - 40_000, J2000 + 40_000), uniform=10)
    assert all(J2000 - 40_000 <= t <= J2000 + 40_000 for t in times)
    # J2000; 24 steps each way, from a twentieth of the period growing by 1.3 to the span's
    # ends; and the ten across the span.
    assert len(times) == 1 + 2 * 24 + 10


def test_an_orbit_is_fitted_with_a_central_mass_given() -> None:
    # Given the made-up moon's states, and its planet's GM known.
    jds = [J2000 + 0.05 * k for k in range(40)] + [START + 400.5 * k for k in range(400)]
    states = [state(MADE_UP, jd) for jd in jds]
    # When its orbit is fitted with that GM.
    orbit = fit_orbit("jupiter", (268.0, 64.5), states, GM)
    # Then its size is the made-up moon's.
    assert orbit.axis == pytest.approx(AXIS, rel=1e-4)


def test_a_made_up_moon_s_orbit_is_found_again_from_its_states() -> None:
    # Given the made-up moon's states, across the span.
    generator = random.Random(7)  # noqa: S311 - reproducible, not security
    jds = [J2000 + 0.05 * k for k in range(40)] + [
        generator.uniform(START, STOP) for _ in range(400)
    ]
    states = [state(MADE_UP, jd) for jd in jds]
    # When its orbit is fitted.
    orbit = fit_orbit("jupiter", (268.0, 64.5), states)
    # Then it puts the moon where it was, within a hundredth of a degree, at other moments.
    for jd in (START + 1000.5, J2000 + 123.4, STOP - 77.7):
        assert angle_off(position(orbit, jd), position(MADE_UP, jd)) < 0.01
    assert orbit.axis == pytest.approx(AXIS, rel=1e-3)
    assert orbit.eccentricity == pytest.approx(0.01, abs=1e-3)


def test_an_orbit_is_written_as_the_site_reads_it() -> None:
    data = orbit_json(MADE_UP)
    assert data["planet"] == "jupiter"
    assert data["axisKm"] == AXIS
    assert data["pole"] == [268.0, 64.5]
    assert data["longitude"] == [40.0, round(RATE, 10), 0.0]


def test_a_swing_in_what_the_steady_motion_leaves_is_found() -> None:
    # Given a 5-degree swing every 1000 days, sampled across the span.
    generator = random.Random(3)  # noqa: S311 - reproducible, not security
    ts = [generator.uniform(START, STOP) - J2000 for _ in range(500)]
    left = [5 * math.sin(2 * math.pi * t / 1000) for t in ts]
    # When swings are searched for.
    found = swings(ts, left)
    # Then the one swing is found, its period and size, and nothing else.
    assert len(found) == 1
    period, a, b = found[0]
    assert period == pytest.approx(1000, rel=0.002)
    assert math.hypot(a, b) == pytest.approx(5, rel=0.05)
    assert swing(tuple(found), 250) == pytest.approx(5, abs=0.3)


def test_a_steady_motion_has_no_swing() -> None:
    assert swings([0.0, 100.0, 200.0, 300.0], [0.0, 0.0, 0.0, 0.0]) == []


@pytest.mark.parametrize("e", [0.0, 0.2, 0.5, 0.85, 0.95])
def test_kepler_s_equation_is_solved_all_the_way_round_even_a_stretched_orbit(e: float) -> None:
    for step in range(-720, 721, 7):
        mean = math.radians(step)
        anomaly = eccentric_anomaly(mean, e)
        assert math.remainder(anomaly - e * math.sin(anomaly) - mean, 2 * math.pi) == (
            pytest.approx(0, abs=1e-11)
        )
