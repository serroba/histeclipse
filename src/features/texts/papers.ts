import { PERIODS } from '../../deepTime/periods';
import { CITATIONS, WHYS } from '../../sources/content';
import { PERIOD_EVIDENCE } from '../../sources/periodEvidence';
import { SOURCES, type SourceId, type WhyId } from '../../sources/registry';
import { spokenName, type PaperAuthors } from '../../data/paperAuthors';
import type { Anchor, Passage } from '../../text/passages';
import { element } from '../../ui/dom';
import { references, systems } from '../../text/planetarySystems';
import { terms } from './terms';
import { peopleIndex, type PersonHit } from './people';

interface Destination {
  node: string;
  role?: string;
  label: string;
  anchor: Anchor;
}

export interface Paper {
  id: string;
  kind: string;
  name: string;
  citation: string;
  url: string;
  destinations: Destination[];
}

/** Join citations to real simulator links. A reading suggestion alone isn't evidence for a view. */
function registryPapers(passages: readonly Passage[]): Paper[] {
  const uses = new Map<string, Destination[]>();
  function add(id: string, node: string, label: string, anchor: Anchor, role?: string): void {
    const destinations = uses.get(id) ?? [];
    destinations.push({ node, label, anchor, ...(role !== undefined ? { role } : {}) });
    uses.set(id, destinations);
  }
  for (const passage of passages) {
    if (passage.kind === 'why') continue;
    for (const anchor of passage.anchors) {
      const label =
        passage.anchors.length > 1 && anchor.label !== undefined
          ? passage.title + ' · ' + anchor.label
          : passage.title;
      for (const id of passage.sources) add(id, passage.id, label, anchor);
    }
  }
  addPeriods(add);
  addWhys(passages, add);
  const papers: Paper[] = [];
  for (const id of Object.keys(SOURCES) as SourceId[]) {
    const source = SOURCES[id];
    papers.push({
      id: 'source:' + id,
      kind: source.kind,
      name: source.name,
      citation: CITATIONS[id],
      url: source.url,
      destinations: uses.get(id) ?? [],
    });
  }
  return papers;
}

type Add = (id: string, node: string, label: string, anchor: Anchor, role?: string) => void;

function addPeriods(add: Add): void {
  for (const [i, period] of PERIODS.entries()) {
    const ma = (period.base + (PERIODS[i - 1]?.base ?? 0)) / 2;
    for (const id of PERIOD_EVIDENCE[period.name]?.sources ?? []) {
      add(id, 'period:' + period.name, period.name + ' · Evidence', {
        body: 'earth',
        view: `ma=${String(ma)}&scale=${ma > 540 ? 'eons' : 'all'}&why=deep-evidence`,
      });
    }
  }
}

function addWhys(passages: readonly Passage[], add: Add): void {
  for (const passage of passages) {
    if (passage.kind !== 'why') continue;
    const why = WHYS[passage.id.slice(4) as WhyId];
    const anchor = passage.anchors[0];
    if (!Object.hasOwn(WHYS, passage.id.slice(4)) || !anchor) continue;
    const cited = new Set([...why.sources, ...(why.evidence ?? []).map((e) => e.source)]);
    for (const id of cited) add(id, passage.id, why.title, anchor);
    for (const id of why.reading ?? []) {
      if (!cited.has(id))
        add(id, passage.id, why.title + ' · Further reading', anchor, 'Further reading');
    }
  }
}

function planetPapers(): Paper[] {
  // References can change order between releases. Both readers need a stable ID.
  const planets = references.map(([name, url]): Paper => ({
    id: 'ads:' + url,
    kind: 'paper',
    name,
    url,
    citation: '',
    destinations: [],
  }));
  for (const system of systems) {
    for (const planet of system.planets) {
      const roles = new Map<number, string[]>();
      for (const [key, role] of [
        [planet.discovery, 'Discovery'],
        [planet.solution, 'Orbit'],
        [planet.stellar, 'Star'],
      ] as const) {
        if (key !== null) roles.set(key, [...(roles.get(key) ?? []), role]);
      }
      for (const [key, labels] of roles) {
        planets[key]?.destinations.push({
          node: 'planet:' + planet.name,
          role: labels.join(', '),
          label: planet.name + ' · ' + labels.join(', '),
          anchor: {
            body: 'earth',
            view: new URLSearchParams({ exo: String(system.hip) + '~' + planet.name }).toString(),
          },
        });
      }
    }
  }
  return planets;
}

export function referencesFor(passages: readonly Passage[]): Paper[] {
  return [...registryPapers(passages), ...planetPapers()];
}

/** A paper's DOI as the authors' file writes it: its link's, or the one its citation gives. */
function doiIn({ url, citation }: Paper): string | null {
  const given =
    /^https:\/\/doi\.org\/(.+)$/.exec(url)?.[1] ??
    /\b10\.\d{4,9}\/[^\s;,]+/.exec(citation)?.[0].replace(/[.):]+$/, '');
  return given === undefined ? null : decodeURIComponent(given).toLowerCase();
}

/** The papers cited only by their DOI, where the registry does not hold them. */
function citedByDoi(
  credits: PaperAuthors,
  passages: readonly Passage[],
  held: ReadonlySet<string | null>,
): Paper[] {
  const byId = new Map(passages.map((passage) => [passage.id, passage]));
  return credits.papers
    .filter((paper) => !held.has(paper.doi))
    .map((paper) => {
      const authors = paper.authors.map((at) => spokenName(credits.people[at] ?? '')).join(', ');
      const year = paper.year === null ? '' : ` (${String(paper.year)})`;
      return {
        id: 'doi:' + paper.doi,
        kind: 'paper',
        name: paper.name,
        citation: [paper.title, paper.journal + year, authors]
          .map((part) => part.trim())
          .filter((part) => part !== '')
          .join('. '),
        url: 'https://doi.org/' + encodeURI(paper.doi),
        destinations: paper.shown.flatMap((id): Destination[] => {
          const passage = byId.get(id);
          const anchor = passage?.anchors[0];
          return passage === undefined || anchor === undefined
            ? []
            : [{ node: id, label: passage.title, anchor }];
        }),
      };
    });
}

