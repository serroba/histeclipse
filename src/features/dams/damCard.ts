/** What is told of a dam (#2081): where it is, since when, and how much water it can hold back. */

import type { NamedDam } from '../../data/dams';
import type { MarkerCardContent } from '../../ui/markerCard';
import { roomWords, saidYear, type Standing } from './standing';

/** A list in words: Uganda; Uganda and Kenya; Uganda, Tanzania and Kenya. */
const listed = (words: readonly string[]): string =>
  words.length < 2
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1) ?? ''}`;

const NOTE =
  'From [Lehner et al. 2024](globalDamWatch), the Global Dam Watch database. The room is what the dam can hold back at most, not the water behind it today.';

export function damCard({ file, gone }: Standing, dam: NamedDam): MarkerCardContent {
  const [, , built, water = null] = file.dated[dam.dam] ?? [];
  const until = gone.get(dam.dam);
  const facts: readonly (readonly [string, string] | null)[] = [
    ['What', `A dam in ${listed(dam.countries)}.`],
    ['Built', built === undefined ? 'year not known' : saidYear(built)],
    ['Room for water', water === null ? 'not known' : roomWords(water)],
    until === undefined ? null : ['Stood until', saidYear(until)],
    dam.river === null ? null : ['River', dam.river],
    dam.height === null ? null : ['Height', `${String(dam.height)} m`],
    dam.use === null ? null : ['Main use', dam.use.toLowerCase()],
  ];
  return {
    title: dam.name,
    facts: facts.filter((fact) => fact !== null),
    links: [{ label: 'Global Dam Watch', href: 'https://www.globaldamwatch.org/' }],
    note: dam.lake ? `This dam raised a lake that was there before it. ${NOTE}` : NOTE,
  };
}
