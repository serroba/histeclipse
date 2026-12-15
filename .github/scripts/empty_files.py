"""Find built files the live site answers with an empty body (#1775).

On 2026-12-14 GitHub Pages answered some built files with HTTP 200 and no body when asked with
`Accept-Encoding: gzip` only, which is how Cloudflare asks it. Cloudflare cached the empty files,
and the site was a white page. This asks for each built file that should not be empty, as
Cloudflare does, from GitHub's origin and through the edge, and lists those that come back empty
or fail.

Usage: empty_files.py BUILT_FILES --host HOST [--origin IP] [--edge-only] [--output OUT] [--strict]

BUILT_FILES lists one path per line (relative to the site's root), as the build wrote them with a
size above zero. Writes `origin=`, `edge=` and `empty=true|false` (any of the two) to the output file, and with --strict exits 1 when any
file is empty.
"""

from __future__ import annotations

import argparse
import http.client
import socket
import ssl
import sys
from concurrent.futures import ThreadPoolExecutor
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Callable, Iterable

# GitHub Pages' first address: the origin, asked past Cloudflare as deploy.yml already does.
GITHUB_PAGES = "185.199.108.153"
WORKERS = 8


class _Origin(http.client.HTTPSConnection):
    """An HTTPS connection to one address, sending the site's name (SNI and Host)."""

    def __init__(self, host: str, address: str) -> None:
        super().__init__(host, timeout=30, context=ssl.create_default_context())
        self._address = address

    def connect(self) -> None:
        sock = socket.create_connection((self._address, 443), self.timeout)
        self.sock = self._context.wrap_socket(sock, server_hostname=self.host)  # type: ignore[attr-defined]


def fetch(host: str, path: str, address: str | None) -> tuple[int, int]:
    """Ask for one file as Cloudflare does (gzip only); say its status and body length."""
    conn = _Origin(host, address) if address else http.client.HTTPSConnection(host, timeout=30)
    try:
        conn.request("GET", "/" + path, headers={"Accept-Encoding": "gzip"})
        answer = conn.getresponse()
        return answer.status, len(answer.read())
    finally:
        conn.close()


def built(listing: str) -> list[str]:
    """Read the built files' paths, one per line, without blanks or a leading slash."""
    return sorted({line.strip().lstrip("/") for line in listing.splitlines() if line.strip()})


def empty(
    paths: Iterable[str],
    where: dict[str, str | None],
    ask: Callable[[str, str | None], tuple[int, int]],
) -> list[str]:
    """Say each path that some place answers with no body or an error, as 'place: path (why)'."""
    jobs = [(name, address, path) for name, address in where.items() for path in paths]

    def one(job: tuple[str, str | None, str]) -> str | None:
        name, address, path = job
        try:
            status, length = ask(path, address)
        except (OSError, http.client.HTTPException) as error:
            return f"{name}: {path} ({error})"
        if status != 200:
            return f"{name}: {path} (HTTP {status})"
        return f"{name}: {path} (empty)" if length == 0 else None

    with ThreadPoolExecutor(WORKERS) as pool:
        return [found for found in pool.map(one, jobs) if found]


def main(argv: list[str] | None = None) -> int:
    """Check the built files at the origin and the edge; write the result for the workflow."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("files")
    parser.add_argument("--host", required=True)
    parser.add_argument("--origin", default=GITHUB_PAGES)
    parser.add_argument("--output")
    parser.add_argument("--strict", action="store_true")
    parser.add_argument("--edge-only", action="store_true")
    args = parser.parse_args(argv)
    with open(args.files, encoding="utf-8") as listing:
        paths = built(listing.read())
    where: dict[str, str | None] = {"edge": None} if args.edge_only else {}
    if not args.edge_only:
        where = {"origin": args.origin, "edge": None}
    found = empty(paths, where, lambda path, address: fetch(args.host, path, address))
    for line in found:
        print(f"::error::{line}")
    print(f"Asked for {len(paths)} files at {' and '.join(where)}: {len(found)} empty or failed")
    if args.output:
        with open(args.output, "a", encoding="utf-8") as out:
            for name in [*where, "empty"]:
                hit = any(line.startswith(f"{name}: ") for line in found) or (
                    name == "empty" and bool(found)
                )
                out.write(f"{name}={'true' if hit else 'false'}\n")
    return 1 if found and args.strict else 0


if __name__ == "__main__":
    sys.exit(main())