export interface Bibliography {
  lookup(key: string): Paper | undefined;
  /** The papers whose name, authors' surnames, title, year or DOI hold every word typed. */
  readonly papers: (query: string) => Paper[];
  /** The people whose name holds every word typed; none until the authors' file is here. */
  readonly people: (query: string, typing: boolean) => PersonHit[];
}

/** Every paper the site cites, to search; with `credits`, by all its authors. */
export function paperIndex(
  passages: readonly Passage[],
  credits: PaperAuthors | null = null,
): Bibliography {
  const credited = new Map(credits?.papers.map((paper) => [paper.doi, paper]));
  const registry = referencesFor(passages).filter(
    (paper) => paper.kind === 'paper' || credited.has(doiIn(paper) ?? ''),
  );
  const held = new Set(registry.map(doiIn));
  const all = [...registry, ...(credits === null ? [] : citedByDoi(credits, passages, held))];
  const entries = all.map((paper) => {
    const doi = doiIn(paper);
    const credit = credited.get(doi ?? '');
    // Surnames alone: with first names too, "Tim White" would be any paper by a Tim and a White.
    const surnames =
      credit?.authors.map((at) => credits?.people[at]?.split(', ', 1)[0] ?? '') ?? [];
    const words =
      credit !== undefined && paper.id.startsWith('doi:')
        ? [paper.name, credit.title, credit.journal, paper.url]
        : [paper.name, paper.citation, paper.url];
    return { paper, doi, name: terms(paper.name), all: terms([...words, ...surnames].join(' ')) };
  });
  const people = credits === null ? null : peopleIndex(credits);
  const papers = (query: string): Paper[] => {
    const tokens = terms(query);
    if (!tokens.length) return [];
    const matches = (fields: string[]) =>
      tokens.every((token, i) =>
        i === tokens.length - 1
          ? fields.some((word) => word.startsWith(token))
          : fields.includes(token),
      );
    const theirs = new Set(people?.find(query, true).flatMap((person) => person.papers));
    const found = entries.filter(
      (entry) => matches(entry.all) || (entry.doi !== null && theirs.has(entry.doi)),
    );
    return found
      .map(({ name, paper }) => ({
        paper,
        rank: matches(name) ? (name.includes(tokens.at(-1) ?? '') ? 2 : 1) : 0,
      }))
      .sort((a, b) => b.rank - a.rank || a.paper.name.localeCompare(b.paper.name))
      .map((entry) => entry.paper);
  };
  return {
    papers,
    lookup: (key) => all.find((paper) => paper.id === key),
    people: (query, typing) => people?.find(query, typing) ?? [],
  };
}

export function showPapers(
  list: HTMLElement,
  papers: Paper[],
  open: (anchor: Anchor, source: HTMLButtonElement) => void,
  connect: (id: string) => void,
): void {
  list.replaceChildren();
  let offset = 0;
  function more(): void {
    for (const paper of papers.slice(offset, offset + 20)) {
      const views = element('div', { class: 'search-anchors' });
      const extra = element('div', { class: 'search-anchors' });
      for (const [i, { label, anchor }] of paper.destinations.entries()) {
        const button = element('button', { type: 'button', class: 'search-anchor' }, label);
        button.addEventListener('click', () => {
          open(anchor, button);
        });
        (i < 4 ? views : extra).append(button);
      }
      const row = element(
        'li',
        { class: 'search-paper', 'data-paper': paper.id },
        element(
          'a',
          { href: paper.url, target: '_blank', rel: 'noopener noreferrer' },
          paper.name + ' ↗',
        ),
        element(
          'span',
          { class: 'famous-meta' },
          paper.destinations.length ? 'In the simulator' : 'No linked view',
        ),
        views,
      );
      if (extra.childElementCount)
        row.append(
          element(
            'details',
            {},
            element('summary', {}, String(extra.childElementCount) + ' more views'),
            extra,
          ),
        );
      if (paper.citation) {
        const preview = element('span', { class: 'search-snippet' }, paper.citation);
        if (paper.citation.length > 180) {
          preview.textContent = paper.citation.slice(0, 177) + '…';
          row.append(
            element(
              'details',
              { class: 'search-reference' },
              element('summary', {}, 'Full citation'),
              paper.citation,
            ),
          );
        }
        row.querySelector('a')?.after(preview);
      }
      // The connections hold the registry's papers, not those cited by their DOI alone.
      if (!paper.id.startsWith('doi:')) row.append(exploreButton(paper.id, connect));
      list.append(row);
    }
    offset += 20;
    if (offset < papers.length) {
      const next = element('button', { type: 'button', class: 'search-anchor' }, 'More papers');
      const item = element('li', {}, next);
      next.addEventListener('click', () => {
        item.remove();
        more();
      });
      list.append(item);
    }
  }
  more();
}
function exploreButton(id: string, connect: (id: string) => void) {
  const explore = element(
    'button',
    { type: 'button', class: 'search-anchor search-graph' },
    'Explore connections',
  );
  explore.addEventListener('click', () => {
    connect(id);
  });
  return explore;
}
