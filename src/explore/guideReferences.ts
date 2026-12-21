/** Link every source to the parts of the guide that use it. Keep reading suggestions separate. */
import type { FamousEclipse } from '../data/famousEclipses';
import { plainText } from '../util/citeMarkup.ts';
import { creditHtml, escaped, link } from '../data/dataPage.ts';
import type { Catalogue } from '../data/servedCatalog';
import { CITATIONS } from '../sources/content.ts';
import bibliography from '../sources/exoplanetReferences.json' with { type: 'json' };
import planets from '../data/exoplanets.json' with { type: 'json' };
import { SOURCES, type SourceId } from '../sources/registry.ts';
import { guidePage, searchBox, type SearchEntry } from './guidePage.ts';

interface Reference {
  id: string;
  name: string;
  url: string;
  kind: string;
  citation: string;
  licence?: string;
  uses: Map<string, string>;
  reading: Map<string, string>;
}

function initial(name: string): string {
  const letter = name.normalize('NFD').charAt(0).toUpperCase();
  return /^[A-Z]$/.test(letter) ? letter : 'Other';
}

function letterPath(letter: string): string {
  return 'references/' + letter.toLowerCase() + '/';
}

export function referencePath(id: SourceId): string {
  return letterPath(initial(SOURCES[id].name)) + '#' + id;
}

function registry(): Map<string, Reference> {
  return new Map(
    (Object.keys(SOURCES) as SourceId[]).map((id) => [
      id,
      {
        ...SOURCES[id],
        id,
        citation: CITATIONS[id],
        uses: new Map<string, string>(),
        reading: new Map<string, string>(),
      },
    ]),
  );
}

/** ADS names may repeat. The catalogue links each solution to a particular publication. */
function planetStudies(): Reference[] {
  const refs = bibliography.map(([name, url]): Reference => {
    if (name === undefined || url === undefined) throw new Error('Incomplete exoplanet reference');
    const code = decodeURIComponent(new URL(url).pathname)
      .replace('/abs/', '')
      .replace('/abstract', '')
      .replace(/[^a-zA-Z0-9.-]+/g, '-');
    return {
      id: 'study-' + code,
      name,
      url,
      kind: 'Exoplanet study',
      citation: '',
      uses: new Map(),
      reading: new Map(),
    };
  });
  for (const system of planets.systems) {
    for (const planet of system.planets) {
      const href =
        '?' + new URLSearchParams({ exo: String(system.hip) + '~' + planet.name }).toString();
      for (const [index, role] of [
        [planet.discovery, 'discovery'],
        [planet.solution, 'orbit'],
        [planet.stellar, 'star'],
      ] as const) {
        if (index === null) continue;
        const ref = refs[index];
        if (!ref) throw new Error('Missing study for ' + planet.name);
        const previous = ref.uses.get(href);
        ref.uses.set(
          href,
          previous === undefined ? planet.name + ' · ' + role : previous + ', ' + role,
        );
      }
    }
  }
  return refs;
}

function destinations(title: string, links: Map<string, string>): string {
  if (!links.size) return '';
  const items = Array.from(links, ([path, name]) => link('../../' + path, name));
  return `<p class="related"><strong>${title}</strong> ${items.join(' · ')}</p>`;
}

function referenceRow(ref: Reference): string {
  const credit = ref.citation === '' ? '' : `<p>${escaped(ref.citation)}</p>`;
  const licence =
    ref.licence === undefined ? '' : `<p class="note">Licence · ${escaped(ref.licence)}</p>`;
  return `<article class="entry" id="${ref.id}">
 <div><p class="label">${escaped(ref.kind)}</p><h2>${link(ref.url, ref.name)}</h2>
 ${link('#' + ref.id, 'Permalink')}</div>
 <div>${credit}<p class="url">${link(ref.url, ref.url)}</p>${licence}
 ${destinations(ref.id.startsWith('study-') ? 'In the simulator' : 'Used in', ref.uses)}
 ${destinations('Further reading for', ref.reading)}</div></article>`;
}

function alphabet(groups: Map<string, Reference[]>, base: string): string {
  return `<nav class="alphabet" aria-label="References by initial">${Array.from(groups, ([letter]) => link(base + letterPath(letter), letter)).join('')}</nav>`;
}

