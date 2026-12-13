import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { ANIMAL_FIGURES } from './figures';
import { ANIMAL_FINDS, type AnimalId, type BodyStage } from './finds';
import { rowName, type RowId } from './rows';
import { stageName } from './stages';
import {
  animalMarks,
  bodyStageName,
  findCard,
  findClass,
  firstAnimalsOn,
  firstAnimalsText,
} from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'firstAnimals', true), ma: 518 };

const find = (id: string) => {
  const found = ANIMAL_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('First animals’ view (#1757)', () => {
  it('draws in deep time, on the globe, on the plates’ span and on the eons’, not the ice ages’', () => {
    expect(firstAnimalsOn(on)).toBe(true);
    expect(firstAnimalsOn({ ...on, deepScale: 'eons', ma: 609 })).toBe(true);
    expect(firstAnimalsOn({ ...on, deepScale: 'ice' })).toBe(false);
    expect(firstAnimalsOn({ ...on, layers: off.layers })).toBe(false);
    expect(firstAnimalsOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them, before the maps too', () => {
    const ids = animalMarks(DATA, 518).map((mark) => mark.find.id);
    expect(ids).toEqual(
      expect.arrayContaining(['chengjiang-fuxianhuia-brain', 'qingjiang-isoxys-minor']),
    );
    expect(animalMarks(DATA, 609).map((mark) => mark.find.id)).toEqual(['weng-an-embryos']);
    expect(animalMarks(DATA, 590)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(firstAnimalsText(animalMarks(DATA, 609))).toBe('The Weng’an embryo-like fossils');
    expect(firstAnimalsText([])).toBe('No find of the first animals near this moment.');
    expect(firstAnimalsText(animalMarks(DATA, 518))).toMatch(/^\d+ finds of the first animals$/);
  });

  it('colours each find by its body plan, and says “argued” or “possibly” where its card does', () => {
    expect(findClass(find('charnia-masoni'))).toBe('is-stage-fixed');
    expect(findClass(find('weng-an-embryos'))).toBe('is-stage-argued');
    expect(bodyStageName(find('saccorhytus-kuanchuanpu'))).toBe('Bilaterians that moved, possibly');
    expect(bodyStageName(find('kaili-wiwaxia-microfossils'))).toBe('Shells and skeletons, argued');
    expect(bodyStageName(find('burgess-opabinia'))).toBe('Animals of today’s groups');
    expect(stageName('nope' as BodyStage)).toBe('nope');
    expect(rowName('ecdysozoans')).toBe('Moulting animals: arthropods and priapulid worms');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: the animal, its body plan, its branch, when, what, size, argued and place, with its papers', () => {
    const card = findCard(DATA, 'dickinsonia-white-sea-steroids');
    expect(card?.title).toBe('Dickinsonia and its cholesterol, White Sea');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Animal',
      'Body plan',
      'Branch',
      'When',
      'What',
      'Size',
      'Argued',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'Body plan')?.[1]).toMatch(
      /^Quilted or segmented, with no clear head\. Segmented/,
    );
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('558 Ma here');
    expect(card?.links).toContainEqual({
      label: 'Retallack 2022',
      href: 'https://doi.org/10.1371/journal.pone.0269638',
    });
  });

  it('says what could not be read, and where a place is from', () => {
    const opabinia = findCard(DATA, 'burgess-opabinia');
    expect(opabinia?.facts.find(([label]) => label === 'Not read')?.[1]).toContain('1975');
    expect(opabinia?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'Paleobiology Database',
    );
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'weng-an-embryos', 609)).not.toBeNull();
    expect(findCard(DATA, 'weng-an-embryos', 560)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on First animals’ cards (#1757)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: AnimalId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, ANIMAL_FIGURES[id], '/');
  };

  it('shows a crop from an open paper, a Commons photo, or links a closed paper’s figure', () => {
    const kimberella = pictured('kimberella');
    expect(kimberella?.image?.src).toMatch(/pictures\/finds\/first-animals\/kimberella\.webp$/);
    expect(kimberella?.image?.credit).toMatch(/^Fig\. 3A, McCandless et al\. 2026, CC BY 4\.0/);
    expect(pictured('weng-an-embryos')?.image?.src).toMatch(
      /^https:\/\/(upload|thumb)\.wikimedia\.org\//,
    );
    const penny = pictured('cloudina-reefs-nama');
    expect(penny?.image).toBeUndefined();
    expect(penny?.links[0]?.label).toMatch(/^Fig\. 1 in Penny /);
  });

  it('says another specimen is one, and never crops a closed or no-derivatives paper', () => {
    for (const id of [
      'spriggina',
      'chengjiang-fuxianhuia-brain',
      'marble-canyon-mollisonia',
    ] as const) {
      const figure = ANIMAL_FIGURES[id];
      expect('shows' in figure && figure.shows, id).toMatch(/^Another/);
    }
    const closed = ['bobrovskiy2018', 'penny2014', 'liu2022', 'nelson2023', 'li2024', 'evans2026'];
    for (const figure of Object.values(ANIMAL_FIGURES)) {
      if ('paper' in figure && closed.includes(figure.paper)) expect('crop' in figure).toBe(false);
    }
  });
});
