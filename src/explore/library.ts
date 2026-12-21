/** Build the reading library, its bibliography and an optional search index from the same records. */
import { escaped, link } from '../data/dataPage.ts';
import type { Catalogue } from '../data/servedCatalog';
import { PERIODS, periodWords } from '../deepTime/periods.ts';
import { PERIOD_EVIDENCE } from '../sources/periodEvidence.ts';
import type { Why, WhyId } from '../sources/registry';
import { WHYS } from '../sources/content.ts';
import type { FamousEclipse } from '../data/famousEclipses';
import {
  collectionPage,
  collections,
  paragraphs,
  record,
  references,
  slug,
  summary,
  views,
  type GuideText,
} from './guideCollections.ts';
import { guidePage, searchBox, type SearchEntry } from './guidePage.ts';
import { addThemes, themeNavigation, subjectLabel, relatedGuides } from './themes.ts';
import { Bibliography } from './guideReferences.ts';

const SUBJECTS: Record<string, readonly WhyId[]> = {
  'Earth and geology': [
    'earth',
    'earth-facts',
    'formation',
    'deep-surface',
    'deep-evidence',
    'rocks',
    'plates',
    'impacts',
    'volcanoes',
    'caves',
    'cores',
    'dating',
  ],
  'Climate and oceans': [
    'air',
    'ice-surface',
    'snowball',
    'sealevel',
    'temperature',
    'industrial',
    'warming',
    'futures',
    'boundaries',
    'ozone',
    'oceanHeat',
    'oceanTemp',
    'oceanCurrents',
    'enso',
    'amoc',
  ],
  'Life and evolution': [
    'tree',
    'fossils',
    'lineages',
    'life',
    'firstLife',
    'firstAnimals',
    'reefs',
    'tetrapods',
    'seaReturns',
    'synapsids',
    'flight',
    'dinosaurs',
    'feathers',
    'flowers',
    'trees',
    'grasslands',
    'horses',
    'apes',
    'extinctions',
  ],
  'People and time': [
    'humans',
    'genomes',
    'ways',
    'periods',
    'empires-cliopatria',
    'empires-ohm',
    'radiocarbon',
    'carbonMade',
    'dates',
  ],
  'Solar System': [
    'bodies',
    'orbits',
    'sun',
    'close-up',
    'moons',
    'dwarfPlanets',
    'asteroids',
    'comets',
    'eclipses',
    'delta-t',
    'heliosphere',
    'spacecraft',
  ],
  'Stars and galaxies': [
    'sky',
    'telescopes',
    'milkyWay',
    'gravitationalWaves',
    'neutronStarMerger',
  ],
  'Using the simulator': ['search'],
};

function key(p: GuideText): string {
  return p.id.slice(p.id.indexOf(':') + 1);
}

function topicFor(story: GuideText): string {
  const id = key(story);
  if (id === 'gw150914') return 'gravitationalWaves';
  if (id === 'gw170817') return 'neutronStarMerger';
  return id;
}

function topicPath(id: string): string {
  return 'science/' + slug(id) + '/';
}

function storyPath(story: GuideText): string {
  return 'stories/' + slug(key(story)) + '/';
}

function list(entries: readonly SearchEntry[], base: string): string {
  return `<ul class="directory">${entries.map((e) => '<li>' + link(base + e.path, e.title) + '</li>').join('')}</ul>`;
}

function directory(items: readonly SearchEntry[]): string {
  const groups = new Map<string, SearchEntry[]>();
  for (const entry of items) {
    const bucket = groups.get(entry.group) ?? [];
    bucket.push(entry);
    groups.set(entry.group, bucket);
  }
  const names = [...groups.keys()];
  const nav = names.map((name, i) => link('#group-' + String(i), name)).join(' ');
  const sections = names
    .map(
      (name, i) =>
        `<section id="group-${String(i)}"><h2>${escaped(name)}</h2>${list(groups.get(name) ?? [], '../')}</section>`,
    )
    .join('');
  const description =
    'Browse scientific explanations, historical eclipses, fossil finds and space missions. Trace the evidence or open a view in the 3D simulator.';
  return guidePage(
    'library/',
    'Science and history library',
    description,
    `<div class="library-title"><p class="label">Field guide</p><h1>Library</h1>
 <p>${description}</p></div>
 ${themeNavigation('../')}
 ${searchBox()}
 <nav class="jump" aria-label="Library sections">${nav}</nav>
 <div class="subjects">${sections}</div>`,
    false,
  );
}

