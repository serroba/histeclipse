"""Check that the live site serves every built asset as the build wrote it (#1771).

After the deploy for #1769 the edge answered a brand-new stylesheet with an empty 200 for about
ten minutes. The purge step never touches new fingerprinted files, and they are cached for a year
as immutable, so a visitor who got the empty copy kept a page without CSS. This asks the live site
for each file under assets/ uncompressed and compares its length and SHA-256 with the build. Any
that differ are purged by URL, and asked again after a pause, a few times. Whatever still differs
fails the job, named with the bytes served and expected.

Usage:
  live_assets.py manifest DIST > built-assets.txt
  live_assets.py check built-assets.txt --host HOST [--zone ZONE] [--dry-run]

The manifest lists one built file per line: SHA-256, byte length and path under the site's root.
`check` purges with the token in CLOUDFLARE_API_TOKEN (Cache Purge on the zone), and only URLs it
builds itself from --host and the manifest's assets/ paths. With --dry-run it only reports.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Callable, Iterable

# 196 files and ~40 MB on 2026-12-17: one pass takes seconds with this many at once.
WORKERS = 16
# Pauses after each purge before asking again: about 2.5 minutes in all, only when something differs.
BACKOFF = (20, 40, 80)
# Cloudflare's free plan takes at most 100 URLs per purge request.
PURGE_BATCH = 100
USER_AGENT = "histeclipse-live-test"


@dataclass(frozen=True)
class Built:
    sha256: str
    size: int


@dataclass(frozen=True)
class Served:
    status: int
    size: int
    sha256: str
    error: str = ""


def manifest(dist: Path) -> str:
    """List every file under DIST/assets with its SHA-256 and length, sorted by path."""
    lines = []
    for file in sorted((dist / "assets").rglob("*")):
        if file.is_file():
            body = file.read_bytes()
            path = file.relative_to(dist).as_posix()
            lines.append(f"{hashlib.sha256(body).hexdigest()} {len(body)} {path}")
    return "".join(line + "\n" for line in lines)


def read_manifest(text: str) -> dict[str, Built]:
    """Read a manifest; refuse a path outside assets/, so purges stay on the site's own files."""
    built: dict[str, Built] = {}
    for line in text.splitlines():
        if not line.strip():
            continue
        sha256, size, path = line.split(" ", 2)
        if not path.startswith("assets/") or ".." in path.split("/") or "?" in path or "#" in path:
            raise ValueError(f"not a built asset: {path!r}")
        built[path] = Built(sha256, int(size))
    return built


def differs(built: Built, served: Served) -> str | None:
    """Say how a served file differs from the build, or None when it is the same bytes."""
    if served.error:
        return f"failed ({served.error}), expected {built.size} bytes"
    if served.status != 200:
        return f"HTTP {served.status}, expected {built.size} bytes"
    if served.size == 0 and built.size:
        return f"served 0 bytes (empty), expected {built.size}"
    if served.size != built.size:
        return f"served {served.size} bytes, expected {built.size}"
    if served.sha256 != built.sha256:
        return f"served {served.size} bytes with a different SHA-256, expected the build's"
    return None


def compare(
    built: dict[str, Built], paths: Iterable[str], ask: Callable[[str], Served]
) -> dict[str, str]:
    """Ask for each path at once (WORKERS at a time); map each that differs to how."""
    paths = list(paths)
    with ThreadPoolExecutor(WORKERS) as pool:
        answers = pool.map(ask, paths)
        found = {path: differs(built[path], served) for path, served in zip(paths, answers)}
    return {path: why for path, why in found.items() if why}


def check(
    built: dict[str, Built],
    ask: Callable[[str], Served],
    purge: Callable[[list[str]], None] | None,
    sleep: Callable[[float], None] = time.sleep,
    backoff: Iterable[float] = BACKOFF,
) -> dict[str, str]:
    """Compare every file; purge and ask again what differs, after each pause in BACKOFF.

    Without `purge` (a dry run) it compares once. Returns what still differs at the end.
    """
    wrong = compare(built, built, ask)
    if purge is None:
        return wrong
    for pause in backoff:
        if not wrong:
            break
        for path, why in sorted(wrong.items()):
            print(f"{path}: {why}; purging and asking again in {pause:g} s")
        purge(sorted(wrong))
        sleep(pause)
        wrong = compare(built, wrong, ask)
    return wrong


def fetch(host: str, path: str) -> Served:
    """Ask the live site for one file uncompressed, over IPv4, as the live tests do."""
    try:
        done = subprocess.run(
            ["curl", "-4", "-sS", "--max-time", "180", "-H", "Accept-Encoding: identity",
             "-A", USER_AGENT, "-o", "-", "-w", "%{http_code}", f"https://{host}/{path}"],
            capture_output=True, check=False, timeout=200,
        )
    except subprocess.TimeoutExpired:
        return Served(0, 0, "", "timed out")
    if done.returncode:
        return Served(0, 0, "", done.stderr.decode(errors="replace").strip() or f"curl {done.returncode}")
    # curl writes the body, then the status code (three digits) after it.
    body, status = done.stdout[:-3], int(done.stdout[-3:])
    return Served(status, len(body), hashlib.sha256(body).hexdigest())


def purge_urls(host: str, zone: str, token: str, paths: list[str]) -> None:
    """Purge these paths on HOST through Cloudflare's API, as deploy.yml's purge step does.

    The token goes to curl on its standard input, not on its command line.
    """
    urls = [f"https://{host}/{path}" for path in paths]
    for start in range(0, len(urls), PURGE_BATCH):
        done = subprocess.run(
            ["curl", "-4", "-fsS", "-X", "POST",
             f"https://api.cloudflare.com/client/v4/zones/{zone}/purge_cache",
             "-H", "@-", "-H", "Content-Type: application/json",
             "--data", json.dumps({"files": urls[start:start + PURGE_BATCH]})],
            input=f"Authorization: Bearer {token}\n".encode(), capture_output=True, check=False,
            timeout=60,
        )
        if done.returncode or b'"success":true' not in done.stdout:
            raise RuntimeError(f"purge failed: {done.stderr.decode(errors='replace').strip()}")
    print(f"Purged {len(urls)} URLs")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    make = commands.add_parser("manifest")
    make.add_argument("dist", type=Path)
    run = commands.add_parser("check")
    run.add_argument("manifest")
    run.add_argument("--host", required=True)
    run.add_argument("--zone")
    run.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    if args.command == "manifest":
        sys.stdout.write(manifest(args.dist))
        return 0

    with open(args.manifest, encoding="utf-8") as listing:
        built = read_manifest(listing.read())
    purge = None
    if not args.dry_run:
        token = os.environ.get("CLOUDFLARE_API_TOKEN", "")
        if not args.zone or not token:
            parser.error("check needs --zone and CLOUDFLARE_API_TOKEN, or --dry-run")
        purge = lambda paths: purge_urls(args.host, args.zone, token, paths)  # noqa: E731
    started = time.monotonic()
    wrong = check(built, lambda path: fetch(args.host, path), purge)
    for path, why in sorted(wrong.items()):
        print(f"::error::{path}: {why}")
    print(f"Asked for {len(built)} assets in {time.monotonic() - started:.0f} s: {len(wrong)} differ")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
