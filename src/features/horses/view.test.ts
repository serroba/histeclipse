import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/horses.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { HORSE_FIGURES } from './figures';
import { HORSE_FINDS, type HorseId, type Stage } from './finds';
import { rowName, type RowId } from './rows';
import { stageLine, stageName } from './stages';
import { findCard, findClass, horseMarks, horsesOn, horsesText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'horses', true), ma: 47.64 };

const find = (id: string) => {
  const found = HORSE_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the horses’ view (#1772)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(horsesOn(on)).toBe(true);
    expect(horsesOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(horsesOn({ ...on, layers: off.layers })).toBe(false);
    expect(horsesOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them', () => {
    expect(horseMarks(DATA, 28.35).map((mark) => mark.find.id)).toEqual([
      'miohippus-annectens-turtle-cove',
    ]);
    expect(horseMarks(DATA, 0).map((mark) => mark.find.id)).toContain('plains-horses-17th-century');
    expect(horseMarks(DATA, 37)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(horsesText(horseMarks(DATA, 28.35))).toBe('Miohippus: one species, not eight');
    expect(horsesText([])).toBe('No find of the horses near this moment.');
    expect(horsesText(horseMarks(DATA, 11.86))).toMatch(/^\d+ finds of the horses$/);
  });

  it('colours each find by its stage, and dashes one whose place, stage or claim is argued', () => {
    expect(findClass(find('miohippus-annectens-turtle-cove'))).toBe('is-stage-2');
    expect(findClass(find('hyracotherium-leporinum'))).toBe('is-stage-unknown is-disputed');
    expect(stageLine(find('pliohippus-pernix-ashfall'))).toBe(
      '4. One toe, high-crowned; its stage is argued',
    );
    expect(stageLine(find('laetoli-hipparion-trackway'))).toBe(
      '3. Three toes, high-crowned (equines); what it is claimed to show is argued; footprints: their maker is inferred, not known',
    );
    expect(stageLine(find('sifrhippus-sandrae-petm'))).toBe(
      '1. Four front toes, low-crowned; its place in the bush is argued',
    );
    expect(stageName('nope' as unknown as Stage)).toBe('nope');
    expect(rowName('haringtonhippus')).toBe('Haringtonhippus, the stilt-legged horse');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card by its id, with its stage, its branch, its place and its papers', () => {
    const card = findCard(DATA, 'eurohippus-messel-fetus');
    expect(card?.title).toBe('The Messel mare and her unborn foal');
    const facts = new Map(card?.facts);
    expect(facts.get('Key')).toBe(
      '1. Four front toes, low-crowned; its place in the bush is argued.',
    );
    expect(facts.get('Branch')).toBe('Palaeotheres: the horses’ European cousins');
    expect(facts.get('Place')).toMatch(/^Grube Messel, near Darmstadt, Germany\. /);
    expect(card?.links.map((link) => link.label)).toContain('Franzen, Aurich & Habersetzer 2015');
    expect(findCard(DATA, 'nope')).toBeNull();
    expect(findCard(DATA, 'eurohippus-messel-fetus', 0)).toBeNull();
    expect(findCard(DATA, 'eurohippus-messel-fetus', 47)).not.toBeNull();
  });

  it('gives a card its optional facts only where the find has them', () => {
    const plains = new Map(findCard(DATA, 'plains-horses-17th-century')?.facts);
    expect(plains.has('Size')).toBe(false);
    expect(plains.has('Argued')).toBe(true);
    const sudrei = new Map(findCard(DATA, 'propalaeotherium-sudrei-aumelas')?.facts);
    expect(sudrei.has('Size')).toBe(true);
    expect(sudrei.has('Not read')).toBe(false);
  });

  it('puts each find’s picture on its card, as chosen: a crop, a Commons photo, a link, or none', () => {
    const card = (id: HorseId) => {
      const content = findCard(DATA, id);
      if (content === null) throw new Error(`no ${id}`);
      return withFigure(content, HORSE_FIGURES[id], '/');
    };
    expect(card('eurohippus-messel-fetus').image?.src).toBe(
      '/pictures/finds/horses/eurohippus-messel-fetus.webp',
    );
    expect(card('sifrhippus-sandrae-petm').image?.credit).toMatch(/via Wikimedia Commons$/);
    expect(card('miohippus-annectens-turtle-cove').image).toBeUndefined();
    expect(card('plains-horses-17th-century').image).toBeUndefined();
  });
});
