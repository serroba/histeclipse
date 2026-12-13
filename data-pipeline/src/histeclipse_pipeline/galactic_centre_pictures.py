"""The evidence for the Milky Way's black hole, Sagittarius A*, in pictures, for its card.

Each picture is taken from ESO's image archive, which releases its images under CC BY 4.0 with
the credit each page gives: the Event Horizon Telescope's images of the black hole's shadow, and
the stars whose orbits weigh it. Only observations and charts made from them, no artists'
impressions. As for the telescopes' pictures (``telescope_pictures``), the file fetched is pinned
by its SHA-256 and served by the site itself, a small square and a larger copy.

The words about each picture are the site's own, not the source's.
"""

import json
from typing import TYPE_CHECKING, TypedDict

from histeclipse_pipeline.telescope_pictures import (
    LICENCE,
    LICENCE_URL,
    Picture,
    PictureEntry,
    _download,  # pyright: ignore[reportPrivateUsage]
    large,
    thumbnail,
    verified,
)

if TYPE_CHECKING:
    from pathlib import Path

SOURCE = "ESO"
#: Its pages (``{SITE}/{key}/``) and files (``{FILES}/{key}.jpg``).
SITE = "https://www.eso.org/public/images"
FILES = "https://cdn.eso.org/images/screen"
FOLDER = "eso"

PICTURES = (
    Picture(
        "eso2208-eht-mwa",
        "43bef2802a78a06ca7dc41089dff623d59da63640a9898c8807f483f9ea84879",
        "The shadow of Sagittarius A*",
        "2022-05-12",
        (
            "The first image of the black hole at the centre of the Milky Way, made by the",
            "Event Horizon Telescope: eight radio observatories across the planet linked into",
            "one telescope the size of Earth, observing in 2017. Light from hot gas, bent by the",
            "black hole's gravity, rings a dark centre, the shadow, some 52 microarcseconds",
            "across. The light changes within the hour, so the picture is an average of many.",
        ),
        ("A blurred ring of orange light with three brighter knots around a dark centre.",),
        "EHT Collaboration",
    ),
    Picture(
        "eso2406a",
        "49d09b780d9c9e4d4e12f3a15aabe944c4f262357b12bb11679b7486363ba90f",
        "Sagittarius A* in polarised light",
        "2024-03-27",
        (
            "The same ring seen by the Event Horizon Telescope in polarised light. The lines",
            "drawn over it show which way the light is polarised, which follows the magnetic",
            "field: it spirals round the edge of the black hole.",
        ),
        (
            "The orange ring around a dark centre, overlaid with fine bright lines that",
            "spiral round it.",
        ),
        "EHT Collaboration",
    ),
    Picture(
        "eso1825c",
        "fcbc88b7fc437085cddd85bd8918c1006f65463ef792273d8bd1fadfb1bc3bf2",
        "The orbit of the star S2",
        "2018-07-26",
        (
            "Where the star S2 was seen round the black hole over more than 25 years, from ESO's",
            "telescopes: it goes round once every 16 years, passing within some 20 billion km",
            "of it in May 2018. Only a mass of some 4 million Suns, in a space far smaller than",
            "the orbit, can swing it so: the black hole. The sizes of star and black hole are",
            "not to scale.",
        ),
        (
            "A chart: a tall ellipse of coloured dots, one for each year's position of the star,",
            "with the black hole marked as a black dot near its lower end.",
        ),
        "ESO/MPE/GRAVITY Collaboration",
    ),
    Picture(
        "eso0846a",
        "a80f1add9347650c3d96a269cc361881deef48c67110b7b5c966ad90eb7e9bee",
        "The stars at the centre of the Milky Way",
        "2008-12-10",
        (
            "The heart of the Galaxy in near-infrared light, which passes through the dust that",
            "hides it from the eye, from ESO's Very Large Telescope. Following the motions of",
            "the stars nearest its centre for more than 16 years gave the mass of the black",
            "hole they go round.",
        ),
        (
            "A crowded field of blue-white stars, with a few larger orange and red ones and",
            "wisps of red gas.",
        ),
        "ESO/S. Gillessen et al.",
    ),
)


class Manifest(TypedDict):
    """``galactic-centre-pictures.json``: the pictures for Sagittarius A*'s card."""

    schemaVersion: int
    sources: list[str]
    credit: str
    licence: str
    accessed: str
    changes: str
    source: str
    licenceUrl: str
    pictures: list[PictureEntry]


def page_url(picture: Picture) -> str:
    """Give the picture's own page in ESO's archive."""
    return f"{SITE}/{picture.key}/"


def file_url(picture: Picture) -> str:
    """Give the file fetched: ESO's screen-sized copy."""
    return f"{FILES}/{picture.key}.jpg"


def thumb_path(picture: Picture) -> str:
    """Where a picture's square is served, from the site's root."""
    return f"pictures/{FOLDER}/{picture.key}-thumb.webp"


def large_path(picture: Picture) -> str:
    """Where a picture's larger copy is served, from the site's root."""
    return f"pictures/{FOLDER}/{picture.key}.webp"


def manifest(sizes: dict[str, tuple[int, int]]) -> Manifest:
    """Describe every picture, given the width and height of each one's larger copy by key."""
    return {
        "schemaVersion": 1,
        "sources": ["esoPictures"],
        "credit": "ESO: each picture with its own credit",
        "licence": LICENCE,
        "accessed": "2026-12-13",
        "changes": (
            "Each picture copied to the site in two sizes, a square for the card and a larger one; "
            "the day given as accessed is the day this file was last written"
        ),
        "source": SOURCE,
        "licenceUrl": LICENCE_URL,
        "pictures": [
            {
                "key": picture.key,
                "title": picture.title,
                "released": picture.released,
                "about": " ".join(picture.about),
                "alt": " ".join(picture.alt),
                "credit": picture.credit,
                "page": page_url(picture),
                "thumb": thumb_path(picture),
                "large": large_path(picture),
                "width": sizes[picture.key][0],
                "height": sizes[picture.key][1],
            }
            for picture in PICTURES
        ],
    }


def fetch_pictures(public: Path, cache: Path) -> Manifest:  # pragma: no cover - needs network
    """Fetch every picture, write its square and larger copy, and write the manifest."""
    cache.mkdir(parents=True, exist_ok=True)
    (public / "pictures" / FOLDER).mkdir(parents=True, exist_ok=True)
    sizes: dict[str, tuple[int, int]] = {}
    for picture in PICTURES:
        kept = cache / f"{picture.key}.jpg"
        if not kept.exists():
            _ = kept.write_bytes(_download(file_url(picture)))
        data = verified(kept.read_bytes(), picture)
        _ = (public / thumb_path(picture)).write_bytes(thumbnail(data))
        body, width, height = large(data)
        _ = (public / large_path(picture)).write_bytes(body)
        sizes[picture.key] = (width, height)
    result = manifest(sizes)
    path = public / "data" / "galactic-centre-pictures.json"
    _ = path.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    return result
