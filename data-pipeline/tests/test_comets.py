"""Comets by apparition: reading Horizons, holding each orbit to its years, placing the comet."""

from __future__ import annotations

import math

import pytest

from histeclipse_pipeline.comets import (
    COMETS,
    DAYS_PER_YEAR,
    GM_SUN,
    SINGLE_YEARS,
    Apparition,
    Elements,
    angle_off,
    apparition_json,
    check_moments,
    clipped,
    elements_row,
    elements_url,
    header_field,
    position,
    records,
    span_limit,
    windows,
)

LISTING = """
    Record #  Epoch-yr  >MATCH DESIG<  Primary Desig  Name
    --------  --------  -------------  -------------  -------------------------
    90000001    -239    1P             1P              Halley
    90000018    1066    1P             1P              Halley
    90000030    1968    1P             1P              Halley
"""

HEADER = """
  EPOCH=  2110480.5 ! 1066-Mar-08.0000000 (TDB)    RMSW= n.a.
   EC= .96887              QR= .5745               TP= 2110493.4339999999
   OM= 47.624              W= 102.473              IN= 163.112
   B= 16.477891                                    TP= 1066-Mar-20.9339999999
"""

ROW = (
    "header\n$$SOE\n2446469.973616147, A.D. 1986-Feb-09 11:22:01.8346, 9.67E-01, 5.87E-01, "
    "1.62E+02, 5.88E+01, 1.11E+02, 2446469.973616147, 1.3E-02, 0.0E+00, 0.0E+00, 1.79E+01, "
    "3.5E+01, 2.77E+04,\n$$EOE\n"
)

HALLEY = Elements(perihelion=2446469.97, q=0.5871, e=0.96714, i=162.24, node=58.86, peri=111.87)


def test_the_comets_are_halley_s_kind_and_the_great_ones_seen_once() -> None:
    keys = [comet.key for comet in COMETS]
    assert keys[0] == "halley"
    assert len(keys) == len(set(keys)) == 24
    periodic = {comet.key for comet in COMETS if comet.periodic}
    assert {"halley", "encke", "swift-tuttle", "tempel-tuttle"} <= periodic
    assert "hale-bopp" not in periodic
    # Biela's comet broke up and was lost: no returns are predicted for it.
    assert not next(comet for comet in COMETS if comet.key == "biela").predict


def test_horizons_lists_a_comet_s_solutions_and_its_elements() -> None:
    assert records(LISTING) == ["90000001", "90000018", "90000030"]
    assert header_field(HEADER, "EC") == pytest.approx(0.96887)
    # The first TP is the Julian Day; the second, its calendar date, is not read.
    assert header_field(HEADER, "TP") == pytest.approx(2110493.434)
    with pytest.raises(ValueError, match="no PER"):
        _ = header_field(HEADER, "PER")
    row = elements_row(ROW)
    assert row.perihelion == pytest.approx(2446469.973616147)
    assert (row.e, row.q, row.i, row.node, row.peri) == (0.967, 0.587, 162.0, 58.8, 111.0)
    with pytest.raises(ValueError, match="no data block"):
        _ = elements_row("nothing")


def test_elements_are_asked_for_heliocentric_on_the_ecliptic_in_tdb() -> None:
    url = elements_url("90000030;", 2446469.97)
    for setting in ("ELEMENTS", "500%4010", "ECLIPTIC", "TDB", "AU-D", "2446469.970000"):
        assert setting in url


def test_a_comet_at_perihelion_is_its_perihelion_distance_from_the_sun() -> None:
    for e in (0.2, 0.967, 0.9999, 1.0, 1.0001, 1.5):
        orbit = Elements(perihelion=2451545.0, q=0.6, e=e, i=10.0, node=20.0, peri=30.0)
        assert math.hypot(*position(orbit, 2451545.0)) == pytest.approx(0.6, rel=1e-9)