function periodGuide(bib: Bibliography, search: SearchEntry[]): string {
  const path = 'library/geological-time/';
  const title = 'Geological time';
  const description =
    'Read the evidence behind the maps of ancient Earth, from the Quaternary back to the Hadean.';
  const rows = PERIODS.map((period, i) => {
    const evidence = PERIOD_EVIDENCE[period.name];
    if (!evidence) throw new Error('No period evidence for ' + period.name);
    const age = (period.base + (PERIODS[i - 1]?.base ?? 0)) / 2;
    const view = `../../?ma=${String(age)}&scale=${age > 540 ? 'eons' : 'all'}&why=deep-evidence`;
    const target = path + '#' + period.name;
    search.push({ title: periodWords(period), group: title, path: target });
    bib.record(evidence.sources, target, period.name);
    return `<article id="${period.name}" class="entry"><div><h2>${link('#' + period.name, periodWords(period))}</h2>
  <p class="scene">${link(view, 'Open the reconstruction')}</p></div>
  <div>${paragraphs(evidence.map)}${paragraphs(evidence.evidence)}
  <p class="related"><strong>Sources</strong> ${references(evidence.sources)}</p></div></article>`;
  }).join('');
  return guidePage(
    path,
    title,
    description,
    `<div class="library-title"><p class="label">Earth and geology</p>
 <h1>${title}</h1><p>${description} ${link('../../science/deep-evidence/', 'How we reconstruct Earth')}</p></div>${rows}`,
    false,
  );
}

function chapter(title: string, content: string): string {
  return content === ''
    ? ''
    : `<section class="entry"><h2>${escaped(title)}</h2><div>${content}</div></section>`;
}

function topicPage(
  p: GuideText,
  group: string,
  why: Why,
  related: SearchEntry[],
  bib: Bibliography,
): string {
  const path = topicPath(key(p));
  bib.record(why.sources, path, p.title);
  bib.record(why.evidence?.map((e) => e.source) ?? [], path, p.title);
  bib.record(why.reading ?? [], path, p.title, true);
  const evidence =
    why.evidence
      ?.map(
        (e) =>
          `<h3>${escaped(e.name)}</h3>${paragraphs(e.says)}<p class="related">${references([e.source])}</p>`,
      )
      .join('') ?? '';
  const confidence = why.certainty?.map(paragraphs).join('') ?? '';
  const viewing = p.anchors[0]?.view;
  if (viewing === undefined) throw new Error('Missing view for ' + p.id);
  const reading = why.reading?.map((id) => '<p>' + references([id]) + '</p>').join('') ?? '';
  const description = summary([why.what, why.others].join(' ').trim());
  return guidePage(
    path,
    why.title,
    description,
    `<article itemscope itemtype="https://schema.org/Article">
 <div class="library-title"><p class="label">${link('../../library/', 'Library')} / ${subjectLabel(group)}</p>
 <h1 itemprop="headline">${escaped(why.title)}</h1><div itemprop="description">${paragraphs(why.what)}</div>
 <a class="launch" href="../../?${escaped(viewing)}">Open in the simulator →</a></div>
 ${chapter('Explore further', related.length ? list(related, '../../') : '')}
 ${chapter('How the view is made', why.how !== undefined ? paragraphs(why.how) : '')}
 ${chapter('Evidence', evidence)}
 ${chapter('How certain is it?', confidence)}
 ${chapter('Other interpretations', why.others !== undefined ? paragraphs(why.others) : '')}
 ${chapter('Sources', `<ol class="citations">${why.sources.map((id) => '<li>' + references([id]) + '</li>').join('')}</ol>`)}
 ${chapter('Further reading', reading)}
 </article>`,
  );
}

