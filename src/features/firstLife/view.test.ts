import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-life.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { evidenceName } from './evidence';
import type { Evidence } from './finds';
import { LIFE_FIGURES } from './figures';
import { LIFE_FINDS, type LifeId } from './finds';
import { rowName, type RowId } from './rows';
import { evidenceLine, findCard, findClass, firstLifeOn, firstLifeText, lifeMarks } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'firstLife', true),
  ma: 3430,
  deepScale: 'eons',
};

const find = (id: string) => {
  const found = LIFE_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('First life’s view (#1765)', () => {
  it('draws in deep time, on the globe, on the eons’ span only', () => {
    expect(firstLifeOn(on)).toBe(true);
    expect(firstLifeOn({ ...on, deepScale: 'all' })).toBe(false);
    expect(firstLifeOn({ ...on, deepScale: 'ice' })).toBe(false);
    expect(firstLifeOn({ ...on, layers: off.layers })).toBe(false);
    expect(firstLifeOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where they lie today', () => {
    const marks = lifeMarks(DATA, 3450);
    expect(marks.map((mark) => mark.find.id)).toEqual(
      expect.arrayContaining(['strelley-pool-stromatolites', 'apex-chert-microfossils']),
    );
    const reef = marks.find((mark) => mark.find.id === 'strelley-pool-stromatolites');
    expect(reef?.point.latitude).toBeCloseTo(-21.15, 1);
    expect(reef?.point.longitude).toBeCloseTo(118.99, 1);
    expect(lifeMarks(DATA, 4100).map((mark) => mark.find.id)).toEqual([
      'jack-hills-zircon-graphite',
    ]);
    expect(lifeMarks(DATA, 4400)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(firstLifeText(lifeMarks(DATA, 4100))).toBe(
      'Graphite in a 4.1-billion-year-old zircon, Jack Hills',
    );
    expect(firstLifeText([])).toBe('No trace of first life near this moment.');
    expect(firstLifeText(lifeMarks(DATA, 3450))).toMatch(/^\d+ traces of first life$/);
  });

  it('colours each find by its kind, dashes the disputed and hollows the withdrawn', () => {
    expect(findClass(find('strelley-pool-stromatolites'))).toBe('is-evidence-mats');
    expect(findClass(find('apex-chert-microfossils'))).toBe('is-evidence-microfossils is-disputed');
    expect(findClass(find('roy-hill-biomarkers'))).toBe('is-evidence-biomarkers is-withdrawn');
    expect(evidenceLine(find('saglek-graphite'))).toBe(
      'Carbon chemistry. Disputed: its age argued.',
    );
    expect(evidenceLine(find('akilia-apatite-graphite'))).toBe(
      'Carbon chemistry. Disputed: read as non-biological; its age argued.',
    );
    expect(evidenceLine(find('mount-mcrae-whiff'))).toBe(
      'Chemical signs of oxygen. Disputed: read as a younger mineralisation.',
    );
    expect(evidenceLine(find('roy-hill-biomarkers'))).toBe(
      'Biomarkers. Withdrawn by its own authors’ later work (not formally retracted).',
    );
    expect(evidenceLine(find('jack-hills-zircon-graphite'))).toBe('Carbon chemistry.');
    expect(evidenceName('nope' as Evidence)).toBe('nope');
    expect(rowName('luca')).toBe('LUCA, by the clocks');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: evidence, claim, when, what, argued, notices, not read and place', () => {
    const card = findCard(DATA, 'akilia-apatite-graphite');
    expect(card?.title).toBe('Graphite in apatite, Akilia and Isua');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Evidence',
      'Claim',
      'When',
      'What',
      'Argued',
      'Notices',
      'Not read',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'Place')?.[1]).toMatch(
      /^Akilia island, Greenland\. .*Where it lies today; no plate model reaches this far back\.$/u,
    );
    expect(card?.links).toContainEqual({
      label: 'Fedo & Whitehouse 2002',
      href: 'https://doi.org/10.1126/science.1070336',
    });
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'jack-hills-zircon-graphite', 4100)).not.toBeNull();
    expect(findCard(DATA, 'jack-hills-zircon-graphite', 3000)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on First life’s cards (#1765)', () => {
  const pictured = (id: LifeId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, LIFE_FIGURES[id], '/');
  };

  it('shows the Apex specimens from Commons, a crop from an open paper, or links a closed one', () => {
    expect(pictured('apex-chert-microfossils')?.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\//,
    );
    const geyserite = pictured('dresser-hot-spring-deposits');
    expect(geyserite?.image?.src).toMatch(/first-life\/dresser-hot-spring-deposits\.webp$/);
    expect(geyserite?.image?.credit).toMatch(/^Fig\. 1a, Djokic et al\. 2017, CC BY 4\.0/);
    expect(pictured('roy-hill-biomarkers')?.links[0]?.label).toMatch(/^Fig\. 1 in Brocks /);
  });

  it('says a same-rock or same-place photo is not the find, and never crops a closed paper', () => {
    for (const id of ['akilia-apatite-graphite', 'nuvvuagittuq-haematite-tubes'] as const) {
      const figure = LIFE_FIGURES[id];
      expect('shows' in figure && figure.shows, id).toMatch(/^The (place|rock type), not the find/);
    }
    for (const figure of Object.values(LIFE_FIGURES)) {
      if ('commons' in figure) expect(figure.shows).not.toMatch(/cyanobacteria|definite fossil/iu);
    }
    expect(pictured('nuvvuagittuq-pectinate-filaments')?.image?.src).toMatch(
      /first-life\/nuvvuagittuq-pectinate-filaments\.webp$/,
    );
    const saglek = LIFE_FIGURES['saglek-graphite'];
    expect('shows' in saglek && saglek.shows).toContain('not Tashiro’s claimed graphite');
    const closed = ['nutman2016', 'brasier2015', 'homann2018', 'brocks1999', 'flannery2016'];
    for (const figure of Object.values(LIFE_FIGURES)) {
      if ('paper' in figure && closed.includes(figure.paper)) expect('crop' in figure).toBe(false);
    }
  });
});