def test_an_ellipse_is_a_lap_long_and_a_parabola_and_its_neighbours_agree() -> None:
    lap = HALLEY.period_days()
    assert lap is not None
    assert lap / DAYS_PER_YEAR == pytest.approx(75.3, abs=0.3)
    start = position(HALLEY, HALLEY.perihelion + 100)
    assert angle_off(start, position(HALLEY, HALLEY.perihelion + 100 + lap)) < 1e-6
    assert Elements(0, 1, 1.2, 0, 0, 0).period_days() is None
    # Either side of a parabola, a comet goes all but the same way near the Sun.
    near = [Elements(2451545.0, 0.4, e, 120.0, 40.0, 70.0) for e in (0.999999, 1.0, 1.000001)]
    places = [position(orbit, 2451545.0 + 30) for orbit in near]
    assert max(math.dist(places[1], p) for p in places) < 1e-5


def test_a_body_on_a_circle_goes_round_at_kepler_s_rate() -> None:
    circle = Elements(perihelion=0.0, q=1.0, e=0.0, i=0.0, node=0.0, peri=0.0)
    quarter = 0.5 * math.pi / math.sqrt(GM_SUN)
    x, y, z = position(circle, quarter)
    # A quarter lap from the ecliptic's +x: along +y of the ecliptic, tipped into the equator.
    assert x == pytest.approx(0, abs=1e-9)
    assert math.hypot(y, z) == pytest.approx(1)
    assert math.degrees(math.atan2(z, y)) == pytest.approx(23.4392911)


def test_each_return_s_orbit_is_held_half_a_lap_either_side_short_of_its_neighbours() -> None:
    lap = 1000.0
    a = math.cbrt(GM_SUN / (2 * math.pi / lap) ** 2)
    orbits = [Elements(tp, a * 0.5, 0.5, 0, 0, 0) for tp in (0.0, 1000.0, 1600.0, 9000.0)]
    held = windows(orbits, periodic=True)
    assert held[0] == pytest.approx((-500.0, 500.0))
    # Halfway to the next return, where it comes sooner than half a lap.
    assert held[1] == pytest.approx((500.0, 1300.0))
    assert held[2] == pytest.approx((1300.0, 2100.0))
    # A gap where JPL has no solution: not filled.
    assert held[3] == pytest.approx((8500.0, 9500.0))
    single = windows([Elements(0.0, 1.0, 1.0, 0, 0, 0)], periodic=False)
    assert single[0] == pytest.approx((-SINGLE_YEARS * DAYS_PER_YEAR, SINGLE_YEARS * DAYS_PER_YEAR))


def test_an_apparition_is_written_with_its_years_its_solution_and_how_far_off_it_is() -> None:
    checks = check_moments(0.0, 100.0, "halley-1986")
    assert checks == sorted(checks) == check_moments(0.0, 100.0, "halley-1986")
    assert len(checks) == 24
    assert all(0 <= t <= 100 for t in checks)
    written = apparition_json(Apparition(HALLEY, 10.0, 20.0, "90000030", predicted=True), 0.4321)
    assert written["record"] == "90000030"
    assert written["predicted"] is True
    assert written["offDegrees"] == 0.43
    assert "predicted" not in apparition_json(Apparition(HALLEY, 0, 1, "9", predicted=False), 0)


def test_a_solution_s_span_is_read_and_its_years_clipped_to_it() -> None:
    text = 'No ephemeris for target "1P/Halley" prior to A.D. 1599-DEC-11 00:00:00.0005 TT'
    limit = span_limit(text)
    assert limit is not None
    side, jd = limit
    assert side == "prior to"
    # 1599 December 11, Gregorian, 0h: 21 days before 1600 January 1 (JD 2305447.5).
    assert jd == pytest.approx(2305426.5)
    assert clipped(2290000.0, 2320000.0, limit) == (2305427.5, 2320000.0)
    after = span_limit('No ephemeris for target "x" after A.D. 1100-MAR-01 12:00:00 TT')
    assert after is not None
    # Before 1582 the calendar is the Julian: 1100 March 1.5.
    assert after[1] == pytest.approx(2122893.0)
    assert clipped(2100000.0, 2130000.0, after) == (2100000.0, 2122892.0)
    bc = span_limit('No ephemeris for target "x" prior to B.C. 0240-JAN-01 00:00 TT')
    assert bc is not None
    assert bc[1] == pytest.approx(1633763.5)
    assert span_limit("all is well") is None
