/** Group short passages into browsable collections with permanent links to each record. */
import { creditHtml, escaped, link } from '../data/dataPage.ts';
import { SOURCES, type SourceId } from '../sources/registry.ts';
import { plainText } from '../util/citeMarkup.ts';
import { guidePage, type SearchEntry } from './guidePage.ts';
import { referencePath, type Bibliography } from './guideReferences.ts';

/** The subset of the published passage schema read in Node, without loading the 3D application. */
export interface GuideText {
  id: string;
  title: string;
  text: string;
  kind: string;
  sources: readonly SourceId[];
  anchors: readonly {
    view: string;
    label?: string | undefined;
    when?: readonly number[] | undefined;
  }[];
}

export interface Collection {
  title: string;
  group: string;
  path: string;
  topic: string;
  entries: GuideText[];
}

export function slug(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
}

export function summary(text: string): string {
  const description = plainText(text).replace(/ \(#\d+\)/g, '');
  if (description.length <= 175) return description;
  return description.slice(0, 170).replace(/\s+\S*$/, '') + '…';
}

/** Keep citation markup together when breaking long explanations into paragraphs. */
export function paragraphs(text: string): string {
  const clean = text.replace(/ \(#\d+\)/g, '');
  const blocks: string[] = [];
  let line = '';
  for (const sentence of clean.split(/(?<=[.!?])\s+(?=[A-Z])/u)) {
    if (line.length > 320 && !line.slice(line.lastIndexOf(']') + 1).includes('[')) {
      blocks.push(line);
      line = '';
    }
    line += (line === '' ? '' : ' ') + sentence;
  }
  blocks.push(line);
  return blocks.map((block) => '<p>' + creditHtml(block, SOURCES) + '</p>').join('');
}

export function references(ids: readonly SourceId[]): string {
  return ids.map((id) => link('../../' + referencePath(id), SOURCES[id].name)).join(' · ');
}

export function views(p: GuideText): string {
  return p.anchors
    .map((anchor, i) => {
      const action = i === 0 ? 'Open in 3D' : 'View ' + String(i + 1);
      const label = anchor.label !== undefined ? action + ' · ' + anchor.label : action;
      return link('../../?' + anchor.view, label);
    })
    .join(' · ');
}

function animalGroup(p: GuideText): string {
  const group = p.id.slice('animal:'.length).split('-')[0] ?? '';
  const title = group.charAt(0).toUpperCase() + group.slice(1);
  if (!['mammals', 'birds', 'reptiles'].includes(group)) return title;
  const letter = p.title.split(':').at(-1)?.trim().charAt(0).toUpperCase() ?? '';
  const range = letter < 'G' ? 'A–F' : letter < 'M' ? 'G–L' : letter < 'S' ? 'M–R' : 'S–Z';
  return title + ' ' + range;
}

function collectionOf(p: GuideText): [string, string, string] {
  switch (p.kind) {
    case 'moon':
    case 'dwarf-planet':
      return ['Space', 'Moons and Pluto', 'moons'];
    case 'deep-sky':
      return ['Space', 'Galaxies and deep sky', 'milky-way'];
    case 'telescope':
      return ['Space', 'Telescopes and observatories', 'telescopes'];
    case 'mission': {
      const year = p.anchors[0]?.when?.[0];
      if (year === undefined) throw new Error('Missing launch era for ' + p.id);
      return ['Space missions', String(Math.floor(year / 10) * 10) + 's missions', 'spacecraft'];
    }
    case 'animal':
      return ['Animal groups', animalGroup(p), 'life'];
    case 'extinction':
      return ['Life on Earth', 'Mass extinction events', 'extinctions'];
    case 'human-find':
      return ['Life on Earth', 'Human finds', 'humans'];
    default:
      throw new Error('No collection for ' + p.id);
  }
}

export function collections(passages: readonly GuideText[]): Collection[] {
  const groups = new Map<string, Collection>();
  for (const p of passages) {
    if (['why', 'eclipse', 'story', 'find'].includes(p.kind)) continue;
    const [group, title, topic] = collectionOf(p);
    const path = 'library/' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '/';
    const collection = groups.get(path) ?? {
      title,
      path,
      topic,
      group,
      entries: [] as GuideText[],
    };
    collection.entries.push(p);
    groups.set(path, collection);
  }
  return [...groups.values()].sort((a, b) => a.title.localeCompare(b.title, 'en'));
}

export function record(
  p: GuideText,
  path: string,
  group: string,
  bibliography: Bibliography,
  search: SearchEntry[],
): string {
  const id = p.id.replace(':', '-');
  search.push({ title: p.title, path: path + '#' + id, group });
  // Highly shared catalogues link back to the collection instead of thousands of identical citations.
  if (['animal', 'mission', 'human-find'].includes(p.kind))
    bibliography.record(p.sources, path, group);
  else bibliography.record(p.sources, path + '#' + id, p.title);
  return `<article class="entry" id="${id}">
 <div><h2>${link('#' + id, p.title)}</h2><p class="scene">${views(p)}</p></div>
 <div>${paragraphs(p.text)}<p class="related"><strong>Sources</strong> ${references(p.sources)}</p></div>
 </article>`;
}

export function collectionPage(
  c: Collection,
  bibliography: Bibliography,
  search: SearchEntry[],
): string {
  if (c.group === 'Animal groups')
    c.entries.sort((a, b) => scientificName(a).localeCompare(scientificName(b), 'en'));
  const kind =
    c.group === 'Animal groups'
      ? 'fossil groups listed by scientific name'
      : c.group === 'Space missions'
        ? 'spacecraft records'
        : 'records';
  const description = `${c.title} · ${String(c.entries.length)} ${kind} with sources and links to their views in the simulator.`;
  const entries = c.entries.map((p) => record(p, c.path, c.title, bibliography, search)).join('');
  return guidePage(
    c.path,
    c.title,
    description,
    `<div class="library-title"><p class="label">${link('../', 'Library')} / ${escaped(c.group)}</p>
 <h1>${escaped(c.title)}</h1><p>${String(c.entries.length)} ${kind} · ${link('../../science/' + c.topic + '/', 'How we built this view')}</p></div>
 ${entries}`,
    false,
  );
}

function scientificName(p: GuideText): string {
  return p.title.split(':').at(-1)?.trim() ?? p.title;
}
