"""The passages' meanings, for search by meaning: the pinned model, and unit vectors."""

from __future__ import annotations

import json
from typing import TYPE_CHECKING

import numpy as np
import pytest

from histeclipse_pipeline.passage_vectors import (
    read_lock,
    unit,
)

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.passage_vectors import Lock

LOCK: Lock = {
    "name": "bge-small-en-v1.5",
    "repo": "Xenova/bge-small-en-v1.5",
    "revision": "abc",
    "licence": "MIT",
    "query": "Represent this sentence for searching relevant passages: ",
    "files": {},
}


def test_vectors_are_made_unit_length() -> None:
    # Given a vector three long and four up, and one of nothing.
    vectors = unit(np.array([[3.0, 4.0], [0.0, 0.0]], dtype=np.float32))
    # Then the first is unit length, and nothing stays nothing.
    first: list[float] = vectors[0].tolist()  # pyright: ignore[reportAny]
    nothing: list[float] = vectors[1].tolist()  # pyright: ignore[reportAny]
    assert first == pytest.approx([0.6, 0.8])
    assert nothing == [0.0, 0.0]


def test_the_model_is_read_from_the_lock_the_site_shares(tmp_path: Path) -> None:
    lock = tmp_path / "models.lock.json"
    _ = lock.write_text(json.dumps({"embedding": LOCK}))
    assert read_lock(lock)["repo"] == "Xenova/bge-small-en-v1.5"
