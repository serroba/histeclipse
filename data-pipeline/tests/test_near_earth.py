"""Near-Earth asteroids drawn piece by piece: the pieces, their checks, and how they are written."""

from __future__ import annotations

import itertools

import pytest

from histeclipse_pipeline.comets import KM_PER_AU, Elements, position
from histeclipse_pipeline.moon_orbits import State
from histeclipse_pipeline.near_earth import (
    BODIES,
    FIRST,
    YEARS,
    Piece,
    check_moments,
    first_pieces,
    piece_json,
    worst_off,
)

ORBIT = Elements(perihelion=2451545.0, q=0.75, e=0.19, i=3.3, node=204.0, peri=126.0)


def test_the_bodies_are_apophis_bennu_and_ryugu_with_jpl_s_sizes() -> None:
    assert [body.name for body in BODIES] == ["Apophis", "Bennu", "Ryugu"]
    assert [body.number for body in BODIES] == ["99942", "101955", "162173"]
    assert all(body.sized == "jplSbdb" for body in BODIES)


def test_the_years_are_cut_into_two_year_pieces_the_last_shorter() -> None:
    pieces = first_pieces()
    assert pieces[0] == (YEARS[0], YEARS[0] + FIRST)
    assert pieces[-1][1] == YEARS[1]
    assert all(b == c for (_, b), (c, _) in itertools.pairwise(pieces))
    assert first_pieces((0.0, 10.0), 4.0) == [(0.0, 4.0), (4.0, 8.0), (8.0, 10.0)]


def test_a_piece_is_checked_at_the_same_moments_each_run() -> None:
    moments = check_moments(100.0, 200.0)
    assert moments == check_moments(100.0, 200.0) == sorted(moments)
    assert all(100 <= t <= 200 for t in moments)
    assert check_moments(100.0, 201.0) != moments


def test_how_far_an_orbit_strays_is_measured_from_the_sun() -> None:
    def at(jd: float, turn: float = 1.0) -> State:
        x, y, z = position(ORBIT, jd)
        return State(jd, (x * KM_PER_AU * turn, y * KM_PER_AU * turn, z * KM_PER_AU), (0, 0, 0))

    # Its own places, scaled by distance alone: not off at all.
    assert worst_off(ORBIT, [at(2451545.0 + k) for k in range(5)]) == pytest.approx(0, abs=1e-6)
    assert worst_off(ORBIT, [at(2451600.0, turn=-1.0)]) > 1


def test_a_piece_is_written_with_its_years_its_orbit_and_how_far_off_it_is() -> None:
    written = piece_json(Piece(10.0, 20.0, ORBIT, 0.12345))
    assert written["fromJdTT"] == 10.0
    assert written["toJdTT"] == 20.0
    assert written["qAu"] == 0.75
    assert written["offDegrees"] == 0.123
    assert "record" not in written
