import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import blackHoles from '../../public/data/black-holes.json' with { type: 'json' };
import { LY_PER_KPC } from '../astro/milkyWay';
import { arrivalSearch } from './destinations';
import { servedCatalogue } from '../../vite.catalog.ts';
import { guideFiles } from '../../vite.guide.ts';
import { parseViewState } from '../state/url';
import { SOURCES, WHY_IDS } from '../sources/registry';
import studies from '../sources/exoplanetReferences.json';
import { PERIODS } from '../deepTime/periods';
import { slug, type GuideText } from './guideCollections';
import { articles } from './themes';
import { TOPICS } from './topics';
import { LAYER_GROUPS } from '../layers/layers';
import { SITE, type SearchEntry } from './guidePage';

const files = await guideFiles(process.cwd());
const pages = new Map(
  [...files]
    .filter(([path]) => path.endsWith('index.html') && path !== 'explore/index.html')
    .map(([path, html]) => [path.slice(0, -10), html]),
);
const search = JSON.parse(files.get('library/search.json') ?? '[]') as SearchEntry[];
const { passages } = JSON.parse(readFileSync('public/data/passages.json', 'utf8')) as {
  passages: GuideText[];
};
const targets = new Set(['', 'data/', 'explore/', ...pages.keys()]);
for (const dataset of servedCatalogue(process.cwd()).datasets) targets.add('data/#' + dataset.id);
for (const [path, html] of pages) {
  for (const [, id = ''] of html.matchAll(/ id="([^"]+)"/g)) targets.add(path + '#' + id);
}

