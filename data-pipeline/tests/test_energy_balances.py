"""Offline synthetic UNdata responses. No observation here is a published value."""

import pytest

from histeclipse_pipeline.energy_balances import (
    FinalEnergy,
    YearAudit,
    audit_coverage,
    read_balances,
)
from histeclipse_pipeline.energy_metabolism import Coverage, watts_per_person
from tests.test_great_acceleration import wdi_zip


def _document(rows: str) -> bytes:
    return f"""<m:StructureSpecificData xmlns:m="urn:message" xmlns="urn:balance">
        <m:DataSet>
        <Series REF_AREA="004" COMMODITY="B09_TE" TRANSACTION="B25_FEC" UNIT="HSO">
        {rows}
        </Series>
        </m:DataSet>
        </m:StructureSpecificData>""".encode()


ROW = '<Obs TIME_PERIOD="1990" OBS_VALUE="0" ESTIMATE="N"/>'


def test_keep_zero_estimates_notes_and_gaps_distinct() -> None:
    xml = _document(
        ROW
        + """
        <Obs TIME_PERIOD="1992" OBS_VALUE="1.25" ESTIMATE="Y"
            UNIT_MULT="1" FOOTNOTES="Scope changed &amp; series revised"/>
        """
    )
    assert read_balances(xml) == {
        1990: {"004": FinalEnergy(0, estimated=False, multiplier=None, footnote=None)},
        1992: {
            "004": FinalEnergy(
                1250, estimated=True, multiplier="1", footnote="Scope changed & series revised"
            )
        },
    }


@pytest.mark.parametrize(("code", "scale"), [("0", 1), ("2", 1_000_000), ("3", 1_000_000_000)])
def test_scale_is_specific_to_the_balance_flow(code: str, scale: int) -> None:
    xml = _document(f'<Obs TIME_PERIOD="2001" OBS_VALUE="2" UNIT_MULT="{code}" ESTIMATE="N"/>')
    assert read_balances(xml)[2001]["004"].tj == 2 * scale


@pytest.mark.parametrize(
    ("before", "after"),
    [
        ("004", "4"),
        ("B25_FEC", "B24_NA"),
        ("B09_TE", "B10_RE"),
        ("HSO", "HWU"),
        ("1990", "1989"),
        ('VALUE="0"', 'VALUE="NaN"'),
        ('VALUE="0"', 'VALUE="-1"'),
        ('ESTIMATE="N"', 'ESTIMATE="?"'),
        ('ESTIMATE="N"', 'ESTIMATE="N" UNIT_MULT="9"'),
    ],
)
def test_refuse_wrong_series_period_value_or_status(before: str, after: str) -> None:
    with pytest.raises(ValueError, match=r"Unexpected|Out of range|Invalid|Unknown"):
        _ = read_balances(_document(ROW).replace(before.encode(), after.encode()))


def test_duplicate_or_absent_observations_are_errors() -> None:
    with pytest.raises(ValueError, match="repeated"):
        _ = read_balances(_document(ROW * 2))
    with pytest.raises(ValueError, match="No final"):
        _ = read_balances(_document(""))


def test_audit_reports_gaps_exclusions_and_missing_people_separately() -> None:
    rows = ROW + '<Obs TIME_PERIOD="1992" OBS_VALUE="31.6224" ESTIMATE="Y"/>'
    denmark = _document(rows).replace(b'REF_AREA="004"', b'REF_AREA="208"')
    other = b'<Series REF_AREA="036" COMMODITY="B09_TE" TRANSACTION="B25_FEC" UNIT="HSO">'
    data = denmark.replace(b"</m:DataSet>", other + ROW.encode() + b"</Series></m:DataSet>")
    balances = read_balances(data)
    population = wdi_zip(
        [("WLD", {1992: 2500}), ("DNK", {1992: 1000}), ("AUS", {1990: 1500})],
        range(1990, 1993),
        {"WLD"},
        indicator="SP.POP.TOTL",
    )
    audit = audit_coverage(balances, population, {"208": "DNK", "036": "AUS"})
    assert audit[1990] == YearAudit(None, frozenset({"036"}), frozenset({"208"}))
    assert balances[1990]["208"].tj == 0
    assert audit[1991] == YearAudit(None, frozenset(), frozenset())
    covered = audit[1992].covered
    assert covered is not None
    assert covered == Coverage(frozenset({"208"}), 31.6224, 1000)
    assert watts_per_person(1992, covered.final_tj, covered.population) == pytest.approx(1000)


def test_cannot_use_an_unrelated_wdi_series_as_population() -> None:
    zip_data = wdi_zip([("DNK", {1990: 10})], range(1990, 1991), set())
    with pytest.raises(ValueError, match=r"Expected WDI indicator SP\.POP\.TOTL"):
        _ = audit_coverage(read_balances(_document(ROW)), zip_data, {})


def test_signed_flows_need_an_explicit_series_and_sign_convention() -> None:
    xml = _document(ROW.replace('VALUE="0"', 'VALUE="-2"')).replace(b"B25_FEC", b"B03_04")
    key = ".B09_TE.B03_04.HSO"
    with pytest.raises(ValueError, match="Unexpected"):
        _ = read_balances(xml, signed=True)
    with pytest.raises(ValueError, match="Invalid"):
        _ = read_balances(xml, series_key=key)
    assert read_balances(xml, series_key=key, signed=True)[1990]["004"].tj == -2
