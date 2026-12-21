/** The same five themes as Explore. A guide can belong to several with one canonical address. */
import { escaped, link } from '../data/dataPage.ts';
import type { SourceId } from '../sources/registry';
import { EARTH_GUIDES } from './earthGuides.ts';
import { paragraphs, references } from './guideCollections.ts';
import { guidePage, type SearchEntry } from './guidePage.ts';
import type { Bibliography } from './guideReferences';
import { SPACE_GUIDES } from './spaceGuides.ts';

const THEMES = {
  earth: {
    title: 'Earth and geology',
    short: 'Earth',
    groups: ['Earth and geology'],
    intro:
      'Reassemble a supercontinent, visit an impact crater and trace the edge of an ice sheet. Find the rocks, magnetic records and fossils behind each reconstruction.',
    view: 'ma=250&scale=all&layers=plates&cam=0,20,3',
    action: 'Explore Pangaea',
    extra: [
      'library/geological-time/',
      'science/snowball/',
      'stories/first-life/',
      'stories/reefs/',
    ],
    sources: ['cao2024', 'paleodem', 'impactEarth', 'paleomist'],
  },
  climate: {
    title: 'Climate and oceans',
    short: 'Climate',
    groups: ['Climate and oceans'],
    intro:
      'Read the record of past climates in ice and ocean sediments, compare thermometers across the globe and examine future warming at a location you know.',
    view: 'layers=futures&cam=30,5,4&climate=2:temperature:agreement',
    action: 'Explore warming by region',
    extra: [
      'science/cores/',
      'science/radiocarbon/',
      'science/carbon-made/',
      'library/geological-time/',
    ],
    sources: ['hadcrut5', 'bereiter', 'lee2021', 'ar6Ch4Data'],
  },
  life: {
    title: 'Life and evolution',
    short: 'Life',
    groups: ['Life and evolution', 'Animal groups', 'Life on Earth'],
    intro:
      'Follow a lineage from its earliest traces to its living relatives. Explore how wings, flowers and reefs evolved and what survived the great extinctions.',
    view: 'ma=70&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613',
    action: 'Trace the family of T. rex',
    extra: ['science/humans/', 'library/geological-time/'],
    sources: ['pbdb', 'openTree', 'raupSepkoski1982'],
  },
  people: {
    title: 'People and human history',
    short: 'People',
    groups: ['People and time'],
    intro:
      'Follow the evidence for human journeys, settlements and states. Compare what an excavated object, a genome and a historical map can each tell us.',
    view: 'ma=0.06&scale=ice&layers=humans&cam=20,40,3',
    action: 'Explore early human journeys',
    extra: ['stories/apes/', 'science/dating/', 'eclipses/', 'science/ice-surface/'],
    sources: ['humanFinds', 'humanRoutes', 'archaeoglobe', 'cliopatria'],
  },
  space: {
    title: 'Space and astronomy',
    short: 'Space',
    groups: ['Solar System', 'Stars and galaxies', 'Space missions', 'Space'],
    intro:
      'Start with a lunar landing or travel back to the oldest light. Explore the Solar System, other stars and distant galaxies through the observations that put them on the map.',
    view: 't=2026-12-18T05:45Z&cam=-33.9,151.2,360000000000000',
    action: 'Explore the Milky Way',
    extra: ['eclipses/', 'science/formation/'],
    sources: ['nssdcaChronology', 'nasaExoplanetArchive', 'planckSmicaMap', 'nasaCosmicHistory'],
  },
} as const;

type Theme = keyof typeof THEMES;
const keys = Object.keys(THEMES) as Theme[];
export interface Article {
  id: string;
  section: string;
  themes: [Theme, ...Theme[]];
  title: string;
  intro: string;
  view: string;
  action: string;
  alternate?: [view: string, action: string];
  parts: readonly [heading: string, text: string, sources: readonly SourceId[]][];
  related: string[];
}
const articles = [...SPACE_GUIDES, ...EARTH_GUIDES];

function themePath(id: Theme): string {
  return 'themes/' + id + '/';
}
function articleEntry(a: Article): SearchEntry {
  return { title: a.title, path: 'science/' + a.id + '/', group: a.section, terms: a.intro };
}

export function themeNavigation(base: string, current?: Theme): string {
  const links = keys.map((id) =>
    id === current
      ? `<span aria-current="page">${THEMES[id].short}</span>`
      : link(base + themePath(id), THEMES[id].short),
  );
  return `<nav class="theme-nav" aria-label="Browse by theme"><span class="label">Themes</span>${links.join('')}</nav>`;
}

export function subjectLabel(group: string): string {
  const theme = keys.find((id) => THEMES[id].groups.some((name) => name === group));
  return theme === undefined ? escaped(group) : link('../../' + themePath(theme), group);
}

export function relatedGuides(path: string): SearchEntry[] {
  return articles.filter((a) => a.related.includes(path)).map(articleEntry);
}

function readings(entries: SearchEntry[]): string {
  return (
    '<ul class="directory">' +
    entries.map((item) => '<li>' + link('../../' + item.path, item.title) + '</li>').join('') +
    '</ul>'
  );
}

function row(title: string, body: string): string {
  return `<section class="entry"><h2>${escaped(title)}</h2><div>${body}</div></section>`;
}

function launch(view: string, action: string): string {
  return `<a class="launch" href="../../?${escaped(view)}">${escaped(action)}&nbsp;→</a>`;
}