function storyPage(
  p: GuideText,
  finds: GuideText[],
  bib: Bibliography,
  search: SearchEntry[],
): string {
  const path = storyPath(p);
  bib.record(p.sources, path, p.title);
  const examples = finds.filter(
    (f) => new URLSearchParams(f.anchors[0]?.view).get('layers') === key(p),
  );
  const body = examples
    .map((f) => record(f, path, WHYS[topicFor(p) as WhyId].title, bib, search))
    .join('');
  return guidePage(
    path,
    p.title,
    summary(p.text),
    `<article itemscope itemtype="https://schema.org/Article">
 <div class="library-title"><p class="label">${link('../../library/', 'Library')} / Stories</p>
 <h1 itemprop="headline">${escaped(p.title)}</h1>
 <p class="scene">${views(p)} · ${link('../../' + topicPath(topicFor(p)), 'How the view is made')}</p></div>
 <div class="prose">${paragraphs(p.text)}<p class="related"><strong>Sources</strong> ${references(p.sources)}</p></div>
 ${examples.length ? `<p class="label">${String(examples.length)} finds</p>` : ''}${body}
 </article>`,
  );
}

export function addLibrary(
  pages: Map<string, string>,
  passages: GuideText[],
  catalogue: Catalogue,
  eclipses: readonly FamousEclipse[],
): SearchEntry[] {
  const bib = new Bibliography(catalogue);
  const search: SearchEntry[] = [];
  const directoryItems: SearchEntry[] = [
    { group: 'Collections', title: 'Eclipse records', path: 'eclipses/' },
    { group: 'Collections', title: 'Geological time', path: 'library/geological-time/' },
    { group: 'Collections', title: 'Research references', path: 'references/' },
    { group: 'Collections', title: 'Data catalogue', path: 'data/' },
  ];
  const groups = collections(passages);
  const byId = new Map(passages.map((p) => [p.id, p]));
  const stories = passages.filter((p) => p.kind === 'story');
  const finds = passages.filter((p) => p.kind === 'find');
  for (const [group, ids] of Object.entries(SUBJECTS)) {
    for (const id of ids) {
      const p = byId.get('why:' + id);
      if (!p) throw new Error('Missing guide topic ' + id);
      const path = topicPath(id);
      const title = id === 'delta-t' ? 'Earth’s rotation and eclipse paths (ΔT)' : p.title;
      directoryItems.push({ group, title, path });
      if (id === 'delta-t') {
        bib.record(p.sources, path, title);
        continue;
      }
      const related: SearchEntry[] = [
        ...relatedGuides(path),
        ...groups.filter((c) => c.topic === slug(id)),
      ];
      for (const story of stories.filter((s) => topicFor(s) === id))
        related.push({ title: story.title, path: storyPath(story), group: 'Stories' });
      if (id === 'eclipses' || id === 'deep-evidence')
        related.push(
          ...directoryItems.filter(
            (x) => x.path === (id === 'eclipses' ? 'eclipses/' : 'library/geological-time/'),
          ),
        );
      pages.set(path, topicPage(p, group, WHYS[id], related, bib));
    }
  }
  for (const p of stories) {
    directoryItems.push({ group: 'Stories', title: p.title, path: storyPath(p) });
    pages.set(storyPath(p), storyPage(p, finds, bib, search));
  }
  for (const c of groups) {
    directoryItems.push({ title: c.title, group: c.group, path: c.path });
    pages.set(c.path, collectionPage(c, bib, search));
  }
  for (const e of eclipses) {
    const path = 'eclipses/' + e.id + '/';
    bib.record(['skyfield', 'de441'], path, e.title);
    search.push({ title: e.title, path, group: 'Eclipses', terms: e.id + ' ' + e.source });
  }
  pages.set('library/geological-time/', periodGuide(bib, search));
  addThemes(pages, directoryItems, search, bib);
  pages.set('library/', directory(directoryItems));
  search.unshift(...directoryItems);
  bib.pages(pages, search, eclipses);
  return search;
}
