"""Report and limit the full, uncompressed site before uploading to GitHub Pages (#1894)."""

import argparse
import shutil
from collections import Counter
from pathlib import Path

# Leave 10 MB below the published site limit. Count every file left in dist.
# https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
BUDGET = 990_000_000


def move_maps(dist: Path, destination: Path) -> None:
    """Keep Vite's debug maps outside the upload, preserving the paths of their chunks."""
    if destination.resolve().is_relative_to(dist.resolve()):
        raise ValueError("Store source maps outside the Pages directory")
    maps = list((dist / "assets").rglob("*.js.map"))
    if not maps:
        raise ValueError("No JavaScript source maps found. Build with hidden source maps first.")
    destination.mkdir(parents=True, exist_ok=False)
    for path in maps:
        target = destination / path.relative_to(dist)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(path, target)
    print(f"Saved {len(maps):,} source maps in {destination}.")


def check(dist: Path, budget: int = BUDGET) -> int:
    count = total = 0
    folders = Counter()
    for path in dist.rglob("*"):
        if path.is_file():
            count += 1
            size = path.stat().st_size
            total += size
            relative = path.relative_to(dist)
            if len(relative.parts) > 1:
                folders[relative.parts[0]] += size
    print(f"{dist} contains {count:,} files and {total:,} bytes (budget {budget:,} bytes).")
    for folder, size in folders.most_common(5):
        print(f"  {folder}/: {size:,} bytes")
    if not count:
        print("::error::No files found in the Pages build.")
        return 1
    if total > budget:
        print(f"::error::Pages build exceeds the site budget by {total - budget:,} bytes.")
        return 1
    print(f"Pages budget remaining: {budget - total:,} bytes.")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dist", type=Path)
    parser.add_argument("--move-maps-to", type=Path, help="New directory for debug maps after check:bodies")
    args = parser.parse_args()
    if args.move_maps_to:
        move_maps(args.dist, args.move_maps_to)
    raise SystemExit(check(args.dist))
