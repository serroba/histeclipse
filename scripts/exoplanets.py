"""Build the exoplanet view from the archived NASA PS and Hipparcos inputs. See docs/exoplanets.md."""

import csv
import gzip
import hashlib
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

from histeclipse_pipeline.nearby_stars import manifest, parse_near
from histeclipse_pipeline.skycultures import HIPPARCOS_SHA256

raw = Path(sys.argv[1])
if hashlib.sha256((raw / "systems.csv").read_bytes()).hexdigest() != (
    "c62602ffe70f50b57381ae9def44845ffedeec791dcf6b33f37800f369f4ad03"
):
    raise ValueError(
        "Unexpected NASA PS snapshot. Check the data and exceptions before updating."
    )
table = (raw / "heasarc_hipparcos.tdat.gz").read_bytes()
assert hashlib.sha256(table).hexdigest() == HIPPARCOS_SHA256
stars = parse_near(gzip.decompress(table).decode("latin1").splitlines())
served = json.loads(Path("public/data/nearby-stars.json").read_text())["stars"]
if json.loads(json.dumps(manifest(stars)))["stars"] != served:
    raise ValueError("Rebuild nearby-stars from the same Hipparcos snapshot")
indices = {s.hip: i for i, s in enumerate(stars)}
references = {}


def credit(tag):
    if not tag:
        return None
    m = re.search(r"href=(https://[^ ]+) [^>]*>(.*?)</a>", tag)
    if not m:
        raise ValueError(tag)
    url, label = m.groups()
    if urlparse(url).hostname not in {
        "ui.adsabs.harvard.edu",
        "scixplorer.org",
        "exofop.ipac.caltech.edu",
        "www.nature.com",
    }:
        raise ValueError(url)
    key = (html.unescape(re.sub("<[^>]+>", "", label)).strip(), html.unescape(url))
    return references.setdefault(key, len(references))


def number(row, key):
    if not row[key] or row.get(key + "lim", "0") != "0":
        return None
    return float(row[key])


profiles = raw / "body-profiles.csv"
if hashlib.sha256(profiles.read_bytes()).hexdigest() != (
    "983f1cef83f9651e475d29a5969e712ecdf4579d98e233f7fd8b3c31eb3190d6"
):
    raise ValueError("Unexpected body profile snapshot")
with profiles.open() as file:
    details = {row["pl_name"]: row for row in csv.DictReader(file)}


def planet(r):
    profile = details[r["pl_name"]]
    if any(profile[k] != r[k] for k in profile.keys() & r.keys()):
        raise ValueError("Different NASA solutions for " + r["pl_name"])
    r = r | profile
    extra = dict(
        facility=r["disc_facility"],
        telescope=r["disc_telescope"],
        instrument=r["disc_instrument"],
        spectral=r["st_spectype"],
        stellarRadius=number(r, "st_rad"),
        logLuminosity=number(r, "st_lum"),
        age=number(r, "st_age"),
        rotation=number(r, "st_rotp"),
        density=number(r, "pl_dens"),
        insolation=number(r, "pl_insol"),
        inclination=number(r, "pl_orbincl"),
        duration=number(r, "pl_trandur"),
        depth=number(r, "pl_trandep"),
        velocity=number(r, "pl_rvamp"),
    )
    name = r["pl_name"]
    return dict(
        name=name,
        **{k: v for k, v in extra.items() if v not in (None, "", "Unknown")},
        period=number(r, "pl_orbper"),
        axis=None if name == "Gaia-14 AB b" else number(r, "pl_orbsmax"),
        ecc=number(r, "pl_orbeccen"),
        epoch=number(r, "pl_orbtper"),
        mass=number(r, "pl_bmassj"),
        minimum=r["pl_bmassprov"] == "Msini",
        radius=number(r, "pl_radj"),
        temp=None if name == "Gaia-14 AB b" else number(r, "pl_eqt"),
        stellarMass=number(r, "st_mass"),
        stellarTemp=number(r, "st_teff"),
        method=r["discoverymethod"],
        year=r["disc_year"],
        disputed=r["pl_controv_flag"] == "1",
        binary=r["cb_flag"] == "1",
        stars=int(r["sy_snum"]),
        solution=credit(r["pl_refname"]),
        stellar=credit(r["st_refname"]),
        discovery=credit(r["disc_refname"]),
    )


systems = {}
with (raw / "systems.csv").open() as file:
    for row in sorted(csv.DictReader(file), key=lambda r: r["pl_name"]):
        if not re.fullmatch(r"HIP [0-9]+", row["hip_name"]):
            continue
        hip = int(row["hip_name"].removeprefix("HIP "))
        if hip not in indices:
            continue
        index = indices[hip]
        system = systems.setdefault(
            hip,
            dict(
                hip=hip,
                index=index,
                name=row["hostname"],
                parallax=served[index][2],
                planets=[],
            ),
        )
        if system["name"] != row["hostname"]:
            raise ValueError("Check components of HIP " + str(hip))
        system["planets"].append(planet(row))

result = dict(
    systems=sorted(systems.values(), key=lambda s: s["name"].lower()),
)
Path("src/sources/exoplanetReferences.json").write_text(
    json.dumps(list(references), ensure_ascii=False) + "\n"
)
print(len(systems), sum(len(s["planets"]) for s in systems.values()), len(references))
Path("src/data/exoplanets.json").write_text(
    json.dumps(result, ensure_ascii=False, allow_nan=False) + "\n"
)
