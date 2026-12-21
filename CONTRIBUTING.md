# Contributing

histeclipse is a non-commercial explorer of the Earth's and the sky's history, built on other people's research. Corrections, sources and questions from people who know a field are as welcome as code. This page has two parts: one for researchers and readers, one for developers.

## For researchers and readers

You do not need to read or write code to help.

### Correct a date, a place or a claim

Open an issue with the form **A date, place or claim is wrong**. A good correction says:

- what the site shows, and where (a link to the view helps: the address bar keeps what you see);
- what you think is right instead;
- the paper or record that says so, with its DOI or a link;
- whether others disagree, and who.

### Propose or update a source

Open an issue with the form **Add or update a source**. Give the authors, the year, where it was published, a DOI or official link, and its licence if you know it. If it is a dataset, say what in it the site could show.

### Ask for a dataset

Open an issue with the form **A dataset I would like to see**. Say what you would use it for; that decides how it is shown.

### How the site treats evidence

These rules decide what goes on the site, and how:

- **Every source is credited in full**: its authors, year, venue, an official link (the DOI where there is one) and its licence, or "none stated". The registry of sources (`src/sources/sources.json`) is the one record, and every data file names the sources it is made from.
- **Where sources disagree, the site shows each view.** Each view is attributed and put side by side, the disagreement is said plainly, and the reader chooses. The site does not settle a dispute by picking one reading.
- **What is computed is kept apart from what is interpreted.** Positions of the Sun and Moon are computed; which eclipse a record means, or when a kingdom fell, is sourced and attributed.
- **Contested topics carry more evidence, not less.** On human origins (finds, species, routes, interbreeding), each claim rests on several independent peer-reviewed studies, with the evidence against it beside them, each checked against at least its abstract.
- **Nothing is shown uncited.** A sentence without a source is dropped, not guessed.
- **The site is non-commercial.** Where a licence is in doubt, its data is treated as for non-commercial use, with credit.

### Using the data

Every dataset the site serves is listed, with its terms, at [/data/](https://histeclipse.limits.world/data/). [`docs/data.md`](docs/data.md) shows how to read the files, and [`examples/read_data.py`](examples/read_data.py) does it in a short script. Credit the sources each file names.

## For developers

Read the [README](README.md) for setting up: Node.js and pnpm for the site, uv for the data pipeline.

- **Run what CI runs before you push.** `pnpm check` runs everything for the site. In `data-pipeline/`, run `uv run ruff format . && uv run ruff check . && uv run mypy && uv run basedpyright && uv run pytest`.
- **Keep pull requests small and focused.** If you need "and" to describe one, it is probably two. Link the issue it works on.
- **Tests come with the change.** Coverage is held at 95% on both sides.
- **Budget new data and images.** Follow the [publishing guide](docs/scientific-providers.md#choosing-where-data-lives) before adding a large or growing dataset. Include the change in published bytes and remaining space in your PR. Consider an independent release for additions over 10 MB, even when split across many files.
- **Data files have contracts.** A change to a served file's shape needs a line in `public/schemas/changes.json`, and its version rises when the change could break a reader. The rule is in [`docs/data-contracts.md`](docs/data-contracts.md), and `UPDATE_CONTRACTS=1 pnpm exec vitest run src/dataContracts.test.ts` tells you what changed.
- **A new source comes with its registry entry** in the same pull request: authors, link, licence and a summary.
- **Dependencies are pinned**, and versions younger than seven days are refused. GitHub Actions are pinned to commit SHAs.

Writing in the code, the commits and the site is plain and direct: short sentences, the actor named, no jargon where a plain word will do.
