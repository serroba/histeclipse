#!/bin/sh
# Write who wrote each paper the site cites, for search: `pnpm papers`, and .githooks/pre-push.
# It needs Python alone, none of the pipeline's packages, so a fresh checkout can run it.
cd "$(dirname "$0")/../data-pipeline" || exit 1
PYTHONPATH=src exec uv run --quiet --no-project python -m histeclipse_pipeline.paper_authors "$@"
