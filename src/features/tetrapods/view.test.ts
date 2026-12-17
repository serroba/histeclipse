import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { withFigure } from '../findFigures';
import { TETRAPOD_FIGURES } from './figures';
import { TETRAPOD_FINDS, type LimbStage, type TetrapodId } from './finds';
import { rowName, type RowId } from './rows';
import { stageName } from './stages';
import { findCard, findClass, limbsName, tetrapodMarks, tetrapodsOn, tetrapodsText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'tetrapods', true), ma: 381 };

const find = (id: string) => {
  const found = TETRAPOD_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the four-limbed animals’ view (#1728)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(tetrapodsOn(on)).toBe(true);
    expect(tetrapodsOn({ ...on, layers: off.layers })).toBe(false);
    expect(tetrapodsOn({ ...on, ma: null })).toBe(false);
    expect(tetrapodsOn({ ...on, deepScale: 'eons' })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them: Tiktaalik at 381 Ma, by the equator', () => {
    const marks = tetrapodMarks(DATA, 381);
    const tiktaalik = marks.find((mark) => mark.find.id === 'tiktaalik');
    expect(tiktaalik?.point.latitude).toBeGreaterThan(-10);
    expect(tiktaalik?.point.latitude).toBeLessThan(5);
    expect(marks.map((mark) => mark.find.id)).toContain('qikiqtania');
    expect(tetrapodMarks(DATA, 200)).toEqual([]);
  });

  it('says what is near, or that nothing is', () => {
    expect(tetrapodsText(tetrapodMarks(DATA, 409))).toBe('Tungsenia, the oldest of the line');
    expect(tetrapodsText([])).toBe('No four-limbed animals’ find near this moment.');
    expect(tetrapodsText(tetrapodMarks(DATA, 381))).toMatch(/^\d+ four-limbed animals’ finds$/);
  });

  it('colours each find by its limbs, and says “probably” where its paper does', () => {
    expect(findClass(find('tiktaalik'))).toBe('is-stage-wrist-fin');
    expect(findClass(find('zachelmie'))).toBe('is-stage-tracks');
    expect(limbsName(find('perittodus'))).toBe('Limb with five or fewer digits, probably');
    expect(limbsName(find('burnmouth-foot'))).toBe('Limb with five or fewer digits');
    expect(stageName('nope' as LimbStage)).toBe('nope');
    expect(rowName('amniote-side')).toBe('Amniote line');
    expect(rowName('nope' as RowId)).toBe('nope');
  });

  it('opens a find’s card: the animal, its limbs, branch, when, what, size, argued and place, with its papers', () => {
    const card = findCard(DATA, 'tiktaalik');
    expect(card?.title).toBe('Tiktaalik');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Animal',
      'Limbs',
      'Branch',
      'When',
      'What',
      'Size',
      'Argued',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'Limbs')?.[1]).toMatch(
      /^Fin with wrist-like bones\. /,
    );
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('380.6 Ma here');
    expect(card?.facts.find(([label]) => label === 'Branch')?.[1]).toBe('Elpistostegalians');
    expect(card?.links).toContainEqual({
      label: 'Daeschler et al. 2006',
      href: 'https://doi.org/10.1038/nature04639',
    });
  });

  it('says what could not be read, and where a place is from when not its paper', () => {
    const zachelmie = findCard(DATA, 'zachelmie');
    expect(zachelmie?.facts.find(([label]) => label === 'Not read')?.[1]).toContain(
      'first description',
    );
    expect(zachelmie?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'as OpenStreetMap gives it',
    );
    const hylonomus = findCard(DATA, 'hylonomus');
    expect(hylonomus?.facts.find(([label]) => label === 'Not read')?.[1]).toContain(
      'could not be read here',
    );
  });

  it('leaves out the rows a find has nothing for: Ventastega no size, Tiktaalik nothing unread', () => {
    const ventastega = findCard(DATA, 'ventastega')?.facts.map(([label]) => label);
    expect(ventastega).not.toContain('Size');
    expect(ventastega).toContain('Argued');
    expect(findCard(DATA, 'tiktaalik')?.facts.map(([label]) => label)).not.toContain('Not read');
    const rhizodus = findCard(DATA, 'rhizodus')?.facts.map(([label]) => label);
    expect(rhizodus).toEqual(['Animal', 'Limbs', 'Branch', 'When', 'What', 'Size', 'Place']);
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'tiktaalik', 381)).not.toBeNull();
    expect(findCard(DATA, 'tiktaalik', 330)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on the four-limbed animals’ cards (#1728)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: TetrapodId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, TETRAPOD_FIGURES[id], '/');
  };

  it('shows a Commons photo, a crop from an open paper, links a closed paper’s figure, or none', () => {
    const brittagnathus = pictured('brittagnathus');
    expect(brittagnathus?.image?.src).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    const zachelmie = pictured('zachelmie');
    expect(zachelmie?.image?.src).toMatch(/pictures\/finds\/tetrapods\/zachelmie\.webp$/);
    expect(zachelmie?.image?.credit).toMatch(/^Fig\. 1b, .+ 2018, CC BY 4\.0; cropped$/);
    const foot = pictured('burnmouth-foot');
    expect(foot?.image).toBeUndefined();
    expect(foot?.links[0]?.label).toMatch(/^Fig\. 2A in Smithson et al\. 2012$/);
    expect(pictured('aytonerpeton')?.image).toBeUndefined();
  });

  it('says a cast is a cast, and another specimen another', () => {
    const tiktaalik = TETRAPOD_FIGURES.tiktaalik;
    expect('shows' in tiktaalik && tiktaalik.shows).toMatch(/^A cast/);
    const ichthyostega = TETRAPOD_FIGURES.ichthyostega;
    expect('shows' in ichthyostega && ichthyostega.shows).toContain('not one of the specimens');
  });
});
