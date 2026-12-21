import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { servedCatalogue } from '../../vite.catalog.ts';
import { guideFiles } from '../../vite.guide.ts';
import { parseViewState } from '../state/url';
import { SOURCES, WHY_IDS } from '../sources/registry';
import studies from '../sources/exoplanetReferences.json';
import { PERIODS } from '../deepTime/periods';
import { slug, type GuideText } from './guideCollections';
import { SITE, type SearchEntry } from './guidePage';

const files = await guideFiles(process.cwd());
const pages = new Map(
  [...files]
    .filter(([path]) => path.endsWith('index.html'))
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
