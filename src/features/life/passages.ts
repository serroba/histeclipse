/**
 * The animals as passages for search (#1436): one for each genus or lineage with a name a reader
 * would use, an everyday one ("lion") or the Paleobiology Database's common one, so a search by
 * words or by meaning finds the animal and opening it tells its story, as the animals' finder
 * does. Lineages with only a scientific name stay with the finder: there are some 25,000, too
 * many for the texts and their vectors.
 */

import type { LifeData, LifeNode } from '../../data/lifeStories';
import type { Passage } from '../../text/passages';
import { formatMa } from '../../time/format';
import { generaWithin, storyOf } from './story';
import { EVERYDAY } from './everyday';
import { everydayNames, MARSUPIALIA, storyFor } from './names';
import { lifePick, lifeView } from './pick';

/** How many of the parts of the world its finds are in a passage names. */
const MOST_REGIONS = 4;

/** The group's everyday names, each with the genus or lineage it is found under. */
function everydayOwners(data: LifeData): ReadonlyMap<string, string> {
  return new Map(
    Object.entries(EVERYDAY[data.id]).map(([known, name]) => [known.toLowerCase(), name]),
  );
}

/**
 * The names a reader knows it by: the everyday ones (the first, then those of one word, without
 * the first's respellings), then PBDB's common one if it says more, and if it is not another's
 * everyday name: "horse" is Equus's, not also its tribe's and family's.
 */
function knownNames(data: LifeData, node: LifeNode, owners: ReadonlyMap<string, string>): string[] {
  // Keep the plural search term on the same clade as the Marsupials shelf.
  if (node.pbdb === MARSUPIALIA) return ['marsupials'];
  const owner = owners.get(node.common.toLowerCase());
  const common =
    node.common === '' || (owner !== undefined && owner !== node.name) ? [] : [node.common];
  const names = [...everydayNames(data.id, node.name), ...common];
  const unique = [...new Map(names.map((name) => [name.toLowerCase(), name])).values()];
  // "whales" says no more than "whale" beside it.
  const said = new Set(unique.map((name) => name.toLowerCase()));
  return unique.filter((name) => {
    const one = name.toLowerCase().replace(/e?s$/, '');
    return one === name.toLowerCase() || !(said.has(one) || said.has(`${one}e`));
  });
}

/** "a, b and c". */
function listed(words: readonly string[]): string {
  return [words.slice(0, -1).join(', '), ...words.slice(-1)]
    .filter((part) => part !== '')
    .join(' and ');
}

/** The parts of today's world its finds are in, the most finds first. */
function regionsOf(data: LifeData, genera: readonly LifeNode[]): string[] {
  const finds = new Map<number, number>();
  for (const site of genera.flatMap((genus) => genus.sites)) {
    finds.set(site.region, (finds.get(site.region) ?? 0) + site.finds);
  }
  return [...finds.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MOST_REGIONS)
    .map(([region]) => data.regions[region])
    .filter((name) => name !== undefined);
}

/** What it is, in words: its rank, what it is in, and its group. */
function whatItIs(data: LifeData, node: LifeNode): string {
  const parent = data.nodes[node.parent];
  const kind = node.sites.length > 0 ? 'a kind (genus)' : `a lineage (${node.rank})`;
  const within =
    parent === undefined
      ? ''
      : ` in ${parent.name}${parent.common === '' ? '' : ` (${parent.common})`}`;
  return `${node.name} is ${kind}${within}, among the ${data.name.toLowerCase()}`;
}

/** An animal as a passage, or null if it has no name a reader would use or no story to tell. */
function animalPassage(
  data: LifeData,
  node: LifeNode,
  owners: ReadonlyMap<string, string>,
): Passage | null {
  const names = knownNames(data, node, owners);
  if (names.length === 0) return null;
  const { pbdb, focus } = storyFor(data, node);
  const story = storyOf(data, pbdb, focus);
  if (story === null) return null;
  const genera = generaWithin(data, node.index).filter((genus) => genus.sites.length > 0);
  // A story has finds, so its genera have sites.
  const ages = genera.flatMap((genus) => genus.sites.map((site) => site.ma));
  const oldest = Math.max(...ages);
  const youngest = Math.min(...ages);
  const regions = regionsOf(data, genera);
  // The title is the name it is best known by: more names in it would make "lion" find the sea
  // lion before the lion. The others are in the text, where words still find them.
  const [best = '', ...others] = names;
  const title = `${best.charAt(0).toUpperCase()}${best.slice(1)}: ${node.name}`;
  const text = [
    `${whatItIs(data, node)}.`,
    ...(others.length === 0 ? [] : [`Other names it is found by: ${listed(others)}.`]),
    node.living ? 'It lives today.' : 'It is extinct.',
    genera.length > 1 ? `Its ${genera.length.toLocaleString('en')} kinds (genera) are` : 'It is',
    `found as fossils from ${formatMa(oldest).toLowerCase()}`,
    youngest === 0 ? 'to today' : `to ${formatMa(youngest).toLowerCase()}`,
    `in what are now ${listed(regions)}`,
  ]
    .join(' ')
    .concat('.');
  return {
    id: `animal:${data.id}-${String(node.pbdb)}`,
    kind: 'animal',
    title,
    text,
    sources: ['pbdb'],
    anchors: [
      {
        body: 'earth',
        label: `Its story from ${formatMa(Math.max(...story.steps.map((step) => step.ma))).toLowerCase()}`,
        view: lifeView(data.id, pbdb, focus),
        pick: lifePick(data.id, pbdb, focus),
      },
    ],
  };
}

/** Every named animal of the groups as a passage, group by group, in each file's order. */
export function animalPassages(groups: readonly LifeData[]): Passage[] {
  return groups.flatMap((data) => {
    const owners = everydayOwners(data);
    return data.nodes.flatMap((node) => {
      const passage = animalPassage(data, node, owners);
      return passage === null ? [] : [passage];
    });
  });
}
