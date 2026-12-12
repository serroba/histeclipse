"""Tests for where the snowball glaciations' places lay."""

from histeclipse_plates.snowball import OLDEST_MA, SCALE, SITES, STEP_MA, snowball_file


def test_each_site_is_carried_back_every_step_past_the_sturtian() -> None:
    # A made-up model: every place was 0.1° south for each million years back.
    data = snowball_file(
        lambda latitude, longitude, ma: (latitude - ma / 10, longitude), "2026-12-12"
    )
    assert data["stepMa"] == STEP_MA
    assert data["sources"] == ["cao2024"]
    sites = data["sites"]
    assert isinstance(sites, list)
    assert len(sites) == len(SITES)
    franklin = sites[0]
    assert isinstance(franklin, dict)
    assert franklin["glaciations"] == ["sturtian"]
    then = franklin["then"]
    assert isinstance(then, list)
    assert len(then) == OLDEST_MA // STEP_MA + 1
    assert then[0] == [round(71.5 * SCALE), round(-113.5 * SCALE)]
    assert then[-1] == [round((71.5 - OLDEST_MA / 10) * SCALE), round(-113.5 * SCALE)]


def test_every_site_records_a_cryogenian_glaciation() -> None:
    for site in SITES:
        assert set(site.glaciations) <= {"sturtian", "marinoan"}
        assert site.role in {"cause", "record"}
