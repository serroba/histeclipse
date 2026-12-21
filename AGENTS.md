# Notes for coding agents

This file is for AI coding agents working on histeclipse. The developer rules in [CONTRIBUTING.md](CONTRIBUTING.md) apply to you too: run what CI runs before you push, keep pull requests small, and bring tests with the change.

## Before adding data or images

Read [the publishing guide](docs/scientific-providers.md#choosing-where-data-lives) and [#1996](https://github.com/serroba/histeclipse/issues/1996). Measure the change to the published site and report remaining bytes in the PR. Review additions over 10 MB and growing collections for independent publication before committing binaries. Keep raw inputs in the archive and ordinary Earth startup independent of remote providers.

Run `pnpm check:bodies` before moving the build's debug maps. Use the [Pages size check](docs/scientific-providers.md#measuring-the-published-site) on the actual upload. Keep the budget in place when a change exceeds it.

## Pull requests

Open every pull request so that it merges itself once it is ready, and stay with it until it merges or is closed.

- **Before you push**, run `pnpm check`, commit, and check that `git status --short` prints nothing.
- **Turn on auto-merge when you open it**: `gh pr merge <number> --auto --squash`. `main` needs the "CI OK" check to pass and every review thread to be resolved. It needs no approving review, and the branch need not be up to date with `main`. Never merge with `--admin`.
- **Watch it to the end, and fix what blocks it**: failing checks, conflicts with `main`, and review comments. Don't leave a failed run for someone else to find.
- **Answer every review comment.** Fix it, push, then resolve its thread. If you disagree, reply with your reason and leave the thread open for the maintainer. Never resolve a thread you haven't addressed.
- **A stack of pull requests**, each based on the branch below it, lands with merge commits, not squash. Turn auto-merge on only for the lowest one: a higher one would merge into its parent's branch instead of `main`. When the lowest merges, GitHub moves the next one onto `main`; turn its auto-merge on then, with `gh pr merge <number> --auto --merge`.