function eclipseSources(eclipses: readonly FamousEclipse[], search: SearchEntry[]): string {
  const items = eclipses.map((e) => {
    const path = 'eclipses/' + e.id + '/';
    search.push({
      title: plainText(e.source),
      path,
      group: 'Eclipse source',
      terms: e.title + ' ' + e.source,
    });
    return (
      '<li>' + link('../' + path, e.title) + '<p>' + creditHtml(e.source, SOURCES) + '</p></li>'
    );
  });
  return (
    '<section id="eclipse-sources"><h2>Historical accounts and eclipse sources</h2><ul class="directory">' +
    items.join('') +
    '</ul></section>'
  );
}

export class Bibliography {
  private readonly records = registry();
  constructor(catalogue: Catalogue) {
    for (const dataset of catalogue.datasets) {
      for (const part of dataset.parts) {
        for (const id of part.sources ?? []) {
          this.records
            .get(id)
            ?.uses.set('data/#' + dataset.id, 'Data · ' + (part.title ?? dataset.id));
        }
      }
    }
  }

  record(ids: readonly string[], path: string, title: string, reading = false): void {
    for (const id of ids) {
      const ref = this.records.get(id);
      if (!ref) throw new Error('Unknown source ' + id + ' in ' + path);
      if (reading) {
        if (!ref.uses.has(path)) ref.reading.set(path, title);
      } else {
        ref.uses.set(path, title);
        ref.reading.delete(path);
      }
    }
  }

  pages(
    pages: Map<string, string>,
    search: SearchEntry[],
    eclipses: readonly FamousEclipse[],
  ): void {
    const studies = planetStudies();
    const groups = new Map<string, Reference[]>();
    const sorted = [...this.records.values(), ...studies].sort((a, b) =>
      a.name.localeCompare(b.name, 'en'),
    );
    for (const ref of sorted) {
      const letter = initial(ref.name);
      const group = groups.get(letter) ?? [];
      group.push(ref);
      groups.set(letter, group);
      const terms = ref.id.startsWith('study-')
        ? Array.from(ref.uses.values()).join(' ')
        : ref.citation;
      search.push({
        title: ref.name,
        group: ref.kind,
        path: letterPath(letter) + '#' + ref.id,
        terms: terms + ' ' + ref.url,
      });
    }
    const description = `Browse ${this.records.size.toLocaleString('en')} sources and ${String(studies.length)} exoplanet studies. Follow a citation to the original publication, the data or a view in the simulator.`;
    const listing = Array.from(
      groups,
      ([letter, refs]) =>
        `<li>${link('../' + letterPath(letter), letter + ' · ' + String(refs.length))}<span>${escaped(refs[0]?.name ?? '')} – ${escaped(refs.at(-1)?.name ?? '')}</span></li>`,
    ).join('');
    pages.set(
      'references/',
      guidePage(
        'references/',
        'Research references and data sources',
        description,
        `<div class="library-title"><p class="label">Field guide / Bibliography</p><h1>References</h1><p>${description}</p></div>
    ${searchBox(true)}<p class="scene"><a href="#eclipse-sources">Historical accounts and eclipse sources ↓</a></p>${alphabet(groups, '../')}
    <h2>Browse by author or source name</h2><ul class="letter-list">${listing}</ul>${eclipseSources(eclipses, search)}`,
        false,
      ),
    );
    for (const [letter, refs] of groups) {
      const path = letterPath(letter);
      const title = 'References · ' + letter;
      const summary = `${String(refs.length)} sources from ${refs[0]?.name ?? ''} to ${refs.at(-1)?.name ?? ''}, with original links and connections to histeclipse.`;
      pages.set(
        path,
        guidePage(
          path,
          title,
          summary,
          `<div class="library-title"><p class="label">${link('../', 'All references')}</p><h1>${title}</h1><p>${escaped(summary)}</p></div>
    ${alphabet(groups, '../../')}${refs.map(referenceRow).join('')}${alphabet(groups, '../../')}`,
          false,
        ),
      );
    }
  }
}
