"""Fetch selected files from the ETH hurs archives with HTTP ranges."""

import io
import re
import time
import urllib.request
import zipfile
import zlib
from collections import defaultdict
from pathlib import Path
from urllib.error import HTTPError

CACHE = Path("data-pipeline/.cache/rain2054/fire")
ARCHIVES = {
    "fwils": (
        "afeb285b-61cf-41de-88c2-69d3cfcd3322",
        932989460,
        "df73c00f833d14cf1d4b6e1216354a88",
    ),
    "fwixd": (
        "21ebf431-5c20-4a85-82c6-bb96df91daaa",
        1222179819,
        "6d4d066589519f78ed6f31c7b457ee29",
    ),
}
RUNS = ("historical", "ssp119", "ssp126", "ssp245", "ssp370", "ssp585")


def request(metric, start, length):
    uid, size, etag = ARCHIVES[metric]
    url = f"https://www.research-collection.ethz.ch/server/api/core/bitstreams/{uid}/content"
    end = start + length - 1
    req = urllib.request.Request(url, headers={"Range": f"bytes={start}-{end}"})
    with urllib.request.urlopen(req, timeout=120) as r:
        if (
            r.status != 206
            or r.headers["Content-Range"] != f"bytes {start}-{end}/{size}"
            or r.headers["ETag"].strip('"') != etag
        ):
            raise ValueError("Unexpected ETH release or range")
        return r.read()


def read(metric, start, length):
    """Pace requests to the repository and honor throttling on a cold rebuild."""
    for attempt in range(4):
        time.sleep(1.2)
        try:
            return request(metric, start, length)
        except HTTPError as err:
            if err.code != 429 or attempt == 3:
                raise
            delay = err.headers.get("Retry-After", "60")
            time.sleep(int(delay) if delay.isdigit() else 60)


def members(metric):
    size = ARCHIVES[metric][1]
    path = CACHE / (metric + ".toc")
    if not path.exists():
        path.write_bytes(read(metric, size - 400000, 400000))
    toc = path.read_bytes()
    files = zipfile.ZipFile(io.BytesIO(toc)).infolist()
    models = defaultdict(lambda: defaultdict(dict))
    for f in files:
        var, _, model, exp, member, grid = f.filename.split("_")
        if exp not in RUNS:
            continue
        if (
            var != metric
            or grid != "g025.nc"
            or f.compress_type != zipfile.ZIP_DEFLATED
        ):
            raise ValueError(f.filename)
        f.header_offset += size - len(toc)
        models[model][member][exp] = f
    for runs in models.values():
        # Most matched pathways, then lowest numeric realization, initialization, physics and forcing.
        matched = [m for m in runs if "historical" in runs[m] and len(runs[m]) > 1]
        if matched:
            chosen = min(
                matched, key=lambda m: (-len(runs[m]), *map(int, re.findall(r"\d+", m)))
            )
            yield from runs[chosen].values()


def fetch(f):
    metric = f.filename.split("_")[0]
    local = CACHE / f.filename
    if not local.exists():
        # Local headers here have no extra field. Central directory entries do.
        start = 30 + len(f.filename)
        block = read(metric, f.header_offset, start + f.compress_size)
        if block[30:start] != f.filename.encode() or block[28:30] != bytes(2):
            raise ValueError("Unexpected ZIP layout")
        data = zlib.decompress(block[start:], -15)
        if len(data) != f.file_size or zlib.crc32(data) != f.CRC:
            raise ValueError(f.filename)
        local.write_bytes(data)
    return local


def inputs():
    CACHE.mkdir(parents=True, exist_ok=True)
    return [fetch(f) for m in ARCHIVES for f in members(m)]
