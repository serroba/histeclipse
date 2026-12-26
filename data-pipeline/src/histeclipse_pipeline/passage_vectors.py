"""The passages' meanings, for search by meaning (#393): each embedded by a small English model.

The model is BAAI's bge-small-en-v1.5 (MIT), as ONNX quantised to 8 bits (Xenova's conversion),
pinned by revision and SHA-256 in ``models.lock.json``, which the site's build reads too: the site
runs the same file in the reader's browser to embed a query, so the passages and the query are
measured alike. Each passage is embedded as its title and text; a query, after bge's instruction
for queries. A vector is the first token's last hidden state, made unit length, then rounded to
8 bits (x 127) for the site: 384 bytes a passage.

They are kept as text, one passage a line, so that git can merge two branches that each change a
text (#2308); the site's build packs them into the binary file it serves (``vite.vectors.ts``).

Alongside, test vectors for the site: how the reference tokenizer splits awkward texts, which the
site's own WordPiece tokenizer must match, and one query's vector, which the site's model must.
"""

from __future__ import annotations

import base64
import hashlib
import json
from typing import TYPE_CHECKING, TypedDict, cast

import numpy as np

from histeclipse_pipeline.planet_maps import checked, download

if TYPE_CHECKING:
    from collections.abc import Callable, Sequence
    from pathlib import Path

    from numpy.typing import NDArray

    FloatArray = NDArray[np.float32]

#: How far a vector's parts are stretched before rounding to 8 bits.
SCALE = 127
#: The parts of a passage's line: its id, its text's hash and its vector.
ROW = 3

#: Texts the site's tokenizer must split as the reference does: accents, dashes, apostrophes,
#: numbers, words longer than the vocabulary has, Chinese, and nothing at all.
AWKWARD = (
    "The eclipse of Thales, 28 May 585 BCE.",
    "Ganymède and Churyumov\u2013Gerasimenko\u2019s comet",
    "Herodotus's 'Histories' (i.74): \"the day turned to night\"!",
    "Lunokhod-2 drove 39 km; Yutu-2 is still driving.",
    "antidisestablishmentarianism and supercalifragilistic",
    "日食 in the Chunqiu",
    "  tabs\tand\nnew lines  ",
    "",
)

#: The query whose vector the site's model must match.
QUERY = "when the Moon hid the Sun over Lydia during a battle"


class Lock(TypedDict):
    """A model as ``models.lock.json`` pins it."""

    name: str
    repo: str
    revision: str
    licence: str
    query: str
    files: dict[str, str]


def read_lock(path: Path) -> Lock:
    """Read the pinned embedding model."""
    return cast("Lock", json.loads(path.read_text(encoding="utf-8"))["embedding"])


def passage_text(passage: dict[str, object]) -> str:
    """Write a passage as it is embedded: its title, then its text."""
    return f"{passage['title']}. {passage['text']}"


def unit(vectors: FloatArray) -> FloatArray:
    """Each row made unit length."""
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    return (vectors / np.maximum(norms, 1e-12)).astype(np.float32)


def quantised(vectors: FloatArray) -> bytes:
    """Round unit vectors to 8 bits, row after row."""
    return np.clip(np.rint(vectors * SCALE), -SCALE, SCALE).astype(np.int8).tobytes()


def text_hash(text: str) -> str:
    """Say which text a vector was made from: the start of its SHA-256, as the site's build does."""
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def _made_by(lock: Lock) -> dict[str, object]:
    return {"model": lock["name"], "revision": lock["revision"]}


def kept_vectors(path: Path, lock: Lock) -> dict[str, str]:
    """Read the vectors ``path`` keeps, each by its text's hash; none if of another model.

    Whatever else is there is passed over, so that a file two branches clash on (it is one line a
    passage, but git still marks lines side by side) is put right by writing it again.
    """
    if not path.exists():
        return {}
    first, *lines = path.read_text(encoding="utf-8").split("\n")
    try:
        made = cast("dict[str, object]", json.loads(first))
    except ValueError:
        return {}
    if {**made, **_made_by(lock)} != made or made.get("scale") != SCALE:
        return {}
    rows = [line.split("\t") for line in lines]
    size = len(base64.b64encode(bytes(cast("int", made["dims"]))))
    return {row[1]: row[2] for row in rows if len(row) == ROW and len(row[2]) == size}


