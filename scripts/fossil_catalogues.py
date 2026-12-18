"""Build the New York and London fossil browser snapshots from public GBIF records.

Run python3 scripts/fossil_catalogues.py from the repository root. Cache each
response separately so an interrupted fetch can resume. Remove the cache to
refresh all pages at the same time. No images or precise localities are copied.
"""

import hashlib
import json
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

CACHE = Path("data-pipeline/.cache/fossil-catalogues")
DATA = Path("public/data")
SOURCES = {
    "7e380070-f762-11e1-a439-00145eb45e9a": ("NHMUK", "publicdomain/zero/1.0"),
    "f8e14cc1-cd02-4882-87f7-c5744714b962": ("AMNH-FI", "publicdomain/zero/1.0"),
    "685a86cc-2cd8-4fd6-92b7-c3661dd43dad": ("AMNH-WIS", "licenses/by-nc/4.0"),
}


# Separate bounded result sets keep queries below GBIF's slow deep paging range.
# The two longitude intervals overlap at the boundary. Deduplicate by key.
WIS = "dataset_key=685a86cc-2cd8-4fd6-92b7-c3661dd43dad"
QUERIES = {
    "FI": "dataset_key=f8e14cc1-cd02-4882-87f7-c5744714b962",
    "West": WIS + "&decimal_longitude=-180,-104",
    "East": WIS + "&decimal_longitude=-104,180",
    "NC": WIS + "&has_coordinate=false",
    **{
        country: "institution_code=NHMUK&country=" + country
        for country in ["MN", "CN", "AU"]
    },
}


def page(region, offset):
    path = CACHE / f"gb{region}{offset}"
    if not path.exists():
        query = QUERIES[region]
        url = (
            "https://api.gbif.org/v1/occurrence/search?basis_of_record=FOSSIL_SPECIMEN"
            f"&{query}&limit=300&offset={offset}"
        )
        req = urllib.request.Request(
            url, headers={"User-Agent": "HistEclipse fossil catalogue"}
        )
        with urllib.request.urlopen(req, timeout=180) as response:
            result = json.load(response)
        path.write_text(json.dumps(result))
        time.sleep(0.3)
    return json.loads(path.read_text())


def pictures(row):
    images = []
    for media in row["media"]:
        if media["type"] != "StillImage" or not media.get("identifier"):
            continue
        licence = media.get("license", "").replace("http://", "https://").rstrip("/")
        author = media.get("creator") or media.get("rightsHolder")
        holder = media.get("rightsHolder")
        by = (
            author + " · " + holder
            if author and holder and holder != author
            else author
        )
        for kind in ["by", "by-nc-sa"]:
            if author and licence == f"https://creativecommons.org/licenses/{kind}/4.0":
                key = hashlib.md5(
                    media["identifier"].encode(), usedforsecurity=False
                ).hexdigest()
                images.append([key, by, kind])
    return images


def record(row):
    dataset, licence = SOURCES[row["datasetKey"]]
    if not row["license"].endswith("creativecommons.org/" + licence + "/legalcode"):
        raise ValueError(f"Review data licence for {row['key']}")
    area = ", ".join(filter(None, [row.get("stateProvince"), row.get("country")]))
    if row.get("countryCode") == "MN":
        # Some London labels name only the site. Keep the wider region,
        # including the historical spellings of Nemegt and Tugrugiin Shiree.
        # https://whc.unesco.org/en/tentativelists/5944/
        # https://www.amnh.org/explore/ology/ology-cards/027-ukhaa-tolgod
        locality = row.get("locality", "").lower()
        sites = (
            "gobi desert",
            "southern gobi",
            "flaming cliffs",
            "ukhaa tolgod",
            "tugrugeen shireeh",
            "nemegetu",
            "khulsan",
        )
        if any(site in locality for site in sites):
            area = "Gobi Desert, " + area
        elif "gobi-altai" in locality or "gobi altai" in locality:
            area = "Gobi Altai, " + area
    geology = " · ".join(
        filter(None, [row.get("formation"), row.get("earliestPeriodOrLowestSystem")])
    )
    name = (
        row.get("species")
        or row.get("genus")
        or row.get("family")
        or row.get("class")
        or "Fossil"
    )
    obj = row["occurrenceID"] if dataset == "NHMUK" else ""
    return [
        dataset,
        row["key"],
        row.get("catalogNumber", ""),
        name,
        row.get("genus", ""),
        area,
        geology,
        obj,
        pictures(row),
    ]


def build():
    CACHE.mkdir(parents=True, exist_ok=True)
    records = {}
    for region in QUERIES:
        count = page(region, 0)["count"]
        keys = set()
        for offset in range(0, count, 300):
            for row in page(region, offset)["results"]:
                keys.add(row["key"])
                records[row["key"]] = record(row)
        if len(keys) != count:
            raise ValueError(
                f"Incomplete {region} snapshot with {len(keys)} of {count} GBIF records"
            )
        print(region, len(keys), file=sys.stderr)
    # Include other London specimens already curated for the Life stories.
    stories = json.loads((DATA / "life-stories/museums.json").read_text())
    for genus, group in stories["names"].items():
        for item in group:
            if (
                item["holder"] != "Natural History Museum"
                or item["licence"] != "CC BY 4.0"
            ):
                continue
            key = int(item["record"].split("/")[-1])
            obj = item.get("source", "").removeprefix("https://data.nhm.ac.uk/object/")
            if "/" in obj:
                obj = ""
            image = [item["photo"].split("/")[-1], item["by"], "by"]
            area = item.get("foundCountry") or item.get("foundRegion") or ""
            records.setdefault(
                key,
                [
                    "NHMUK",
                    key,
                    item.get("catalogue") or "",
                    item["of"],
                    genus,
                    area,
                    "",
                    obj,
                    [image],
                ],
            )
    folder = DATA / "world-fossils"
    folder.mkdir(exist_ok=True)
    for name, rows in [
        ("illustrated", [r for r in records.values() if r[-1]]),
        ("catalogue", list(records.values())),
    ]:
        output = {
            "schemaVersion": 1,
            "sources": ["gbif"],
            "credit": "American Museum of Natural History and Natural History Museum, London via GBIF",
            "licence": "AMNH-WIS data CC BY-NC 4.0, other data CC0. Images credited individually under CC BY or CC BY-NC-SA 4.0.",
            "accessed": date.today().isoformat(),
            "changes": "Selected fields, GBIF taxonomy, regional location only. Images served by GBIF.",
            "records": rows,
        }
        (folder / (name + ".json")).write_text(
            json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n"
        )


if __name__ == "__main__":
    build()
