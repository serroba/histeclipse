# Data contracts

Every data file the site serves has a contract: a JSON Schema that says what its fields are, their types and ranges, and what each means. This page is the rule for changing one. How to read the files, tables and images alike, is [`data.md`](data.md).

## Where they are

- `/schemas/index.json` lists the contracts and the files each one holds. A set split into many files (a century, a tile, a frame) names how its files are named and a sample of them.
- `/schemas/<id>.schema.json` is one contract, JSON Schema draft 7. Each field carries a description.
- `/schemas/changes.json` is the changelog: one line for each change of shape, oldest first.
- `/data/catalog.json` names the contract of each file it lists.

The contracts are written from the app's own schemas (`src/dataContracts.test.ts`), so they cannot drift from what the app reads. The pipeline's tests check the files it writes against them.

## What a reader may rely on

Every file states `schemaVersion`. A file split into many files goes by the version of its index (`lunar/index.json` for a century of lunar eclipses).

A reader written for a version keeps working for as long as that version holds, provided it **ignores fields it does not know**. New fields arrive without notice.

## Additive or breaking

A change is **additive** when every file it allows could have been read by a reader of the old shape:

- a new field, required or optional;
- a narrower range, a shorter list of choices, a tighter pattern;
- a new column at the end of a positional row.

An additive change keeps `schemaVersion`.

A change is **breaking** when a reader of the old shape may trip on it:

- a field removed or renamed, or newly optional;
- a wider type, a looser bound, a new choice, or `null` newly allowed;
- a pattern, format or fixed value changed;
- fewer columns in a positional row, or a row that is no longer positional;
- a change of meaning with no change of shape: other units, another baseline, another packing in an image's channels.

A breaking change raises `schemaVersion` by one.

## Making a change

1. Change the schema in the app, and the pipeline's writer if one makes the file.
2. Run `UPDATE_CONTRACTS=1 pnpm exec vitest run src/dataContracts.test.ts`. It rewrites the published contract.
3. If the shape changed, the test says so, and whether the change is breaking, field by field. Add a line to `public/schemas/changes.json`: the contract's id, the date, the version the files now carry, `additive` or `breaking`, and what changed in a sentence.
4. Run the update again. It records the new shape in `src/data/contractShapes/`, and the test passes.

The test tells the kinds apart from the shapes. It cannot see a change of meaning; for one, add a `breaking` line and raise the version by hand.

## What is checked

- Every served file holds to its contract, in the app's tests and, with an independent validator, in the pipeline's.
- A contract and its published JSON Schema never differ.
- A change of shape without a line in the changelog fails. A breaking change that keeps its version fails. An additive one that raises it fails.
- A new data file without a contract fails.

The record of changes starts on 2026-11-29, when the contracts were first published.
