/**
 * A cave's card (#1493): its speleothems, those growing at the moment shown first, each with the
 * years it grew over and its dates by clock; the publications to cite, and the database. And how
 * its speleothems were dated, for "How was this dated?" (#1485). Pure.
 */

import { ageText, datesText, speleothemText, type Cave, type Speleothem } from '../../data/caves';
import type { MethodId } from '../../sources/datingMethods';
import type { Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';

/** The database, last among a card's links. */
const SISAL = {
  label: 'SISALv3 database (CC BY 4.0)',
  href: 'https://doi.org/10.5287/ora-2nanwp4rk',
};
/** The most publications a card lists by name: a cave with more links to the database. */
const MOST_PAPERS = 4;

/** The clocks that dated a speleothem, as SISAL counts its dates; none named, not stated. */
export function methodsOf(speleothem: Speleothem): MethodId[] {
  const methods = (['u-th', 'radiocarbon'] as const).filter(
    (method) => speleothem.dates[method] !== undefined,
  );
  return methods.length === 0 ? ['unknown'] : methods;
}

/** "A cave with 3 dated speleothems, 1 of them growing at this moment.": what is known of it. */
function whatItIs(all: number, growing: number): string {
  const many = all === 1 ? 'one dated speleothem' : `${String(all)} dated speleothems`;
  const now =
    all === 1
      ? `${growing === 0 ? 'not ' : ''}growing`
      : `${growing === 0 ? 'none' : String(growing)} of them growing`;
  return `A cave with ${many}, ${now} at this moment. Stalagmites and flowstones are speleothems.`;
}

/** A cave's card, its speleothems growing `yearsAgo` before 1950 first. */
export function caveCard(cave: Cave, yearsAgo: number): MarkerCardContent {
  const growing = (each: Speleothem) => each.youngest <= yearsAgo && yearsAgo <= each.oldest;
  const ordered = [
    ...cave.speleothems.filter(growing),
    ...cave.speleothems.filter((each) => !growing(each)),
  ];
  const papers = cave.references.flatMap((reference) =>
    reference.doi === null
      ? []
      : [{ label: reference.citation, href: `https://doi.org/${reference.doi}` }],
  );
  return {
    title: cave.name,
    facts: [
      ['What', whatItIs(ordered.length, ordered.filter(growing).length)],
      ...ordered.map((each): [string, string] => [
        `${each.name}${growing(each) ? ' (growing then)' : ''}`,
        `${speleothemText(each)}; ${datesText(each)}`,
      ]),
      [
        'Its record',
        `${ageText(Math.max(...cave.speleothems.map((each) => each.oldest)))} at its oldest`,
      ],
    ],
    links: [...papers.slice(0, MOST_PAPERS), SISAL],
    note: 'A stalagmite grows a layer at a time from dripping water; each layer can be dated by the uranium it took in and the thorium that uranium has since become. Ages are years before 1950.',
  };
}

/** How the cave's speleothems were dated: each by its clocks, in the database's counts. */
export function caveDating(cave: Cave): Dating {
  return {
    each: cave.speleothems.map(methodsOf),
    of: (count, all) =>
      all === 1
        ? 'Its one speleothem'
        : count === all
          ? `All ${String(all)} of its speleothems`
          : `${String(count)} of its ${String(all)} speleothems`,
    said: (method) => {
      if (method !== 'u-th' && method !== 'radiocarbon') return undefined;
      const dates = cave.speleothems.reduce((sum, each) => sum + (each.dates[method] ?? 0), 0);
      return `${dates.toLocaleString('en')} ${method === 'u-th' ? 'uranium–thorium' : 'radiocarbon'} dates in its age models (SISALv3)`;
    },
  };
}
