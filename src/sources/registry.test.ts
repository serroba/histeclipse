import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { PERIOD_EVIDENCE } from './periodEvidence';
import { CITATIONS, citation, WHYS } from './content';
import { bibtexUrl, doiOf, SOURCES, WHY_IDS, type SourceId } from './registry';
import { WHYS_CONTENT } from './whys';
import NO_DOI from './noDoi.json' with { type: 'json' };
import providers from '../data/scientificProviders.json' with { type: 'json' };
import { dataPage, escaped } from '../data/dataPage';
import { catalogueOf } from '../data/servedCatalog';
import { servedCatalogue } from '../../vite.catalog';

/**
 * A source's shape, as `Source` declares it: sources.json is content, checked here (#383). Its full
 * reference is not a field: it goes in citations.json, under the same key (#220).
 */
const SourceSchema = v.strictObject({
  name: v.pipe(v.string(), v.minLength(1)),
  kind: v.picklist(['paper', 'dataset', 'model', 'imagery', 'catalogue', 'reference']),
  url: v.pipe(v.string(), v.url()),
  summary: v.optional(v.pipe(v.string(), v.minLength(1))),
  licence: v.optional(v.pipe(v.string(), v.minLength(1))),
  nonCommercial: v.optional(v.literal(true)),
});

/** A why's shape, as `Why` declares it: each file in whys/ is content, checked here (#383). */
const WhySchema = v.strictObject({
  title: v.pipe(v.string(), v.minLength(1)),
  what: v.pipe(v.string(), v.minLength(1)),
  sources: v.array(v.string()),
  how: v.optional(v.string()),
  others: v.optional(v.string()),
  evidence: v.optional(
    v.array(v.strictObject({ name: v.string(), says: v.string(), source: v.string() })),
  ),
  certainty: v.optional(v.array(v.string())),
  reading: v.optional(v.array(v.string())),
});

describe('the registry’s content', () => {
  it.each(Object.entries(SOURCES))('source %s has the shape of a Source', (_id, source) => {
    expect(v.safeParse(SourceSchema, source).issues).toBeUndefined();
  });

  it.each(Object.entries(WHYS))('why %s has the shape of a Why', (_id, why) => {
    expect(v.safeParse(WhySchema, why).issues).toBeUndefined();
  });
});

describe('what loads with the why panel (#220)', () => {
  it('names every why in WHY_IDS, in the order whys.ts keeps them', () => {
    expect(WHY_IDS).toEqual(Object.keys(WHYS_CONTENT));
  });

  it('gives every source, and only those, a full reference', () => {
    // A new source: its name, kind, link and licence in sources.json, its reference here.
    expect(Object.keys(CITATIONS).sort(), 'every source in citations.json too').toEqual(
      Object.keys(SOURCES).sort(),
    );
    for (const cite of Object.values(CITATIONS)) expect(cite.length).toBeGreaterThan(0);
  });
});

describe('where everything comes from', () => {
  it('rests every why on sources the registry knows, with a sentence on what it shows', () => {
    for (const why of Object.values(WHYS)) {
      expect(why.sources.length).toBeGreaterThan(0);
      expect(why.what.length).toBeGreaterThan(10);
      for (const id of why.sources) expect(SOURCES).toHaveProperty(id);
    }
  });

  it.each([
    'futures',
    'temperature',
    'warming',
    'boundaries',
    'industrial',
    'sealevel',
    'seaTrend',
    'amoc',
    'carbonBudget',
    'air',
    'frozen',
    'oceanHeat',
    'rain',
    'oceanTemp',
    'oceanOxygen',
    'oceanAcidity',
    'oceanCurrents',
    'enso',
    'landWater',
    'groundwater',
    'haze',
    'ozone',
    'ice-surface',
  ] as const)('explains uncertainty in %s with a link to the physical science assessment', (id) => {
    const notes = WHYS_CONTENT[id].certainty.join(' ');
    expect(notes).toMatch(/IPCC AR6, Chapter \d+\]\(\w+2021\)/);
  });

  it('links every source over https, and flags non-commercial terms with a licence', () => {
    for (const source of Object.values(SOURCES)) {
      expect(source.url).toMatch(/^https:\/\//);
      if ('nonCommercial' in source) expect(source.licence).toMatch(/non-commercial|NC/i);
    }
  });

  it('points every piece of evidence and every reading at a registered source', () => {
    for (const why of Object.values(WHYS)) {
      for (const item of 'evidence' in why ? why.evidence : []) {
        expect(SOURCES).toHaveProperty(item.source);
        expect(item.says.length).toBeGreaterThan(40);
      }
      for (const id of 'reading' in why ? why.reading : []) expect(SOURCES).toHaveProperty(id);
    }
  });

  it('links each independent release to all its credited sources in the catalogue', () => {
    const page = dataPage(
      catalogueOf([], () => null),
      SOURCES,
    );
    const releases = page.split('</p>');
    for (const pin of Object.values(providers)) {
      const manifest = pin.root + 'releases/' + pin.release + '/manifest.json';
      const entry = releases.find((text) => text.includes(manifest));
      for (const id of pin.sources) {
        const source = SOURCES[id as SourceId];
        expect(entry, pin.release).toContain(
          `href="${escaped(source.url)}">${escaped(source.name)}</a>`,
        );
      }
    }
  });

  it('uses every source somewhere', () => {
    const used = new Set<SourceId>(
      Object.values(WHYS).flatMap((why) => [
        ...why.sources,
        ...('evidence' in why ? why.evidence.map((item) => item.source) : []),
        ...('reading' in why ? why.reading : []),
      ]),
    );
    for (const entry of Object.values(PERIOD_EVIDENCE)) {
      for (const id of entry.sources) used.add(id);
    }
    for (const provider of Object.values(providers)) {
      for (const id of provider.sources) {
        expect(SOURCES).toHaveProperty(id);
        used.add(id as SourceId);
      }
    }
    // A source a served file names in its header is used too (#1318): the file credits it.
    for (const dataset of servedCatalogue(process.cwd()).datasets) {
      for (const part of dataset.parts)
        for (const id of part.sources ?? []) used.add(id as SourceId);
    }
    for (const id of Object.keys(SOURCES)) expect(used).toContain(id);
  });
});

