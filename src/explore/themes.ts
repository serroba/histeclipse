/** The same themes as Explore. A guide can belong to several with one canonical address. */
import { escaped, link } from '../data/dataPage.ts';
import type { SourceId } from '../sources/registry';
import { EARTH_GUIDES } from './earthGuides.ts';
import { paragraphs, references } from './guideCollections.ts';
import { guidePage, type SearchEntry } from './guidePage.ts';
import type { Bibliography } from './guideReferences';
import { SPACE_GUIDES } from './spaceGuides.ts';
import { THEMES, themeIds as keys, type Topic as Theme } from './topics.ts';
import guideMap from './guideMap.json' with { type: 'json' };

export interface Article {
  id: string;
  section: string;
  title: string;
  intro: string;
  view: string;
  action: string;
  alternate?: [view: string, action: string];
  parts: readonly [heading: string, text: string, sources: readonly SourceId[]][];
  related: string[];
}
export const articles = [...SPACE_GUIDES, ...EARTH_GUIDES];

function articleThemes(a: Article): Theme[] {
  const assignments: Record<string, string[]> = guideMap.articles;
  return (assignments[a.id] ?? []) as Theme[];
}

export function themePath(id: Theme): string {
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
  const themes = articleThemes(a)
    .map((id) => link('../../' + themePath(id), THEMES[id].short))
    .join(' · ');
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

/** Simple line illustrations for the section openers. */
function illustration(id: Theme): string {
  const paths: Record<string, string> = {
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
    return `<path d="${paths[id] ?? 'M0 70 Q48 72 88 45 T185 50 T320 19'}" transform="${transform}" opacity="${(1 - i / 14).toFixed(2)}"/>`;
  });
  return `<svg class="theme-art" viewBox="0 0 320 220" fill="none" stroke="currentColor" aria-hidden="true">${strokes.join('')}<circle cx="160" cy="${id === 'space' ? '110' : '32'}" r="16" fill="currentColor"/></svg>`;
}

function features(id: Theme): string {
  const groups = new Map<string, string[]>();
  for (const a of articles) {
    if (!articleThemes(a).includes(id)) continue;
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
  const sources = theme.sources as SourceId[];
  const path = themePath(id);
  bib.record(sources, path, theme.title);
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
      evidence(sources) +
        `<p>${link('../../references/', 'Browse all references')} · ${link('../../data/', 'Data catalogue')}</p>`,
    ),
  );
  return guidePage(
    path,
    theme.title,
    theme.intro,
    `${themeNavigation('../../', id)}
 <div class="library-title theme-cover">${illustration(id)}
 <p class="label">${link('../../library/', 'Library')} / Theme</p><h1>${escaped(theme.title)}</h1><p>${escaped(theme.intro)}</p>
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
