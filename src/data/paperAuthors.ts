/**
 * Who wrote each paper the site cites (`public/data/papers.json`), written by the pipeline's
 * `paper-authors` command from Crossref's and DataCite's records, so that search finds a study by
 * any of its authors, not only the one or two its short name gives.
 *
 * A name is a way to look something up, not proof of who someone is: two people of one name are
 * one here.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const text = v.pipe(v.string(), v.minLength(1));
const index = v.pipe(v.number(), v.integer(), v.minValue(0));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const PaperAuthorsSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    /** Each author, by surname: "White, Tim D."; an organisation by its name alone. */
    people: v.array(text),
    papers: v.array(
      v.strictObject({
        doi: v.pipe(v.string(), v.regex(/^10\.\d{4,9}\/\S+$/)),
        /** As the site names a study, by its first authors and its year. */
        name: text,
        /** Empty where its record gives none, as the journal is. */
        title: v.string(),
        journal: v.string(),
        year: v.nullable(v.pipe(v.number(), v.integer())),
        /** Its authors in their order, each by its place in `people`. */
        authors: v.array(index),
        /** The passages (`passages.json`) that lead to where the site cites it, by id. */
        shown: v.array(text),
      }),
    ),
  }),
  v.check(
    (data) =>
      data.papers.every((paper) => paper.authors.every((author) => author < data.people.length)),
    'every author is among the people',
  ),
);
export type PaperAuthors = v.InferOutput<typeof PaperAuthorsSchema>;

export async function loadPaperAuthors(url: string, fetchJson: Fetch): Promise<PaperAuthors> {
  return getJson(fetchJson, url, PaperAuthorsSchema);
}

/** A name as it is said: "White, Tim D." is Tim D. White. */
export function spokenName(name: string): string {
  const comma = name.indexOf(', ');
  return comma < 0 ? name : `${name.slice(comma + 2)} ${name.slice(0, comma)}`;
}
