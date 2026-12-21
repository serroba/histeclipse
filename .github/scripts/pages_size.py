"""Report and limit the full, uncompressed site before uploading to GitHub Pages (#1894)."""

import argparse
import shutil
from pages_report import compare, label, measure
from pathlib import Path

# The viewer crossed below 800 MB after moving fine relief to Earth (#1996).
WARNING = 700_000_000
BUDGET = 800_000_000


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


def check(dist: Path, budget: int = BUDGET, base: Path | None = None) -> int:
    site = measure(dist)
    total = site.total
    if base is not None:
        same = base.resolve() == dist.resolve()
        compare(site if same else measure(base), site, budget, warning=WARNING, same_inputs=same)
    print(f"{dist} contains {site.count:,} files and {total:,} bytes (budget {budget:,} bytes).")
    for folder, size in site.folders.most_common(5):
        print(f"  {label(folder)}: {size:,} bytes")
    if not site.count:
        print("::error::No files found in the Pages build.")
        return 1
    if total > budget:
        print(f"::error::Pages build exceeds the site budget by {total - budget:,} bytes.")
        return 1
    if total > WARNING and base is None:
        print(f"::warning::Pages build exceeds the {WARNING:,} byte warning level.")
    print(f"Pages budget remaining: {budget - total:,} bytes.")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dist", type=Path)
    parser.add_argument("--move-maps-to", type=Path, help="New directory for debug maps after check:bodies")
    parser.add_argument("--base", type=Path, help="Base build, or the same directory for unchanged inputs")
    args = parser.parse_args()
    if args.move_maps_to:
        move_maps(args.dist, args.move_maps_to)
        if args.base and args.base.resolve() != args.dist.resolve():
            move_maps(args.base, args.move_maps_to / "base")
    raise SystemExit(check(args.dist, base=args.base))