describe('citing a source', () => {
  it('keeps the Mekong elevation and water mask credits separate in Climate futures', () => {
    expect(WHYS.futures.reading).toEqual(
      expect.arrayContaining(['mekongDeltaDTM', 'seeger2026', 'pronkDeltaDTM', 'copernicusWbm']),
    );
    expect(SOURCES.mekongDeltaDTM.nonCommercial).toBe(true);
    expect(citation('mekongDeltaDTM')).toContain('CC BY-NC-SA 4.0');
    expect(citation('mekongDeltaDTM')).toContain(doiOf(SOURCES.pronkDeltaDTM));
    expect(citation('seeger2026')).toContain('10.1038/s41598-026-38315-y');
    const mask = citation('copernicusWbm');
    expect(mask).toContain('produced using Copernicus WorldDEM-30');
    expect(mask).toContain('do not incur any liability');
    expect(mask).not.toContain('CC BY-NC-SA');
  });

  it('copies the full reference, where to find it, and its licence', () => {
    expect(citation('archaeoglobe')).toBe(
      'ArchaeoGLOBE Project (2019), Archaeological assessment reveals Earth’s early transformation through land use, Science 365, 897; Harvard Dataverse. https://doi.org/10.1126/science.aax1192 Licence: CC0 1.0.',
    );
    expect(citation('impactEarth')).not.toContain('Licence');
  });

  it('finds a DOI in a link, and Crossref’s BibTeX for it', () => {
    expect(doiOf(SOURCES.archaeoglobe)).toBe('10.1126/science.aax1192');
    expect(bibtexUrl(SOURCES.archaeoglobe)).toBe(
      'https://api.crossref.org/works/10.1126/science.aax1192/transform/application/x-bibtex',
    );
    expect(doiOf(SOURCES.macrostrat)).toBeNull();
    expect(bibtexUrl(SOURCES.macrostrat)).toBeNull();
  });
});

describe('the sources without a DOI (#1620)', () => {
  // A citation links to its DOI where one exists; where none does, noDoi.json says why, so a
  // missing DOI is a decision written down, not an oversight.
  it('says why for every source whose link is not a DOI, and for no other', () => {
    const without = Object.entries(SOURCES)
      .filter(([, source]) => doiOf(source) === null)
      .map(([id]) => id);
    expect(Object.keys(NO_DOI)).toEqual(without);
    for (const reason of Object.values(NO_DOI)) expect(reason.length).toBeGreaterThan(5);
  });
});

describe('sources.json', () => {
  // A new source goes in its place by id, not at the end, so two branches adding sources rarely
  // touch the same lines (#479). The whys keep their order: the search's passages and their
  // vectors are built in it.
  it('lists its sources in order of their ids', () => {
    const ids = Object.keys(SOURCES);
    expect(ids).toEqual([...ids].sort());
  });
});

describe('the telescopes’ sources (#847)', () => {
  it('rests every telescope on sources the registry knows, and the Telescopes why on all of them', () => {
    const file = JSON.parse(readFileSync('public/data/telescopes.json', 'utf8')) as {
      telescopes: { sources: string[] }[];
    };
    const cited = new Set(file.telescopes.flatMap((telescope) => telescope.sources));
    for (const source of cited) expect(SOURCES, source).toHaveProperty(source);
    // The why cites them all, and what draws the space telescopes' orbits (#849).
    for (const source of cited) expect(WHYS.telescopes.sources).toContain(source);
  });
});
