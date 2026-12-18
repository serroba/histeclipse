import { PERIODS } from '../../deepTime/periods';
import { CITATIONS, WHYS } from '../../sources/content';
import { PERIOD_EVIDENCE } from '../../sources/periodEvidence';
import { SOURCES, type SourceId, type WhyId } from '../../sources/registry';
import type { Anchor, Passage } from '../../text/passages';
import { element } from '../../ui/dom';
import { references, systems } from '../../text/planetarySystems';

interface Destination {
  node: string;
  role?: string;
  label: string;
  anchor: Anchor;
}

interface Paper {
  id: string;
  kind: string;
  name: string;
  citation: string;
  url: string;
  destinations: Destination[];
}

export function terms(text: string): string[] {
  // Keep surnames such as Wells and Li intact, including short names and initials.
  return (
    text
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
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
  const planets = references.map(([name, url], i): Paper => ({
    id: 'ads:' + String(i),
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

export function paperIndex(passages: readonly Passage[]) {
  const entries = referencesFor(passages)
    .filter((p) => p.kind === 'paper')
    .map((paper) => ({
      paper,
      name: terms(paper.name),
      all: terms([paper.name, paper.citation, paper.url].join(' ')),
    }));
  return (query: string): Paper[] => {
    const tokens = terms(query);
    if (!tokens.length) return [];
    const matches = (fields: string[]) =>
      tokens.every((token, i) =>
        i === tokens.length - 1
          ? fields.some((word) => word.startsWith(token))
          : fields.includes(token),
      );
    const found = entries.filter((entry) => matches(entry.all));
    return found
      .map(({ name, paper }) => ({
        paper,
        rank: matches(name) ? (name.includes(tokens.at(-1) ?? '') ? 2 : 1) : 0,
      }))
      .sort((a, b) => b.rank - a.rank || a.paper.name.localeCompare(b.paper.name))
      .map((entry) => entry.paper);
  };
}

export function showPapers(
  list: HTMLElement,
  papers: Paper[],
  open: (anchor: Anchor) => void,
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
          open(anchor);
        });
        (i < 4 ? views : extra).append(button);
      }
      const row = element(
        'li',
        { class: 'search-paper' },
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
      row.append(exploreButton(paper.id, connect));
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
