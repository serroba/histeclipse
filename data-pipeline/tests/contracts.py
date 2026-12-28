"""The contracts of the served data (#1320), for the tests to hold the pipeline's output to.

The web app's schemas are the one statement of each data file's shape, and the site publishes
them as JSON Schema under ``public/schemas``. A writer's Python mirrors that shape by hand; these
helpers let its tests ask the published contract instead of trusting the mirror.
"""

import json
from functools import cache
from pathlib import Path
from typing import TYPE_CHECKING, NotRequired, Protocol, TypedDict, cast

from jsonschema import Draft7Validator

from tests.json_values import json_round_trip

if TYPE_CHECKING:
    from collections.abc import Iterable

PUBLISHED = Path(__file__).parents[2] / "public" / "schemas"
DATA = Path(__file__).parents[2] / "public" / "data"


#: The files the site's build writes, not in the repository (#2308); the site's tests check them.
BUILT = frozenset({"passages.json", "passage-vectors.json"})


class Listed(TypedDict):
    """One contract in ``public/schemas/index.json``.

    It names the ``files`` it holds; or, for a set in chunks, how they are named (``pattern``)
    and a ``sample`` of them.
    """

    id: str
    title: str
    schema: str
    files: NotRequired[list[str]]
    pattern: NotRequired[str]
    sample: NotRequired[list[str]]


class _Breach(Protocol):
    """What these tests read of a jsonschema ``ValidationError``."""

    message: str
    absolute_path: Iterable[str | int]


def listed() -> list[Listed]:
    """Every published contract, with the served files it holds."""
    index = cast(
        "dict[str, list[Listed]]", json.loads((PUBLISHED / "index.json").read_text("utf-8"))
    )
    return index["contracts"]


@cache
def _validator(contract: str) -> Draft7Validator:
    schema = cast(
        "dict[str, object]",
        json.loads((PUBLISHED / f"{contract}.schema.json").read_text("utf-8")),
    )
    Draft7Validator.check_schema(schema)
    return Draft7Validator(schema)


def breaches(contract: str, value: object) -> list[str]:
    """Where ``value`` breaks the contract named ``contract``: nothing, if it keeps it.

    The value is taken as the JSON it would be written as, so a tuple reads as a list.
    """
    # jsonschema's errors are typed loosely; this is the one place their fields are named.
    errors = cast(
        "Iterable[_Breach]",
        _validator(contract).iter_errors(json_round_trip(value)),  # pyright: ignore[reportUnknownMemberType]
    )
    return [
        f"{'/'.join(str(step) for step in error.absolute_path) or '(top)'}: {error.message[:200]}"
        for error in errors
    ]
