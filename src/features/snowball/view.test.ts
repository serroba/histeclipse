import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/snowball.json';
import { SnowballSitesSchema } from '../../data/snowball';
import { defaultViewState, withLayer } from '../../state/viewState';
import * as v from 'valibot';
import { GLACIATIONS, glaciationOf, estimateOf, SITE_NOTES } from './glaciations';
import {
  playedIce,
  glaciationNear,
  pickedMark,
  platesFact,
  snowballCard,
  snowballMarks,
  snowballMoments,
  snowballOn,
  snowballText,
} from './view';

const data = v.parse(SnowballSitesSchema, sites);
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on = {
  ...off,
  layers: withLayer(off.layers, 'snowball', true),
  ma: 700,
  deepScale: 'eons',
} as const;

describe('the snowball glaciations', () => {
  it('draws in deep time on a span reaching the Cryogenian, not on the ice ages’', () => {
    expect(snowballOn(on)).toBe(true);
    expect(snowballOn(off)).toBe(false);
    expect(snowballOn({ ...on, deepScale: 'ice' })).toBe(false);
    expect(snowballOn({ ...on, ma: null })).toBe(false);
    expect(snowballOn({ ...on, mode: 'sky' })).toBe(false);
  });

  it('finds the glaciation a moment falls in, or the nearest within 5 million years', () => {
    expect(glaciationNear(700)?.id).toBe('sturtian');
    expect(glaciationNear(721)?.id).toBe('sturtian');
    expect(glaciationNear(640)?.id).toBe('marinoan');
    expect(glaciationNear(631)?.id).toBe('marinoan');
    // Between the two, the nearer: 655 is 3.5 Myr after the Sturtian, 5.1 before the Marinoan.
    expect(glaciationNear(655)?.id).toBe('sturtian');
    expect(glaciationNear(653)?.id).toBe('marinoan');
    // Within reach of both: 4.5 Myr after one, 4.1 before the other.
    expect(glaciationNear(654)?.id).toBe('marinoan');
    expect(glaciationNear(740)).toBeNull();
    expect(glaciationNear(600)).toBeNull();
  });

  it('marks each glaciation’s places where the plates had them, and nothing far from both', () => {
    const sturtian = snowballMarks(data, 700);
    expect(sturtian.map(({ site }) => site.id)).toEqual([
      'franklin',
      'mackenzie-mountains',
      'otavi',
    ]);
    expect(snowballText(sturtian)).toBe('Sturtian glaciation');
    const marinoan = snowballMarks(data, 640);
    expect(marinoan.map(({ site }) => site.id)).toEqual([
      'mackenzie-mountains',
      'otavi',
      'three-gorges',
      'elatina',
    ]);
    expect(snowballMarks(data, 500)).toEqual([]);
    // The first snowball, at today's place: no plate model reaches back so far (#1551).
    const [first] = snowballMarks(data, 2430);
    expect(first?.kind).toBe('makganyene');
    expect(snowballText(snowballMarks(data, 2430))).toBe('Makganyene glaciation');
    expect(snowballText([])).toBe('No snowball glaciation near this moment.');
    expect(pickedMark(marinoan, 'elatina')?.site.name).toBe('Flinders Ranges, South Australia');
  });

  it('eases play at each glaciation’s start and end', () => {
    expect(snowballMoments()).toEqual([2426, 717.5, 658.5, 649.9, 634.7]);
  });

  it('gives each glaciation the Snowball Earth milestone’s dates', () => {
    expect(estimateOf(glaciationOf('sturtian'))).toBe(
      '717.5–658.5 million years ago (Hoffman et al. 2017, Science Advances 3)',
    );
    expect(() => glaciationOf('gaskiers' as never)).toThrow();
  });

  it('says on a card how it began, lasted and ended, what is argued, and whose', () => {
    const [franklin] = snowballMarks(data, 716);
    if (franklin?.kind !== 'cryogenian') throw new Error('no Franklin mark');
    const card = snowballCard(franklin, platesFact(data, franklin.site, 716));
    expect(card.title).toBe('Sturtian glaciation');
    expect(card.vignette?.asset).toBe('sturtian');
    const facts = Object.fromEntries(card.facts);
    expect(facts['Here']).toBe('Franklin province, Victoria Island: argued to have set it off');
    expect(facts['Shows']).toContain('716.33 ± 0.54');
    expect(facts['Plates']).toMatch(
      /^\[Cao et al.\]\(cao2024\)’s \(2024\) plate model.*puts it at \d+°[NS] then/,
    );
    expect(card.note).toContain('slushball');
    for (const link of [
      { label: 'Macdonald et al. 2010', href: 'https://doi.org/10.1126/science.1183325' },
      { label: 'Cox et al. 2016', href: 'https://doi.org/10.1016/j.epsl.2016.04.016' },
      { label: 'Hyde et al. 2000', href: 'https://doi.org/10.1038/35013005' },
      { label: 'Cao et al. 2024', href: 'https://doi.org/10.5281/zenodo.13628813' },
    ])
      expect(card.links).toContainEqual(link);
  });

  it('sets the evidence each way on a card, the ice chosen saying whose view it is (#1550)', () => {
    const [mark] = snowballMarks(data, 640);
    if (mark?.kind !== 'cryogenian') throw new Error('no mark');
    const slush = snowballCard(mark, null, 'slush');
    const facts = Object.fromEntries(slush.facts);
    expect(facts['Frozen over?']).toMatch(/^Argued: 6 studies .* 4 as open water/);
    expect(facts['Drawn']).toContain('slushball');
    for (const link of [
      { label: 'Allen & Etienne 2008', href: 'https://doi.org/10.1038/ngeo355' },
      { label: 'Rieu et al. 2007', href: 'https://doi.org/10.1130/G23400A.1' },
      { label: 'Le Heron et al. 2021', href: 'https://doi.org/10.1130/G48208.1' },
      { label: 'Benn et al. 2015', href: 'https://doi.org/10.1038/ngeo2502' },
    ])
      expect(slush.links).toContainEqual(link);
    expect(Object.fromEntries(snowballCard(mark).facts)['Drawn']).toContain('hard snowball');
  });

  it('leaves out what a card has none of', () => {
    const [mark] = snowballMarks(data, 640);
    if (mark?.kind !== 'cryogenian') throw new Error('no mark');
    const bare = snowballCard({ ...mark, site: { ...mark.site, id: 'unnoted' } });
    const labels = bare.facts.map(([label]) => label);
    expect(labels).not.toContain('Shows');
    expect(labels).not.toContain('Plates');
    const unpictured = snowballCard({ ...mark, glaciation: { ...mark.glaciation, estimate: 'x' } });
    expect(unpictured.vignette).toBeUndefined();
    expect(Object.fromEntries(unpictured.facts)['When']).toBe(
      'About 649.9 to 634.7 million years ago',
    );
    expect(platesFact(data, { ...mark.site, then: [null] }, 640)).toBeNull();
  });

  it('has a note for every place, and every glaciation a place', () => {
    for (const site of data.sites) expect(SITE_NOTES[site.id]).toBeDefined();
    for (const glaciation of GLACIATIONS)
      expect(data.sites.some((site) => site.glaciations.includes(glaciation.id))).toBe(true);
  });

  it('draws the ice deep time passes through, with the layer on, as far as the snowball chosen (#1573)', () => {
    const base = off;
    const on = { ...base, layers: withLayer(base.layers, 'snowball', true) };
    expect(playedIce({ ...on, ma: 700, snowball: 'hard' })).toEqual({ reach: 90, dust: 0 });
    expect(playedIce({ ...on, ma: 700, snowball: 'slush' })?.reach).toBeLessThan(90);
    expect(playedIce({ ...on, ma: 659, snowball: 'hard' })?.dust).toBeGreaterThan(0.9);
    expect(playedIce({ ...on, ma: 653, snowball: 'hard' })).toBeNull();
    expect(playedIce({ ...on, ma: null, snowball: 'hard' })).toBeNull();
    expect(playedIce({ ...off, ma: 700, snowball: 'hard' })).toBeNull();
  });
});
