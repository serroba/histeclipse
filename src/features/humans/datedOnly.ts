/**
 * Which of Humans' finds show: every find, one species', those with DNA (#1047, #1059), and, with
 * one dating method picked, only those it dated (#1485). Pure.
 */

import type { HumanClaims, HumanSite, HumansShown } from '../../data/humanClaims';
import type { MethodId } from '../../sources/datingMethods';
import type { DeepNoteBlock } from '../../ui/deepChips';
import { datedByText } from '../datedOnly';

/** Whether a find shows, with every find, one species' or only those with DNA shown. */
export function shows(only: HumansShown, site: HumanSite): boolean {
  if (only === 'all') return true;
  return only === 'dna' ? site.hasDna === true : site.species === only;
}

/**
 * The finds at the moment that `method` dated, and a line saying only those show, how many it
 * dated in all, and a way back to every find (`show` with no method); with no method, all of
 * them and no line.
 */
export function onlyDatedFinds(
  claims: HumanClaims,
  sites: readonly HumanSite[],
  method: MethodId | null,
  show: (method: MethodId | null) => void,
): { readonly sites: readonly HumanSite[]; readonly note: readonly DeepNoteBlock[] } {
  if (method === null) return { sites, note: [] };
  const dated = new Set(
    claims.claims.filter((claim) => claim.methods.includes(method)).map((claim) => claim.id),
  );
  const all = dated.size === 1 ? 'one in all' : `${String(dated.size)} in all`;
  return {
    sites: sites.filter((site) => dated.has(site.id)),
    note: [
      {
        class: 'humans-dated',
        paragraph: [
          `Only the finds ${datedByText(method)}: ${all}.`,
          ' ',
          {
            text: 'Show every find',
            run: () => {
              show(null);
            },
          },
        ],
      },
    ],
  };
}
