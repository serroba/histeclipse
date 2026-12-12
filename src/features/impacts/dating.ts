/**
 * How a crater was dated (#1485). The Impact Earth Database gives each crater's age but not how
 * it was found, so a crater says "not stated" unless it is in dating.json: the large and famous
 * ones, each with the paper its age comes from, its method as that paper's abstract or title
 * gives it, and the paper's age the database's own.
 */

import { knownMethods } from '../../sources/datingMethods';
import type { Dating } from '../../ui/datingSteps';
import datingJson from './dating.json' with { type: 'json' };

interface CraterDating {
  readonly methods: readonly string[];
  readonly paper: { readonly label: string; readonly doi: string };
}

// Content in dating.json; dating.test.ts holds each to a crater in the file and a known method.
export const CRATER_DATING = datingJson as Readonly<Record<string, CraterDating>>;

/** A crater's dating: by its paper, where it has one here; else not stated. */
export function craterDating(name: string): Dating {
  const known = Object.hasOwn(CRATER_DATING, name) ? CRATER_DATING[name] : undefined;
  return {
    each: [known === undefined ? ['unknown'] : knownMethods(known.methods)],
    of: () => 'This crater',
    ...(known === undefined
      ? {}
      : { paper: { label: known.paper.label, href: `https://doi.org/${known.paper.doi}` } }),
  };
}
