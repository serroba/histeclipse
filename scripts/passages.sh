#!/bin/sh
# Rebuild what search reads, after any text on the site changes: `pnpm passages`. First the
# passages, from the texts; then the meaning of each one that is new or changed (a few seconds:
# the rest keep theirs). Both files hold one passage a line, so git merges them by itself, and
# running this after a merge that did clash sorts out either file, whatever it holds.
cd "$(dirname "$0")/.." || exit 1
pnpm exec vitest run src/features/texts/passages.build.test.ts -u || exit 1
cd data-pipeline || exit 1
exec uv run histeclipse-pipeline passage-vectors --out ../src/text/passageVectors.tsv
