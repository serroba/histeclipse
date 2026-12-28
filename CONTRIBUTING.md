# Contributing

histeclipse is a non-commercial explorer of the Earth's and the sky's history, built on other people's research. Corrections, sources and questions from people who know a field are as welcome as code. This page has two parts: one for researchers and readers, one for developers.

## For researchers and readers

You do not need to read or write code to help.

### Suggest a feature

[Suggest a feature](https://github.com/serroba/histeclipse/issues/new?template=feature.yml) by telling us what you'd like to do and why. If you know a paper, dataset or report behind the idea, include a DOI link or official URL and say what it supports. If researchers disagree, links to other interpretations help too. You can start with a question even if you haven't found a source yet.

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
- **Scientific claims need support in the field.** Prefer peer-reviewed papers in established journals. Official datasets, catalogues and assessments from recognised scientific institutions and research collaborations are welcome too. Check that the source supports the claim you make.
- **Where credible sources disagree, the site shows their views side by side.** Name who argues for each hypothesis and what evidence supports or challenges it. Say when the evidence favours one view and where uncertainty remains. Readers can weigh the evidence themselves.
- **What is computed is kept apart from what is interpreted.** Positions of the Sun and Moon are computed; which eclipse a record means, or when a kingdom fell, is sourced and attributed.
- **Contested topics carry more evidence, not less.** On human origins (finds, species, routes, interbreeding), each claim rests on several independent peer-reviewed studies, with the evidence against it beside them, each checked against at least its abstract.
- **Nothing is shown uncited.** A sentence without a source is dropped, not guessed.
- **The site is non-commercial.** Check the exact product, revision, period and redistribution terms before publishing a dataset or derived images. Non-commercial use and credit alone do not establish permission. See the [IAP review](docs/scientific-providers.md#iap-redistribution-review).

### Using the data

Every dataset the site serves is listed, with its terms, at [/data/](https://histeclipse.limits.world/data/). [`docs/data.md`](docs/data.md) shows how to read the files, and [`examples/read_data.py`](examples/read_data.py) does it in a short script. Credit the sources each file names.

## For developers

Read the [README](README.md) for setting up: Node.js and pnpm for the site, uv for the data pipeline.

- **Run what CI runs before you push.** `pnpm check` runs everything for the site. In `data-pipeline/`, run `uv run ruff format . && uv run ruff check . && uv run mypy && uv run basedpyright && uv run pytest`.
- **Keep pull requests small and focused.** If you need "and" to describe one, it is probably two. Link the issue it works on.
- **Tests come with the change.** Coverage is held at 95% on both sides.
- **Measure changes to costly calculations.** When a numerical routine, worker boundary, data
  layout or cache changes, take [paired local profiles](e2e/perf/README.md#keeping-comparable-profiles)
  for the affected journey. Summarise the result or evidence gap in the PR's testing notes.
  Skip profiling unrelated edits.
- **Review the whole journey for a UX change.** Follow the [experience baseline](docs/experience.md)
  on a phone. In the PR's testing notes, name the route, what the reader can see change and how
  they get back. For layout changes include the viewport, panel position and before/after space.
- **Run browser regressions locally.** Follow the [nightly browser guide](e2e/README.md#nightly-browser-suite). Tag a test `@live` only for behavior that requires the deployed site.
- **Check bandwidth.** Follow the [transfer guide](docs/scientific-providers.md#bandwidth-monitoring) for daily browser samples, observed demand and the 30-day forecast. Include the affected project, coverage and typical and heavy use in data PRs.
- **Budget new data and images.** Follow the [publishing guide](docs/scientific-providers.md#choosing-where-data-lives) for every new dataset. Recommend where each part belongs and confirm any open choice with the maintainer before importing. Keep navigation and common reads here, use the matching GitHub Pages provider for optional detail, and include expected requests, monthly transfer, rights and fallback. Keep paid services off unless explicitly approved with a spending limit. Check the [Pages storage report](docs/scientific-providers.md#reading-the-pr-storage-report) in the Visual comparison summary. Explain significant changes and remaining space in the PR. Consider an independent release for additions over 10 MB, even when split across many files.
- **Data files have contracts.** A change to a served file's shape needs a line in `public/schemas/changes.json`, and its version rises when the change could break a reader. The rule is in [`docs/data-contracts.md`](docs/data-contracts.md), and `UPDATE_CONTRACTS=1 pnpm exec vitest run src/dataContracts.test.ts` tells you what changed.
- **Register new sources in the same pull request.** Add the link and licence to [sources.json](src/sources/sources.json), the full reference and summary to [citations.json](src/sources/citations.json) and, if there is no DOI, the reason to [noDoi.json](src/sources/noDoi.json).
- **A changed text needs nothing more for search.** The build writes `public/data/passages.json` and its vectors, and git ignores them. On a branch from before [#2308](https://github.com/serroba/histeclipse/issues/2308) they conflict once with `main`: settle it with `git rm public/data/passages.json public/data/passage-vectors.json public/data/passage-vectors.bin`.
- **A newly cited paper needs its authors**, so that search finds it by any of them. The pre-push hook adds them and stops the push until you commit the two files it names. Run `pnpm papers` to do it sooner, or to settle a merge conflict in `public/data/papers.json`. `pnpm install` turns the hook on; CI makes the same check.
- **Dependencies are pinned**, and versions younger than seven days are refused. GitHub Actions are pinned to commit SHAs.

Writing in the code, the commits and the site is plain and direct: short sentences, the actor named, no jargon where a plain word will do.

### Scientific references in pull requests

If you're an external contributor adding or enhancing a feature that presents science, **link the evidence in the PR body**. This includes what a map, chart or animation suggests, even when the underlying data stays the same. You can skip this section for purely technical changes.

Use a DOI link or the official source page. A sentence per source can be enough. Say which part of the feature it supports and flag any assumptions you made. You can reuse sources the site already cites.

Here's how you could describe the [Snowball Earth card](src/features/snowball/evidence.ts).

> [Prave et al. (2016)](https://doi.org/10.1130/G38089.1) interpret ash beds in Namibia as evidence that the sea was open at times. The card also shows how ash could have fallen on ice and washed through to the sea, as [Hoffman et al. (2017)](https://doi.org/10.1126/sciadv.1600983) propose.

If you're unsure how far a source supports a claim, [open a source issue](https://github.com/serroba/histeclipse/issues/new?template=source.yml) with the link and your question. You can start there before writing any code.
