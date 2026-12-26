"""The passages' meanings, for search by meaning: what is embedded, and how it is written."""

from __future__ import annotations

import base64
import json
from typing import TYPE_CHECKING

import numpy as np
import pytest

from histeclipse_pipeline.passage_vectors import (
    SCALE,
    passage_text,
    quantised,
    read_lock,
    text_hash,
    unit,
    write_passage_vectors,
)

if TYPE_CHECKING:
    from collections.abc import Sequence
    from pathlib import Path

    from histeclipse_pipeline.passage_vectors import FloatArray, Lock

LOCK: Lock = {
    "name": "bge-small-en-v1.5",
    "repo": "Xenova/bge-small-en-v1.5",
    "revision": "abc",
    "licence": "MIT",
    "query": "Represent this sentence for searching relevant passages: ",
    "files": {},
}


def test_a_passage_is_embedded_as_its_title_then_its_text() -> None:
    assert passage_text({"title": "Io", "text": "Volcanic."}) == "Io. Volcanic."


def test_vectors_are_made_unit_length_and_rounded_to_eight_bits() -> None:
    # Given a vector three long and four up, and one of nothing.
    vectors = unit(np.array([[3.0, 4.0], [0.0, 0.0]], dtype=np.float32))
    # Then the first is unit length, and nothing stays nothing.
    first: list[float] = vectors[0].tolist()  # pyright: ignore[reportAny]
    nothing: list[float] = vectors[1].tolist()  # pyright: ignore[reportAny]
    assert first == pytest.approx([0.6, 0.8])
    assert nothing == [0.0, 0.0]
    # And each part is rounded to 8 bits, row after row.
    assert np.frombuffer(quantised(vectors), dtype=np.int8).tolist() == [76, 102, 0, 0]
    assert np.frombuffer(
        quantised(np.array([[1.5, -2.0]], dtype=np.float32)), np.int8
    ).tolist() == [
        SCALE,
        -SCALE,
    ]


def _passages(path: Path, texts: dict[str, str]) -> Path:
    rows = [{"id": key, "title": key.title(), "text": text} for key, text in texts.items()]
    _ = path.write_text(json.dumps({"passages": rows}))
    return path


class Embedder:
    """Measures each text by its length, and remembers which it was asked for."""

    def __init__(self) -> None:
        self.seen: list[str] = []

    def __call__(self, texts: Sequence[str]) -> FloatArray:
        self.seen = list(texts)
        return np.array([[len(text), 20.0] for text in texts], dtype=np.float32)


def test_each_passage_has_a_line_with_its_text_s_hash_and_its_vector(tmp_path: Path) -> None:
    # Given two passages.
    passages = _passages(tmp_path / "passages.json", {"io": "Volcanic.", "europa": "Ice."})
    out = tmp_path / "text" / "vectors.tsv"
    embed = Embedder()
    # When they are embedded, then it is as title and text, in order.
    assert write_passage_vectors(passages, out, embed, LOCK) == (2, 2)
    assert embed.seen == ["Io. Volcanic.", "Europa. Ice."]
    # And the first line says whose vectors they are, then each has its own.
    first, io, europa = out.read_text().splitlines()
    assert json.loads(first) == {
        "model": "bge-small-en-v1.5",
        "revision": "abc",
        "dims": 2,
        "scale": SCALE,
    }
    assert io.split("\t")[:2] == ["io", text_hash("Io. Volcanic.")]
    assert europa.split("\t")[0] == "europa"
    vector = np.frombuffer(base64.b64decode(io.split("\t")[2]), dtype=np.int8)
    assert vector.tolist() == quantised_list([13.0, 20.0])


def quantised_list(vector: list[float]) -> list[int]:
    """Give a vector as the file keeps it."""
    row = quantised(unit(np.array([vector], dtype=np.float32)))
    return np.frombuffer(row, dtype=np.int8).tolist()


def test_only_a_new_or_changed_text_is_embedded(tmp_path: Path) -> None:
    out = tmp_path / "vectors.tsv"
    embed = Embedder()
    texts = {"io": "Volcanic.", "europa": "Ice.", "titan": "Haze."}
    _ = write_passage_vectors(_passages(tmp_path / "a", texts), out, embed, LOCK)
    before = out.read_text().splitlines()
    # Given one text changed, one dropped and one added, in another order.
    texts = {"titan": "Haze.", "io": "Volcanic, and yellow.", "triton": "Geysers."}
    assert write_passage_vectors(_passages(tmp_path / "b", texts), out, embed, LOCK) == (3, 2)
    # Then only those two are embedded, and the rest keep their lines.
    assert embed.seen == ["Io. Volcanic, and yellow.", "Triton. Geysers."]
    after = out.read_text().splitlines()
    assert after[1] == before[3]
    assert [line.split("\t")[0] for line in after[1:]] == ["titan", "io", "triton"]
    # And again, nothing is.
    embed.seen = []
    assert write_passage_vectors(_passages(tmp_path / "b", texts), out, embed, LOCK) == (3, 0)
    assert embed.seen == []


def test_a_file_two_branches_clash_on_is_put_right(tmp_path: Path) -> None:
    out = tmp_path / "vectors.tsv"
    passages = _passages(tmp_path / "a", {"io": "Volcanic.", "europa": "Ice."})
    _ = write_passage_vectors(passages, out, Embedder(), LOCK)
    right = out.read_text()
    first, io, europa = right.splitlines()
    # Given git's marks round one passage, whose own line is cut short.
    _ = out.write_text("\n".join([first, "<<<<<<< HEAD", io, "=======", europa[:-3], ">>>>>>> b"]))
    assert write_passage_vectors(passages, out, Embedder(), LOCK) == (2, 1)
    assert out.read_text() == right
    # And a file whose first line is lost is made afresh.
    _ = out.write_text("<<<<<<< HEAD\n" + right)
    assert write_passage_vectors(passages, out, Embedder(), LOCK) == (2, 2)
    assert out.read_text() == right


def test_another_model_s_vectors_are_not_kept(tmp_path: Path) -> None:
    out = tmp_path / "vectors.tsv"
    passages = _passages(tmp_path / "a", {"io": "Volcanic."})
    _ = write_passage_vectors(passages, out, Embedder(), LOCK)
    newer: Lock = {**LOCK, "revision": "def"}
    assert write_passage_vectors(passages, out, Embedder(), newer) == (1, 1)
    assert json.loads(out.read_text().splitlines()[0])["revision"] == "def"


def test_the_model_is_read_from_the_lock_the_site_shares(tmp_path: Path) -> None:
    lock = tmp_path / "models.lock.json"
    _ = lock.write_text(json.dumps({"embedding": LOCK}))
    assert read_lock(lock)["repo"] == "Xenova/bge-small-en-v1.5"
