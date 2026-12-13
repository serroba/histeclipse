/**
 * A claim's own words from its source (#1486, #1488): the quotation, the source it is from, and
 * how it was read, so a reader can tell a paper's full text from its abstract or only its title.
 */

import { SOURCES, type SourceId } from './registry';

/** How a quotation was read: the paper's full text, its abstract, or its title. */
export type Read = 'full text' | 'abstract' | 'title';

/** A source's own words, and how they were read. */
export interface Quoted {
  readonly source: SourceId;
  readonly quote: string;
  readonly read: Read;
}

export function readText(read: Read): string {
  return read === 'title' ? 'its title' : read === 'abstract' ? 'its abstract' : 'its text';
}

/** The words in quotation marks, then their source as a link and how they were read. */
export function quotedText({ source, quote, read }: Quoted): string {
  return `“${quote}” ([${SOURCES[source].name}](${source}), ${readText(read)})`;
}
