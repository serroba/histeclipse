import { describe, expect, it } from 'vitest';

import { withFigure } from '../findFigures';
import sites from '../../../public/data/flowers.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { FLOWER_FIGURES } from './figures';
import { FLOWER_FINDS, type FlowerId } from './finds';
import { findCard, findClass, flowerMarks, flowersOn, flowersText } from './view';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'flowers', true), ma: 123 };

const find = (id: string) => {
  const found = FLOWER_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the flowers’ view (#1599)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(flowersOn(on)).toBe(true);
    expect(flowersOn({ ...on, layers: off.layers })).toBe(false);
    expect(flowersOn({ ...on, ma: null })).toBe(false);
    expect(flowersOn({ ...on, deepScale: 'eons' })).toBe(false);
  });

  it('marks the finds near the moment, where the plates had them: Portugal’s pollen at 123 Ma', () => {
    const marks = flowerMarks(DATA, 123);
    expect(marks.map((mark) => mark.find.id)).toContain('tricolpate-portugal');
    const portugal = marks.find((mark) => mark.find.id === 'tricolpate-portugal');
    // Iberia lay further south then, about 32°N.
    expect(portugal?.point.latitude).toBeGreaterThan(30);
    expect(portugal?.point.latitude).toBeLessThan(35);
    expect(flowerMarks(DATA, 200)).toEqual([]);
  });

  it('marks neither Kachin find: the plates have no place for them then', () => {
    const ids = flowerMarks(DATA, 99).map((mark) => mark.find.id);
    expect(ids).not.toContain('angimordella');
    expect(ids).not.toContain('kateretid-nymphaeales');
  });

  it('says what is near, or that nothing is', () => {
    expect(flowersText(flowerMarks(DATA, 72))).toBe('Myrceugenelloxylon antarcticus');
    expect(flowersText([])).toBe('No flowering-plant find near this moment.');
    expect(flowersText(flowerMarks(DATA, 123))).toMatch(/^\d+ flowering-plant finds$/);
  });

  it('colours each find by its kind, and hatches the Jurassic claims', () => {
    expect(findClass(find('tricolpate-portugal'))).toBe('is-kind-pollen');
    expect(findClass(find('nanjinganthus'))).toBe('is-kind-flower is-argued');
    const argued = FLOWER_FINDS.filter((each) => findClass(each).includes('is-argued'));
    expect(argued.every((each) => each.branch === 'claimed')).toBe(true);
    expect(argued.length).toBeGreaterThan(0);
  });

  it('opens a find’s card: where it is placed, its specimen, age, what it is and where, with its papers', () => {
    const card = findCard(DATA, 'tricolpate-portugal');
    expect(card?.title).toBe('The oldest well-dated eudicot pollen');
    expect(card?.facts.map(([label]) => label)).toEqual([
      'Placed',
      'Specimen',
      'When',
      'What',
      'Place',
    ]);
    expect(card?.facts.find(([label]) => label === 'When')?.[1]).toContain('122.97 Ma');
    expect(card?.links).toEqual([
      { label: 'Gravendyck et al. 2025', href: 'https://doi.org/10.1073/pnas.2421470122' },
    ]);
  });

  it('gives an argued claim its Argued row, and the amber its place’s note and ethics', () => {
    const claim = findCard(DATA, 'nanjinganthus');
    expect(claim?.facts.map(([label]) => label)).toContain('Argued');
    const amber = findCard(DATA, 'angimordella');
    const labels = amber?.facts.map(([label]) => label);
    expect(labels).toContain('Ethics');
    expect(amber?.facts.find(([label]) => label === 'Place')?.[1]).toContain(
      'The plate model has no place for it',
    );
    expect(amber?.links).toContainEqual({
      label: 'Haug et al. 2020',
      href: 'https://doi.org/10.1007/s12542-020-00522-x',
    });
  });

  it('opens a card at its moment only near it, any age without a moment', () => {
    expect(findCard(DATA, 'angimordella', 99)).not.toBeNull();
    expect(findCard(DATA, 'angimordella', 150)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});

describe('the pictures on the flowers’ cards (#1687)', () => {
  /** A find's card as the kit shows it, with its picture (#1689). */
  const pictured = (id: FlowerId) => {
    const card = findCard(DATA, id);
    return card === null ? null : withFigure(card, FLOWER_FIGURES[id], '/');
  };

  it('shows a Commons photo, a crop from an open paper, or links a closed paper’s figure', () => {
    const archaefructus = pictured('archaefructus');
    expect(archaefructus?.image?.src).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    expect(archaefructus?.image?.credit).toMatch(/, CC BY 4\.0, via Wikimedia Commons$/);
    const beetle = pictured('angimordella');
    expect(beetle?.image?.src).toMatch(/pictures\/finds\/flowers\/angimordella\.webp$/);
    expect(beetle?.image?.credit).toMatch(/^Fig\. 1A, .+ 2019, CC BY 4\.0; cropped$/);
    const canrightiopsis = pictured('canrightiopsis');
    expect(canrightiopsis?.image).toBeUndefined();
    expect(canrightiopsis?.links[0]?.label).toMatch(/^Fig\. 1 in .+ 2015$/);
  });
});
