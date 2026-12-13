/**
 * The human-origins lists' texts (#1644): a study named in them is a link,
 * `[DiMaggio et al.](doi:10.1126/science.aaa1415)`, and so is the paper each line ends on.
 */

import * as v from 'valibot';

import { citeParts, plainText } from '../util/citeMarkup';

/** A text of 1 to `most` characters as it reads: its citations' links do not count. */
export const words = (
  most: number,
): v.SchemaWithPipe<
  readonly [
    v.StringSchema<undefined>,
    v.MinLengthAction<string, 1, undefined>,
    v.CheckAction<string, string>,
  ]
> =>
  v.pipe(
    v.string(),
    v.minLength(1),
    v.check(
      (text) => plainText(text).length <= most,
      `Expected at most ${String(most)} characters as read`,
    ),
  );

/**
 * A paper as the prose names it, linked to its DOI: `[DiMaggio et al. 2015, Science](doi:…)`.
 * A DOI the markup cannot hold (an unmatched bracket) leaves the name as it is: the card's
 * links still lead to it.
 */
export function citedSource(source: { readonly citation: string; readonly doi: string }): string {
  const marked = `[${source.citation}](doi:${source.doi})`;
  const parts = citeParts(marked);
  return parts.length === 1 && typeof parts[0] !== 'string' ? marked : source.citation;
}
