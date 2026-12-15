import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import why from '../../sources/whys/grasslands.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { EVIDENCE } from './evidence';
import { GRASS_FINDS, type Claim, type GrassFind } from './finds';
import { SHOWN, UNREAD } from './notes';

const DATA = sites as StoryFinds;

function claimsOf(find: GrassFind): Claim[] {
  return [find.vegetation, find.when, find.what, find.argued, find.unread, find.where].filter(
    (claim): claim is Claim => claim !== undefined,
  );
}

const STORY_CLAIMS: readonly Claim[] = [
  ...EVIDENCE.map((kind) => kind.defined),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const ALL_CLAIMS: readonly Claim[] = [...GRASS_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];
const ALL_TEXT = [
  ...ALL_CLAIMS.map((claim) => claim.text),
  ...GRASS_FINDS.flatMap((each) => [each.name, each.measured]),
].join(' ');

const find = (id: string): GrassFind => {
  const each = GRASS_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('the grasslands’ finds’ text (#1781)', () => {
  it('names the same 25 finds as the places file, each once, oldest first', () => {
    const ids = GRASS_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(25);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every kind of evidence at least one find, fossil soils the sixth', () => {
    expect(new Set(GRASS_FINDS.map((each) => each.evidence))).toEqual(
      new Set(EVIDENCE.map((kind) => kind.id)),
    );
    expect(EVIDENCE.map((kind) => kind.id)).toEqual([
      'phytoliths',
      'pollen',
      'teeth',
      'isotopes',
      'macrofossils',
      'soils',
    ]);
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of GRASS_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toMatch(
        new RegExp(`\\b${String(ma).replace('.', '\\.')} Ma`),
      );
    }
  });

  it('keeps the rulings: the two fossil-soil finds and Mazongshan dashed, paired with the other reading', () => {
    expect(GRASS_FINDS.filter((each) => each.disputed === true).map((each) => each.id)).toEqual([
      'mazongshan-equijubus-grass',
      'canadon-vaca-eocene-savanna',
      'john-day-bunch-to-sod-grassland',
    ]);
    expect(find('john-day-bunch-to-sod-grassland').evidence).toBe('soils');
    expect(find('canadon-vaca-eocene-savanna').evidence).toBe('soils');
    expect(allText('canadon-vaca-eocene-savanna')).toContain('Vacan-aged deposits');
    expect(allText('john-day-bunch-to-sod-grassland')).toContain('Jardine');
    expect(allText('john-day-bunch-to-sod-grassland')).toContain('119.66659° W');
    expect(allText('mazongshan-equijubus-grass')).toContain('needs to be investigated further');
    expect(allText('mazongshan-equijubus-grass')).toContain('cementum ‘jacket’');
  });

  it('quotes nothing from the three papers found only on third-party hosts, and cites them by DOI', () => {
    for (const id of ['cerling1997', 'herbert2016', 'bond2008']) {
      expect(SOURCES).not.toHaveProperty(id);
    }
    for (const doi of [
      'doi:10.1038/38229',
      'doi:10.1038/ngeo2813',
      'doi:10.1146/annurev.ecolsys.39.110707.173411',
    ]) {
      expect(ALL_TEXT).toContain(doi);
    }
    expect(ALL_TEXT).not.toContain(
      'Between 8 and 6 million years ago, there was a global increase',
    );
    expect(ALL_TEXT).not.toContain('aridity is a poor predictor');
    expect(ALL_TEXT).not.toContain('Charcoal records in marine sediments increased exponentially');
  });

  it('applies the second check’s fixes to the numbers and hedges', () => {
    expect(allText('lameta-coprolite-grass')).toContain('67–65 Ma');
    expect(allText('lameta-coprolite-grass')).toContain('hypothetical');
    expect(allText('mazongshan-equijubus-grass')).toContain('an early relative of the duck-billed');
    expect(allText('mazongshan-equijubus-grass')).toContain('113–101 Ma');
    expect(allText('ellis-county-berriochloa-anthoecia')).not.toMatch(/18 ?± ?3\.6/);
    expect(allText('ellis-county-berriochloa-anthoecia')).toContain('one Panicum');
    expect(allText('ellis-county-berriochloa-anthoecia')).toContain('outside Nebraska');
    expect(allText('optima-horses-eat-c4')).toContain('partly C4');
    expect(allText('optima-horses-eat-c4')).toContain('cannot be fully discounted');
    expect(allText('meade-basin-c4-soils-and-waxes')).toContain('Fox et al. 2012a');
    expect(allText('meade-basin-c4-soils-and-waxes')).toContain('no observable temporal trend');
    expect(allText('tugen-hills-mosaic')).toContain('if representative of the original vegetation');
    expect(allText('tugen-hills-mosaic')).toContain('greater than that of any modern');
    expect(allText('awash-turkana-woody-cover')).toContain('If either species of Ardipithecus');
    expect(allText('potwar-siwalik-fire-and-waxes')).toContain('We suggest that similar changes');
    expect(allText('pikermi-c4-phytoliths')).toContain('Quade and colleagues, 1994');
    expect(allText('tianshui-yaodian-pollen')).toContain('after Tong and colleagues, 1995');
    expect(allText('junggar-halamagai-open-c3')).toContain('Burdigalian');
    expect(allText('junggar-halamagai-open-c3')).toContain('do not agree');
    expect(allText('chinchilla-marsupial-enamel')).toContain('Suess');
    expect(allText('chinchilla-marsupial-enamel')).toContain('100% C3');
    expect(allText('odp-763-northwest-australia')).toContain('Karatsolis');
    expect(allText('odp-763-northwest-australia')).toContain('reworking');
    expect(allText('nebraska-phytoliths-bamboo-to-pooid')).toContain('sums up earlier work');
    expect(allText('moroto-early-miocene-c4')).toContain('accepted manuscript');
    expect(allText('somali-basin-plant-waxes')).toContain('Early Edition');
  });

  it('limits early fire to West Africa and the Siwaliks', () => {
    const why = DISPUTES.find((dispute) => dispute.id === 'why-c4');
    expect(why?.claims.map((claim) => claim.text).join(' ')).toContain(
      'Early fire is shown here for West Africa and the Siwaliks only',
    );
  });

  it('shows the disputes both ways', () => {
    expect(DISPUTES.map((dispute) => dispute.id)).toEqual([
      'grass-age',
      'north-america',
      'south-america',
      'africa',
      'why-c4',
      'siwaliks',
      'aegean',
    ]);
    for (const each of DISPUTES) expect(each.claims.length, each.id).toBeGreaterThan(1);
  });

  it('names what could not be read, the Tennessee grass among it', () => {
    expect(UNREAD.text).toContain('Crepet & Feldman 1991');
    expect(UNREAD.text).toContain('Andrae et al. 2018');
    expect(UNREAD.text).toContain('Bellosi and colleagues’ rebuttal of 2021');
  });

  it('lists in the layer’s why every source its finds and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...ALL_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
