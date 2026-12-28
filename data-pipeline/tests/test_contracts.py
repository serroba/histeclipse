"""Every served file keeps the contract the site publishes for it (#1320)."""

import json
from typing import cast

import pytest

from tests.contracts import BUILT, DATA, breaches, listed

HELD = [
    (contract["id"], file)
    for contract in listed()
    for file in contract.get("files", contract.get("sample", []))
    if file not in BUILT
]


def test_there_are_contracts_to_keep() -> None:
    assert HELD


@pytest.mark.parametrize(("contract", "file"), HELD)
def test_the_served_file_keeps_its_contract(contract: str, file: str) -> None:
    served = cast("object", json.loads((DATA / file).read_text("utf-8")))
    assert breaches(contract, served) == []


def test_a_broken_file_is_caught_and_says_where() -> None:
    served = cast("dict[str, object]", json.loads((DATA / "delta-t.json").read_text("utf-8")))
    assert sorted(breaches("delta-t", {**served, "stepYears": 0, "extra": 1})) == [
        "(top): Additional properties are not allowed ('extra' was unexpected)",
        "stepYears: 0 is less than the minimum of 1",
    ]
