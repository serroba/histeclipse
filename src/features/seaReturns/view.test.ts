import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { SEA_FIGURES } from './figures';
import { SEA_FINDS, type SeaId, type SeaStage } from './finds';
import { rowName, type RowId } from './rows';
import { stageName } from './stages';
import { findCard, findClass, seaMarks, seaReturnsOn, seaReturnsText, seaStageName } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'seaReturns', true), ma: 47.5 };

const find = (id: string) => {
  const found = SEA_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('Back to the water’s view (#1753)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(seaReturnsOn(on)).toBe(true);
    expect(seaReturnsOn({ ...on, layers: off.layers })).toBe(false);
    expect(seaReturnsOn({ ...on, ma: null })).toBe(false);
    expect(seaReturnsOn({ ...on, deepScale: 'eons' })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    const ids = seaMarks(DATA, 47.5).map((mark) => mark.find.id);
    expect(ids).toEqual(expect.arrayContaining(['maiacetus', 'rodhocetus', 'indohyus']));
    expect(seaMarks(DATA, 120)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(seaReturnsText(seaMarks(DATA, 5))).toBe('Thalassocnus, the sloth that went to sea');
    expect(seaReturnsText([])).toBe(
      'No find of the animals that went back to the sea near this moment.',
    );
    expect(seaReturnsText(seaMarks(DATA, 47.5))).toMatch(
      /^\d+ finds of animals that went back to the sea$/,
    );
  });

  it('colours each find by its stage, and says “inferred” where its card does', () => {
    expect(findClass(find('maiacetus'))).toBe('is-stage-both');
    expect(findClass(find('mixosaurus'))).toBe('is-stage-born-at-sea');
    expect(seaStageName(find('llanocetus'))).toBe('Fully at sea, inferred');
    expect(seaStageName(find('basilosaurus'))).toBe('Fully at sea');
    expect(stageName('nope' as SeaStage)).toBe('nope');
    expect(rowName('whales')).toBe('Whales, and Indohyus, their kin');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: the animal, how far back to the sea, its return, when, what, size, argued and place, with its papers', () => {
    const card = findCard(DATA, 'maiacetus');
    expect(card?.title).toBe('Maiacetus, the mother whale and her foetus');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Animal',
      'Back to the sea',
      'Return',
      'When',
      'What',
      'Size',
      'Argued',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'Back to the sea')?.[1]).toMatch(
      /^Legs, and swam with them\. With a foetus, but born on land/,
    );
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('47.5 Ma here');
    expect(card?.links).toContainEqual({
      label: 'Gingerich et al. 2009',
      href: 'https://doi.org/10.1371/journal.pone.0004366',
    });
  });

  it('says what could not be read, and where a place is from', () => {
    const cartorhynchus = findCard(DATA, 'cartorhynchus');
    expect(cartorhynchus?.facts.find(([label]) => label === 'Not read')?.[1]).toContain(
      'corrigendum',
    );
    expect(cartorhynchus?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'Paleobiology Database',
    );
    expect(findCard(DATA, 'fucaia')?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'OpenStreetMap',
    );
  });

  it('leaves out the rows a find has nothing for', () => {
    const odontochelys = findCard(DATA, 'odontochelys')?.facts.map(([label]) => label);
    expect(odontochelys).toEqual([
      'Animal',
      'Back to the sea',
      'Return',
      'When',
      'What',
      'Argued',
      'Not read',
      'Place',
    ]);
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'maiacetus', 47.5)).not.toBeNull();
    expect(findCard(DATA, 'maiacetus', 100)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on Back to the water’s cards (#1753)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: SeaId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, SEA_FIGURES[id], '/');
  };

  it('shows a Commons photo, a crop from an open paper, or links a closed paper’s figure', () => {
    expect(pictured('maiacetus')?.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\//,
    );
    const kumimanu = pictured('kumimanu');
    expect(kumimanu?.image?.src).toMatch(/pictures\/finds\/sea-returns\/kumimanu\.webp$/);
    expect(kumimanu?.image?.credit).toMatch(/^Fig\. 1a, Mayr et al\. 2017, CC BY 4\.0; cropped$/);
    const llanocetus = pictured('llanocetus');
    expect(llanocetus?.image).toBeUndefined();
    expect(llanocetus?.links[0]?.label).toMatch(/^Fig\. 1 in Fordyce /);
  });

  it('says a cast or another specimen is one, and never shows the 2009 whale review’s figures', () => {
    const puijila = SEA_FIGURES.puijila;
    expect('shows' in puijila && puijila.shows).toContain('cast or reconstruction');
    const rodhocetus = SEA_FIGURES.rodhocetus;
    expect('shows' in rodhocetus && rodhocetus.shows).toMatch(/^Casts/);
    for (const figure of Object.values(SEA_FIGURES)) {
      if ('paper' in figure && figure.paper === 'thewissen2009')
        expect('crop' in figure).toBe(false);
    }
  });
});