describe('science library and references', () => {
  it('publishes distinct pages with canonical addresses in the sitemap and leaves search data out', () => {
    const sitemap = Array.from(
      (files.get('sitemap.xml') ?? '').matchAll(/<loc>(.+?)<\/loc>/g),
      (m) => m[1],
    );
    expect(sitemap).toEqual(['', 'explore/', 'data/', ...pages.keys()].map((path) => SITE + path));
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const [path, page] of pages) {
      expect(page).toContain('rel="canonical" href="' + SITE + path + '"');
      expect(page).not.toMatch(/undefined|\(#\d+\)/);
      expect(page.match(/<h1\b/g)).toHaveLength(1);
      const ids = Array.from(page.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
      expect(new Set(ids).size, path).toBe(ids.length);
      titles.add(/<title>(.+)<\/title>/.exec(page)?.[1] ?? '');
      descriptions.add(/name="description" content="(.+)"/.exec(page)?.[1] ?? '');
    }
    for (const set of [titles, descriptions]) {
      expect(set.size).toBe(pages.size);
      expect(set.has('')).toBe(false);
    }
  });

  it('reaches every page from static links and resolves every internal fragment and search hit', () => {
    const broken: string[] = [];
    const reachable = new Set(['library/']);
    for (const path of reachable) {
      for (const [, href = ''] of (pages.get(path) ?? '').matchAll(/<a [^>]*href="([^"]+)"/g)) {
        const target = new URL(href, SITE + path);
        if (target.origin !== new URL(SITE).origin) continue;
        const dest = target.pathname.slice(1);
        if (!targets.has(dest + target.hash)) broken.push(path + ' → ' + href);
        reachable.add(dest);
      }
    }
    expect(broken.slice(0, 10)).toEqual([]);
    expect([...pages.keys()].filter((p) => !reachable.has(p))).toEqual([]);
    expect(search.filter((e) => !targets.has(e.path)).slice(0, 10)).toEqual([]);
  });

  it('includes every published passage, topic, geological period, source and planet study', () => {
    const indexed = new Set(search.map((e) => e.path));
    const fragments = new Set(search.map((e) => e.path.split('#')[1]));
    for (const id of WHY_IDS) expect(indexed.has('science/' + slug(id) + '/'), id).toBe(true);
    for (const p of passages) {
      const key = slug(p.id.split(':')[1] ?? '');
      if (p.kind === 'story') expect(indexed.has('stories/' + key + '/'), p.id).toBe(true);
      else if (p.kind === 'eclipse') expect(indexed.has('eclipses/' + key + '/'), p.id).toBe(true);
      else if (p.kind !== 'why') expect(fragments.has(p.id.replace(':', '-')), p.id).toBe(true);
    }
    for (const { name } of PERIODS)
      expect(indexed.has('library/geological-time/#' + name)).toBe(true);
    for (const id of Object.keys(SOURCES)) expect(fragments.has(id), id).toBe(true);
    expect([...fragments].filter((id) => id?.startsWith('study-') === true)).toHaveLength(
      studies.length,
    );
  });

  it('opens simulator links without parser warnings', () => {
    const failures: string[] = [];
    for (const [path, page] of pages) {
      for (const [, query = ''] of page.matchAll(/href="(?:\.\.\/)+\?([^"]+)"/g)) {
        const { warnings } = parseViewState(query.replaceAll('&amp;', '&'), new Date(0));
        if (warnings.length) failures.push([path, query, ...warnings].join(' '));
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });

  it('keeps source roles and reading suggestions separate', () => {
    expect(pages.get('references/a/')).toContain('href="../../stories/gw150914/"');
    expect(pages.get('references/m/')).toContain('51 Peg b · discovery');
    expect(pages.get('references/c/')).toContain('51 Peg b · orbit, star');
    expect(pages.get('science/deep-evidence/')).toContain('Further reading');
    expect([...pages.values()].some((html) => html.includes('Further reading for'))).toBe(true);
  });
});

describe('thematic landing pages', () => {
  const sections = TOPICS.map((topic) => 'themes/' + topic + '/');
  const all = sections.map((path) => pages.get(path) ?? '').join('');
  it('connects every Explore theme, layer and collection with the library', () => {
    const field = files.get('explore/index.html');
    const bots = files.get('llms.txt');
    for (const path of sections) {
      expect(pages.get('library/')).toContain('href="../' + path + '"');
      expect(field).toContain('href="../' + path + '"');
      expect(bots).toContain(SITE + path);
      expect(search.filter((e) => e.path === path)).toHaveLength(1);
      expect(pages.get(path)).toContain('aria-current="page"');
      expect(pages.get(path)).toContain('class="launch"');
      expect(pages.get(path)).not.toContain('<script');
    }
    for (const { layers } of LAYER_GROUPS)
      for (const layer of layers)
        expect(all).toContain('href="../../science/' + slug(layer.why) + '/"');
    for (const path of pages.keys()) {
      if (path.startsWith('stories/') || (path.startsWith('library/') && path !== 'library/'))
        expect(all).toContain('href="../../' + path + '"');
    }
  });
  it.each(articles)(
    'publishes $id once with a simulator view and cited sections',
    ({ id, parts }) => {
      const path = 'science/' + id + '/';
      const html = pages.get(path) ?? '';
      expect(all).toContain('href="../../' + path + '"');
      expect(search.filter((e) => e.path === path)).toHaveLength(1);
      expect(html).toContain('class="launch" href="../../?');
      expect(parts.length).toBeGreaterThanOrEqual(3);
      expect(html.match(/<strong>Sources<\/strong>/g)).toHaveLength(parts.length);
      expect(html).not.toContain('<script');
      expect(html).not.toContain('](doi:');
    },
  );
  it('links the feeding guide to the stream and its evidence', () => {
    const path = 'science/feeding-black-hole/';
    const html = pages.get(path) ?? '';
    for (const from of ['themes/space/', 'science/black-holes/', 'library/']) {
      expect(pages.get(from)).toContain('/' + path + '"');
    }
    expect(search.find((entry) => entry.path === path)?.terms).toContain(
      'V616 Monocerotis (A0620-00)',
    );
    expect(html).toContain('references/g/#gonzalez2010V616');
    expect(html).toContain('references/c/#corralSantana2016');
    const view = /class="launch" href="\.\.\/\.\.\/(\?[^"]+)"/.exec(html)?.[1] ?? '';
    const { state } = parseViewState(arrivalSearch(view), new Date(0));
    expect(state.galactic).toBe('v616-mon');
    expect(state.hole).toBe('v616-mon');
  });

  it('reproduces the nearby counts from the catalogue, including uncertain distances', () => {
    const html = pages.get('science/feeding-black-hole/') ?? '';
    for (const radius of [1000, 5000, 10000]) {
      const near = blackHoles.holes.filter(
        ({ kpc }) => kpc.best !== undefined && kpc.best * LY_PER_KPC <= radius,
      );
      const count = near.filter((hole) => hole.kind === 'xray').length;
      expect(html).toContain(`${radius.toLocaleString('en')} light-years`);
      expect(html).toContain(`${String(count)} of ${String(near.length)}`);
    }
    const feeding = blackHoles.holes.filter((hole) => hole.kind === 'xray');
    const within = (edge: 'low' | 'high') =>
      feeding.filter(({ kpc }) => (kpc[edge] ?? kpc.best ?? Infinity) * LY_PER_KPC <= 10000);
    expect(within('high')).toHaveLength(5);
    expect(within('low')).toHaveLength(9);
  });

  it('connects the two maps of Australia with competing dates and their bibliography', () => {
    const page = pages.get('science/ancient-australia/');
    expect(page).toContain('ma=0.06&amp;scale=ice');
    expect(page).toContain('ma=100&amp;scale=all');
    expect(page).toContain('https://doi.org/10.1038/nature22968');
    expect(page).toContain('https://doi.org/10.1073/pnas.1808385115');
    expect(pages.get('science/human-migration/')).toContain(
      'href="../../science/ancient-australia/"',
    );
    const ref = search.find((e) => e.path.endsWith('#humanFinds'))?.path.split('#')[0] ?? '';
    const row = pages.get(ref)?.split('id="humanFinds"')[1]?.split('</article>')[0];
    expect(row).toContain('href="../../science/ancient-australia/"');
  });
});
