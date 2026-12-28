"""Asks the Copernicus Atmosphere Data Store for part of a dataset, and waits for the file.

It needs an account's key in ``~/.cdsapirc``, with the store's terms accepted. The store makes each
file afresh, so what is read is pinned by a checksum over its numbers and not over its bytes.
"""

from __future__ import annotations

import json
import time
import urllib.request
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from histeclipse_pipeline.sky import Json

API = "https://ads.atmosphere.copernicus.eu/api/retrieve/v1"


def _key() -> str:  # pragma: no cover - reads the user's own file
    for line in (Path.home() / ".cdsapirc").read_text().splitlines():
        name, _, value = line.partition(":")
        if name.strip() == "key":
            return value.strip()
    msg = "~/.cdsapirc has no key"
    raise ValueError(msg)


def _call(url: str, key: str, body: Json = None) -> dict[str, Json]:  # pragma: no cover - network
    asked = urllib.request.Request(  # noqa: S310
        url,
        data=None if body is None else json.dumps(body).encode(),
        headers={"PRIVATE-TOKEN": key, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(asked, timeout=120) as response:  # noqa: S310  # pyright: ignore[reportAny]
        answer: object = json.loads(response.read())  # pyright: ignore[reportAny]
    if not isinstance(answer, dict):
        msg = f"{url}: not an object"
        raise TypeError(msg)
    return answer  # pyright: ignore[reportUnknownVariableType]


def retrieve(
    dataset: str, inputs: dict[str, Json]
) -> bytes:  # pragma: no cover - needs network access
    """Ask for ``inputs`` of ``dataset``, wait until the store has made the file, and read it."""
    key = _key()
    job = _call(f"{API}/processes/{dataset}/execution", key, {"inputs": inputs})
    while True:
        status = _call(f"{API}/jobs/{job['jobID']}", key)["status"]
        if status == "successful":
            break
        if status == "failed":
            msg = f"the Atmosphere Data Store could not make {dataset}"
            raise RuntimeError(msg)
        time.sleep(10)
    results = _call(f"{API}/jobs/{job['jobID']}/results", key)
    asset = results["asset"]
    if not isinstance(asset, dict) or not isinstance(asset["value"], dict):
        msg = "the Atmosphere Data Store's answer names no file"
        raise TypeError(msg)
    with urllib.request.urlopen(str(asset["value"]["href"]), timeout=1800) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = "the Atmosphere Data Store's file is not bytes"
        raise TypeError(msg)
    return body
