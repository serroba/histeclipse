import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { evidenceLine, evidenceName } from './evidence';
import { GRASS_FIGURES } from './figures';
import { GRASS_FINDS, type Evidence, type GrassId, type Region } from './finds';
import { regionName } from './regions';
import { findCard, findClass, grassMarks, grasslandsOn, grasslandsText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'grasslands', true), ma: 23.5 };

const find = (id: string) => {
  const found = GRASS_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the grasslands’ view (#1781)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(grasslandsOn(on)).toBe(true);
    expect(grasslandsOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(grasslandsOn({ ...on, layers: off.layers })).toBe(false);
    expect(grasslandsOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    expect(grassMarks(DATA, 107).map((mark) => mark.find.id)).toEqual([
      'mazongshan-equijubus-grass',
    ]);
    expect(grassMarks(DATA, 0).map((mark) => mark.find.id)).toContain('bison-mammoth-c4-since-lgm');
    expect(grassMarks(DATA, 85)).toEqual([]);
  });

  it('marks a drilling site at its age, carried with its coast', () => {
    expect(grassMarks(DATA, 10).map((mark) => mark.find.id)).toContain('somali-basin-plant-waxes');
    expect(grassMarks(DATA, 3.5).map((mark) => mark.find.id)).toEqual(
      expect.arrayContaining([
        'bay-of-bengal-u1445-indian-peninsula',
        'odp-763-northwest-australia',
      ]),
    );
  });

  it('says what is near, or that nothing is', () => {
    expect(grasslandsText(grassMarks(DATA, 107))).toBe('Grass on a dinosaur’s teeth, Mazongshan');
    expect(grasslandsText([])).toBe('No find of the grasslands near this moment.');
    expect(grasslandsText(grassMarks(DATA, 7))).toMatch(/^\d+ finds of the grasslands$/);
  });

  it('colours each find by its kind of evidence, and dashes one whose reading is argued', () => {
    expect(findClass(find('pikermi-c4-phytoliths'))).toBe('is-evidence-phytoliths');
    expect(findClass(find('john-day-bunch-to-sod-grassland'))).toBe(
      'is-evidence-soils is-disputed',
    );
    expect(evidenceLine(find('optima-horses-eat-c4'))).toBe(
      'Isotopes: carbon in tooth enamel; mesowear as a second line.',
    );
    expect(evidenceLine(find('canadon-vaca-eocene-savanna'))).toMatch(
      /^Fossil soils: .*\. Argued: its reading is disputed/,
    );
    expect(evidenceName('nope' as Evidence)).toBe('nope');
    expect(regionName('south-asia')).toBe('India and Pakistan');
    expect(regionName('nope' as Region)).toBe('nope');
  });

  it('opens a find’s card by its id, with its evidence, the plants then, its region, its place and its papers', () => {
    const card = findCard(DATA, 'tugen-hills-mosaic');
    expect(card?.title).toBe('Tugen Hills: a C3–C4 mosaic for 15 million years');
    const facts = new Map(card?.facts);
    expect(facts.get('Evidence')).toBe(
      'Isotopes: carbon in soil carbonates and soil organic matter.',
    );
    expect(facts.get('Region')).toBe('Africa');
    expect(facts.get('Plants then')).toContain('Open grasslands at no time dominated');
    expect(facts.get('Place')).toMatch(/^Muruyur beds, Tugen Hills, Baringo, Kenya\. /);
    expect(card?.links.map((link) => link.label)).toContain('Kingston, Marino & Hill 1994');
    expect(findCard(DATA, 'nope')).toBeNull();
    expect(findCard(DATA, 'tugen-hills-mosaic', 0)).toBeNull();
    expect(findCard(DATA, 'tugen-hills-mosaic', 15)).not.toBeNull();
  });

  it('gives a card its optional facts only where the find has them', () => {
    const bison = new Map(findCard(DATA, 'bison-mammoth-c4-since-lgm')?.facts);
    expect(bison.has('Argued')).toBe(true);
    expect(bison.has('Not read')).toBe(false);
    const lameta = new Map(findCard(DATA, 'lameta-coprolite-grass')?.facts);
    expect(lameta.has('Not read')).toBe(true);
  });

  it('puts each find’s picture on its card, as chosen: a crop, a Commons photo, a link, or none', () => {
    const card = (id: GrassId) => {
      const content = findCard(DATA, id);
      if (content === null) throw new Error(`no ${id}`);
      return withFigure(content, GRASS_FIGURES[id], '/');
    };
    expect(card('pikermi-c4-phytoliths').image?.src).toBe(
      '/pictures/finds/grasslands/pikermi-c4-phytoliths.webp',
    );
    expect(card('mazongshan-equijubus-grass').image?.credit).toMatch(/via Wikimedia Commons$/);
    expect(card('moroto-early-miocene-c4').image).toBeUndefined();
    expect(card('optima-horses-eat-c4').image).toBeUndefined();
  });
});
