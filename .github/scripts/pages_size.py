"""Report and limit the full, uncompressed site before uploading to GitHub Pages (#1894)."""

import sys
from pathlib import Path

# Leave 10 MB below the published site limit, including data, models and source maps.
# https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
BUDGET = 990_000_000


def check(dist: Path, budget: int = BUDGET) -> int:
    count = total = 0
    for path in dist.rglob("*"):
        if path.is_file():
            count += 1
            total += path.stat().st_size
    print(f"{dist} contains {count:,} files and {total:,} bytes (budget {budget:,} bytes).")
    if not count:
        print("::error::No files found in the Pages build.")
        return 1
    if total > budget:
        print(f"::error::Pages build exceeds the site budget by {total - budget:,} bytes.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(check(Path(sys.argv[1])))
