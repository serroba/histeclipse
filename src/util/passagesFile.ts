/// <reference types="node" />
/**
 * The passages file as the tests read it. It is written before they run (`vitest.search.ts`) and
 * git ignores it (#2308), so it is read here rather than imported: the types and the linter are
 * then checked without it.
 */

import { readFileSync } from 'node:fs';

export function passagesFile(): { readonly passages: readonly { readonly id: string }[] } {
  return JSON.parse(readFileSync('public/data/passages.json', 'utf8')) as {
    passages: { id: string }[];
  };
}
