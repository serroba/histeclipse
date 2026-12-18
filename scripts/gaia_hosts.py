"""Build the telescope chart from the 18 Dec 2026 NAS snapshot.

Run data-pipeline/.venv/bin/python scripts/gaia_hosts.py /path/to/gaia-dr4/raw
then pnpm exec prettier --write src/data/gaiaHosts.json. See docs/gaia.md.
"""

import csv
import gzip
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

from histeclipse_pipeline.nearby_stars import manifest, parse_near
from histeclipse_pipeline.skycultures import parse_hipparcos

raw = Path(sys.argv[1])


def rows(name):
    with (raw / (name + ".csv")).open() as file:
        reader = csv.reader(file)
        next(reader)
        yield from reader


lines = (
    gzip.decompress((raw / "heasarc_hipparcos.tdat.gz").read_bytes())
    .decode("latin1")
    .splitlines()
)
stars = parse_near(lines)
hip = parse_hipparcos(lines)
served = json.loads(Path("public/data/nearby-stars.json").read_text())["stars"]
if json.loads(json.dumps(manifest(stars)))["stars"] != served:
    raise ValueError("Rebuild nearby-stars from the same Hipparcos snapshot")

# Use the unrounded catalogue and Hipparcos motion even when Gaia has no proper motion.
bands = defaultdict(list)
for index, star in enumerate(stars):
    for band in range(int(star.dec) - 1, int(star.dec) + 2):
        bands[band].append((index, star))
matches = {}
for sid, ra, dec, plx, _, _, epoch, _ in rows("positions"):
    for index, star in bands[int(float(dec))]:
        if abs(star.dec - float(dec)) > 0.1:
            continue
        motion = hip[star.hip]
        years = float(epoch) - 2000
        dx = (
            ((float(ra) - star.ra + 180) % 360 - 180)
            * 3600
            * math.cos(math.radians(float(dec)))
        )
        dy = (float(dec) - star.dec) * 3600
        if (
            math.hypot(
                dx - motion.pm_ra * years / 1000, dy - motion.pm_dec * years / 1000
            )
            >= 2
        ):
            continue
        if sid in matches and matches[sid][0] != index:
            raise ValueError(f"Ambiguous host {sid}")
        matches[sid] = index, star.hip, plx

# hip.csv joins DR4 dr3_neighbourhood and DR3 hipparcos2_best_neighbour.
probable = {(r[0], int(r[4])) for r in rows("hip") if r[2] == "true"}
hosts = []
for sid, cid, _, _, _, _, note in rows("candidates"):
    if sid not in matches or (note and (not note.startswith("Gaia-") or cid > note)):
        continue
    index, number, plx = matches[sid]
    evidence = "probable" if (sid, number) in probable else "position"
    if plx and abs(float(plx) / stars[index].parallax - 1) > 0.4:
        evidence = "conflict"
    hosts.append([number, index, cid, evidence])
if len({r[0] for r in hosts}) != len(hosts):
    raise ValueError("Review multiple signals before publishing")
Path("src/data/gaiaHosts.json").write_text(json.dumps(sorted(hosts)) + "\n")