def write_passage_vectors(
    passages_path: Path,
    out: Path,
    embed: Callable[[Sequence[str]], FloatArray],
    lock: Lock,
) -> tuple[int, int]:
    """Write a line for each passage, in order: its id, its text's hash and its vector.

    Only a new or changed text is embedded: the rest keep the vectors ``out`` has. Gives how many
    passages there are, and how many were embedded.
    """
    passages = cast("list[dict[str, object]]", json.loads(passages_path.read_bytes())["passages"])
    texts = {text_hash(text): text for text in map(passage_text, passages)}
    vectors = {key: row for key, row in kept_vectors(out, lock).items() if key in texts}
    fresh = [key for key in texts if key not in vectors]
    if fresh:
        embedded = unit(embed([texts[key] for key in fresh]))
        vectors |= {
            key: base64.b64encode(quantised(embedded[row : row + 1])).decode()
            for row, key in enumerate(fresh)
        }
    dims = len(base64.b64decode(next(iter(vectors.values()))))
    made = {**_made_by(lock), "dims": dims, "scale": SCALE}
    lines = [json.dumps(made, separators=(",", ":"))]
    for passage in passages:
        key = text_hash(passage_text(passage))
        lines.append(f"{passage['id']}\t{key}\t{vectors[key]}")
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return len(passages), len(fresh)


def fetch_model(lock: Lock, folder: Path) -> Path:  # pragma: no cover - needs network access
    """Download the pinned model's files once into ``folder``, each checked against its hash."""
    base = f"https://huggingface.co/{lock['repo']}/resolve/{lock['revision']}"
    for name, sha256 in lock["files"].items():
        path = folder / name
        if not path.exists():
            download(f"{base}/{name}", path)
        _ = checked(path, sha256)
    return folder


def onnx_embedder(folder: Path) -> Callable[[Sequence[str]], FloatArray]:  # pragma: no cover
    """Embed texts with the model in ``folder``, one at a time, as the site does."""
    import onnxruntime  # noqa: PLC0415 - heavy, and only for this command
    from tokenizers import Tokenizer  # noqa: PLC0415

    tokenizer = Tokenizer.from_file(str(folder / "tokenizer.json"))
    tokenizer.enable_truncation(512)
    session = onnxruntime.InferenceSession(str(folder / "onnx/model_quantized.onnx"))

    def embed(texts: Sequence[str]) -> FloatArray:
        rows: list[FloatArray] = []
        for text in texts:
            ids = np.array([tokenizer.encode(text).ids], dtype=np.int64)
            feeds = {
                "input_ids": ids,
                "attention_mask": np.ones_like(ids),
                "token_type_ids": np.zeros_like(ids),
            }
            hidden = session.run(None, feeds)[0]
            rows.append(hidden[0, 0])  # pyright: ignore[reportAny]
        return np.array(rows, dtype=np.float32)

    return embed


def write_test_vectors(folder: Path, lock: Lock, out: Path) -> None:  # pragma: no cover
    """Write how the reference tokenizer splits awkward texts, and one query's vector.

    They follow the model alone, so they are kept until another revision is pinned.
    """
    from tokenizers import Tokenizer  # noqa: PLC0415

    if out.exists() and json.loads(out.read_bytes())["revision"] == lock["revision"]:
        return
    tokenizer = Tokenizer.from_file(str(folder / "tokenizer.json"))
    query = lock["query"] + QUERY
    vector: list[float] = unit(onnx_embedder(folder)([query]))[0].tolist()  # pyright: ignore[reportAny]
    data = {
        "model": lock["name"],
        "revision": lock["revision"],
        "tokens": [{"text": text, "ids": tokenizer.encode(text).ids} for text in AWKWARD],
        "query": {"text": query, "vector": [round(x, 6) for x in vector]},
    }
    _ = out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
