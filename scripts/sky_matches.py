"""Index additional isolated stars in Sky from the viewer's two J2000 catalogues."""

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((ROOT / "public/data" / (name + ".json")).read_text())


def neighbours(ra, dec, catalogue):
    """All possible competitors within a minute of arc, including fainter components."""
    latitude = math.radians(dec)
    for index, (alpha, delta, *_) in enumerate(catalogue):
        if abs(delta - dec) > 1 / 60:
            continue
        d = math.radians(delta)
        hav = math.sin((latitude - d) / 2) ** 2 + (
            math.cos(latitude) * math.cos(d) * math.sin(math.radians(alpha - ra) / 2) ** 2
        )
        if hav <= math.sin(math.radians(1 / 120)) ** 2:
            yield index, 7200 * math.degrees(math.asin(math.sqrt(hav)))


def matches():
    figures = read("hip-stars")
    sky = read("sky")["stars"]
    bright = list(zip(sky["ra"], sky["dec"]))
    nearby = read("nearby-stars")["stars"]
    systems = json.loads((ROOT / "src/data/exoplanets.json").read_text())["systems"]
    rows = {hip: i for i, hip, *_ in read("star-names")["stars"]}
    rows.update({s["hip"]: s["index"] for s in systems})
    multiple = {
        s["hip"]
        for s in systems
        if any(p["binary"] or p["stars"] > 1 for p in s["planets"])
    }
    for hip, i in sorted(rows.items()):
        ra, dec, plx, mag, bv = nearby[i]
        if hip in figures["hip"] or hip in multiple or mag >= 6.5 or bv is None:
            continue
        found = list(neighbours(ra, dec, bright))
        if len(found) != 1:
            continue
        j, arcsec = found[0]
        hr = sky["hr"][j]
        if arcsec > 6 or hr in figures["hr"] or sky["vmag"][j] >= 6.5:
            continue
        if abs(mag - sky["vmag"][j]) > 0.12:
            continue
        if sky["bv"][j] is None or abs(bv - sky["bv"][j]) > 0.10:
            continue
        if len(list(neighbours(*bright[j], nearby))) == 1:
            yield [hip, hr, plx]


if __name__ == "__main__":
    output = ROOT / "src/features/sky/extraStars.json"
    lines = [json.dumps(row) for row in matches()]
    output.write_text("[\n  " + ",\n  ".join(lines) + "\n]\n")
