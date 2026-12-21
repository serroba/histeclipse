import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import { guideFiles } from '../../vite.guide.ts';
import { FamousEclipsesSchema, famousDate } from '../data/famousEclipses';
import { parseViewState } from '../state/url';
import { escaped } from '../data/dataPage';
import { SITE } from './guidePage';

const files = await guideFiles(process.cwd());
const { eclipses } = v.parse(
  FamousEclipsesSchema,
  JSON.parse(readFileSync('public/data/famous-eclipses.json', 'utf8')),
);
const html = (path: string): string => files.get(path + 'index.html') ?? '';

describe('the static eclipse guide', () => {
  it('lists every article once, under its own canonical URL, with distinct titles and descriptions', () => {
    const paths = [
      'eclipses/',
      'science/delta-t/',
      ...eclipses.map((entry) => 'eclipses/' + entry.id + '/'),
    ];
    const urls = Array.from(
      (files.get('sitemap.xml') ?? '').matchAll(/<loc>([^<]+)<\/loc>/g),
      (match) => match[1],
    );
    expect(urls).toEqual(
      expect.arrayContaining(['', 'explore/', 'data/', ...paths].map((path) => SITE + path)),
    );
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const path of paths) {
      const page = html(path);
      expect(page).toContain('rel="canonical" href="' + SITE + path + '"');
      expect(page).not.toContain('<script');
      expect(page).not.toContain('undefined');
      expect(page.match(/<h1\b/g)).toHaveLength(1);
      titles.add(/<title>(.+)<\/title>/.exec(page)?.[1] ?? '');
      descriptions.add(/name="description" content="(.+)"/.exec(page)?.[1] ?? '');
      for (const [, href = ''] of page.matchAll(/<a [^>]*href="([^"]+)"/g)) {
        const target = new URL(href, SITE + path);
        if (target.origin === new URL(SITE).origin)
          expect(urls).toContain(SITE + target.pathname.slice(1));
      }
    }
    for (const set of [titles, descriptions]) {
      expect(set.size).toBe(paths.length);
      expect(set.has('')).toBe(false);
    }
  });

  it.each(eclipses)('links $id to the selected date and observer in the simulator', (entry) => {
    expect(html('eclipses/')).toContain('href="' + entry.id + '/"');
    const page = html('eclipses/' + entry.id + '/');
    expect(page).toContain(escaped(entry.summary));
    if (entry.debateNote !== undefined) expect(page).toContain(escaped(entry.debateNote));
    expect(page.includes('class="samples"')).toBe(entry.place !== undefined);
    const view =
      /class="launch" href="\.\.\/\.\.\/\?([^"]+)"/.exec(page)?.[1]?.replaceAll('&amp;', '&') ?? '';
    const { state, warnings } = parseViewState(view, new Date(0));
    expect(warnings).toEqual([]);
    expect(state.selection).toEqual({ kind: entry.kind, date: famousDate(entry) });
    if (entry.place) {
      expect(state.location?.latitude).toBeCloseTo(entry.place.latitude, 4);
      expect(state.location?.longitude).toBeCloseTo(entry.place.longitude, 4);
    }
  });

  it('keeps the global classification separate from the result at the site', () => {
    const ugarit = html('eclipses/ugarit-1223-bce/');
    // The local peak differs from greatest eclipse worldwide (10:37 UT).
    expect(ugarit).toContain('t=-1222-03-05T11:29Z');
    expect(ugarit).toContain('10:37 UT');
    expect(ugarit).toContain('Total solar eclipse');
    expect(ugarit).toContain('Partial · 93.7%');
    expect(ugarit).toContain('https://doi.org/10.1038/338238a0');
    expect(html('eclipses/herod-1-bce/')).toContain('9 January 1 BCE');
    expect(html('eclipses/herod-1-bce/')).toContain('69.9° above');
    expect(html('science/delta-t/')).toContain('https://doi.org/10.1098/rspa.2020.0776');
  });
});
