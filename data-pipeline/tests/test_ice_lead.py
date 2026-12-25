"""Tests for the lead in Greenland's ice (#2079)."""

from typing import cast

import pytest

from histeclipse_pipeline.ice_lead import (
    FIRST,
    HANS_TAUSEN,
    NEWER,
    OLDER,
    RENLAND,
    STEP,
    Core,
    Sample,
    lead_file,
    read_hans_tausen,
    read_renland,
    record,
)

RENLAND_HEAD = f'"depth, m","{NEWER}","{OLDER}","Ce, ng/g","Pb, ng/g",,'
TAUSEN_HEAD = "Depth_m,Est_year,Ce_ng_g,Pb_ng_g"


def _core(samples: list[Sample]) -> Core:
    return Core("renland", "Renland", "renlandCore2024", samples)


def _natural(scatter: float = 0.0) -> list[Sample]:
    """Build a thousand years of natural ice, thirty samples to a step, some steps higher."""
    return [
        Sample(FIRST - 2000 + step * STEP + i * 0.5, 0.1 * (1 + scatter * (step % 3 - 1)))
        for step in range(40)
        for i in range(30)
    ]


def _points(core: Core) -> list[list[float]]:
    return cast("list[list[float]]", record(core)["points"])


def test_renland_reads_its_newer_ages_then_the_older_and_skips_what_was_not_measured() -> None:
    """Ages turn into years; -0.999 is no measurement, and neither is ice with no cerium."""
    text = f"""{RENLAND_HEAD}
99.6,116.5,116.4,0.04,0.02,,Missing data: -0.999
99.7,117,116.6,-0.999,0.02,,
99.8,118,117,0.04,-0.999,,
421.5,,3001,0.04,0.004,,"""
    samples = read_renland("\ufeff" + text)
    assert [sample.year for sample in samples] == [1833.5, -1051]
    assert [sample.ratio for sample in samples] == pytest.approx([0.5, 0.1])


def test_hans_tausen_reads_calendar_years_and_skips_blanks() -> None:
    """Its years are given as they are; a blank is no measurement."""
    samples = read_hans_tausen(f"{TAUSEN_HEAD}\n0.06,1995.03,0.05,1.9\n0.1,1994.9,,1.5\n")
    assert [sample.year for sample in samples] == [1995.03]


def test_a_step_is_how_many_times_the_natural_ratio_its_median_sample_holds() -> None:
    """Lead at twice the natural ratio reads 2, however much dust came with it."""
    rome = [Sample(1 + i, 0.2) for i in range(24)]
    assert _points(_core([*_natural(), *rome])) == [[1, 24, 2.0, 24]]


def test_steps_start_with_centuries_and_the_newest_ends_where_the_core_does() -> None:
    """A step runs from the year 1, 26, 51 or 76 of a century; a short one says its last year."""
    samples = [Sample(year, 0.1) for year in range(1, 60) for _ in range(3)]
    steps = [point[:2] for point in _points(_core([*_natural(), *samples]))]
    assert steps == [[1, 25], [26, 50], [51, 59]]


def test_a_step_of_too_few_samples_is_left_out() -> None:
    """Seven samples are not enough."""
    assert _points(_core([*_natural(), *[Sample(1 + i, 0.2) for i in range(7)]])) == []


def test_the_scatter_before_mining_is_how_far_natural_steps_stray() -> None:
    """Steps a fifth above and below one put nine in ten within 0.8 to 1.2."""
    made = record(_core(_natural(0.2)))
    assert made["natural"] == [0.8, 1.2]
    assert made["ratio"] == 0.1


def test_the_file_keeps_the_two_cores_apart_each_against_its_own_natural_ratio() -> None:
    """The dustier core's own ratio is its measure, not the other's."""
    old = [(year, i) for year in range(-3000, -2100, STEP) for i in range(24)]
    renland = [f"1,{1950 - year - i},9,1,0.1,," for year, i in old]
    tausen = [f"1,{year + i},1,0.5" for year, i in old]
    made = lead_file(
        {
            RENLAND: "\n".join(
                [RENLAND_HEAD, *renland, *[f"1,{1949 - i},9,1,0.2,," for i in range(24)]]
            ),
            HANS_TAUSEN: "\n".join(
                [TAUSEN_HEAD, *tausen, *[f"1,{1 + i},1,0.5" for i in range(24)]]
            ),
        }
    )
    cores = cast("list[dict[str, object]]", made["cores"])
    assert [(core["id"], core["points"]) for core in cores] == [
        ("renland", [[1, 24, 2.0, 24]]),
        ("hans-tausen", [[1, 24, 1.0, 24]]),
    ]
    assert made["sources"] == ["renlandCore2024", "hansTausenCore2025"]
