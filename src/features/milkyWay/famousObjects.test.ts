import { describe, expect, it } from 'vitest';

import { comovingDistance, mlyFromMpcOverH } from '../../astro/expansion';
import { citedIds } from '../../sources/cite';
import { SOURCES } from '../../sources/registry';
import {
  FAMOUS,
  FAMOUS_KINDS,
  famousByKey,
  famousDistanceMly,
  famousKey,
  famousTarget,
  lookbackGyr,
} from './famousObjects';

const byId = (id: string) => {
  const item = FAMOUS.find((candidate) => candidate.id === id);
  if (!item) throw new Error('missing ' + id);
  return item;
};

describe('the famous objects', () => {
  it('each has its own link key, and the key finds it again', () => {
    const ids = FAMOUS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of FAMOUS) {
      expect(item.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(famousByKey(famousKey(item))).toBe(item);
    }
    expect(famousByKey('galaxy-m31')).toBeUndefined();
    expect(famousByKey(null)).toBeUndefined();
  });

  it('sits on the sky, beyond the Galaxy, of a kind the legend names', () => {
    for (const item of FAMOUS) {
      expect(item.ra).toBeGreaterThanOrEqual(0);
      expect(item.ra).toBeLessThan(360);
      expect(Math.abs(item.dec)).toBeLessThanOrEqual(90);
      expect(item.redshift).toBeGreaterThan(0);
      expect(FAMOUS_KINDS[item.kind].label).not.toBe('');
      // A lens is placed at the lens, in front of what it bends; only lenses carry one.
      expect(item.kind === 'lens', item.id).toBe(item.lensed !== undefined);
      if (item.lensed) expect(item.lensed.redshift, item.id).toBeGreaterThan(item.redshift);
      // Only a structure is drawn with its size.
      if (item.diameterMly !== undefined) expect(item.kind, item.id).toBe('structure');
    }
  });

  it('cites a registered source for where it is, for its story, and for every estimate', () => {
    const cited = (text: string) => citedIds(text).filter((id) => id in SOURCES);
    for (const item of FAMOUS) {
      expect(cited(item.measured), item.id).not.toEqual([]);
      expect(cited(item.story), item.id).not.toEqual([]);
      for (const { values } of item.estimates ?? []) {
        expect(values.length, item.id).toBeGreaterThan(1);
        for (const estimate of values) expect(cited(estimate.source), item.id).not.toEqual([]);
      }
      expect(item.question).toMatch(/\?$/);
    }
  });

  it('holds the heaviest black holes claimed, and every weight where papers disagree', () => {
    const weights = (id: string) =>
      byId(id)
        .estimates?.filter(({ quantity }) => quantity.startsWith('Mass of the'))
        .flatMap(({ values }) => values.map(({ value }) => value));
    for (const id of ['phoenix-a', 'ton-618', 'ic-1101', 'holmberg-15a', 'abell-1201', 'oj-287'])
      expect(weights(id)?.length, id).toBeGreaterThan(1);
    // Two that were lowered later: neither the old weight nor the new stands alone.
    expect(weights('smss-j2157-3602')).toContain('about 21 billion Suns');
    expect(weights('smss-j0529-4351')).toContain('about 0.8 billion Suns');
    expect(byId('s5-0014-81').story).toContain('40 billion Suns');
    expect(byId('cosmic-horseshoe').story).toContain('36 billion Suns');
    expect(byId('ngc-1600').story).toContain('17 ± 1.5 billion Suns');
  });

  it('is as far today as the expansion model puts its redshift, its light as old as it says', () => {
    const quasar = byId('j0313-1806');
    expect(famousDistanceMly(quasar)).toBeCloseTo(comovingDistance(7.642) * 1000, 6);
    // Wang et al. (2021): about 670 million years after the Big Bang.
    expect(lookbackGyr(quasar)).toBeGreaterThan(13);
    expect(lookbackGyr(quasar)).toBeLessThan(13.2);
    expect(lookbackGyr(byId('ton-618'))).toBeCloseTo(10.8, 0);
  });

  it('frames each from a third of its distance beyond it', () => {
    const item = byId('ton-618');
    expect(famousTarget(item)).toEqual({
      ra: item.ra,
      dec: item.dec,
      distanceMly: famousDistanceMly(item),
      standOff: famousDistanceMly(item) / 3,
    });
  });

  it('turns a size printed in megaparsecs over h into light-years at the site’s expansion rate', () => {
    // h = 0.6766: 100 Mpc/h is 147.8 Mpc, 482 million light-years.
    expect(mlyFromMpcOverH(100)).toBeCloseTo(482.05, 1);
  });
});