function evidence(sources: readonly SourceId[]): string {
  return `<p class="related"><strong>Sources</strong> ${references(sources)}</p>`;
}

function articlePage(a: Article, index: Map<string, SearchEntry>, bib: Bibliography): string {
  const { path } = articleEntry(a);
  const themes = a.themes.map((id) => link('../../' + themePath(id), THEMES[id].short)).join(' · ');
  const parts = a.parts.map(([heading, body, sources]) => {
    bib.record(sources, path, a.title);
    return row(heading, paragraphs(body) + evidence(sources));
  });
  const related = a.related.map((target) => {
    const entry = index.get(target);
    if (!entry) throw new Error('Missing related reading ' + target + ' for ' + path);
    return entry;
  });
  const alternate = a.alternate
    ? `<p class="scene">${link('../../?' + a.alternate[0], a.alternate[1])}</p>`
    : '';
  return guidePage(
    path,
    a.title,
    a.intro,
    `<article itemscope itemtype="https://schema.org/Article">
 <div class="library-title"><p class="label">${themes}<span class="guide-section"> / ${escaped(a.section)}</span></p>
 <h1 itemprop="headline">${escaped(a.title)}</h1><p itemprop="description">${escaped(a.intro)}</p>
 ${launch(a.view, a.action)}${alternate}</div>
 ${parts.join('')}${row('Explore further', readings(related))}</article>
 ${themeNavigation('../../')}`,
  );
}

/** Simple line illustrations for the five section openers. */
function illustration(id: Theme): string {
  const paths = {
    earth: 'M0 70 Q48 72 88 45 T185 50 T320 19',
    climate: 'M0 64 Q40 20 80 64 T160 64 T240 64 T320 64',
    life: 'M160 169 Q159 97 63 75 Q92 145 160 169 M160 169 Q171 100 263 77 Q226 155 160 169',
    people: 'M36 175 A124 124 0 0 1 284 175',
    space: 'M23 110 a137 50 0 1 0 274 0 a137 50 0 1 0 -274 0',
  };
  const strokes = Array.from({ length: 12 }, (_, i) => {
    const transform =
      id === 'space'
        ? 'rotate(' + String(i * 5 - 42) + ' 160 110)'
        : 'translate(0 ' + String(i * (id === 'life' ? -6 : 7)) + ')';
    return `<path d="${paths[id]}" transform="${transform}" opacity="${(1 - i / 14).toFixed(2)}"/>`;
  });
  return `<svg class="theme-art" viewBox="0 0 320 220" fill="none" stroke="currentColor" aria-hidden="true">${strokes.join('')}<circle cx="160" cy="${id === 'space' ? '110' : '32'}" r="16" fill="currentColor"/></svg>`;
}

function features(id: Theme): string {
  const groups = new Map<string, string[]>();
  for (const a of articles) {
    if (!a.themes.includes(id)) continue;
    const cards = groups.get(a.section) ?? [];
    cards.push(
      `<li>${link('../../' + articleEntry(a).path, a.title)}<p>${escaped(a.intro)}</p></li>`,
    );
    groups.set(a.section, cards);
  }
  return Array.from(groups, ([name, cards]) =>
    row(name, '<ul class="directory guide-stories">' + cards.join('') + '</ul>'),
  ).join('');
}

function themePage(id: Theme, entries: SearchEntry[], bib: Bibliography): string {
  const theme = THEMES[id];
  const path = themePath(id);
  bib.record(theme.sources, path, theme.title);
  const sections = theme.groups.map((group) =>
    row(
      group === theme.title ? 'Science guides' : group,
      readings(entries.filter((item) => item.group === group)),
    ),
  );
  const stories = entries.filter(
    (item) =>
      item.group === 'Stories' &&
      (item.path.startsWith('stories/gw') ? id === 'space' : id === 'life'),
  );
  const storyList = stories.length ? row('Stories', readings(stories)) : '';
  if (id === 'space') sections.push(storyList);
  sections.push(
    row(
      'Related reading',
      readings(entries.filter((item) => theme.extra.some((p) => p === item.path))),
    ),
  );
  sections.push(
    row(
      'Research and data',
      evidence(theme.sources) +
        `<p>${link('../../references/', 'Browse all references')} · ${link('../../data/', 'Data catalogue')}</p>`,
    ),
  );
  return guidePage(
    path,
    theme.title,
    theme.intro,
    `${themeNavigation('../../', id)}
 <div class="library-title theme-cover">${illustration(id)}
 <p class="label">${link('../../library/', 'Library')} / Theme</p><h1>${theme.title}</h1><p>${escaped(theme.intro)}</p>
 ${launch(theme.view, theme.action)}</div>${id === 'life' ? storyList : ''}${features(id)}${sections.join('')}`,
    false,
  );
}

export function addThemes(
  pages: Map<string, string>,
  directory: SearchEntry[],
  search: SearchEntry[],
  bib: Bibliography,
): void {
  for (const id of keys) {
    const path = themePath(id);
    pages.set(path, themePage(id, directory, bib));
    search.push({ path, title: THEMES[id].title, group: 'Themes', terms: THEMES[id].intro });
  }
  directory.push(...articles.map(articleEntry));
  const index = new Map([...directory, ...search].map((item) => [item.path, item]));
  for (const a of articles) {
    const path = articleEntry(a).path;
    if (pages.has(path)) throw new Error('Duplicate guide ' + path);
    pages.set(path, articlePage(a, index, bib));
  }
}
